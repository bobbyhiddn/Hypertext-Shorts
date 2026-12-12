"""Makes the sound effects and the placeholder music pad, deterministically.

Usage: python3 tools/sfx.py <out_dir> <music_seconds>
Writes pop.wav, crush.wav, whoosh.wav, sting.wav and pad.wav (44.1 kHz).
"""
import sys
from pathlib import Path

import numpy as np
import scipy.io.wavfile as wav

SR = 44100
rng = np.random.default_rng(1009)


def write(path, x):
    x = x / max(1e-9, np.max(np.abs(x))) * 0.9
    wav.write(path, SR, (x * 32767).astype(np.int16))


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
    write(out / "pad.wav", pad(float(sys.argv[2])))


if __name__ == "__main__":
    main()
