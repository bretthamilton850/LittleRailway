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

LEAD = 0.06   # silence in front of beat sounds: the game starts them part-way in to keep their timing exact

def save(name, x, peak=0.9, rms=0.24, lead=0.0):
    x = np.asarray(x, np.float64)
    env = np.abs(x); act = env > 0.1 * env.max()
    r = np.sqrt(np.mean(x[act] ** 2)) or 1
    x = np.tanh(x / r * rms / peak * 1.3) * peak
    if lead:
        x = np.concatenate([np.zeros(int(lead * SR)), x])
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
    d = t_(0.6); n = rng.standard_normal(len(d))
    f0 = 1 + (k - 1.5) * 0.05
    # exhaust steam leaving the chimney: a soft-edged whoosh with body, not a crack
    body = bp(n, 120 * f0, 1500 * f0, 2)
    body = peak_eq(body, 380 * f0, 1.3, 7)
    body = peak_eq(body, 800 * f0, 2.0, 3)
    body = lp(body, 2200, 2)
    env = (1 - np.exp(-d / 0.018)) * (np.exp(-d / 0.085) + 0.22 * np.exp(-d / 0.25))
    puff = bp(rng.standard_normal(len(d)), 60, 220) * (1 - np.exp(-d / 0.01)) * np.exp(-d / 0.06) * 0.9
    air = hp(rng.standard_normal(len(d)), 2500) * (1 - np.exp(-d / 0.03)) * np.exp(-d / 0.12) * 0.12
    x = body * env + puff + air
    clips['chuff%d' % k] = save('chuff%d' % k, x, rms=0.3, lead=LEAD)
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

# The Flying Scotsman's chime whistle: three pipes sounding a soft minor chord. Each pipe is a resonant air column
# (a feedback comb filter) driven by turbulent steam, so the tone is breathy and alive rather than a pure sine:
# it wheezes as the valve cracks open, slides up to pitch, then flutters slightly while held.
def steam_whistle(notes, dur=4.0, harm=(1, 0.32, 0.12, 0.05), breath_k=1.0):
    d = t_(dur); x = np.zeros(len(d))
    valve = np.clip(d / 0.3, 0, 1) ** 1.5
    def nb(f, w):   # noise in a narrow band around f, normalised
        y = bp(rng.standard_normal(len(d)), f * (1 - w), f * (1 + w), 2)
        return y / (np.std(y) + 1e-9)
    for i, f in enumerate(notes):
        # pitch slides up as the valve opens, then flutters gently with the steam pressure
        fr = f * (1 - 0.06 * np.exp(-d / 0.16)) * (1 + 0.004 * lp(rng.standard_normal(len(d)), 5) * 18)
        ph = 2 * np.pi * np.cumsum(fr) / SR
        tone = sum(a * np.sin(h * ph + i) for h, a in enumerate(harm, start=1))
        tone /= np.std(tone)
        am = 1 + 0.1 * lp(rng.standard_normal(len(d)), 25) * 6
        breath = (0.75 * nb(f, 0.035) + 0.3 * nb(2 * f, 0.03) + 0.12 * nb(3 * f, 0.03)) * breath_k
        x += (tone * am + breath) * [1.0, 0.9, 0.8][i % 3]
    x /= len(notes)
    # steam rushing through the valve: strong as it cracks open, a soft hiss under the note
    hissy = bp(rng.standard_normal(len(d)), 1500, 7000) * (0.9 * np.exp(-d / 0.2) + 0.12)
    x = x * valve + hissy * np.clip(d / 0.03, 0, 1) * 0.5
    x = lp(x, 5000)
    a_, b_ = int(1.0 * SR), int(3.9 * SR)
    return crossfade_loop(x, a_, b_, 0.25)

clips['horn_steam'] = save('horn_steam', steam_whistle([293.7, 349.2, 440.0]), rms=0.26)
# EMD FT: a deep two-note air horn, reedy and brassy
clips['horn_diesel'] = save('horn_diesel', horn([185, 233], 4.0, 0.09, 0.12, [1, 0.9, 0.75, 0.62, 0.5, 0.4, 0.32, 0.25, 0.2, 0.15, 0.11, 0.08, 0.06],
                                                 0.05, [(620, 1.5, 9), (1300, 2, 6), (2600, 2, 3)], vib=(3, 0.001), rough=0.1), rms=0.3)
# Waratah: a brighter, modern two-tone horn
clips['horn_electric'] = save('horn_electric', horn([466, 587], 4.0, 0.04, 0.04, [1, 0.6, 0.38, 0.22, 0.13, 0.07], 0.02,
                                                     [(1400, 1.5, 6), (2900, 2, 4)], vib=(4, 0.0008)), rms=0.26)

