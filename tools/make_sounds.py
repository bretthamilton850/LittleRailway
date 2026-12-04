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

meta_p = os.path.join(OUT, 'sounds.json')
meta = json.load(open(meta_p))
for k in clips:
    meta['clips'][k] = {'gain': 1}
meta['rate'] = SR
json.dump(meta, open(meta_p, 'w'))
print('made', len(clips), 'sounds')
