#!/usr/bin/env python3
"""Génère le sound design original de Valmire, sans parole ni échantillon externe.

Les WAV natifs sont produits dans --output-dir. Les fichiers .wav.base64
destinés au connecteur GitHub texte sont produits dans --base64-dir.
Les trois cris de villageois sont des synthèses non verbales originales ;
aucune voix enregistrée et aucune donnée aléatoire non seedée ne sont utilisées.
"""

import argparse
import base64
import hashlib
import io
import json
import math
from pathlib import Path
import textwrap

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 44100
CHANNELS = 1
BITS_PER_SAMPLE = 16
SEED = 24122026
SCHEMA = "gallia-valmire-sfx-v1"
REVISION = "2026-12-28-SOUND-DESIGN-2"


def time_array(duration):
    return np.arange(max(1, int(round(duration * SR))), dtype=np.float64) / SR


def filtered(noise, kind, frequencies, order=2):
    sos = signal.butter(order, frequencies, btype=kind, fs=SR, output="sos")
    return signal.sosfilt(sos, noise)


def envelope(t, attack, release, sustain=1.0):
    duration = len(t) / SR
    a = np.clip(t / max(attack, 1e-5), 0.0, 1.0)
    r = np.clip((duration - t) / max(release, 1e-5), 0.0, 1.0)
    a = a * a * (3.0 - 2.0 * a)
    r = r * r * (3.0 - 2.0 * r)
    return np.minimum(a, r) * sustain


def sweep(t, start_hz, end_hz, tau=None):
    if tau is None:
        phase = 2.0 * np.pi * (start_hz * t + (end_hz - start_hz) * t * t / (2.0 * max(t[-1] + 1.0 / SR, 1e-5)))
    else:
        phase = 2.0 * np.pi * (end_hz * t + (start_hz - end_hz) * tau * (1.0 - np.exp(-t / tau)))
    return np.sin(phase)


def finish(audio, peak=0.75, rms=None, highpass=24.0):
    audio = np.asarray(audio, dtype=np.float64)
    audio = np.nan_to_num(audio, nan=0.0, posinf=0.0, neginf=0.0)
    if highpass:
        audio = filtered(audio, "highpass", highpass)
    if rms is not None:
        current_rms = float(np.sqrt(np.mean(audio * audio)))
        if current_rms > 1e-10:
            audio *= rms / current_rms
    current_peak = float(np.max(np.abs(audio))) if len(audio) else 0.0
    if current_peak > peak:
        audio *= peak / current_peak
    return np.clip(audio, -0.95, 0.95)


def loopify(audio, duration, crossfade):
    loop_samples = int(round(duration * SR))
    cross_samples = int(round(crossfade * SR))
    result = audio[:loop_samples].copy()
    phase = np.linspace(0.0, np.pi * 0.5, cross_samples, endpoint=False)
    fade_in = np.sin(phase)
    fade_out = np.cos(phase)
    result[:cross_samples] = audio[:cross_samples] * fade_in + audio[loop_samples:loop_samples + cross_samples] * fade_out
    return result


def footstep(surface, variant, rng, duration):
    t = time_array(duration)
    noise = rng.normal(0.0, 1.0, len(t))
    if surface == "grass":
        body = filtered(noise, "bandpass", [850 + variant * 170, 6200])
        audio = body * envelope(t, 0.012, duration * 0.72) * 0.55
        audio += filtered(noise, "highpass", 4200) * np.exp(-t / 0.035) * 0.12
        return finish(audio, peak=0.52, rms=0.12)
    if surface == "mud":
        body = filtered(noise, "lowpass", 780 + variant * 130)
        squelch = sweep(t, 145 - variant * 18, 62, tau=0.055) * np.exp(-t / 0.085) * 0.34
        audio = body * envelope(t, 0.018, duration * 0.65) * 0.72 + squelch
        return finish(audio, peak=0.64, rms=0.15)
    if surface == "stone":
        body = filtered(noise, "bandpass", [650, 5200 + variant * 500])
        click = np.sin(2.0 * np.pi * (1450 + variant * 230) * t) * np.exp(-t / 0.018) * 0.24
        thud = sweep(t, 118, 68, tau=0.025) * np.exp(-t / 0.055) * 0.42
        audio = body * np.exp(-t / 0.045) * 0.55 + click + thud
        return finish(audio, peak=0.72, rms=0.17)
    if surface == "wood":
        body = filtered(noise, "bandpass", [280, 2900 + variant * 300])
        resonance = (
            np.sin(2.0 * np.pi * (176 + variant * 19) * t) * 0.30
            + np.sin(2.0 * np.pi * (317 + variant * 27) * t + 0.4) * 0.17
        ) * np.exp(-t / 0.065)
        audio = body * np.exp(-t / 0.052) * 0.48 + resonance
        return finish(audio, peak=0.68, rms=0.15)
    body = filtered(noise, "lowpass", 1550 + variant * 220)
    grit = filtered(noise, "highpass", 2800) * np.exp(-t / 0.055) * 0.13
    audio = body * envelope(t, 0.015, duration * 0.75) * 0.50 + grit
    return finish(audio, peak=0.48, rms=0.11)


