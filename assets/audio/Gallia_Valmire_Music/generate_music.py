from pathlib import Path
import json
import math
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 44100
BPM = 120
BEAT = 60.0 / BPM
BAR = 4.0 * BEAT
LOOP_DURATION = 32.0
LOOP_SAMPLES = int(SR * LOOP_DURATION)
XFADE_SECONDS = 1.0
XFADE_SAMPLES = int(SR * XFADE_SECONDS)
SEED = 24051996
OUT = Path(__file__).resolve().parent / "pack"
OUT.mkdir(parents=True, exist_ok=True)

# Original modal material: D minor with E-flat and C-sharp colour notes.
PROGRESSION = [
    ("Dm", [38, 45, 50, 53]),
    ("Eb", [39, 46, 51, 55]),
    ("Dm", [38, 45, 50, 53]),
    ("C", [36, 43, 48, 52]),
    ("Bb", [34, 41, 46, 50]),
    ("Gm", [31, 38, 43, 46]),
    ("Eb", [39, 46, 51, 55]),
    ("A", [33, 40, 45, 49]),
]
MOTIF = [62, 63, 65, 61]  # D4, Eb4, F4, C#4


def hz(midi_note):
    return 440.0 * (2.0 ** ((midi_note - 69) / 12.0))


def time_array(duration):
    return np.arange(max(1, int(duration * SR)), dtype=np.float64) / SR


def smooth_envelope(t, attack, release):
    duration = t[-1] + 1.0 / SR
    a = np.clip(t / max(attack, 1e-4), 0.0, 1.0)
    r = np.clip((duration - t) / max(release, 1e-4), 0.0, 1.0)
    a = a * a * (3.0 - 2.0 * a)
    r = r * r * (3.0 - 2.0 * r)
    return np.minimum(a, r)


def pad_note(freq, duration, brightness=1.0):
    t = time_array(duration)
    vibrato = 1.0 + 0.0018 * np.sin(2.0 * np.pi * 0.23 * t)
    phase = 2.0 * np.pi * freq * t * vibrato
    x = (
        np.sin(phase)
        + 0.32 * brightness * np.sin(2.0 * phase + 0.2)
        + 0.13 * brightness * np.sin(3.0 * phase + 0.5)
        + 0.06 * brightness * np.sin(4.0 * phase + 1.1)
    )
    x *= 0.92 + 0.08 * np.sin(2.0 * np.pi * 0.17 * t + 0.4)
    return x * smooth_envelope(t, min(0.65, duration * 0.3), min(0.9, duration * 0.35))


def drone_note(freq, duration):
    t = time_array(duration)
    phase = 2.0 * np.pi * freq * t
    x = np.sin(phase) + 0.24 * np.sin(2.0 * phase) + 0.08 * np.sin(3.0 * phase)
    x *= 0.82 + 0.18 * np.sin(2.0 * np.pi * 0.07 * t)
    return x * smooth_envelope(t, 1.2, 1.2)


def bell_note(freq, duration=3.2):
    t = time_array(duration)
    partials = [1.0, 2.01, 2.74, 4.12, 5.43]
    amps = [1.0, 0.42, 0.24, 0.12, 0.06]
    decays = [1.5, 1.0, 0.72, 0.46, 0.30]
    x = np.zeros_like(t)
    for ratio, amp, decay in zip(partials, amps, decays):
        x += amp * np.sin(2.0 * np.pi * freq * ratio * t) * np.exp(-t / decay)
    x *= 1.0 - np.exp(-t / 0.004)
    return x


def pluck_note(freq, duration=0.42, hard=False):
    t = time_array(duration)
    x = np.zeros_like(t)
    harmonics = 10 if hard else 7
    for h in range(1, harmonics + 1):
        amp = 1.0 / (h ** (1.15 if hard else 1.45))
        decay = 5.0 + h * (1.1 if hard else 0.75)
        x += amp * np.sin(2.0 * np.pi * freq * h * t + 0.03 * h) * np.exp(-t * decay)
    x *= 1.0 - np.exp(-t / 0.0025)
    return x


def brass_note(freq, duration):
    t = time_array(duration)
    phase = 2.0 * np.pi * freq * t * (1.0 + 0.002 * np.sin(2.0 * np.pi * 5.2 * t))
    x = np.zeros_like(t)
    for h in range(1, 11):
        x += np.sin(h * phase + 0.04 * h) / h
    sos = signal.butter(3, 1450, btype="lowpass", fs=SR, output="sos")
    x = signal.sosfilt(sos, x)
    x = np.tanh(1.7 * x)
    return x * smooth_envelope(t, 0.09, min(0.28, duration * 0.35))


