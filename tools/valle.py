#!/usr/bin/env python3
"""Render original arrangements in the style of traditional Albanian dances (valle) to MP3 loops.

Traditional dance forms are public domain; the melodies here are newly written in their idiom.
Instruments are synthesized: lodra/tupan (big drum), def (frame drum), çifteli (two-string lute,
Karplus-Strong), zurle (shawm pair with drone). Output: music/<name>.mp3, seamless loops.
usage: python3 tools/valle.py   (needs numpy and ffmpeg)
"""
import numpy as np, subprocess, os
SR = 44100
rng = np.random.default_rng(7)

def env(n, a, d, sus=0.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / d)
    return e if not sus else np.maximum(e, sus * (t < n / SR - .02))

def lodra(strong=1.0):  # big drum "DUM": pitched body + skin noise + room
    n = int(SR * .6); t = np.arange(n) / SR
    f = 52 + 60 * np.exp(-t * 28)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    skin = rng.standard_normal(n) * np.exp(-t * 40)
    skin = np.convolve(skin, np.ones(30) / 30, 'same')
    return (body * .9 + skin * .5) * strong
def tak(strong=1.0):  # thin stick on the other head
    n = int(SR * .12); t = np.arange(n) / SR
    x = rng.standard_normal(n) * np.exp(-t * 55)
    x = x - np.convolve(x, np.ones(6) / 6, 'same')
    tone = np.sin(2 * np.pi * 410 * t) * np.exp(-t * 60) * .4
    return (x * .55 + tone) * strong
def jingle(strong=1.0):  # def zils
    n = int(SR * .25); t = np.arange(n) / SR
    x = rng.standard_normal(n); x = x - np.convolve(x, np.ones(3) / 3, 'same')
    return x * np.exp(-t * 18) * .18 * strong
def defdum(strong=1.0):
    n = int(SR * .3); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (110 + 80 * np.exp(-t * 30)) * t) * np.exp(-t * 14) * .6 * strong

def pluck(f, dur, bright=.996, amp=.5):  # Karplus-Strong çifteli string
    n = int(SR * dur); N = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, N); out = np.zeros(n)
    # vectorised-ish KS
    y = np.zeros(n + N); y[:N] = buf
    for i in range(N, n + N): y[i] = bright * .5 * (y[i - N] + y[i - N + 1] if i - N + 1 < i else y[i - N])
    out = y[N:N + n]
    # bright metallic body
    out = out + .3 * np.diff(np.concatenate([[0], out]))
    return out * amp * env(n, .002, dur * .7)

def zurla(f, dur, amp=.25, vib=6.0):  # shawm: buzzy, nasal, with vibrato and a small scoop
    n = int(SR * dur); t = np.arange(n) / SR
    fr = f * (1 + .012 * np.sin(2 * np.pi * vib * t)) * (1 - .03 * np.exp(-t * 30))
    ph = 2 * np.pi * np.cumsum(fr) / SR
    x = sum(np.sin(k * ph) / k ** .8 for k in range(1, 14))
    # nasal formant around 1.3 kHz via simple resonant comb + lowpass
    k = int(SR / 1300); x = x + .6 * np.concatenate([np.zeros(k), x[:-k]])
    x = np.convolve(x, np.ones(4) / 4, 'same')
    e = np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .03).clip(0, 1)
    return x * e * amp

def place(track, snd, at):
    i = int(at * SR); j = min(len(track), i + len(snd))
    if i < len(track): track[i:j] += snd[:j - i]

def reverb(x, secs=1.4, mix=.18):
    n = int(SR * secs); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 4.5)
    ir = np.convolve(ir, np.ones(40) / 40, 'same')
    wet = np.fft.irfft(np.fft.rfft(x, len(x) + n) * np.fft.rfft(ir, len(x) + n))[:len(x)]
    return x * (1 - mix) + wet / (np.abs(wet).max() + 1e-9) * np.abs(x).max() * mix

# A on the çifteli is a common home; modes used in northern Albanian/Kosovar dance tunes
NOTE = {n: 440 * 2 ** (i / 12) for i, n in enumerate(['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'])}
def hz(name):  # 'D5', 'C#4'...
    nm, oc = name[:-1], int(name[-1]); return NOTE[nm] * 2 ** (oc - 4 + (0 if nm in ('A', 'A#', 'B') else -1))