def wind_loop(rng, duration):
    crossfade = 0.55
    t = time_array(duration + crossfade)
    noise = rng.normal(0.0, 1.0, len(t))
    low = filtered(noise, "lowpass", 420)
    mid = filtered(noise, "bandpass", [180, 1650])
    modulation = 0.60 + 0.20 * np.sin(2.0 * np.pi * 0.25 * t) + 0.12 * np.sin(2.0 * np.pi * 0.41 * t + 1.2)
    whistle = np.sin(2.0 * np.pi * (320 * t + 7.0 * np.sin(2.0 * np.pi * 0.17 * t))) * 0.025
    audio = (low * 0.75 + mid * 0.32) * modulation + whistle * modulation
    audio = loopify(audio, duration, crossfade)
    return finish(audio, peak=0.58, rms=0.13, highpass=None)


def fire_loop(rng, duration):
    crossfade = 0.40
    t = time_array(duration + crossfade)
    noise = rng.normal(0.0, 1.0, len(t))
    body = filtered(noise, "lowpass", 1050) * 0.58
    hiss = filtered(noise, "bandpass", [900, 4800]) * 0.16
    flutter = 0.78 + 0.13 * np.sin(2.0 * np.pi * 2.1 * t) + 0.09 * np.sin(2.0 * np.pi * 3.7 * t + 0.6)
    audio = (body + hiss) * flutter
    for center in np.arange(0.11, duration + crossfade, 0.17):
        start = int((center + rng.uniform(-0.035, 0.035)) * SR)
        length = int(0.018 * SR)
        if start >= 0 and start + length < len(audio):
            audio[start:start + length] += rng.normal(0.0, 1.0, length) * np.exp(-np.arange(length) / (0.003 * SR)) * rng.uniform(0.15, 0.38)
    audio = loopify(audio, duration, crossfade)
    return finish(audio, peak=0.72, rms=0.14, highpass=45.0)


def fire_crackle(rng, duration):
    t = time_array(duration)
    audio = np.zeros_like(t)
    for center, strength in ((0.025, 0.65), (0.091, 0.40), (0.174, 0.55)):
        start = int(center * SR)
        length = min(int(0.045 * SR), len(t) - start)
        local_t = np.arange(length) / SR
        burst = rng.normal(0.0, 1.0, length)
        burst = filtered(burst, "highpass", 1350)
        audio[start:start + length] += burst * np.exp(-local_t / 0.009) * strength
    return finish(audio, peak=0.68, rms=0.12, highpass=500.0)


def sword_whoosh(rng, duration):
    t = time_array(duration)
    noise = rng.normal(0.0, 1.0, len(t))
    air = filtered(noise, "bandpass", [480, 6200])
    env = np.sin(np.pi * np.clip(t / duration, 0.0, 1.0)) ** 1.7
    tone = sweep(t, 1050, 180, tau=0.11) * 0.10
    return finish(air * env * 0.72 + tone * env, peak=0.70, rms=0.16, highpass=90.0)


def sword_impact(rng, duration):
    t = time_array(duration)
    audio = np.zeros_like(t)
    for index, frequency in enumerate((613.0, 937.0, 1451.0, 2213.0)):
        audio += np.sin(2.0 * np.pi * frequency * t + index * 0.23) * np.exp(-t / (0.11 - index * 0.018)) * (0.30 / (index + 1))
    noise = filtered(rng.normal(0.0, 1.0, len(t)), "bandpass", [900, 7200])
    audio += noise * np.exp(-t / 0.025) * 0.42
    audio += sweep(t, 105, 42, tau=0.035) * np.exp(-t / 0.085) * 0.48
    return finish(audio, peak=0.86, rms=0.20, highpass=35.0)