def low_drum(rng):
    t = time_array(0.48)
    tau = 0.035
    phase = 2.0 * np.pi * (45.0 * t + (125.0 - 45.0) * tau * (1.0 - np.exp(-t / tau)))
    body = np.sin(phase) * np.exp(-t / 0.17)
    click = rng.normal(0.0, 1.0, len(t)) * np.exp(-t / 0.009) * 0.18
    return body + click


def metal_hit(rng, duration=0.42):
    t = time_array(duration)
    x = np.zeros_like(t)
    for i, freq in enumerate([527.0, 783.0, 1139.0, 1673.0]):
        x += (0.55 / (i + 1)) * np.sin(2.0 * np.pi * freq * t) * np.exp(-t / (0.16 - i * 0.025))
    noise = rng.normal(0.0, 1.0, len(t))
    sos = signal.butter(2, [1800, 9000], btype="bandpass", fs=SR, output="sos")
    noise = signal.sosfilt(sos, noise) * np.exp(-t / 0.045) * 0.22
    return (x + noise) * (1.0 - np.exp(-t / 0.002))


def snare_hit(rng):
    t = time_array(0.28)
    noise = rng.normal(0.0, 1.0, len(t))
    sos = signal.butter(2, [700, 7200], btype="bandpass", fs=SR, output="sos")
    noise = signal.sosfilt(sos, noise)
    body = np.sin(2.0 * np.pi * 178.0 * t) * 0.35
    return (noise * 0.55 + body) * np.exp(-t / 0.075) * (1.0 - np.exp(-t / 0.002))


def add(mix, sound, start_seconds, gain=1.0, pan=0.0):
    start = int(round(start_seconds * SR))
    if start >= len(mix) or start + len(sound) <= 0:
        return
    source_start = max(0, -start)
    dest_start = max(0, start)
    count = min(len(sound) - source_start, len(mix) - dest_start)
    if count <= 0:
        return
    left = math.sqrt((1.0 - pan) * 0.5)
    right = math.sqrt((1.0 + pan) * 0.5)
    chunk = sound[source_start:source_start + count] * gain
    mix[dest_start:dest_start + count, 0] += chunk * left
    mix[dest_start:dest_start + count, 1] += chunk * right


def chord_at(bar_index):
    return PROGRESSION[bar_index % len(PROGRESSION)]


def add_harmony(mix, total_duration, style):
    add(mix, drone_note(hz(38), total_duration), 0.0, 0.042 if style != "exploration" else 0.055, -0.08)
    add(mix, drone_note(hz(33), total_duration), 0.0, 0.025, 0.08)
    bar_count = int(math.ceil(total_duration / BAR))
    for bar in range(bar_count):
        name, notes = chord_at(bar)
        start = bar * BAR
        for index, note in enumerate(notes):
            if style == "boss" and index < 2:
                sound = brass_note(hz(note), BAR + 0.25)
                gain = 0.024
            else:
                sound = pad_note(hz(note), BAR + 0.35, 0.75 if style == "exploration" else 1.0)
                gain = 0.022 if style == "exploration" else 0.015
            add(mix, sound, start, gain, -0.45 + index * 0.30)


def add_motif(mix, total_duration, style):
    if style == "exploration":
        events = [(0, 0), (3, 1), (6, 2), (8, 0), (11, 3), (14, 2)]
        gain = 0.12
    elif style == "combat":
        events = [(0, 0), (4, 1), (8, 2), (12, 3)]
        gain = 0.065
    else:
        events = [(0, 0), (2, 1), (4, 2), (6, 3), (8, 0), (10, 1), (12, 2), (14, 3)]
        gain = 0.055
    for bar, note_index in events:
        start = bar * BAR
        if start < total_duration:
            add(mix, bell_note(hz(MOTIF[note_index])), start, gain, -0.25 if note_index % 2 == 0 else 0.25)