# ---------- diesel: EMD 16-cylinder two-stroke at idle, mid and full throttle ----------
def diesel(rpm, load):
    """EMD 16-567, two-stroke, Roots-blown: sixteen exhaust blats per turn of the crank, each a short ringing burst
    through the exhaust stack, cylinders a little uneven, then driven into soft saturation for the throaty growl"""
    d = t_(2.0); n = len(d)
    crank = rpm / 60
    ff = crank * 16
    N = int(round(ff * 2.0)); per = n / N
    x = np.zeros(n)
    cyl = 1 + 0.28 * rng.standard_normal(16)            # each cylinder fires a little differently, every turn
    for i in range(N):
        p = int((i + 0.04 * rng.standard_normal()) * per) % n
        x[p] += cyl[i % 16] * (1 + 0.1 * rng.standard_normal())
    kt = np.arange(int(SR * 0.05)) / SR
    blat = np.exp(-kt / 0.011) * (np.sin(2 * np.pi * 135 * kt) + 0.7 * np.sin(2 * np.pi * 265 * kt + 1) + 0.35 * np.sin(2 * np.pi * 410 * kt + 2))
    blat += np.exp(-kt / 0.004) * bp(rng.standard_normal(len(kt)), 300, 1600) * 0.8
    y = np.real(np.fft.ifft(np.fft.fft(x) * np.fft.fft(blat, n)))
    # the stack and the engine room: broad resonances that make it sound like a big engine, not a buzz
    y = fshape(y, lambda f: band(f, 45, 1100 + 1300 * load, 2) * reson(f, 180, 1.4, 2.2) * reson(f, 430, 1.8, 1.6) * reson(f, 950, 2.5, 0.7 * (0.4 + load)))
    y = np.tanh(y / np.std(y) * (1.6 + 1.2 * load))      # overdriven: the growl
    # turbulence riding on the firing pulses, more under load
    env = fshape(np.abs(y), lambda f: band(f, 0.5, 60, 1))
    roar = fshape(rng.standard_normal(n), lambda f: band(f, 200, 1500) * reson(f, 520, 1.5, 1.2)) * (0.4 + env / (np.max(env) + 1e-9))
    sub = fshape(x, lambda f: band(f, 25, 110, 2))
    blower = sum(np.sin(2 * np.pi * round(fb * 2) / 2 * d) * a for fb, a in [(crank * 26, 0.5), (crank * 52, 0.2)])
    out = y / np.std(y) + (0.12 + 0.35 * load) * roar / np.std(roar) + 0.25 * sub / (np.std(sub) + 1e-9) + (0.02 + 0.05 * load) * blower
    return out
for name, rpm, load in [('diesel_idle', 275, 0.0), ('diesel_mid', 520, 0.5), ('diesel_full', 800, 1.0)]:
    clips[name] = save(name, diesel(rpm, load), 0.85, rms=0.3)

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
    dd = t_(0.25)
    f0 = 1 + (k - 1) * 0.05
    thud = bp(rng.standard_normal(len(dd)), 70 * f0, 260 * f0) * np.exp(-dd / 0.03) * 2.2
    knock = bp(rng.standard_normal(len(dd)), 380 * f0, 1300 * f0) * np.exp(-dd / 0.018) * 1.4
    click = bp(rng.standard_normal(len(dd)), 1800, 4200) * np.exp(-dd / 0.004) * 0.5
    x = (thud + knock + click) * np.minimum(dd / 0.0015, 1)
    clips['clack%d' % k] = save('clack%d' % k, x, rms=0.3, lead=LEAD)