def rodeur_tone(rng, duration, start_hz, end_hz, attack, telegraph=False):
    t = time_array(duration)
    phase = 2.0 * np.pi * (end_hz * t + (start_hz - end_hz) * 0.09 * (1.0 - np.exp(-t / 0.09)))
    growl = np.zeros_like(t)
    for harmonic in range(1, 7):
        growl += np.sin(harmonic * phase + harmonic * 0.17) / (harmonic ** 1.25)
    tremolo = 0.72 + 0.28 * np.sin(2.0 * np.pi * (13.0 if telegraph else 17.0) * t)
    noise = filtered(rng.normal(0.0, 1.0, len(t)), "bandpass", [170, 1450 if not telegraph else 2100])
    env = envelope(t, attack, duration * 0.42)
    audio = (growl * 0.42 + noise * 0.30) * tremolo * env
    return finish(audio, peak=0.74 if telegraph else 0.78, rms=0.16, highpass=45.0)


def rodeur_attack(rng, duration):
    t = time_array(duration)
    noise = filtered(rng.normal(0.0, 1.0, len(t)), "bandpass", [260, 2600])
    snarl = noise * np.exp(-t / 0.075) * 0.65
    body = sweep(t, 128, 43, tau=0.045) * np.exp(-t / 0.10) * 0.52
    return finish(snarl + body, peak=0.82, rms=0.19, highpass=55.0)


def rodeur_breath(rng, duration):
    t = time_array(duration)
    noise = filtered(rng.normal(0.0, 1.0, len(t)), "bandpass", [220, 1900])
    inhale = np.exp(-((t - 0.30) / 0.18) ** 2) * 0.55
    exhale = np.exp(-((t - 0.91) / 0.25) ** 2) * 0.80
    rasp = 0.78 + 0.22 * np.sin(2.0 * np.pi * 21.0 * t)
    return finish(noise * (inhale + exhale) * rasp, peak=0.56, rms=0.10, highpass=70.0)


def villager_cry(rng, duration, variant):
    """Cri original non verbal : contour de hauteur et souffle, sans phonème."""
    t = time_array(duration)
    base = 215.0 + variant * 31.0
    rise = np.clip(t / (duration * 0.28), 0.0, 1.0)
    fall = np.clip((t - duration * 0.30) / (duration * 0.70), 0.0, 1.0)
    frequency = base * (1.0 + 0.42 * rise - 0.30 * fall)
    phase = 2.0 * np.pi * np.cumsum(frequency) / SR
    glottal = np.zeros_like(t)
    for harmonic in range(1, 6):
        glottal += np.sin(harmonic * phase + variant * 0.19 + harmonic * 0.11) / (harmonic ** 1.45)
    breath = filtered(rng.normal(0.0, 1.0, len(t)), "bandpass", [850 + variant * 120, 4300])
    tremolo = 0.82 + 0.18 * np.sin(2.0 * np.pi * (6.0 + variant) * t)
    env = envelope(t, 0.035 + variant * 0.006, duration * 0.52)
    audio = (glottal * 0.30 + breath * 0.14) * tremolo * env
    return finish(audio, peak=0.62, rms=0.12, highpass=75.0)


