"""Original continuous ambience, procedural score/foley and measured 60 s mix.

No borrowed recordings or licensed music. Every sound except the hash-locked
Supertonic narration is synthesized here from oscillators and seeded noise.
"""
from pathlib import Path
import argparse
import hashlib
import json
import math
import subprocess

import numpy as np
import soundfile as sf

SR, FPS, FRAMES = 48000, 30, 1800
COUNT = SR * 60


def dump(path, value):
    Path(path).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def ffmpeg_path():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def ff(*args, loglevel='error'):
    result = subprocess.run([ffmpeg_path(), '-hide_banner', '-loglevel', loglevel, '-y', *map(str, args)],
                            check=True, capture_output=True, text=True)
    return result.stderr


def sha256(path):
    h = hashlib.sha256()
    with Path(path).open('rb') as stream:
        for block in iter(lambda: stream.read(1048576), b''):
            h.update(block)
    return h.hexdigest()


def moving_average(x, width):
    cumulative = np.cumsum(np.pad(x, (width - 1, 0)), dtype=np.float64)
    return ((np.pad(cumulative, (1, 0))[width:] - np.pad(cumulative, (1, 0))[:-width]) / width).astype(np.float32)


def band_noise(rng, length, slow=60, fast=3):
    noise = rng.normal(0, 1, length).astype(np.float32)
    return moving_average(noise, fast) - moving_average(noise, slow)


def stereo(mono, pan=0.):
    pan = max(-1., min(1., pan))
    angle = (pan + 1) * math.pi / 4
    return np.column_stack((mono * math.cos(angle), mono * math.sin(angle))).astype(np.float32)


def add(buffer, sound, start_sample):
    start_sample = int(start_sample)
    if start_sample < 0:
        sound = sound[-start_sample:]
        start_sample = 0
    remaining = min(len(sound), len(buffer) - start_sample)
    if remaining > 0:
        buffer[start_sample:start_sample + remaining] += sound[:remaining]


def global_fade(sound, fade_in=.25, fade_out=.65):
    sound = sound.copy()
    n_in, n_out = round(fade_in * SR), round(fade_out * SR)
    if sound.ndim == 2:
        sound[:n_in] *= np.linspace(0, 1, n_in)[:, None]
        sound[-n_out:] *= np.linspace(1, 0, n_out)[:, None]
    else:
        sound[:n_in] *= np.linspace(0, 1, n_in)
        sound[-n_out:] *= np.linspace(1, 0, n_out)
    return sound


def continuous_ambience(rng, timeline):
    t = np.arange(COUNT, dtype=np.float64) / SR
    # Continuous low street hum with independent stereo air; never restarted by cuts.
    left_air = moving_average(rng.normal(0, 1, COUNT).astype(np.float32), 91)
    right_air = moving_average(rng.normal(0, 1, COUNT).astype(np.float32), 101)
    hum = .0036 * np.sin(2 * np.pi * (56 * t + .9 * np.sin(t * .11)))
    hum += .0016 * np.sin(2 * np.pi * 112 * t)
    bed = np.column_stack((hum + .032 * left_air, hum + .032 * right_air)).astype(np.float32)
    # Smooth distant movement, independent of editing; no abrupt new-room silences.
    for center, seconds, gain in [(8., 11., .011), (29., 14., .008), (49., 13., .011)]:
        length = round(seconds * SR)
        local = np.arange(length) / SR
        window = np.sin(np.pi * local / seconds) ** 2
        rumble = moving_average(rng.normal(0, 1, length).astype(np.float32), 160)
        sound = gain * window * (rumble * 3.5 + .18 * np.sin(2 * np.pi * 74 * local))
        add(bed, stereo(sound, -.45 if center < 20 else .35), round((center - seconds / 2) * SR))
    return global_fade(bed)


