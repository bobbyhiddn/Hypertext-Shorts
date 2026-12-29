"""Makes the sound effects and the placeholder music pad, deterministically.

Usage: python3 tools/sfx.py <out_dir> <music_seconds>
Writes pop, crush, whoosh, sting, splash, boom, off, rise and pad.wav (44.1 kHz).
"""
import sys
import wave
from pathlib import Path

import numpy as np

SR = 44100
rng = np.random.default_rng(1009)


def write(path, x):
    x = x / max(1e-9, np.max(np.abs(x))) * 0.9
    with wave.open(str(path), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes((x * 32767).astype("<i2").tobytes())


def env(n, attack, release):
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    r = np.exp(-t / release)
    return a * r


def pop():
    n = int(SR * 0.18)
    t = np.arange(n) / SR
    f = 900 * np.exp(-t * 18) + 260
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * env(n, 0.002, 0.045)
    x += rng.normal(0, 1, n) * env(n, 0.0005, 0.004) * 0.3
    return x


def crush():
    x = pop() + 0.6 * np.sin(2 * np.pi * 440 * np.arange(int(SR * 0.18)) / SR) * env(int(SR * 0.18), 0.002, 0.06)
    step = 8
    x = np.repeat(x[::step], step)[: len(x)]          # sample-rate reduction
    return np.round(x * 6) / 6                          # bit reduction


def whoosh():
    n = int(SR * 1.1)
    noise = rng.normal(0, 1, n)
    out = np.zeros(n)
    lp = 0.0
    for i in range(n):                                   # rising one-pole low-pass sweep
        k = 0.02 + 0.5 * (i / n) ** 2
        lp += k * (noise[i] - lp)
        out[i] = lp
    shape = np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5
    return out * shape


def sting():
    n = int(SR * 1.6)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for f in (220.0, 261.63, 329.63, 440.0):            # A minor stab
        for d in (-0.4, 0.4):
            x += np.sin(2 * np.pi * (f + d) * t) + 0.3 * np.sin(4 * np.pi * (f + d) * t)
    return x * env(n, 0.01, 0.5)


def splash():
    n = int(SR * 1.8)
    t = np.arange(n) / SR
    f = np.fft.rfft(rng.normal(0, 1, n))
    k = np.fft.rfftfreq(n, 1 / SR)
    hiss = np.fft.irfft(f * (k > 300) * (k < 9000) / np.sqrt(np.maximum(k, 60)), n)
    body = np.fft.irfft(f * (k > 50) * (k < 900) / np.sqrt(np.maximum(k, 60)), n)
    hiss, body = hiss / np.abs(hiss).max(), body / np.abs(body).max()
    return hiss * np.clip(t / 0.02, 0, 1) * np.exp(-t / 0.42) + body * np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.7)


def boom():
    t = np.arange(int(SR * 2.6)) / SR
    x = np.sin(2 * np.pi * (36 * t + 16 * (1 - np.exp(-3.5 * t)))) * np.exp(-t * 1.5)
    return x * np.clip(t / 0.006, 0, 1)


def off():
    """A neon sign losing its power: a buzz that stutters and falls."""
    t = np.arange(int(SR * 0.95)) / SR
    x = np.sign(np.sin(2 * np.pi * (120 * t - 45 * t ** 2))) * 0.5 + np.sin(2 * np.pi * 60 * t)
    gate = np.where(np.sin(t * 47) + np.sin(t * 83) > 0.2, 1.0, 0.15)
    y = np.convolve(x * gate, np.ones(24) / 24, mode="same")
    return y * np.exp(-t * 2.6)


def rise():
    """A long climb: noise and a chord that open up toward the surface."""
    n = int(SR * 3.6)
    t = np.arange(n) / SR
    u = t / t[-1]
    x = sum(np.sin(2 * np.pi * f * (t + 0.12 * t * u ** 2)) for f in (110.0, 164.81, 220.0, 329.63)) * 0.25
    lp, noise, out = 0.0, rng.normal(0, 1, n), np.zeros(n)
    for i in range(n):
        lp += (0.01 + 0.45 * u[i] ** 3) * (noise[i] - lp)
        out[i] = lp
    return (x * u ** 1.6 + out * u ** 2 * 1.2) * np.clip((t[-1] - t) / 0.05, 0, 1)


def pad(seconds):
    n = int(SR * seconds)
    t = np.arange(n) / SR
    chords = [(110.0, 130.81, 164.81), (87.31, 130.81, 174.61),
              (98.0, 130.81, 164.81), (98.0, 123.47, 146.83)]  # Am F C G
    bar = 4 * 60 / 95 * 2                                       # two bars at 95 bpm
    x = np.zeros(n)
    for i, chord in enumerate(chords * int(np.ceil(seconds / (bar * 4)) + 1)):
        s = int(i * bar * SR)
        if s >= n:
            break
        e = min(n, int((i + 1) * bar * SR) + int(0.5 * SR))
        tt = t[: e - s]
        seg = np.zeros(e - s)
        for f in chord:
            for d in (-0.6, 0.0, 0.6):
                seg += np.sin(2 * np.pi * (f * 2 + d) * tt) + 0.2 * np.sin(2 * np.pi * (f * 4 + d) * tt)
        fade = np.minimum(1, np.minimum(tt / 0.6, (tt[-1] - tt + 1e-3) / 0.6))
        x[s:e] += seg * fade
        # soft pulsing bass on eighth notes
        eighth = 60 / 95 / 2
        for k in range(int(bar / eighth)):
            bs = s + int(k * eighth * SR)
            bn = min(int(0.2 * SR), n - bs)
            if bn <= 0:
                break
            bt = np.arange(bn) / SR
            x[bs:bs + bn] += 1.4 * np.sin(2 * np.pi * chord[0] * bt) * np.exp(-bt / 0.09)
    lfo = 0.75 + 0.25 * np.sin(2 * np.pi * 0.07 * t)
    fade_all = np.minimum(1, np.minimum(t / 2.0, (seconds - t) / 2.0))
    return x * lfo * fade_all


def main():
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    write(out / "pop.wav", pop())
    write(out / "crush.wav", crush())
    write(out / "whoosh.wav", whoosh())
    write(out / "sting.wav", sting())
    for f in (splash, boom, off, rise):
        write(out / f"{f.__name__}.wav", f())
    write(out / "pad.wav", pad(float(sys.argv[2])))


if __name__ == "__main__":
    main()