def asset_metadata():
    assets = []
    base_durations = {"grass": 0.19, "mud": 0.23, "stone": 0.17, "wood": 0.22, "ash": 0.24}
    for surface in ("grass", "mud", "stone", "wood", "ash"):
        for variant in (0, 1):
            key = f"step-{surface}-{variant}"
            assets.append({
                "key": key,
                "nativeFile": key + ".wav",
                "category": "footstep",
                "surface": surface,
                "variant": variant,
                "durationSeconds": base_durations[surface] + variant * 0.018,
                "loop": False,
                "trigger": "un pas de 1,45 m, variante alternée",
                "maxDistance": 0,
            })
    assets.extend([
        {"key": "wind-outdoor", "nativeFile": "wind-outdoor.wav", "category": "ambience", "durationSeconds": 4.0, "loop": True, "trigger": "boucle seulement en extérieur", "maxDistance": 0},
        {"key": "fire-loop", "nativeFile": "fire-loop.wav", "category": "ambience", "durationSeconds": 3.0, "loop": True, "trigger": "boucle attenuée par distance au feu le plus proche", "maxDistance": 9},
        {"key": "fire-crackle", "nativeFile": "fire-crackle.wav", "category": "fire", "durationSeconds": 0.28, "loop": False, "trigger": "crépitement aléatoire sous 6 m", "maxDistance": 6},
        {"key": "sword-whoosh", "nativeFile": "sword-whoosh.wav", "category": "sword", "durationSeconds": 0.34, "loop": False, "trigger": "chaque coup d'épée demandé et accepté par le cooldown", "maxDistance": 0},
        {"key": "sword-impact", "nativeFile": "sword-impact.wav", "category": "sword", "durationSeconds": 0.30, "loop": False, "trigger": "uniquement après un coup confirmé", "maxDistance": 12},
        {"key": "rodeur-alert", "nativeFile": "rodeur-alert.wav", "category": "rodeur", "durationSeconds": 0.65, "loop": False, "trigger": "passage idle à chase", "maxDistance": 14},
        {"key": "rodeur-telegraph", "nativeFile": "rodeur-telegraph.wav", "category": "rodeur", "durationSeconds": 0.80, "loop": False, "trigger": "début du télégraphe d'attaque", "maxDistance": 14},
        {"key": "rodeur-attack", "nativeFile": "rodeur-attack.wav", "category": "rodeur", "durationSeconds": 0.30, "loop": False, "trigger": "attaque du Rôdeur, touche ou non", "maxDistance": 14},
        {"key": "rodeur-breath", "nativeFile": "rodeur-breath.wav", "category": "rodeur", "durationSeconds": 1.35, "loop": False, "trigger": "respiration non vocale avec cooldown sous 7 m", "maxDistance": 7},
    ])
    assets.extend([
        {"key": f"villager-cry-{variant}", "nativeFile": f"villager-cry-{variant}.wav", "category": "villager", "variant": variant, "durationSeconds": duration, "loop": False, "trigger": "entrée dans le village et fuite, cri synthétisé non verbal sans parole", "maxDistance": 18}
        for variant, duration in enumerate((0.72, 0.82, 0.92))
    ])
    return assets


def synthesize(meta, index):
    rng = np.random.default_rng(SEED + index * 101)
    key = meta["key"]
    duration = meta["durationSeconds"]
    if meta["category"] == "footstep":
        return footstep(meta["surface"], meta["variant"], rng, duration)
    if key == "wind-outdoor":
        return wind_loop(rng, duration)
    if key == "fire-loop":
        return fire_loop(rng, duration)
    if key == "fire-crackle":
        return fire_crackle(rng, duration)
    if key == "sword-whoosh":
        return sword_whoosh(rng, duration)
    if key == "sword-impact":
        return sword_impact(rng, duration)
    if key == "rodeur-alert":
        return rodeur_tone(rng, duration, 74.0, 43.0, 0.035)
    if key == "rodeur-telegraph":
        return rodeur_tone(rng, duration, 55.0, 96.0, 0.060, telegraph=True)
    if key == "rodeur-attack":
        return rodeur_attack(rng, duration)
    if key == "rodeur-breath":
        return rodeur_breath(rng, duration)
    if meta["category"] == "villager":
        return villager_cry(rng, duration, meta["variant"])
    raise ValueError(key)