def add_rhythm(mix, total_duration, style):
    rng = np.random.default_rng(SEED + (10 if style == "combat" else 20))
    bar_count = int(math.ceil(total_duration / BAR))
    for bar in range(bar_count):
        start = bar * BAR
        _, notes = chord_at(bar)
        root = notes[0]
        fifth = notes[1]
        if style == "combat":
            pattern = [root, root, fifth, root, root + 12, fifth, root, fifth]
            for step, note in enumerate(pattern):
                add(mix, pluck_note(hz(note), 0.34), start + step * BEAT * 0.5, 0.050, -0.18 if step % 2 else 0.18)
            for beat in [0.0, 2.0]:
                add(mix, low_drum(rng), start + beat * BEAT, 0.20, 0.0)
            for beat in [1.0, 3.0]:
                add(mix, snare_hit(rng), start + beat * BEAT, 0.10, 0.12)
            add(mix, metal_hit(rng), start + 3.5 * BEAT, 0.055, -0.35 if bar % 2 else 0.35)
        else:
            pattern = [root, root + 12, fifth, root, root + 1, root + 12, fifth, root]
            for step in range(16):
                note = pattern[step % len(pattern)]
                add(mix, pluck_note(hz(note), 0.20, True), start + step * BEAT * 0.25, 0.032, -0.22 if step % 2 else 0.22)
            for beat in [0.0, 1.0, 2.0, 3.0]:
                add(mix, low_drum(rng), start + beat * BEAT, 0.16, 0.0)
            add(mix, low_drum(rng), start + 2.75 * BEAT, 0.11, 0.0)
            for beat in [0.5, 1.5, 2.5, 3.5]:
                add(mix, snare_hit(rng), start + beat * BEAT, 0.085, 0.15)
            add(mix, metal_hit(rng), start, 0.075, -0.4)
            add(mix, metal_hit(rng), start + 3.5 * BEAT, 0.055, 0.4)


def master(audio, target_rms):
    sos_hp = signal.butter(2, 28, btype="highpass", fs=SR, output="sos")
    sos_lp = signal.butter(2, 12500, btype="lowpass", fs=SR, output="sos")
    audio = signal.sosfilt(sos_hp, audio, axis=0)
    audio = signal.sosfilt(sos_lp, audio, axis=0)
    audio = np.tanh(audio * 1.35)
    rms = float(np.sqrt(np.mean(audio ** 2)))
    if rms > 1e-9:
        audio *= target_rms / rms
    peak = float(np.max(np.abs(audio)))
    if peak > 0.94:
        audio *= 0.94 / peak
    return audio


def fold_loop(audio):
    result = audio[:LOOP_SAMPLES].copy()
    phase = np.linspace(0.0, np.pi * 0.5, XFADE_SAMPLES, endpoint=False)
    fade_in = np.sin(phase)[:, None]
    fade_out = np.cos(phase)[:, None]
    result[:XFADE_SAMPLES] = (
        audio[:XFADE_SAMPLES] * fade_in
        + audio[LOOP_SAMPLES:LOOP_SAMPLES + XFADE_SAMPLES] * fade_out
    )
    return result


def write_wav(name, audio):
    peak = float(np.max(np.abs(audio)))
    if peak > 0.980:
        audio = audio * (0.980 / peak)
    pcm = np.clip(audio, -1.0, 1.0)
    pcm = (pcm * 32767.0).astype(np.int16)
    path = OUT / name
    wavfile.write(path, SR, pcm)
    return path, pcm


def make_loop(style, target_rms):
    total_duration = LOOP_DURATION + XFADE_SECONDS
    mix = np.zeros((int(total_duration * SR), 2), dtype=np.float64)
    add_harmony(mix, total_duration, style)
    add_motif(mix, total_duration, style)
    if style in ("combat", "boss"):
        add_rhythm(mix, total_duration, style)
    mix = master(mix, target_rms)
    mix = fold_loop(mix)
    return write_wav(f"GAL_M01_Valmire_{style.capitalize()}.wav", mix)


def make_prologue():
    duration = 16.0
    total = duration + 1.5
    mix = np.zeros((int(total * SR), 2), dtype=np.float64)
    add_harmony(mix, total, "exploration")
    for start, note_index in [(0.0, 0), (4.0, 1), (8.0, 2), (12.0, 3)]:
        add(mix, bell_note(hz(MOTIF[note_index]), 3.8), start, 0.11, -0.2 + note_index * 0.12)
    mix = master(mix, 0.065)
    t = np.arange(len(mix)) / SR
    fade = np.minimum(np.clip(t / 1.0, 0, 1), np.clip((duration - t) / 2.0, 0, 1))
    mix *= fade[:, None]
    mix = mix[:int(duration * SR)]
    return write_wav("GAL_Prologue_Sous_Titres.wav", mix)


