"""Fresh hash-locked Supertonic 3 M1 narration and a measured 1800-frame timeline.

The raw TTS WAVs are retained. No model fallback and no speech truncation.
Run this before the renderer; reuse its artifacts when only the visuals change.
"""
from pathlib import Path
import argparse
import difflib
import hashlib
import importlib.metadata
import json
import math
import re
import subprocess

import numpy as np
import soundfile as sf

SR, FPS, TARGET_FRAMES, PRE_FRAMES = 48000, 30, 1800, 2
SAMPLES_PER_FRAME = SR // FPS


def dump(path, data):
    Path(path).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def sha256(path):
    h = hashlib.sha256()
    with Path(path).open('rb') as f:
        for block in iter(lambda: f.read(1048576), b''):
            h.update(block)
    return h.hexdigest()


def ffmpeg_path():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def ff(*args):
    subprocess.run([ffmpeg_path(), '-hide_banner', '-loglevel', 'error', '-y', *map(str, args)], check=True)


def trim_edges(x):
    """Trim only boundary silence, preserving 30 ms before / 50 ms after activity."""
    blocks = len(x) // 480
    if blocks < 2 or not np.all(np.isfinite(x)):
        raise ValueError('Invalid or excessively short speech waveform')
    envelope = np.sqrt(np.mean(x[:blocks * 480].reshape(blocks, 480) ** 2, axis=1))
    active = np.flatnonzero(envelope > max(.0015, float(envelope.max()) * .025))
    if not len(active):
        raise ValueError('The engine returned a silent cue')
    first = max(0, int(active[0] - 3) * 480)
    last = min(len(x), int(active[-1] + 5) * 480)
    return x[first:last].copy(), {'removed_leading_samples': first, 'removed_trailing_samples': len(x) - last}