def render(name, bpm, beats_per_bar, bars, drums, melody, inst, drone=None, tremolo=False, extra=None, swing=0):
    beat = 60 / bpm; L = beats_per_bar * bars * beat
    tr = np.zeros(int(SR * (L * 2 + 2)))   # render twice; keep the 2nd pass so reverb tails wrap
    for rep in (0, 1):
        o = rep * L
        for b in range(bars):
            for (pos, kind, s) in drums(b):
                at = o + (b * beats_per_bar + pos) * beat
                place(tr, {'D': lodra, 'T': tak, 'J': jingle, 'd': defdum}[kind](s), at)
        t = o; mel = []
        while sum(d for _, d in mel) * beat < L - 1e-6: mel += melody   # repeat the tune to fill the loop
        for (n, d) in mel:
            if t >= o + L - 1e-6: break
            dur = min(d * beat, o + L - t)
            if n != '-':
                f = hz(n)
                if inst == 'cifteli':
                    if tremolo and d >= 1: 
                        for k in range(int(d * 4)): place(tr, pluck(f, dur / (d * 4) * 1.4, amp=.35 if k else .5), t + k * dur / (d * 4))
                    else: place(tr, pluck(f, max(.25, dur * 1.3)), t)
                else: place(tr, zurla(f, dur * .97), t)
            t += dur
        if drone:
            for b in range(bars):
                at = o + b * beats_per_bar * beat
                if inst == 'cifteli': place(tr, pluck(hz(drone), beats_per_bar * beat, amp=.22, bright=.998), at)
                else: place(tr, zurla(hz(drone), beats_per_bar * beat, amp=.12, vib=0.1), at)
        if extra: extra(tr, o, beat)
    seg = tr[int(L * SR):int(2 * L * SR)]
    seg = reverb(seg, mix=.16)
    seg = seg / (np.abs(seg).max() + 1e-9) * .85
    pcm = (seg * 32767).astype(np.int16).tobytes()
    os.makedirs('music', exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', f'music/{name}.mp3'], input=pcm, check=True)
    print(name, f'{L:.1f}s', f'{bpm} bpm')

def M(s):  # "E5 1  D5 .5  - .5" -> [(note, beats)]
    p = s.split(); return [(p[i], float(p[i + 1])) for i in range(0, len(p), 2)]

# ---- 1. Rugova style: lodra-driven 2/4 war dance; zurle drone and short calls --------------
def rug_drums(b, fast=False):
    pat = [(0, 'D', 1), (.5, 'T', .6), (.75, 'T', .5), (1, 'D', .85), (1.5, 'T', .7)]
    if b % 4 == 3: pat += [(1.25, 'T', .6), (1.75, 'D', .7)]
    if fast: pat += [(.25, 'T', .35), (1.25, 'T', .35)]
    return pat
RUG_MEL = M('A4 .5 C5 .5 B4 .5 A4 .5  A4 1 - 1  C5 .5 D5 .5 C5 .5 B4 .5  A4 1.5 - .5 '
            'E5 .5 D5 .5 C5 .5 D5 .5  C5 .5 B4 .5 A4 1  G4 .5 A4 .5 B4 .5 C5 .5  A4 2')
# ---- 2. Tropoja style: çifteli lead over def, lively 2/4, mixolydian on A --------------------
def tro_drums(b):
    return [(0, 'd', 1), (.5, 'J', .8), (1, 'd', .7), (1.25, 'J', .5), (1.5, 'J', .8), (1.75, 'd', .4)]
TRO_MEL = M('A4 .5 C#5 .5 E5 .5 C#5 .5  D5 .5 C#5 .5 B4 1  B4 .5 D5 .5 F#5 .5 D5 .5  E5 .5 D5 .5 C#5 1 '
            'C#5 .5 E5 .5 A5 .5 G5 .5  F#5 .5 E5 .5 D5 .5 C#5 .5  B4 .5 C#5 .5 D5 .5 B4 .5  A4 2 '
            'E5 .5 E5 .5 F#5 .5 E5 .5  D5 .5 C#5 .5 D5 1  C#5 .5 B4 .5 A4 .5 G4 .5  A4 2 '
            'A4 .5 B4 .5 C#5 .5 D5 .5  E5 1 G5 .5 F#5 .5  E5 .5 D5 .5 C#5 .5 B4 .5  A4 2')
# ---- 3. Kosovar wedding style: zurle + tupan in 7/8 (3+2+2), hijaz colour on D ------------
def kos_drums(b):  # beats are eighths here
    return [(0, 'D', 1), (1, 'T', .5), (2, 'T', .6), (3, 'D', .8), (4, 'T', .6), (5, 'D', .7), (6, 'T', .7)]
KOS_MEL = M('D5 1 D#5 1 F#5 1 G5 1 F#5 1 D#5 1 D5 1  F#5 1 G5 1 A5 1 G5 1 F#5 1 D#5 2 '
            'A5 1 A#5 1 A5 1 G5 1 F#5 1 G5 1 A5 1  G5 1 F#5 1 D#5 1 D5 2 C5 1 D5 1 '
            'D5 1 F#5 1 A5 1 A#5 1 A5 1 G5 1 F#5 1  G5 1 F#5 1 D#5 1 D5 4')
# slow çifteli piece for menus and story scenes (free, tremolo)
SLOW_MEL = M('E5 2 D5 1 C#5 1  B4 2 A4 2  C#5 1 D5 1 E5 2  - 2  F#5 2 E5 1 D5 1  C#5 2 B4 2  A4 3 - 1')

if __name__ == '__main__':
    render('menu', 76, 4, 8, lambda b: [(0, 'd', .5)] if b % 2 == 0 else [], SLOW_MEL, 'cifteli', drone='A3', tremolo=True)
    render('story', 66, 4, 8, lambda b: [], SLOW_MEL, 'cifteli', drone='A3', tremolo=True)
    render('wave1', 118, 2, 32, tro_drums, TRO_MEL, 'cifteli', drone='A3')
    render('wave2', 300, 7, 12, kos_drums, KOS_MEL, 'zurla', drone='D4')
    render('horde', 132, 2, 16, lambda b: rug_drums(b, True), RUG_MEL, 'zurla', drone='A3')
    render('boss', 140, 2, 16, lambda b: rug_drums(b, True), RUG_MEL, 'zurla', drone='A3')
    render('finalboss', 104, 2, 16, rug_drums, RUG_MEL, 'zurla', drone='A3')
    render('wedding', 330, 7, 12, kos_drums, KOS_MEL, 'zurla', drone='D4')
    render('endless', 128, 2, 32, tro_drums, TRO_MEL, 'cifteli', drone='A3')
    render('victory', 136, 2, 32, tro_drums, TRO_MEL, 'cifteli', drone='A3')