def make_rite():
    duration = 8.0
    mix = np.zeros((int(duration * SR), 2), dtype=np.float64)
    add(mix, drone_note(hz(38), duration), 0.0, 0.065, 0.0)
    for start, notes in [(0.0, [50, 53, 57]), (2.7, [51, 55, 58]), (5.2, [49, 52, 56])]:
        for i, note in enumerate(notes):
            add(mix, pad_note(hz(note), 2.8, 1.1), start, 0.035, -0.3 + i * 0.3)
    for start, note in [(0.2, 62), (1.8, 63), (3.4, 65), (5.0, 69), (6.4, 73)]:
        add(mix, bell_note(hz(note), 2.4), start, 0.10, -0.3 + (start / 8.0) * 0.6)
    rng = np.random.default_rng(SEED + 30)
    add(mix, low_drum(rng), 6.4, 0.18, 0.0)
    mix = master(mix, 0.09)
    t = np.arange(len(mix)) / SR
    fade = np.minimum(np.clip(t / 0.25, 0, 1), np.clip((duration - t) / 1.4, 0, 1))
    mix *= fade[:, None]
    return write_wav("GAL_M01_Valmire_Rite.wav", mix)


def verify_file(path, pcm, expected_duration, looped):
    data = pcm.astype(np.float64) / 32767.0
    duration = len(data) / SR
    peak = float(np.max(np.abs(data)))
    rms = float(np.sqrt(np.mean(data ** 2)))
    result = {
        "file": path.name,
        "sample_rate": SR,
        "channels": int(data.shape[1]),
        "duration_seconds": round(duration, 3),
        "expected_duration_seconds": expected_duration,
        "peak": round(peak, 5),
        "rms": round(rms, 5),
        "finite": bool(np.isfinite(data).all()),
        "non_silent": bool(rms > 0.005),
        "no_clipping": bool(peak < 0.985),
    }
    assert abs(duration - expected_duration) < 0.002, result
    assert result["finite"] and result["non_silent"] and result["no_clipping"], result
    assert data.shape[1] == 2, result
    if looped:
        boundary = np.abs(data[0] - data[-1])
        differences = np.abs(np.diff(data, axis=0))
        reference = float(np.percentile(differences, 99.9)) + 1e-9
        result["loop_boundary_jump"] = [round(float(v), 6) for v in boundary]
        result["loop_boundary_to_p99_9_ratio"] = [round(float(v / reference), 4) for v in boundary]
        result["loop_seam_check"] = bool(np.all(boundary <= reference * 2.0))
        assert result["loop_seam_check"], result
    return result


def main():
    jobs = [
        make_loop("exploration", 0.070),
        make_loop("combat", 0.105),
        make_loop("boss", 0.125),
        make_prologue(),
        make_rite(),
    ]
    expected = {
        "GAL_M01_Valmire_Exploration.wav": (32.0, True),
        "GAL_M01_Valmire_Combat.wav": (32.0, True),
        "GAL_M01_Valmire_Boss.wav": (32.0, True),
        "GAL_Prologue_Sous_Titres.wav": (16.0, False),
        "GAL_M01_Valmire_Rite.wav": (8.0, False),
    }
    reports = []
    for path, pcm in jobs:
        duration, looped = expected[path.name]
        reports.append(verify_file(path, pcm, duration, looped))
    composition = {
        "title": "LeFléauDuSangNoir - Valmire - version de travail",
        "original_synthesis": True,
        "samples_used": False,
        "voices_used": False,
        "seed": SEED,
        "sample_rate": SR,
        "channels": 2,
        "format": "PCM WAV 16-bit",
        "bpm": BPM,
        "meter": "4/4",
        "key_colour": "D minor with E-flat and C-sharp",
        "progression": [name for name, _ in PROGRESSION],
        "motif_midi": MOTIF,
        "loop_seconds": LOOP_DURATION,
        "loop_crossfade_seconds": XFADE_SECONDS,
        "states": ["exploration", "combat", "boss"],
    }
    (OUT / "composition.json").write_text(json.dumps(composition, ensure_ascii=False, indent=2), encoding="utf-8")
    (OUT / "verification.json").write_text(json.dumps(reports, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(reports, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