# ---------- EMD DDA40X: two turbocharged 16-645E3A two-strokes on one frame, 275-800 rpm ----------
# The turbochargers soak up the exhaust blats, so the sound is a deeper, smoother roar than the Roots-blown FT's
# rasp; the two engines never quite run at the same speed, so they beat against each other; and over it all the
# turbos' whine, faint at idle (gear-driven) and climbing to a scream in notch 8.
def dda(rpm, load):
    d = t_(2.0); n = len(d)
    a = diesel(rpm, load * 0.8)
    b = diesel(rpm * 1.012, load * 0.8)
    y = a / np.std(a) + 0.85 * np.roll(b, n // 3) / np.std(b)
    y = fshape(y, lambda f: band(f, 28, 800 + 1400 * load, 2) * reson(f, 95, 1.3, 1.9) * reson(f, 240, 1.6, 1.3))
    y /= np.std(y)
    fw = 900 + 2600 * (rpm - 275) / 525
    wob = 1 + 0.15 * np.sin(2 * np.pi * 0.5 * d) + 0.08 * np.sin(2 * np.pi * 1.5 * d + 1)
    whine = sum(np.sin(2 * np.pi * round(f * 2) / 2 * d + i) * w for i, (f, w) in enumerate([(fw, 1), (fw * 1.007, 0.8), (fw * 2, 0.25), (fw * 0.5, 0.2)]))
    hiss = fshape(rng.standard_normal(n), lambda f: band(f, fw * 0.6, fw * 1.8, 2))
    return y + (0.05 + 0.3 * load) * whine * wob + (0.03 + 0.25 * load) * hiss / np.std(hiss)
for name, rpm, load in [('dda_idle', 275, 0.0), ('dda_mid', 520, 0.5), ('dda_full', 800, 1.0)]:
    clips[name] = save(name, dda(rpm, load), 0.85, rms=0.3)
# Leslie S3LR: three bright chimes in a major chord, brassy, with a raspy start as the air hits the diaphragms
clips['horn_dda'] = save('horn_dda', horn([311.1, 370.0, 493.9], 4.0, 0.07, 0.08, [1, 0.85, 0.7, 0.55, 0.42, 0.32, 0.24, 0.17, 0.12, 0.08, 0.05],
                                           0.04, [(900, 1.5, 7), (1900, 2, 5), (3200, 2.5, 3)], vib=(3.5, 0.0012), rough=0.14), rms=0.3)

# ---------- EMC EA: two Winton 201-A V12 two-strokes, Roots-blown, 275-750 rpm ----------
# Twelve exhaust blats per turn from each engine, harder and rattlier than the later 567 (the 201-A was a
# lightweight engine with a reputation for it), the two engines a fraction apart so they drift in and out of step,
# and the gear-driven blowers whining over the top.
def winton(rpm, load):
    d = t_(2.0); n = len(d)
    crank = rpm / 60
    N = int(round(crank * 12 * 2.0)); per = n / N
    x = np.zeros(n)
    cyl = 1 + 0.38 * rng.standard_normal(12)
    for i in range(N):
        p = int((i + 0.06 * rng.standard_normal()) * per) % n
        x[p] += cyl[i % 12] * (1 + 0.15 * rng.standard_normal())
    kt = np.arange(int(SR * 0.05)) / SR
    blat = np.exp(-kt / 0.009) * (np.sin(2 * np.pi * 160 * kt) + 0.8 * np.sin(2 * np.pi * 330 * kt + 1) + 0.5 * np.sin(2 * np.pi * 620 * kt + 2))
    blat += np.exp(-kt / 0.003) * bp(rng.standard_normal(len(kt)), 500, 2600) * 1.1   # the clatter
    y = np.real(np.fft.ifft(np.fft.fft(x) * np.fft.fft(blat, n)))
    y = fshape(y, lambda f: band(f, 50, 1400 + 1500 * load, 2) * reson(f, 210, 1.4, 2.0) * reson(f, 520, 1.8, 1.7) * reson(f, 1200, 2.5, 0.8 * (0.4 + load)))
    y = np.tanh(y / np.std(y) * (1.9 + 1.4 * load))
    env = fshape(np.abs(y), lambda f: band(f, 0.5, 60, 1))
    roar = fshape(rng.standard_normal(n), lambda f: band(f, 250, 2000) * reson(f, 640, 1.5, 1.2)) * (0.4 + env / (np.max(env) + 1e-9))
    blower = sum(np.sin(2 * np.pi * round(fb * 2) / 2 * d) * a for fb, a in [(crank * 24, 0.6), (crank * 48, 0.25)])
    return y / np.std(y) + (0.15 + 0.4 * load) * roar / np.std(roar) + (0.04 + 0.08 * load) * blower
def ea(rpm, load):
    a = winton(rpm, load)
    b = winton(rpm * 1.009, load)
    return a / np.std(a) + 0.8 * np.roll(b, len(b) // 5) / np.std(b)
for name, rpm, load in [('ea_idle', 275, 0.0), ('ea_mid', 500, 0.5), ('ea_full', 750, 1.0)]:
    clips[name] = save(name, ea(rpm, load), 0.85, rms=0.3)
# a pair of single-note air horns, a little apart in pitch so they beat: the deep, raw blast of the 1930s
clips['horn_ea'] = save('horn_ea', horn([196.0, 207.7], 4.0, 0.06, 0.12, [1, 0.9, 0.75, 0.6, 0.48, 0.38, 0.28, 0.2, 0.14, 0.1, 0.07, 0.05],
                                         0.05, [(700, 1.4, 6), (1500, 2, 4), (2600, 2.5, 2)], vib=(4.0, 0.0015), rough=0.2), rms=0.3)

# ---------- QJ: the deep, mournful single-note steam whistle of China's freight engines ----------
# (deep, so it needs strong overtones to carry on a phone's speaker; the harmonics change no random draws)
clips['horn_qj'] = save('horn_qj', steam_whistle([207.7, 211.0], harm=(1, 0.8, 0.62, 0.45, 0.3, 0.18), breath_k=0.6), rms=0.3)

# ---------- Shinkansen 0 series: DC traction motors (MT200, 185 kW) on every axle, through gears ----------
# A brushed DC motor sings at its gear-mesh frequency with a coarse commutator buzz over it; heard from the cab of a
# 0 series it is a deep, rough growl compared with the 500's smooth inverter whine. Resistor blowers roar under power.
d0 = t_(2.0)
zm = sum(a * np.sin(2 * np.pi * f * d0 + i) for i, (f, a) in enumerate([(150, 1), (300, .7), (450, .45), (600, .3), (900, .2), (1350, .1)]))
comm = signal.sawtooth(2 * np.pi * 75 * d0) * 0.25
zm = (zm + comm) * (1 + 0.2 * np.sin(2 * np.pi * 7 * d0)) + 0.45 * fshape(rng.standard_normal(len(d0)), lambda f: band(f, 100, 1500) * reson(f, 320, 3, 3))
clips['zero_motor'] = save('zero_motor', zm, 0.75)
zb = fshape(rng.standard_normal(len(d0)), lambda f: band(f, 120, 2400) * reson(f, 700, 1.6, 2.0) * reson(f, 1700, 2.5, 1.3))
zb = zb / np.std(zb) + 0.25 * np.sin(2 * np.pi * 233 * d0)
clips['zero_blower'] = save('zero_blower', zb, 0.6)
# the 0 series' horn: an electric horn (a short two-tone "pa-pa"), bright and nasal, with an air horn's body
clips['horn_zero'] = save('horn_zero', horn([523.3, 659.3], 4.0, 0.025, 0.02, [1, 0.75, 0.55, 0.4, 0.28, 0.18, 0.11, 0.06], 0.02,
                                         [(1100, 1.8, 7), (2300, 2.2, 5), (3600, 2.5, 2)], vib=(6.0, 0.0008), rough=0.05), rms=0.27)

# ---------- NYC J-3a Hudson: a Hancock three-chime whistle, deep and mellow, and the cross-compound air pump ----------
# (the long-bell chime is rich in overtones: they carry the deep chord on a phone's small speaker)
clips['horn_hudson'] = save('horn_hudson', steam_whistle([233.1, 277.2, 349.2], harm=(1, 0.75, 0.55, 0.38, 0.24, 0.14), breath_k=0.6), rms=0.3)
d0 = t_(4.0)
ap = np.zeros(len(d0))
for k in range(8):   # a stroke every half second: the steam side's thump and puff, the air piston's knock
    i0 = int(k * 0.5 * SR); n = int(0.42 * SR); sg = d0[:n]
    thump = np.sin(2 * np.pi * (72 if k % 2 else 88) * sg) * np.exp(-sg / 0.07)
    puff = bp(rng.standard_normal(n), 600, 3500) * np.exp(-sg / 0.12) * 0.5
    knock = bp(rng.standard_normal(n), 1500, 5000) * np.exp(-sg / 0.012) * 0.6
    ap[i0:i0 + n] += thump + puff + knock
clips['airpump_hudson'] = save('airpump_hudson', ap, 0.7)

# ---------- SBB Re 460: a 16.7 Hz transformer, GTO converters, three-phase motors and big blowers; the two-tone horn ----------
# (loops are 2 s: every tone a whole number of cycles in that time so the loop has no seam)
d0 = t_(2.0)
# the transformer hums at twice the Swiss 16.7 Hz supply, the upper harmonics carrying it on a phone's small speaker
hum = sum(a * np.sin(2 * np.pi * 33.5 * k * d0 + k) for k, a in [(1, .45), (2, .7), (3, 1.0), (4, .85), (5, .6), (6, .5), (8, .32), (10, .22), (12, .14)])
hum *= 1 + 0.06 * np.sin(2 * np.pi * 0.5 * d0)
clips['re460_hum'] = save('re460_hum', hum, 0.6)
# the GTO converters: a hard, slightly buzzy tone with ripple sidebands; the game steps its pitch up as the train pulls away
conv = signal.square(2 * np.pi * 330 * d0, duty=0.3) * 0.35 + sum(a * np.sin(2 * np.pi * f * d0) for f, a in [(330, .8), (660, .5), (990, .35), (1320, .2)])
conv = lp(conv, 4500) * (1 + 0.45 * np.sin(2 * np.pi * 33.5 * d0))
clips['re460_conv'] = save('re460_conv', conv, 0.55)
# the three-phase traction motors and their gears: a whine the game pitches with speed
mot = sum(a * np.sin(2 * np.pi * f * d0 + i) for i, (f, a) in enumerate([(150, 1), (300, .6), (450, .3), (750, .35), (900, .2), (1500, .1)]))
mot = mot + 0.25 * fshape(rng.standard_normal(len(d0)), lambda f: band(f, 200, 1600) * reson(f, 600, 3, 2.5)) * np.std(mot)
clips['re460_motor'] = save('re460_motor', mot, 0.65)
# the motor and oil-cooler blowers: a broad roar with a blade tone in it
fan = fshape(rng.standard_normal(len(d0)), lambda f: band(f, 120, 4000) * reson(f, 900, 1.4, 1.6))
fan = fan / np.std(fan) + 0.18 * np.sin(2 * np.pi * 185 * d0)
clips['re460_fan'] = save('re460_fan', fan, 0.6)
# the horn: two bright brassy tones sounded together
clips['horn_re460'] = save('horn_re460', horn([370, 440], 4.0, 0.03, 0.03, [1, 0.75, 0.55, 0.4, 0.28, 0.18, 0.1, 0.05], 0.02,
                                               [(1100, 1.6, 7), (2500, 2, 5)], vib=(5, 0.0006), rough=0.04), rms=0.28)

# ---------- Melbourne trams (added at the end so the other clips stay the same) ----------
def bell_strike(f0, partials, dur, decay, bright=1.0):
    """one strike of a bell: inharmonic partials, each dying away at its own rate, a click of the hammer"""
    d = t_(dur); y = np.zeros(len(d))
    for r, a, k in partials:
        y += a * np.sin(2 * np.pi * f0 * r * d + r) * np.exp(-d / (decay * k))
    hit = hp(rng.standard_normal(len(d)), 2500) * np.exp(-d / 0.004) * 0.6 * bright
    return y + hit
def strikes(times, total, one):
    x = np.zeros(int(total * SR))
    for tt, a in times:
        i = int(tt * SR); n = min(len(one), len(x) - i)
        x[i:i + n] += a * one[:n]
    return x
# the W class's foot gong: a bronze dome under the floor, rung "ding-ding" with the driver's foot
w_one = bell_strike(812, [(1, 1, 1), (2.03, .55, .55), (2.63, .38, .42), (3.4, .22, .3), (4.48, .16, .2), (5.6, .08, .15)], 1.6, .55)
clips['horn_wclass'] = save('horn_wclass', strikes([(t0 + dt, a) for t0 in [0, 1, 2, 3] for dt, a in [(0, 1), (.27, .85)]], 4.2, w_one), rms=0.28)
# the Z3's electric gong: a solenoid striker, quicker and harder, a duller bell
z_one = bell_strike(698, [(1, 1, 1), (2.1, .45, .5), (2.9, .3, .35), (4.1, .15, .2)], 1.2, .32, 1.4)
clips['horn_zclass'] = save('horn_zclass', strikes([(t0 + dt, a) for t0 in [0, .72, 1.44, 2.16, 2.88, 3.6] for dt, a in [(0, 1), (.16, .9)]], 4.2, z_one), rms=0.28)
# the G class's bell: the sampled two-note gong of Melbourne's newest trams, mellow and clean
g_one = bell_strike(1046, [(1, 1, 1), (2.0, .3, .5), (3.0, .12, .3)], 1.4, .45, .3)
g_two = bell_strike(880, [(1, 1, 1), (2.0, .3, .5), (3.0, .12, .3)], 1.4, .45, .3)
gx = strikes([(t0, 1) for t0 in [0, 1, 2, 3]], 4.2, g_one) + strikes([(t0 + .3, .9) for t0 in [0, 1, 2, 3]], 4.2, g_two)
clips['horn_gclass'] = save('horn_gclass', gx, rms=0.26)
d0 = t_(2.0)
# W class: four nose-suspended DC motors, a deep gear growl and whine rising with the speed, the commutator buzz
wm = sum(a * np.sin(2 * np.pi * f * d0 + i) for i, (f, a) in enumerate([(110, 1), (220, .8), (330, .5), (440, .35), (660, .45), (990, .25), (1320, .1)]))
wm = wm * (1 + .25 * np.sin(2 * np.pi * 9 * d0)) + .4 * signal.sawtooth(2 * np.pi * 55 * d0) + .5 * fshape(rng.standard_normal(len(d0)), lambda f: band(f, 80, 1800) * reson(f, 420, 2.5, 3))
clips['w_motor'] = save('w_motor', wm, 0.7)
# the W's air compressor, thumping away when it stands
d4 = t_(4.0); cp = np.zeros(len(d4))
for k in range(int(4.0 * 5.5)):
    i = int(k / 5.5 * SR); n = min(int(.16 * SR), len(cp) - i); tt = np.arange(n) / SR
    cp[i:i + n] += (np.sin(2 * np.pi * 70 * tt) * .8 + bp(rng.standard_normal(n), 300, 2400) * .5) * np.exp(-tt / .045) * (1 if k % 2 else .7)
cp += .15 * fshape(rng.standard_normal(len(d4)), lambda f: band(f, 150, 900))
clips['w_comp'] = save('w_comp', cp, 0.6)
# Z3: the AEG chopper's whine (its pulses at a fixed few hundred hertz), and the motors
zc = signal.square(2 * np.pi * 400 * d0, duty=.35) * .3 + sum(a * np.sin(2 * np.pi * f * d0) for f, a in [(400, 1), (800, .55), (1200, .35), (2000, .2)])
zc = lp(zc, 5000) * (1 + .15 * np.sin(2 * np.pi * 50 * d0))
clips['z_chop'] = save('z_chop', zc, 0.55)
zmo = sum(a * np.sin(2 * np.pi * f * d0 + i) for i, (f, a) in enumerate([(160, 1), (320, .6), (480, .35), (800, .4), (1120, .2)])) + .3 * fshape(rng.standard_normal(len(d0)), lambda f: band(f, 150, 1600) * reson(f, 520, 3, 2.5))
clips['z_motor'] = save('z_motor', zmo, 0.65)
# G class: the IGBT inverters' singing tones and the smooth motor whine, the air-conditioning fans on the roof
gi = sum(a * np.sin(2 * np.pi * f * d0 + i) for i, (f, a) in enumerate([(350, 1), (700, .7), (1050, .5), (1750, .35), (2450, .2)])) + .25 * fshape(rng.standard_normal(len(d0)), lambda f: band(f, 1500, 4000) * reson(f, 2000, 4, 2))
clips['g_inv'] = save('g_inv', gi, 0.55)
gm = sum(a * np.sin(2 * np.pi * f * d0 + i) for i, (f, a) in enumerate([(200, 1), (400, .5), (600, .3), (1000, .25)])) + .2 * fshape(rng.standard_normal(len(d0)), lambda f: band(f, 200, 1200))
clips['g_motor'] = save('g_motor', gm, 0.6)
gh = fshape(rng.standard_normal(len(d0)), lambda f: band(f, 100, 3000) * reson(f, 650, 1.5, 1.5)); gh = gh / np.std(gh) + .2 * np.sin(2 * np.pi * 147 * d0)
clips['g_hvac'] = save('g_hvac', gh, 0.5)
# wheel flanges squealing round the street corners
sq = sum(a * np.sin(2 * np.pi * f * d0 * (1 + .01 * np.sin(2 * np.pi * r * d0)) + i) for i, (f, a, r) in enumerate([(2650, 1, 3.1), (3980, .5, 4.3), (5300, .25, 2.2)]))
sq = sq * (1 + .4 * np.sin(2 * np.pi * 7 * d0)) + .2 * fshape(rng.standard_normal(len(d0)), lambda f: band(f, 2000, 7000))
clips['tram_squeal'] = save('tram_squeal', sq, 0.5)
# a crash (a tram into a car): a heavy body thump, sheet steel buckling and ringing, crumpling and scraping, a little
# glass, loose bits clattering down. Kept mostly in the 150 Hz - 3 kHz a phone speaker plays, so it isn't a tinkle.
# Its own random stream, so the clips around it stay the same.
cr_rng = np.random.default_rng(4401)

def metal_modes(n, f0, decay, rg, spread=(1, 2.32, 3.71, 5.18, 6.93, 8.6)):
    """a struck steel panel: inharmonic partials, each dying away at its own rate (the high ones faster)"""
    tt = np.arange(n) / SR; y = np.zeros(n)
    for k, m in enumerate(spread):
        f = f0 * m * (1 + 0.03 * rg.standard_normal())
        if f > 6000: break
        y += np.sin(2 * np.pi * f * tt + rg.random() * 6) * np.exp(-tt / (decay / (1 + 0.45 * k))) / (1 + 0.5 * k)
    return y

def impact(n, rg, lo=60, hi=900, tau=0.11, weight=1.0):
    """the thump of a heavy hit: a low boom and a hollow mid-range thunk"""
    tt = np.arange(n) / SR; at = 1 - np.exp(-tt / 0.002)
    boom = lp(rg.standard_normal(n), 140) * np.exp(-tt / (tau * 1.6)) * 9
    sweep = np.sin(2 * np.pi * np.cumsum(55 + 70 * np.exp(-tt / 0.05)) / SR) * np.exp(-tt / (tau * 2)) * 1.6
    thunk = bp(rg.standard_normal(n), 180, hi) * np.exp(-tt / tau) * 3.2
    return (boom + sweep + thunk) * at * weight

def crunch(dur, rg, n_burst, t0, t1, fade, lo=250, hi=2600, ring=0.18):
    """buckling steel: bursts of filtered noise, each setting a panel ringing"""
    y = np.zeros(int(dur * SR))
    for k in range(n_burst):
        t = t0 + (t1 - t0) * rg.random() ** 1.6; i = int(t * SR); n = int((0.02 + 0.07 * rg.random()) * SR)
        if i + n >= len(y): continue
        fc = lo * (hi / lo) ** rg.random(); tt = np.arange(n) / SR
        y[i:i + n] += bp(rg.standard_normal(n), fc * .7, min(fc * 1.4, SR / 2 - 100)) * np.exp(-tt / (n / SR / 3)) * (1.2 + rg.random()) * np.exp(-t / fade)
        m = min(len(y) - i, int(ring * 4 * SR))
        y[i:i + m] += metal_modes(m, 160 + 520 * rg.random(), ring * (0.6 + rg.random()), rg) * (0.35 + 0.4 * rg.random()) * np.exp(-t / fade)
    return y

def crackle(dur, rg, n, t0, t1, fade, lo=900, hi=4500, amp=0.5):
    """crumpling and tearing: a dense rattle of tiny ticks"""
    y = np.zeros(int(dur * SR)); src = bp(rg.standard_normal(len(y)), lo, hi)
    for k in range(n):
        t = t0 + (t1 - t0) * rg.random() ** 1.3; i = int(t * SR); m = int((0.003 + 0.01 * rg.random()) * SR)
        if i + m < len(y): y[i:i + m] += src[i:i + m] * np.exp(-np.arange(m) / m * 3) * amp * np.exp(-t / fade) * (0.5 + rg.random())
    return y

def debris(dur, rg, times):
    """bits landing: small clanks and knocks"""
    y = np.zeros(int(dur * SR))
    for t, a in times:
        i = int(t * SR); m = min(len(y) - i, int(0.35 * SR))
        if m <= 0: continue
        tt = np.arange(m) / SR
        y[i:i + m] += (bp(rg.standard_normal(m), 300, 1800) * np.exp(-tt / 0.02) * 1.5 + metal_modes(m, 380 + 900 * rg.random(), 0.07, rg) * 0.7) * a
    return y

dc = t_(2.4); n = len(dc)
cr = impact(n, cr_rng, tau=0.12)
cr += crunch(2.4, cr_rng, 34, 0.0, 0.75, 0.35)
cr += crackle(2.4, cr_rng, 420, 0.01, 0.9, 0.3)
# the bodies grinding along each other for a moment
cr += bp(cr_rng.standard_normal(n), 500, 2200) * (1 + 0.8 * lp(cr_rng.standard_normal(n), 30) * 8) * np.clip(dc / .03, 0, 1) * np.exp(-dc / 0.22) * 0.55
# a side window bursting: a short hiss of grit and a few chips, well under the metal
gl = np.zeros(n); i0 = int(0.05 * SR)
gl[i0:] += bp(cr_rng.standard_normal(n - i0), 2500, 6500) * np.exp(-dc[:n - i0] / 0.09) * 0.35
for k in range(14):
    i = int((0.06 + 0.5 * cr_rng.random()) * SR); m = int(0.03 * SR); tt = np.arange(m) / SR
    gl[i:i + m] += bp(cr_rng.standard_normal(m), 2200, 5000) * np.exp(-tt / 0.006) * 0.25
cr += gl
cr += debris(2.4, cr_rng, [(0.55, .7), (0.78, .5), (0.96, .45), (1.25, .35), (1.6, .22)])
cr = lp(cr, 7000)
cr *= np.clip((2.4 - dc) / 0.3, 0, 1)
clips['crash'] = save('crash', cr, 0.95, rms=0.33)
# a car's horn
dh = t_(.7); ch = sum(a * np.sin(2 * np.pi * f * h * dh) for f in [415, 498] for h, a in [(1, 1), (2, .6), (3, .45), (4, .3), (5, .2)])
ch = ch * np.clip(dh / .02, 0, 1) * np.clip((.7 - dh) / .05, 0, 1)
clips['car_horn'] = save('car_horn', ch, 0.7)

# a derailment: the wheels dropping off the rail and the train ploughing on through the ballast. A heavy hit, then a
# long roar of steel grinding on sleepers and stones, the wheels screaming, couplings banging, stones spraying, and a
# final lurch as it stops.
dr_rng = np.random.default_rng(5502)
dd = t_(4.2); n = len(dd)
dr = impact(n, dr_rng, tau=0.16, hi=1100, weight=1.3)
dr += crunch(4.2, dr_rng, 40, 0.0, 1.0, 0.6, lo=200, hi=2200, ring=0.25)
plough = np.clip(dd / 0.15, 0, 1) * np.clip((3.6 - dd) / 1.4, 0, 1) ** 1.5
rough = 1 + 1.4 * np.abs(lp(dr_rng.standard_normal(n), 18)) * 10
dr += bp(dr_rng.standard_normal(n), 350, 2400) * rough * plough * 0.9                 # steel grinding over the sleepers
dr += lp(dr_rng.standard_normal(n), 220) * (1 + 0.6 * np.sin(2 * np.pi * 7.5 * dd)) * plough * 3.5   # the rumble underneath
# the wheels screaming as they slide, wavering in pitch, dying away as it slows
fs = 1450 * (1 - 0.35 * dd / 4.2) * (1 + 0.025 * lp(dr_rng.standard_normal(n), 6) * 20)
sq = np.sin(2 * np.pi * np.cumsum(fs) / SR) + 0.45 * np.sin(2 * np.pi * np.cumsum(fs * 1.62) / SR)
dr += sq * plough * np.clip((dd - 0.15) / 0.3, 0, 1) * (0.5 + 0.5 * np.abs(lp(dr_rng.standard_normal(n), 3) * 12).clip(0, 1)) * 0.28
dr += crackle(4.2, dr_rng, 900, 0.1, 3.4, 1.6, lo=1200, hi=5000, amp=0.38)          # stones thrown up
dr += debris(4.2, dr_rng, [(0.45, .9), (0.8, .8), (1.15, .7), (1.5, .75), (1.9, .6), (2.4, .55), (2.9, .5), (3.35, .6)])   # couplings and buffers banging
last = int(3.45 * SR); dr[last:] += impact(n - last, dr_rng, tau=0.14, weight=0.7)   # the last lurch as it stops
dr = lp(dr, 7000) * np.clip((4.2 - dd) / 0.5, 0, 1)
clips['derail'] = save('derail', dr, 0.95, rms=0.33)

# the Big Boy's own whistle: UP's deep six-chime, a rich chord low in pitch, so it is built with strong overtones to
# carry on a phone speaker (it used to be the A3's chime pitched down, which lost nearly all of it)
clips['horn_bigboy'] = save('horn_bigboy', steam_whistle([233.1, 277.2, 311.1, 349.2], harm=(1, 0.85, 0.7, 0.52, 0.36, 0.22, 0.12), breath_k=0.5), rms=0.32)

# ---------- the San Francisco cable car (added at the end so the other clips stay the same) ----------
cc_rng = np.random.default_rng(1873)
# the bell: a cast brass bell under the roof over the gripman, rung with a rope in the syncopated rhythms the gripmen
# are known for; a bright clang with strong inharmonic partials that cut through the street (and a phone speaker)
cc_one = bell_strike(1180, [(1, 1, 1), (1.19, .5, .8), (1.5, .35, .6), (2.0, .55, .5), (2.52, .3, .35), (3.06, .22, .25), (4.1, .12, .18)], 1.3, .42, 1.6)
cc_rhythm = [0, .17, .52, .69, .86, 1.24, 1.41, 1.76, 1.93, 2.10, 2.45, 2.80, 2.97, 3.32, 3.49, 3.66]
clips['horn_cablecar'] = save('horn_cablecar', strikes([(t0, [1, .8, .95, .75, .85][k % 5]) for k, t0 in enumerate(cc_rhythm)], 4.2, cc_one), rms=0.28)
d4 = t_(4.0); n4 = len(d4)
def ticks(n, times, lo, hi, tau, amps):
    x = np.zeros(n)
    for tt, a in zip(times, amps):
        i = int(tt * SR) % n; m = int(.04 * SR); k = np.arange(m)
        x[(i + k) % n] += a * bp(cc_rng.standard_normal(m), lo, hi) * np.exp(-k / SR / tau)
    return x
# the cable running in its conduit under the slot, always moving at 9.5 mph: the whirr of the steel rope over the sheaves,
# a low singing hum, the sheaves' bearings ticking past (heard whether the car moves or not)
cab = fshape(cc_rng.standard_normal(n4), lambda f: band(f, 250, 1400) * reson(f, 520, 3, 2.5) * reson(f, 880, 5, 1.2))
cab = cab / np.std(cab) * (1 + .18 * np.sin(2 * np.pi * .5 * d4))
cab += sum(a * np.sin(2 * np.pi * f * d4 + i) for i, (f, a) in enumerate([(165, .5), (330, .45), (495, .3), (660, .18)]))
cab += ticks(n4, np.arange(0, 4.0, 0.4) + cc_rng.uniform(0, .05, 10), 700, 3200, .008, cc_rng.uniform(.6, 1.4, 10)) * 2.5
clips['cc_cable'] = save('cc_cable', cab, 0.6)
# gripping: the jaws clamped on the moving rope, a gritty rasp and groan through the car, the splices thumping past
gr = fshape(cc_rng.standard_normal(n4), lambda f: band(f, 400, 2600) * reson(f, 1100, 4, 2))
gr = gr / np.std(gr) * (1 + .35 * np.sin(2 * np.pi * 11 * d4))
gr += sum(a * np.sin(2 * np.pi * f * d4 + i) for i, (f, a) in enumerate([(260, .6), (520, .4), (780, .25), (1300, .12)]))
gr += ticks(n4, [0.3, 1.3, 2.3, 3.3], 200, 1200, .03, [1.2, 1, 1.1, .9]) * 3
clips['cc_grip'] = save('cc_grip', gr, 0.55)
# small iron wheels rolling on the street rails, the body rattling on its trucks
d2 = t_(2.0); n2 = len(d2)
ro = fshape(cc_rng.standard_normal(n2), lambda f: band(f, 180, 1500) * reson(f, 380, 2, 2) * reson(f, 1200, 6, 1))
ro = ro / np.std(ro) * (1 + .3 * np.abs(np.sin(2 * np.pi * 3 * d2)))
ro += ticks(n2, cc_rng.uniform(0, 2.0, 14), 1500, 4000, .005, cc_rng.uniform(.3, 1, 14)) * 1.5
clips['cc_roll'] = save('cc_roll', ro, 0.55)
# the brakes: iron shoes on the wheels and the pine track-brake blocks pressed onto the rails, groaning and creaking
bk = fshape(cc_rng.standard_normal(n2), lambda f: band(f, 300, 2200) * reson(f, 700, 4, 3) * reson(f, 1450, 6, 1.5))
bk = bk / np.std(bk) * (1 + .5 * np.sin(2 * np.pi * 7 * d2) ** 2)
bk += .6 * np.sin(2 * np.pi * 420 * d2 + 3 * np.sin(2 * np.pi * 2 * d2)) * (1 + .5 * np.sin(2 * np.pi * 5 * d2))
clips['cc_brake'] = save('cc_brake', bk, 0.5)
# the grip lever pulled back: the pawl clicking over the quadrant's teeth, the jaws biting the rope, a short squeal
dg = t_(1.0); ng = len(dg)
go = ticks(ng, [0, .07, .14, .21], 900, 3500, .006, [1, .9, .9, .8]) * 2
i0 = int(.26 * SR); k = np.arange(ng - i0); go[i0:] += (impact(ng - i0, cc_rng, lo=90, hi=900, tau=.05, weight=.8) + .7 * np.sin(2 * np.pi * 1150 * k / SR) * np.exp(-k / SR / .18) * np.clip(k / SR / .02, 0, 1))
clips['cc_grip_on'] = save('cc_grip_on', go, 0.8, rms=0.3)
# let go: the lever thrown forward over the teeth, the jaws opening with a clunk, the brake blocks dropping on the rails
gf = ticks(ng, [0, .06, .12, .18], 900, 3500, .006, [.9, .9, .8, .8]) * 2
i0 = int(.22 * SR); gf[i0:] += impact(ng - i0, cc_rng, lo=70, hi=700, tau=.07, weight=.9)
i1 = int(.42 * SR); gf[i1:] += ticks(ng - i1, [0, .05], 300, 1800, .03, [1.3, .8]) * 2
clips['cc_grip_off'] = save('cc_grip_off', gf, 0.8, rms=0.3)

# the photo stop: the camera's mirror going up, the shutter, the film winding on
ph_rng = np.random.default_rng(1898); nph = int(.75 * SR)
ph = ticks(nph, [0, .055], 700, 5200, .008, [1, .85]) * 2
i0 = int(.16 * SR); ph[i0:] += ticks(nph - i0, [k * .024 for k in range(16)], 1500, 4800, .004, [.22] * 16) * 2
clips['shutter'] = save('shutter', ph, 0.7, rms=0.2)

# the NR class: five loud chimes, brassy and open, for the level crossings of the Nullarbor
clips['horn_nrclass'] = save('horn_nrclass', horn([293.7, 349.2, 440.0, 523.3, 587.3], 4.0, 0.06, 0.07, [1, 0.85, 0.7, 0.55, 0.42, 0.32, 0.22, 0.15, 0.1, 0.07],
                                           0.04, [(850, 1.6, 7), (1800, 2, 5), (3000, 2.5, 3)], vib=(3.2, 0.0012), rough=0.12), rms=0.3)

# the Black Five: Stanier's low hooter, one deep hoarse note (with the overtones a phone speaker needs)
clips['horn_black5'] = save('horn_black5', steam_whistle([261.6, 264.0], harm=(1, 0.9, 0.7, 0.5, 0.36, 0.22, 0.12), breath_k=0.9), rms=0.3)

# the GP40: a North American five-chime horn, the B major sixth heard on passenger engines
clips['horn_gp40'] = save('horn_gp40', horn([311.1, 370.0, 415.3, 493.9, 622.3], 4.0, 0.05, 0.08, [1, 0.8, 0.66, 0.5, 0.4, 0.3, 0.22, 0.15, 0.1, 0.07],
                                       0.04, [(900, 1.6, 7), (1900, 2, 5), (3100, 2.5, 3)], vib=(3.6, 0.0014), rough=0.1), rms=0.3)

# Fortescue 601: a big three-chime air horn, low and broad
clips['horn_fortescue'] = save('horn_fortescue', horn([277.2, 329.6, 440.0], 4.0, 0.06, 0.07, [1, 0.88, 0.72, 0.56, 0.44, 0.32, 0.22, 0.15, 0.1, 0.07],
                                       0.04, [(820, 1.6, 7), (1700, 2, 5), (2900, 2.5, 3)], vib=(3.0, 0.0012), rough=0.12), rms=0.3)

# the guard's pea whistle, for the steam trains' notices (they have no electronic tones): one long blast, or two short pips
def pea_whistle(blasts, dur, seed):
    r = np.random.default_rng(seed); n = int(dur * SR); y = np.zeros(n)
    for a, b in blasts:
        m = int((b - a) * SR); t = np.arange(m) / SR; env = np.clip(t / .018, 0, 1) * np.clip((b - a - t) / .05, 0, 1)
        trill = .5 + .5 * np.sin(2 * np.pi * (31 * t + 5 * t * t) + .6 * np.sin(2 * np.pi * 3.1 * t))   # the pea going round
        ph = 2 * np.pi * np.cumsum(2560 + 130 * trill + 60 * np.clip(t / .05, 0, 1)) / SR
        tone = np.sin(ph) + .22 * np.sin(2 * ph) + .8 * np.sin(ph * 1.092 + 1)   # two chambers a shade apart
        air = bp(r.standard_normal(m), 1900, 5200)
        i = int(a * SR); y[i:i + m] += env * ((.45 + .55 * trill) * tone + .5 * air)
    return y
clips['guard'] = save('guard', pea_whistle([(0, .62)], .7, 1830), 0.55, rms=0.2)
clips['guard2'] = save('guard2', pea_whistle([(0, .13), (.21, .36)], .42, 1831), 0.55, rms=0.2)

# the Jupiter: the plain bell whistle of the 1860s, one high clear note with plenty of steam in it
clips['horn_jupiter'] = save('horn_jupiter', steam_whistle([587.3, 591.0], harm=(1, 0.5, 0.26, 0.12, 0.06), breath_k=1.25), rms=0.3)

meta_p = os.path.join(OUT, 'sounds.json')
meta = json.load(open(meta_p))
for k in clips:
    meta['clips'][k] = {'gain': 1}
meta['rate'] = SR
json.dump(meta, open(meta_p, 'w'))
print('made', len(clips), 'sounds')
