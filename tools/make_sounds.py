"""Synthesises the Godot version's engine, rail and horn sounds into godot/data/snd/*.pcm (16-bit mono).

Loops are built with frequency-domain filtering so they repeat without a click.
Usage: python3 tools/make_sounds.py   (needs numpy and scipy)
"""
import json, os
import numpy as np
from scipy import signal

SR = 32000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'godot', 'data', 'snd')
rng = np.random.default_rng(7)

def t_(dur): return np.arange(int(SR * dur)) / SR

def save(name, x, peak=0.9):
    x = np.asarray(x, np.float64)
    m = np.max(np.abs(x)) or 1
    x = x / m * peak
    (np.clip(x, -1, 1) * 32767).astype('<i2').tofile(os.path.join(OUT, name + '.pcm'))
    return name

def bp(x, lo, hi, order=2): return signal.sosfilt(signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'highpass', fs=SR, output='sos'), x)

def peak_eq(x, f, q, gain_db):
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return signal.lfilter(b, a, x)

def fshape(x, fn):
    """filter a loop in the frequency domain (circular, so the loop stays seamless)"""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X * fn(f), len(x))

def band(f, lo, hi, slope=2):
    return 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** (2 * slope)) / np.sqrt(1 + (f / hi) ** (2 * slope))

def reson(f, fc, q, g):
    return 1 + g / (1 + ((f - fc) / (fc / q)) ** 2)

def crossfade_loop(x, a, b, xf):
    """make x[a:b] loop cleanly: blend the end of the loop into the audio just before its start"""
    n = int(xf * SR); w = np.linspace(0, 1, n)
    x = x.copy(); x[b - n:b] = x[b - n:b] * (1 - w) + x[a - n:a] * w
    return x

clips = {}

# ---------- steam: exhaust chuffs (4 variants), working roar, drain hiss ----------
for k in range(4):
    d = t_(0.55); n = rng.standard_normal(len(d))
    f0 = 1 + (k - 1.5) * 0.06
    blast = bp(n, 160 * f0, 2600 * f0)
    blast = peak_eq(blast, 430 * f0, 2.5, 9)
    blast = peak_eq(blast, 1100 * f0, 3, 4)
    blast = lp(blast, 1900 * f0, 4)
    env = np.minimum(d / 0.006, 1) * (np.exp(-d / 0.075) + 0.22 * np.exp(-d / 0.28))
    thump = lp(rng.standard_normal(len(d)), 140) * np.minimum(d / 0.004, 1) * np.exp(-d / 0.05) * 3.5
    x = blast * env + thump
    clips['chuff%d' % k] = save('chuff%d' % k, x)
d = t_(2.0)
work = fshape(rng.standard_normal(len(d)), lambda f: band(f, 220, 2200) * reson(f, 480, 2, 2.5))
clips['steam_work'] = save('steam_work', work, 0.7)
hiss = fshape(rng.standard_normal(len(d)), lambda f: band(f, 2500, 9000))
clips['steam_hiss'] = save('steam_hiss', hiss, 0.6)

# ---------- whistles and horns: attack, a loopable sustain (1.0-3.9 s), the game fades the release ----------
def horn(notes, dur, attack, glide, harm, breath, formants, vib=(5.5, 0.003), rough=0.0, name=''):
    d = t_(dur); x = np.zeros(len(d))
    for i, f in enumerate(notes):
        fr = f * (1 - glide * np.exp(-d / attack)) * (1 + vib[1] * np.sin(2 * np.pi * vib[0] * d + i)) * (1 + 0.0015 * lp(rng.standard_normal(len(d)), 6) * 40)
        ph = 2 * np.pi * np.cumsum(fr) / SR
        y = sum(a * np.sin(h * ph + 0.3 * h) for h, a in enumerate(harm, start=1))
        if rough:
            y *= 1 + rough * np.sin(ph * 0.5)
        x += y / len(notes)
    if breath:
        nz = rng.standard_normal(len(d))
        x += sum(breath * bp(nz, f * 0.93, f * 1.07) * 6 for f in notes) / len(notes)
    for fc, q, gdb in formants:
        x = peak_eq(x, fc, q, gdb)
    env = np.clip(d / attack, 0, 1) ** 1.5
    x *= env
    a, b = int(1.0 * SR), int(3.9 * SR)
    return crossfade_loop(x, a, b, 0.25)