def normalize(x):
    rms = float(np.sqrt(np.mean(x * x)))
    peak = float(np.max(np.abs(x)))
    if not np.isfinite(rms) or rms <= 1e-5:
        raise ValueError('Invalid or silent cue')
    gain = min(.13 / rms, .88 / max(peak, 1e-6), 3.5)
    x = x * gain
    fade = min(240, len(x) // 2)
    x[:fade] *= np.linspace(0, 1, fade)
    x[-fade:] *= np.linspace(1, 0, fade)
    return x, gain


def minimum_frames(cue, samples):
    tail = float(cue.get('tail_seconds', .12))
    if not 0 <= tail <= 2:
        raise ValueError('Unsupported tail_seconds')
    return max(int(cue.get('min_frames', 0)), PRE_FRAMES + math.ceil(samples / SAMPLES_PER_FRAME) + math.ceil(tail * FPS))


def allocate_frames(cues, sample_counts):
    minimums = [minimum_frames(c, n) for c, n in zip(cues, sample_counts)]
    remainder = TARGET_FRAMES - sum(minimums)
    if remainder < 0:
        raise ValueError(f'Actual measured narration and action minimums need {sum(minimums)} frames; target is 1800')
    weights = np.asarray([float(c.get('weight', 1.0)) for c in cues], dtype=np.float64)
    if np.any(weights <= 0) or not np.all(np.isfinite(weights)):
        raise ValueError('Cue weights must be positive and finite')
    exact = remainder * weights / weights.sum()
    extra = np.floor(exact).astype(int)
    # Stable largest-remainder allocation, so every frame is accounted for.
    for i in sorted(range(len(cues)), key=lambda k: (-(exact[k] - extra[k]), k))[:remainder - int(extra.sum())]:
        extra[i] += 1
    counts = [a + int(b) for a, b in zip(minimums, extra)]
    assert sum(counts) == TARGET_FRAMES
    return counts, minimums


def tokens(text):
    return re.findall(r"[^\W\d_]+(?:'[^\W\d_]+)?", text.lower(), flags=re.UNICODE)


def aligned_captions(text, speech_seconds, stem, asr, language):
    display = text.split()
    reference = tokens(text)
    found, error = [], None
    if asr is not None:
        try:
            segments, _ = asr.transcribe(str(stem), language=language, beam_size=5,
                                         word_timestamps=True, condition_on_previous_text=False)
            for segment in segments:
                for word in segment.words or []:
                    for term in tokens(word.word):
                        found.append((term, float(word.start), float(word.end)))
        except Exception as exc:
            error = repr(exc)
    matcher = difflib.SequenceMatcher(a=reference, b=[w[0] for w in found], autojunk=False)
    mapped = {}
    for block in matcher.get_matching_blocks():
        for n in range(block.size):
            mapped[block.a + n] = found[block.b + n]
    aligned = len(mapped) == len(display) == len(reference)
    groups = []
    if aligned:
        for j in range(0, len(display), 3):
            start = max(0., min(speech_seconds, mapped[j][1]))
            end = max(0., min(speech_seconds, mapped[min(j + 2, len(display) - 1)][2]))
            if j + 3 < len(display):
                end = min(end, mapped[j + 3][1])
            if end <= start or (groups and start < groups[-1][1] - 1e-6):
                aligned = False
                break
            groups.append((start, end, ' '.join(display[j:j + 3])))
    if not aligned:
        # Clearly labelled approximation: an ASR miss must never rewrite narration.
        groups = [(speech_seconds * j / len(display), speech_seconds * min(j + 3, len(display)) / len(display),
                   ' '.join(display[j:j + 3])) for j in range(0, len(display), 3)]
    return groups, {'alignment': 'asr' if aligned else 'estimated', 'asr_words': found,
                    'matched_words': len(mapped), 'expected_words': len(reference), 'asr_error': error}


def srt_stamp(seconds):
    milliseconds = round(seconds * 1000)
    seconds, milliseconds = divmod(milliseconds, 1000)
    minutes, seconds = divmod(seconds, 60)
    hours, minutes = divmod(minutes, 60)
    return f'{hours:02}:{minutes:02}:{seconds:02},{milliseconds:03}'


def main():
    global TARGET_FRAMES
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cues', type=Path, required=True)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--model-dir', type=Path)
    parser.add_argument('--skip-asr', action='store_true')
    parser.add_argument('--speed', type=float, default=1.08)
    parser.add_argument('--maximum-tempo', type=float, default=1.40)
    parser.add_argument('--audio-path', default='ink360-minute/mix.wav')
    args = parser.parse_args()
    if not .8 <= args.speed <= 1.25 or not 1 <= args.maximum_tempo <= 1.4:
        raise ValueError('Speech-speed guardrail exceeded')
    if importlib.metadata.version('supertonic') != '1.3.1':
        raise ValueError('This release requires exactly supertonic==1.3.1')
    data = json.loads(args.cues.read_text(encoding='utf-8'))
    cues = data['cues']
    if not 18 <= len(cues) <= 22:
        raise ValueError('The minute episode requires 18–22 cues')
    if data.get('language') != 'en' or data.get('voice') != 'M1':
        raise ValueError('This release is locked to English and M1')
    if int(data.get('target_frames', TARGET_FRAMES)) != TARGET_FRAMES or int(data.get('fps', FPS)) != FPS:
        raise ValueError('This release is locked to 1800 frames at 30 fps')
    if len({c['key'] for c in cues}) != len(cues) or any(not c.get('text', '').strip() for c in cues):
        raise ValueError('Every cue must have a unique key and nonempty narration')
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    if any(out.glob('raw-*.wav')) or (out / 'voiceover.wav').exists():
        raise FileExistsError('Use a new output directory; original voices are preserved')
    lock = json.loads((Path(__file__).parent / 'model-lock.json').read_text())
    from huggingface_hub import snapshot_download
    from supertonic import TTS
    model = args.model_dir or Path(snapshot_download(repo_id=lock['tts']['repo'], revision=lock['tts']['revision'],
                                                    allow_patterns=list(lock['tts']['sha256'])))
    checked = {}
    for rel, expected in lock['tts']['sha256'].items():
        actual = sha256(model / rel)
        if actual != expected:
            raise ValueError(f'Pinned model checksum mismatch: {rel}')
        checked[rel] = actual
    tts = TTS(model='supertonic-3', model_dir=model, auto_download=False)
    style = tts.get_voice_style(voice_name='M1')
    np.random.seed(1945)
    raw_report, originals = [], []
    for i, cue in enumerate(cues):
        raw = out / f'raw-{i:02}-{cue["key"]}.wav'
        pcm = out / f'pcm-{i:02}.wav'
        wav, _ = tts.synthesize(text=cue['text'], voice_style=style, lang='en', total_steps=10, speed=args.speed)
        tts.save_audio(wav, str(raw))
        ff('-i', raw, '-ar', SR, '-ac', 1, pcm)
        waveform, rate = sf.read(pcm, dtype='float32')
        if rate != SR:
            raise ValueError('Unexpected sample rate')
        trimmed, trim_report = trim_edges(waveform)
        source = out / f'trimmed-{i:02}.wav'
        sf.write(source, trimmed, SR, subtype='FLOAT')
        pcm.unlink()
        originals.append(trimmed)
        raw_report.append({'index': i, 'key': cue['key'], 'text': cue['text'], 'raw_file': raw.name,
                           'raw_sha256': sha256(raw), 'raw_seconds': sf.info(raw).duration,
                           'trimmed_seconds': len(trimmed) / SR, **trim_report})
        print('SYNTHESIZED', i + 1, '/', len(cues), cue['key'], round(len(trimmed) / SR, 3), flush=True)
    # First predict a feasible common tempo from actual source lengths. Then measure
    # every atempo output; if FFmpeg rounding changes feasibility, increment safely.
    tempo = 1.18
    while sum(minimum_frames(c, math.ceil(len(x) / tempo)) for c, x in zip(cues, originals)) > TARGET_FRAMES:
        tempo = round(tempo + .005, 6)
        if tempo > args.maximum_tempo + 1e-8:
            dump(out / 'voice_failure.json', {'reason': 'Narration cannot fit without exceeding speed guardrail',
                                            'raw_cues': raw_report, 'maximum_tempo': args.maximum_tempo})
            raise ValueError('Cannot fit the full narration and protected action time into 60 seconds')
    attempts = []
    while True:
        processed = []
        gains = []
        for i, original in enumerate(originals):
            if tempo == 1:
                x = original.copy()
            else:
                pcm = out / f'tempo-{i:02}.wav'
                ff('-i', out / f'trimmed-{i:02}.wav', '-af', f'atempo={tempo:.6f}', '-ar', SR, '-ac', 1, pcm)
                x, _ = sf.read(pcm, dtype='float32')
                pcm.unlink()
            x, gain = normalize(x)
            processed.append(x)
            gains.append(gain)
        measured_frames = sum(minimum_frames(c, len(x)) for c, x in zip(cues, processed))
        attempts.append({'tempo': tempo, 'minimum_frames_from_measured_wavs': measured_frames})
        if measured_frames <= TARGET_FRAMES:
            break
        tempo = round(tempo + .005, 6)
        if tempo > args.maximum_tempo + 1e-8:
            raise ValueError('Measured atempo WAVs do not fit within the speech-speed guardrail')
    TARGET_FRAMES = sum(minimum_frames(c, len(x)) for c, x in zip(cues, processed))
    frame_counts, minimums = allocate_frames(cues, [len(x) for x in processed])
    asr, asr_error = None, 'disabled by explicit request' if args.skip_asr else None
    if not args.skip_asr:
        try:
            from faster_whisper import WhisperModel
            asr_lock = lock['asr']
            asr_model = snapshot_download(repo_id=asr_lock['repo'], revision=asr_lock['revision'])
            asr = WhisperModel(asr_model, device='cpu', compute_type='int8', cpu_threads=2)
        except Exception as exc:
            asr_error = repr(exc)
            print('ASR_UNAVAILABLE', asr_error, flush=True)
    voiceover = np.zeros(TARGET_FRAMES * SAMPLES_PER_FRAME, dtype=np.float32)
    shots, captions, caption_details, report, events = [], [], [], [], []
    cursor = 0
    for i, (cue, waveform, count) in enumerate(zip(cues, processed, frame_counts)):
        stem = out / f'cue-{i:02}-{cue["key"]}.wav'
        sf.write(stem, waveform, SR, subtype='PCM_24')
        start_sample = (cursor + PRE_FRAMES) * SAMPLES_PER_FRAME
        end_sample = start_sample + len(waveform)
        shot_end_sample = (cursor + count) * SAMPLES_PER_FRAME
        if end_sample > shot_end_sample:
            raise ValueError('Refusing to truncate speech at a shot boundary')
        voiceover[start_sample:end_sample] = waveform
        speech_start, speech_end = start_sample / SR, end_sample / SR
        speech_seconds = len(waveform) / SR
        groups, alignment = aligned_captions(cue['text'], speech_seconds, stem, asr, 'en')
        for start, end, phrase in groups:
            abs_start, abs_end = speech_start + start, speech_start + end
            captions.append([abs_start, abs_end, phrase])
            caption_details.append({'start': abs_start, 'end': abs_end, 'text': phrase, 'cue': cue['key'],
                                    'startFrame': math.floor(abs_start * FPS), 'endFrame': math.ceil(abs_end * FPS),
                                    'alignment': alignment['alignment']})
        shots.append({**cue, 'line': cue['text'], 'startFrame': cursor, 'endFrame': cursor + count,
                      'durationFrames': count, 'start': cursor / FPS, 'end': (cursor + count) / FPS,
                      'voiceStartFrame': cursor + PRE_FRAMES, 'speech_start': speech_start, 'speech_end': speech_end,
                      'speech_samples': len(waveform), 'minimumFrames': minimums[i], 'voiceStem': stem.name})
        for event in cue.get('events', []):
            at = float(event['at'])
            if not 0 <= at <= 1:
                raise ValueError('Foley event fraction must be between zero and one')
            event_frame = cursor + round(at * (count - 1))
            events.append({**event, 'cue': cue['key'], 'frame': event_frame, 'time': event_frame / FPS})
        report.append({**raw_report[i], 'processed_file': stem.name, 'processed_sha256': sha256(stem),
                       'speech_samples': len(waveform), 'speech_seconds': speech_seconds, 'gain': gains[i],
                       'start_frame': cursor, 'end_frame': cursor + count, 'shot_frames': count,
                       'post_speech_seconds': shot_end_sample / SR - speech_end, **alignment})
        cursor += count
        print('MEASURED', i + 1, cue['key'], round(speech_seconds, 3), count, alignment['alignment'], flush=True)
    assert cursor == TARGET_FRAMES
    sf.write(out / 'voiceover.wav', voiceover, SR, subtype='PCM_24')
    metadata = {key: value for key, value in data.items() if key != 'cues'}
    timeline = {'fps': FPS, 'frames': TARGET_FRAMES, 'durationInFrames': TARGET_FRAMES, 'duration': TARGET_FRAMES / FPS,
                'episode': metadata, 'shots': shots, 'captions': captions, 'caption_details': caption_details,
                'events': events, 'voice': f'Supertonic 3 M1 en; SDK 1.3.1; speed {args.speed}; atempo {tempo}; 10 steps'}
    dump(out / 'timeline.json', timeline)
    dump(out / 'events.json', events)
    dump(out / 'props.json', {'timeline': timeline, 'frames': TARGET_FRAMES, 'audioPath': args.audio_path})
    (out / 'captions.srt').write_text('\n'.join(f'{i + 1}\n{srt_stamp(a)} --> {srt_stamp(b)}\n{text}\n'
                                                for i, (a, b, text) in enumerate(captions)), encoding='utf-8')
    voice_report = {'engine': 'Supertonic 3', 'sdk': importlib.metadata.version('supertonic'), 'voice': 'M1',
                    'model_repo': lock['tts']['repo'], 'model_revision': lock['tts']['revision'],
                    'model_sha256_verified': checked, 'language': 'en', 'speed': args.speed,
                    'post_tempo': tempo, 'tempo_measurements': attempts, 'inference_steps': 10,
                    'fps': FPS, 'frames': TARGET_FRAMES, 'duration': TARGET_FRAMES / FPS, 'sample_rate': SR,
                    'voiceover_samples': len(voiceover), 'speech_seconds': sum(len(x) for x in processed) / SR,
                    'source_cues_sha256': sha256(args.cues), 'voiceover_sha256': sha256(out / 'voiceover.wav'),
                    'asr_repo': lock['asr']['repo'], 'asr_revision': lock['asr']['revision'], 'asr_error': asr_error,
                    'listener_approved': False, 'no_speech_truncated': True, 'cues': report}
    dump(out / 'voice_report.json', voice_report)
    (out / 'runtime.txt').write_text(subprocess.check_output(['python', '-m', 'pip', 'freeze'], text=True), encoding='utf-8')
    ff('-xerror', '-i', out / 'voiceover.wav', '-f', 'null', '-')
    print('VOICE_COMPLETE', TARGET_FRAMES, str(TARGET_FRAMES / FPS) + ' seconds', 'post-tempo', tempo, flush=True)


if __name__ == '__main__':
    main()
