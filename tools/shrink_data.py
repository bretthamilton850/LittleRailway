#!/usr/bin/env python3
"""Pack the game's data (godot/data) tighter without changing how any of it looks: the pictures (.pngd, PNGs) stay the
same to the pixel and in the same colour format; the meshes (.bin, packed arrays listed in the .json beside them) lose
only digits far too small to see (`meshes`).
The APK has to stay under 400 MB to be sent through the chat: run this before a release.
  pip install pyoxipng zstandard;  python3 tools/shrink_data.py [route ...]"""
import glob, io, json, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from packing import pack, unpack

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'godot', 'data'))

def picture(f):
    import oxipng
    from PIL import Image
    a = open(f, 'rb').read()
    if a[:4] != b'\x89PNG': return len(a), len(a)
    b = oxipng.optimize_from_memory(a, level=4, bit_depth_reduction=False, color_type_reduction=False,
                                    palette_reduction=False, grayscale_reduction=False)
    if len(b) >= len(a): return len(a), len(a)
    x, y = Image.open(io.BytesIO(a)), Image.open(io.BytesIO(b))
    assert x.mode == y.mode and x.size == y.size and x.tobytes() == y.tobytes(), f
    open(f, 'wb').write(b)
    return len(a), len(b)

def records(o, out, key=''):
    """every [offset, packed size, raw size, count, kind] in the .json, with the name it goes by"""
    if isinstance(o, dict):
        for k, x in o.items(): records(x, out, k)
    elif isinstance(o, list):
        if len(o) == 5 and isinstance(o[4], str) and all(isinstance(x, int) for x in o[:4]): out.append((key, o))
        else:
            for x in o:
                if isinstance(x, (list, dict)): records(x, out, key)
    return out

def meshes(f):
    """normals to 1/512 (a tenth of a degree), places to half a millimetre (an eighth of one on the vehicles): far finer than can
    be seen, and the numbers' last, random digits are what packs worst. Everything else keeps every byte."""
    a = open(f, 'rb').read(); js = f[:-4] + '.json'; d = json.load(open(js)); R = records(d, [])
    step = {'n': 512, 'p': 8192 if os.path.basename(f) == 'vehicles.bin' else 2048}
    names = {}
    for k, r in R: names.setdefault(r[0], set()).add(k if r[4] == 'v3' else '')
    at = {}; new = bytearray(); end = 0
    for o, z in sorted({(r[0], r[1]) for _, r in R}):
        assert o == end, f'{f}: bytes at {end} that no record owns'   # so nothing can be missed
        end = o + z; raw = unpack(a[o:end])
        if len(names[o]) == 1 and (k := next(iter(names[o]))) in step:
            v = np.frombuffer(raw, np.float32).astype(np.float64); w = (np.round(v * step[k]) / step[k] + 0.0).astype(np.float32)
            assert np.abs(v - w).max(initial=0) <= .51 / step[k] + 1e-3 * (k == 'p'); raw = w.tobytes()
        p = pack(raw, 20); at[o] = (len(new), len(p)); new += p
    assert end == len(a), f'{f}: {len(a) - end} bytes at the end that no record owns'
    for _, r in R: r[0], r[1] = at[r[0]]
    open(f, 'wb').write(new); json.dump(d, open(js, 'w'), separators=(',', ':'))
    return len(a), len(new)

if __name__ == '__main__':
    want = lambda f: len(sys.argv) < 2 or any(os.path.basename(f).startswith(a) for a in sys.argv[1:])
    with ProcessPoolExecutor() as p:
        for fn, what in ((meshes, '*.bin'), (picture, '**/*.pngd')):
            fs = [f for f in sorted(glob.glob(os.path.join(ROOT, what), recursive=True)) if want(f)]
            r = list(p.map(fn, fs))
            print(f'{len(fs)} {what}: {sum(a for a, _ in r) / 1e6:.1f} -> {sum(b for _, b in r) / 1e6:.1f} MB', flush=True)