# LNER A3: a single-note steam whistle, breathy, swooping up as the valve opens
clips['horn_steam'] = save('horn_steam', horn([705], 4.0, 0.12, 0.12, [1, 0.32, 0.12, 0.05], 0.22, [(705, 4, 4), (2100, 3, 3)], vib=(6, 0.004)))
# EMD FT: a two-note air horn, reedy and brassy
clips['horn_diesel'] = save('horn_diesel', horn([277, 349], 4.0, 0.08, 0.1, [1, 0.8, 0.6, 0.45, 0.32, 0.22, 0.15, 0.1, 0.07, 0.05], 0.05,
                                                 [(900, 1.5, 8), (1850, 2, 5), (3200, 2, 2)], vib=(3, 0.001), rough=0.08))
# Waratah: a brighter, modern two-tone horn
clips['horn_electric'] = save('horn_electric', horn([466, 587], 4.0, 0.04, 0.04, [1, 0.6, 0.38, 0.22, 0.13, 0.07], 0.02,
                                                     [(1400, 1.5, 6), (2900, 2, 4)], vib=(4, 0.0008)))

# ---------- diesel: EMD 16-cylinder two-stroke at idle, mid and full throttle ----------
def diesel(rpm, load):
    d = t_(2.0); n = len(d); ff = rpm / 60 * 16
    N = int(round(ff * 2.0)); x = np.zeros(n)
    per = n / N; amp = 1 + 0.28 * rng.standard_normal(N)
    crank = rpm / 60
    for i in range(N):
        p = int((i + 0.02 * rng.standard_normal()) * per) % n
        x[p] += amp[i] * (1 + 0.35 * np.sin(2 * np.pi * crank * p / SR * 1.0))
    pulse = np.exp(-np.arange(int(SR * 0.012)) / (SR * 0.0025))
    x = np.real(np.fft.ifft(np.fft.fft(x) * np.fft.fft(pulse, n)))
    body = fshape(x, lambda f: band(f, 25, 260 + 300 * load, 2) * reson(f, ff * 2, 3, 1.5) * reson(f, 140, 1.5, 1.2))
    clatter = fshape(rng.standard_normal(n) * (0.4 + np.abs(x) / (np.max(np.abs(x)) + 1e-9)), lambda f: band(f, 1800, 6000))
    blower = sum(np.sin(2 * np.pi * round(fb * 2) / 2 * d) * a for fb, a in [(crank * 26, 0.5), (crank * 52, 0.25)])
    roar = fshape(rng.standard_normal(n), lambda f: band(f, 60, 700))
    y = body / np.std(body) + 0.05 * clatter / np.std(clatter) + (0.04 + 0.1 * load) * blower + (0.05 + 0.3 * load) * roar / np.std(roar)
    return y
for name, rpm, load in [('diesel_idle', 275, 0.0), ('diesel_mid', 520, 0.5), ('diesel_full', 800, 1.0)]:
    clips[name] = save(name, diesel(rpm, load), 0.8)

# ---------- electric: traction motor and gear whine, inverter tone ----------
d = t_(2.0)
motor = sum(a * np.sin(2 * np.pi * f * d + i) for i, (f, a) in enumerate([(200, 1), (400, 0.5), (600, 0.35), (1000, 0.25), (1400, 0.12)]))
motor = motor * (1 + 0.15 * np.sin(2 * np.pi * 3 * d)) + 0.3 * fshape(rng.standard_normal(len(d)), lambda f: band(f, 150, 1200) * reson(f, 400, 4, 3))
clips['elec_motor'] = save('elec_motor', motor, 0.7)
inv = sum(a * np.sin(2 * np.pi * f * d) for f, a in [(1050, 1), (2100, 0.3), (1150, 0.4), (950, 0.4)])
clips['elec_inverter'] = save('elec_inverter', inv, 0.6)

# ---------- running: wheel rumble, rail-joint clicks ----------
rumble = fshape(rng.standard_normal(len(d)), lambda f: band(f, 30, 220, 2) + 0.25 * band(f, 300, 900))
clips['rumble'] = save('rumble', rumble, 0.8)
for k in range(3):
    dd = t_(0.3)
    ring = sum(a * np.sin(2 * np.pi * f * (1 + 0.03 * (k - 1)) * dd) * np.exp(-dd / tau) for f, a, tau in
               [(1850, 1, 0.03), (2730, 0.7, 0.022), (3610, 0.5, 0.016), (5240, 0.3, 0.01)])
    knock = lp(rng.standard_normal(len(dd)), 220) * np.exp(-dd / 0.035) * 6
    tick = hp(rng.standard_normal(len(dd)), 3000) * np.exp(-dd / 0.004) * 0.8
    clips['clack%d' % k] = save('clack%d' % k, 0.35 * ring + knock + tick)

meta_p = os.path.join(OUT, 'sounds.json')
meta = json.load(open(meta_p))
for k in clips:
    meta['clips'][k] = {'gain': 1}
meta['rate'] = SR
json.dump(meta, open(meta_p, 'w'))
print('made', len(clips), 'sounds')
