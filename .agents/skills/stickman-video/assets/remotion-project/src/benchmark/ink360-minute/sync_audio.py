"""Remix approved visual-contact events without changing or re-synthesizing VO."""
from pathlib import Path
import argparse
import hashlib
import importlib.util
import json
import shutil
import sys


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def write(path, data):
    Path(path).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--voice-dir', type=Path, required=True)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--events', type=Path, default=Path(__file__).with_name('audio-events.json'))
    parser.add_argument('--mixer', type=Path)
    parser.add_argument('--acting', type=Path)
    parser.add_argument('--audio-path', default='ink360-minute/mix.wav')
    args = parser.parse_args()
    original = args.voice_dir.resolve()
    output = args.out.resolve()
    if output == original or original.is_relative_to(output) or output.is_relative_to(original):
        raise ValueError('The remix output must be separate from immutable source voice files')
    if output.exists() and any(output.iterdir()):
        raise FileExistsError('Use a new remix output directory')
    source_hashes = {name: sha(original / name) for name in ('voiceover.wav', 'voice_report.json', 'timeline.json')}
    override = json.loads(args.events.read_text())
    if source_hashes['timeline.json'] != override['source_timeline_sha256']:
        raise ValueError('Event overrides belong to a different measured voice timeline')
    timeline = json.loads((original / 'timeline.json').read_text())
    source_report = json.loads((original / 'voice_report.json').read_text())
    if source_hashes['voiceover.wav'] != source_report['voiceover_sha256']:
        raise ValueError('Source voice WAV does not match its model report')
    if timeline['frames'] != 1800 or timeline['fps'] != 30:
        raise ValueError('The contact mapping is for the 1800-frame / 30 fps episode')
    shots = {shot['key']: shot for shot in timeline['shots']}
    replacements = override['replace_by_cue']
    if set(replacements) - set(shots):
        raise ValueError('An event replacement names an unknown shot')
    events = [event for event in timeline['events'] if event['cue'] not in replacements]
    pending = [{**event, 'cue': key} for key, group in replacements.items() for event in group]
    pending += override.get('extra_events', [])
    for event in pending:
        shot = shots[event['cue']]
        fraction = float(event['at'])
        if not 0 <= fraction <= 1:
            raise ValueError('Event timing must be a normalized shot fraction')
        frame = shot['startFrame'] + round(fraction * (shot['durationFrames'] - 1))
        events.append({**event, 'frame': frame, 'time': frame / timeline['fps']})
    timeline['events'] = sorted(events, key=lambda event: (event['frame'], event['cue'], event['type']))
    # Only the event list changes. Original measured shots/captions stay byte-equivalent
    # as JSON values, and the entire input voice directory stays untouched.
    staged = output / 'voice_input'
    staged.mkdir(parents=True)
    shutil.copy2(original / 'voiceover.wav', staged / 'voiceover.wav')
    shutil.copy2(original / 'voice_report.json', staged / 'voice_report.json')
    write(staged / 'timeline.json', timeline)
    mixer_path = args.mixer
    if mixer_path is None:
        candidates = [Path(__file__).with_name('mix_minute.py'), Path(__file__).parent / 'production/mix_minute.py']
        mixer_path = next((path for path in candidates if path.is_file()), None)
    if mixer_path is None:
        raise FileNotFoundError('Provide the existing production mixer with --mixer')
    spec = importlib.util.spec_from_file_location('minute_production_mixer', mixer_path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    sys.argv = [str(mixer_path), '--voice-dir', str(staged), '--out', str(output / 'audio'), '--audio-path', args.audio_path]
    module.main()
    after = {name: sha(original / name) for name in source_hashes}
    if source_hashes != after or sha(staged / 'voiceover.wav') != source_hashes['voiceover.wav']:
        raise ValueError('Immutable source VO verification failed')
    source_timeline = json.loads((original / 'timeline.json').read_text())
    if any(source_timeline[key] != timeline[key] for key in source_timeline if key != 'events'):
        raise ValueError('Something other than the sound-event list changed')
    acting_hash = sha(args.acting) if args.acting else None
    reference_hash = override.get('source_acting_sha256')
    sync_report = {
        'voice_resynthesized': False, 'original_voice_files_unchanged': True,
        'original_voice_sha256': source_hashes, 'staged_voiceover_sha256': sha(staged / 'voiceover.wav'),
        'event_override_sha256': sha(args.events), 'source_acting_sha256': reference_hash,
        'acting_sha256_at_mix': acting_hash,
        'acting_matches_timing_reference': acting_hash == reference_hash if acting_hash else None,
        'frames': 1800, 'fps': 30, 'shots_and_captions_unchanged': True,
        'replaced_cues': list(replacements), 'event_count_before': len(source_timeline['events']),
        'event_count_after': len(events), 'events': events,
        'mix_path': str(output / 'audio/mix.wav'), 'props_path': str(output / 'audio/props.json'),
        'mix_sha256': sha(output / 'audio/mix.wav')
    }
    write(output / 'sync_report.json', sync_report)
    shutil.copy2(args.events, output / 'audio-events.json')
    print('AUDIO_SYNC_COMPLETE', len(events), 'events; original VO SHA256 unchanged', flush=True)


if __name__ == '__main__':
    main()