def pcm_bytes(audio):
    pcm = np.round(np.clip(audio, -1.0, 1.0) * 32767.0).astype("<i2")
    buffer = io.BytesIO()
    wavfile.write(buffer, SR, pcm)
    return buffer.getvalue(), pcm


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def verify_asset(meta, wav_bytes, encoded):
    decoded = base64.b64decode("".join(encoded.split()), validate=True)
    sample_rate, pcm = wavfile.read(io.BytesIO(decoded))
    audio = pcm.astype(np.float64) / 32768.0
    duration = len(pcm) / SR
    peak = float(np.max(np.abs(audio)))
    rms = float(np.sqrt(np.mean(audio * audio)))
    boundary = float(abs(audio[0] - audio[-1])) if meta["loop"] else None
    p999 = float(np.percentile(np.abs(np.diff(audio)), 99.9)) if meta["loop"] else None
    ratio = boundary / max(p999, 1e-12) if meta["loop"] else None
    checks = {
        "sampleRate": sample_rate == SR,
        "channels": pcm.ndim == 1,
        "pcm16": pcm.dtype == np.int16,
        "finite": bool(np.all(np.isfinite(audio))),
        "nonSilent": rms > 0.005 and peak > 0.05,
        "noClipping": peak <= 0.95,
        "base64RoundTrip": decoded == wav_bytes,
        "duration": len(pcm) == int(round(meta["durationSeconds"] * SR)) and abs(duration - meta["durationSeconds"]) <= 0.5 / SR,
        "loopSeam": (ratio <= 0.35) if meta["loop"] else True,
    }
    return {
        "key": meta["key"],
        "nativeFile": meta["nativeFile"],
        "base64File": meta["nativeFile"] + ".base64",
        "bytes": len(wav_bytes),
        "sha256": sha256(wav_bytes),
        "base64Sha256": sha256(encoded.encode("ascii")),
        "sampleRate": int(sample_rate),
        "channels": 1 if pcm.ndim == 1 else int(pcm.shape[1]),
        "bitsPerSample": 16,
        "durationSeconds": duration,
        "expectedDurationSeconds": meta["durationSeconds"],
        "peak": round(peak, 6),
        "rms": round(rms, 6),
        "loopBoundaryJump": round(boundary, 6) if boundary is not None else None,
        "loopBoundaryToP99_9Ratio": round(ratio, 6) if ratio is not None else None,
        "checks": checks,
        "passed": all(checks.values()),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output-dir", type=Path, default=Path(__file__).resolve().parent / "native")
    parser.add_argument("--base64-dir", type=Path, default=Path(__file__).resolve().parent)
    args = parser.parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    args.base64_dir.mkdir(parents=True, exist_ok=True)

    manifest_assets = []
    verification_assets = []
    for index, meta in enumerate(asset_metadata()):
        audio = synthesize(meta, index)
        wav_bytes, _ = pcm_bytes(audio)
        encoded = "\n".join(textwrap.wrap(base64.b64encode(wav_bytes).decode("ascii"), 76)) + "\n"
        native_path = args.output_dir / meta["nativeFile"]
        base64_path = args.base64_dir / (meta["nativeFile"] + ".base64")
        native_path.write_bytes(wav_bytes)
        base64_path.write_text(encoded, encoding="ascii", newline="\n")
        verification = verify_asset(meta, wav_bytes, encoded)
        verification_assets.append(verification)
        manifest_assets.append({
            **meta,
            "file": meta["nativeFile"] + ".base64",
            "bytes": len(wav_bytes),
            "sha256": verification["sha256"],
            "base64Sha256": verification["base64Sha256"],
            "sampleRate": SR,
            "channels": CHANNELS,
            "bitsPerSample": BITS_PER_SAMPLE,
            "durationSeconds": verification["durationSeconds"],
            "family": "audio",
            "palette": None,
            "resolution": f"{SR} Hz, mono, PCM {BITS_PER_SAMPLE} bits",
            "source": "assets/audio/Gallia_Valmire_SFX/generate_sfx.py",
            "status": "VERSION DE TRAVAIL ORIGINAL, CONTROLES LOGICIELS PASS, ECOUTE ET MIX EN ATTENTE",
        })

    manifest = {
        "schema": SCHEMA,
        "revision": REVISION,
        "sampleRate": SR,
        "channels": CHANNELS,
        "bitsPerSample": BITS_PER_SAMPLE,
        "transport": "WAV PCM natif encodé en Base64 texte pour préserver les octets via le connecteur GitHub",
        "runtimeDecode": "fetch même origine, suppression des espaces, atob, vérification taille et SHA-256 si Web Crypto disponible, puis decodeAudioData",
        "nativeRegeneration": "python generate_sfx.py --output-dir ./native",
        "proceduralFallback": True,
        "externalSamples": False,
        "voicesIncluded": False,
        "nonVerbalCriesIncluded": True,
        "voiceStatus": "Trois cris de villageois originaux synthétisés, non verbaux et sans parole ; aucune voix enregistrée. Les dialogues restent sous-titrés.",
        "assets": manifest_assets,
    }
    verification = {
        "schema": SCHEMA + "-verification",
        "revision": REVISION,
        "assetCount": len(verification_assets),
        "allPassed": all(item["passed"] for item in verification_assets),
        "nativeWavCount": len(verification_assets),
        "base64RoundTripCount": sum(item["checks"]["base64RoundTrip"] for item in verification_assets),
        "listeningPerformed": False,
        "assets": verification_assets,
    }
    (args.base64_dir / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    (args.base64_dir / "verification.json").write_text(json.dumps(verification, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(json.dumps({"assetCount": len(manifest_assets), "allPassed": verification["allPassed"], "nativeDir": str(args.output_dir), "base64Dir": str(args.base64_dir)}, ensure_ascii=False))
    if not verification["allPassed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
