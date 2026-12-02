"""Rain (a seamless loop) and two thunder claps for the weather, written alongside the other game sounds."""
import json, os
import numpy as np
from scipy import signal

SR = 32000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'godot', 'data', 'snd')
rng = np.random.default_rng(91)

def save(name, x, peak=0.9, rms=0.24):
    x = np.asarray(x, np.float64)
    r = np.sqrt(np.mean(x ** 2)) or 1
    x = np.tanh(x / r * rms / peak * 1.3) * peak
    (np.clip(x, -1, 1) * 32767).astype('<i2').tofile(os.path.join(OUT, name + '.pcm'))

def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'lowpass', fs=SR, output='sos'), x)

# rain: a hiss of fine drops plus scattered heavier patters, made seamless by cross-fading the ends
dur = 6.0; n = int(SR * dur); xf = int(SR * 0.5)
hiss = bp(rng.standard_normal(n + xf), 900, 7000) * 0.6 + lp(rng.standard_normal(n + xf), 500) * 0.25
pat = np.zeros(n + xf)
for _ in range(int(dur * 260)):
    i = rng.integers(0, n + xf - 400); a = rng.uniform(.2, 1.0)
    pat[i:i + 400] += a * np.exp(-np.arange(400) / rng.uniform(15, 60)) * rng.standard_normal(400)
pat = bp(pat, 1500, 9000)
x = hiss + pat * 0.7
w = np.linspace(0, 1, xf)
loop = x[:n].copy(); loop[:xf] = x[:xf] * w + x[n:n + xf] * (1 - w)
save('rain', loop, rms=0.2)

# thunder: a sharp crack that rolls away into a long low rumble
for k in range(2):
    d = 4.5 + k
    t = np.arange(int(SR * d)) / SR
    crack = bp(rng.standard_normal(len(t)), 200, 3000) * np.exp(-t / (0.08 + 0.05 * k))
    roll = lp(rng.standard_normal(len(t)), 120 + 60 * k, 3) * (np.minimum(t / 0.15, 1) * np.exp(-t / (1.2 + 0.4 * k)))
    roll *= 1 + 0.6 * np.sin(2 * np.pi * (1.3 + k * .4) * t) * np.exp(-t / 2)
    save('thunder%d' % k, crack * 0.6 + roll * 2.2, rms=0.3)

meta_p = os.path.join(OUT, 'sounds.json')
meta = json.load(open(meta_p))
for k in ['rain', 'thunder0', 'thunder1']:
    meta['clips'][k] = {'gain': 1}
json.dump(meta, open(meta_p, 'w'))
print('made weather sounds')