def original_music():
    score = np.zeros((COUNT, 2), dtype=np.float32)
    # An original sparse five-note motif; soft round attacks preserve intelligibility.
    # MIDI-like pitch values are merely oscillator frequencies, not borrowed samples.
    motif = [(57, 0.), (64, .75), (60, 1.5), (67, 3.), (64, 3.75)]
    for phrase, offset in enumerate(np.arange(0., COUNT/SR-1., 6.)):
        shift = [0, -5, 3, -2][(phrase // 2) % 4]
        for note, relative in motif:
            onset = float(offset + relative)
            if onset >= COUNT/SR-.9:
                continue
            frequency = 440. * 2 ** ((note + shift - 69) / 12)
            duration = min(2.1, COUNT/SR - onset)
            t = np.arange(round(duration * SR), dtype=np.float64) / SR
            env = (1 - np.exp(-t / .035)) * np.exp(-t / .56)
            tone = np.sin(2 * np.pi * frequency * t) + .22 * np.sin(2 * np.pi * 2 * frequency * t)
            tone += .08 * np.sin(2 * np.pi * 3 * frequency * t)
            pan = -.3 if note < 64 else .3
            add(score, stereo((.011 * tone * env).astype(np.float32), pan), round(onset * SR))
    # Continuous warm floor: slow crossfades between original chord voicings.
    t = np.arange(COUNT, dtype=np.float64) / SR
    for center, chord in [(0, [45, 52, 60]), (15, [41, 48, 57]), (30, [48, 55, 64]), (45, [43, 50, 59]), (60, [45, 52, 60])]:
        weight = np.maximum(0., 1. - np.abs(t - center) / 15)
        pad = np.zeros(COUNT, dtype=np.float64)
        for note in chord:
            hz = 440 * 2 ** ((note - 69) / 12)
            pad += .0014 * np.sin(2 * np.pi * hz * t)
        score += stereo((weight * pad).astype(np.float32), 0)
    return global_fade(score, .8, 1.3)


def make_foley(kind, rng):
    durations = {'paper': .38, 'page': .5, 'tap': .13, 'box_set': .34, 'step_stop': .28,
                 'clock_tick': .10, 'cardboard': .46, 'slide': .66, 'catch': .32,
                 'ringtone': .62, 'keys': .62, 'door_latch': .29, 'footstep': .23}
    if kind not in durations:
        raise ValueError(f'Unsupported foley type: {kind}')
    duration = durations[kind]
    t = np.arange(round(duration * SR), dtype=np.float64) / SR
    noise = band_noise(rng, len(t), 45, 2)
    attack = np.minimum(1., t / .004)
    if kind in ('paper', 'page', 'cardboard', 'slide'):
        if kind == 'slide':
            env = np.sin(np.pi * t / duration) ** 1.5
            sound = .046 * noise * env + .007 * np.sin(2 * np.pi * (95 * t + 25 * t * t)) * env
        else:
            pulses = .52 + .48 * np.sin(2 * np.pi * (13 if kind == 'cardboard' else 19) * t) ** 2
            env = np.sin(np.pi * t / duration) ** .8
            sound = (.047 if kind == 'cardboard' else .035) * noise * pulses * env
    elif kind in ('box_set', 'catch', 'footstep', 'step_stop'):
        hz = {'box_set': 78, 'catch': 91, 'footstep': 112, 'step_stop': 97}[kind]
        sound = attack * (.075 * np.sin(2 * np.pi * hz * t) * np.exp(-t / .045)
                          + .042 * noise * np.exp(-t / .028))
    elif kind == 'ringtone':
        env=(.5+.5*np.cos(2*np.pi*5*t))**2*np.minimum(1,t/.02)*np.minimum(1,(duration-t)/.04)
        sound=.055*env*(np.sin(2*np.pi*880*t)+.4*np.sin(2*np.pi*1320*t))
    elif kind == 'keys':
        sound = np.zeros(len(t), dtype=np.float64)
        for delay, hz in [(0, 2400), (.038, 3200), (.085, 1840), (.13, 2860), (.21, 2260)]:
            local = np.maximum(0., t - delay)
            gate = (t >= delay).astype(np.float64)
            sound += .018 * np.sin(2 * np.pi * hz * local) * np.exp(-local / .06) * gate * np.minimum(1., local / .002)
    elif kind == 'clock_tick':
        sound = attack * (.018 * noise * np.exp(-t / .009) + .012 * np.sin(2 * np.pi * 1700 * t) * np.exp(-t / .012))
    elif kind == 'door_latch':
        sound = attack * (.07 * noise * np.exp(-t / .018) + .038 * np.sin(2 * np.pi * 170 * t) * np.exp(-t / .05))
        delay = round(.055 * SR)
        sound[delay:] += .4 * sound[:-delay].copy()
    else:
        sound = attack * (.03 * noise * np.exp(-t / .014) + .025 * np.sin(2 * np.pi * 440 * t) * np.exp(-t / .025))
    sound[-min(len(sound), 240):] *= np.linspace(1, 0, min(len(sound), 240))
    return sound.astype(np.float32)


def foley_track(rng, timeline):
    track = np.zeros((COUNT, 2), dtype=np.float32)
    report = []
    by_key = {shot['key']: shot for shot in timeline['shots']}
    for i, event in enumerate(timeline['events']):
        kind, at, gain = event['type'], int(event['frame']), float(event.get('gain', .4))
        if event['cue']=='ring' and kind=='keys': kind='ringtone'
        if not 0 <= at < FRAMES or not 0 <= gain <= 2:
            raise ValueError('Invalid foley placement or gain')
        pan = .18 * math.sin(i * 1.7)
        if kind == 'footsteps':
            shot = by_key[event['cue']]
            # The event marks the center of a short following/walking beat.
            offsets = [-12, 0, 12, 24]
            placements = [max(shot['startFrame'], min(shot['endFrame'] - 8, at + offset)) for offset in offsets]
            for step, frame in enumerate(dict.fromkeys(placements)):
                sound = make_foley('footstep', rng) * gain
                add(track, stereo(sound, pan + (-.08 if step % 2 else .08)), frame * (SR // FPS))
                report.append({**event, 'rendered_type': 'footstep', 'rendered_frame': frame, 'time': frame / FPS,
                               'samples': len(sound), 'synthesis': 'seeded noise and damped oscillators'})
        else:
            sound = make_foley(kind, rng) * gain
            add(track, stereo(sound, pan), at * (SR // FPS))
            report.append({**event, 'rendered_type': kind, 'rendered_frame': at, 'samples': len(sound),
                           'synthesis': 'seeded noise and damped oscillators'})
    return global_fade(track, .02, .12), report


def speech_duck(voice):
    blocks = np.pad(voice, (0, (-len(voice)) % 480)).reshape(-1, 480)
    levels = np.sqrt(np.mean(blocks ** 2, axis=1))
    active = np.clip((levels - .008) / .040, 0, 1)
    envelope = np.zeros_like(active)
    last = 0.
    for i, target in enumerate(active):
        coefficient = math.exp(-.01 / (.018 if target > last else .24))
        last = target + coefficient * (last - target)
        envelope[i] = last
    return np.interp(np.arange(COUNT), np.arange(len(envelope)) * 480 + 240, envelope).astype(np.float32)


def loudness(path):
    stderr = ff('-i', path, '-af', 'loudnorm=I=-14:TP=-2:LRA=7:print_format=json', '-f', 'null', '-', loglevel='info')
    start = stderr.rfind('{')
    if start < 0:
        raise RuntimeError('FFmpeg did not emit a loudness measurement')
    data = json.loads(stderr[start:stderr.rfind('}') + 1])
    # INPUT values describe the supplied file; OUTPUT is only a hypothetical normalization.
    return data


def main():
    global FRAMES, COUNT
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--voice-dir', type=Path, required=True)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--audio-path', default='ink360-minute/mix.wav')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    if (args.out / 'mix.wav').exists():
        raise FileExistsError('Use a new mix output directory to preserve previous revisions')
    timeline = json.loads((args.voice_dir / 'timeline.json').read_text())
    FRAMES = int(timeline['frames'])
    COUNT = FRAMES * (SR // FPS)
    voice_report = json.loads((args.voice_dir / 'voice_report.json').read_text())
    voice, rate = sf.read(args.voice_dir / 'voiceover.wav', dtype='float32')
    if rate != SR or voice.ndim != 1 or len(voice) != COUNT:
        raise ValueError('Expected exact measured timeline length of 48 kHz mono VO')
    if timeline['frames'] != FRAMES or timeline['fps'] != FPS or not voice_report['no_speech_truncated']:
        raise ValueError('Timeline/voice QA prerequisites were not met')
    if voice_report['engine'] != 'Supertonic 3' or voice_report['sdk'] != '1.3.1':
        raise ValueError('Unexpected TTS engine or SDK')
    if sha256(args.voice_dir / 'voiceover.wav') != voice_report['voiceover_sha256']:
        raise ValueError('VO content no longer matches its synthesis report')
    rng = np.random.default_rng(8121945)
    ambience = continuous_ambience(rng, timeline)
    music = original_music()
    foley, event_report = foley_track(rng, timeline)
    duck = speech_duck(voice)
    ambience *= (1 - .20 * duck)[:, None]
    music *= (1 - .58 * duck)[:, None]
    foley *= (1 - .24 * duck)[:, None]
    centered_voice = np.column_stack((voice, voice))
    premix = centered_voice + ambience + music + foley
    if not np.all(np.isfinite(premix)):
        raise ValueError('Invalid premix samples')
    stems = {'ambience.wav': ambience, 'music.wav': music, 'foley.wav': foley, 'premix.wav': premix}
    for filename, waveform in stems.items():
        sf.write(args.out / filename, waveform, SR, subtype='FLOAT')
    first = loudness(args.out / 'premix.wav')
    normalizer = ('loudnorm=I=-14:TP=-2:LRA=7:linear=true:print_format=json'
                  f':measured_I={first["input_i"]}:measured_TP={first["input_tp"]}'
                  f':measured_LRA={first["input_lra"]}:measured_thresh={first["input_thresh"]}'
                  f':offset={first["target_offset"]},aresample=48000,apad=whole_len={COUNT},atrim=end_sample={COUNT}')
    ff('-i', args.out / 'premix.wav', '-af', normalizer, '-ar', SR, '-ac', 2, '-c:a', 'pcm_s24le', args.out / 'mix.wav')
    final = loudness(args.out / 'mix.wav')
    samples, sample_rate = sf.read(args.out / 'mix.wav', dtype='float32')
    if len(samples) != COUNT or sample_rate != SR or samples.ndim != 2 or samples.shape[1] != 2:
        raise ValueError('Final mixed WAV is not exactly 60 seconds at 48 kHz stereo')
    if abs(float(final['input_i']) - (-14)) > .6 or float(final['input_tp']) > -1.9:
        raise ValueError(f'Final mix failed actual loudness/peak checks: {final}')
    ff('-xerror', '-i', args.out / 'mix.wav', '-f', 'null', '-')
    # Continuous ambience should have no empty interior 100 ms window.
    amb_rms = np.sqrt(np.mean(ambience[:len(ambience)//4800*4800].reshape(-1, 4800, 2) ** 2, axis=(1, 2)))
    if np.any(amb_rms[3:-7] < 1e-6):
        raise ValueError('An unintended silence exists in the continuous ambience')
    dump(args.out / 'events.json', event_report)
    dump(args.out / 'props.json', {'timeline': timeline, 'frames': FRAMES, 'audioPath': args.audio_path})
    dump(args.out / 'mix_report.json', {
        'sample_rate': SR, 'channels': 2, 'samples': COUNT, 'frames': FRAMES, 'duration': FRAMES / FPS,
        'voice_source': str(args.voice_dir / 'voiceover.wav'), 'voiceover_sha256': voice_report['voiceover_sha256'],
        'engine': voice_report['engine'], 'sdk': voice_report['sdk'], 'model_revision': voice_report['model_revision'],
        'music_provenance': 'Original procedural oscillator motif and chord bed; no imported recordings',
        'ambience_provenance': 'Original continuous seeded noise, oscillators and distant movement',
        'foley_provenance': 'Original event-specific seeded noise and damped oscillators',
        'seed': 8121945, 'continuous_ambience_minimum_interior_rms': float(amb_rms[3:-7].min()),
        'ducking_maximum': {'music_gain_reduction_fraction': .58, 'ambience': .20, 'foley': .24},
        'first_pass': first, 'actual_final_integrated_lufs': float(final['input_i']),
        'actual_final_true_peak_dbtp': float(final['input_tp']), 'actual_final_lra': float(final['input_lra']),
        'final_measurement': final, 'mix_sha256': sha256(args.out / 'mix.wav'),
        'decode_passed': True, 'encoded_mp4_measurement_required': True, 'listener_approved': False,
        'foley_event_count': len(event_report), 'sha256': {name: sha256(args.out / name) for name in stems}
    })
    print('MIX_COMPLETE', str(FRAMES/FPS)+' seconds', final['input_i'], 'LUFS', final['input_tp'], 'dBTP', flush=True)


if __name__ == '__main__':
    main()
