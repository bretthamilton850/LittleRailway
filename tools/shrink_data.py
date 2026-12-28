#!/usr/bin/env python3
"""Pack the game's data (godot/data) tighter without changing any of it: the pictures (.pngd, PNGs) stay the same to the
pixel and in the same colour format, the meshes (.bin, zlib arrays listed in the .json beside them) the same to the byte.
The APK has to stay under 400 MB to be sent through the chat: run this before a release.
  pip install pyoxipng;  python3 tools/shrink_data.py [route ...]"""
import glob, io, json, os, sys, zlib
from concurrent.futures import ProcessPoolExecutor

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

def records(o, out):
    """every [offset, packed size, raw size, count, kind] in the .json"""
    if isinstance(o, dict):
        for x in o.values(): records(x, out)
    elif isinstance(o, list):
        if len(o) == 5 and isinstance(o[4], str) and all(isinstance(x, int) for x in o[:4]): out.append(o)
        else:
            for x in o:
                if isinstance(x, (list, dict)): records(x, out)
    return out

def meshes(f):
    a = open(f, 'rb').read(); js = f[:-4] + '.json'; d = json.load(open(js)); R = records(d, [])
    at = {}; new = bytearray(); end = 0
    for o, z in sorted({(r[0], r[1]) for r in R}):
        assert o == end, f'{f}: bytes at {end} that no record owns'   # so nothing can be missed
        end = o + z; raw = zlib.decompress(a[o:end]); p = zlib.compress(raw, 9)
        if len(p) >= z: p = a[o:end]
        assert zlib.decompress(p) == raw
        at[o] = (len(new), len(p)); new += p
    assert end == len(a), f'{f}: {len(a) - end} bytes at the end that no record owns'
    if len(new) >= len(a): return len(a), len(a)
    for r in R: r[0], r[1] = at[r[0]]
    open(f, 'wb').write(new); json.dump(d, open(js, 'w'), separators=(',', ':'))
    return len(a), len(new)

if __name__ == '__main__':
    want = lambda f: len(sys.argv) < 2 or any(os.path.basename(f).startswith(a) for a in sys.argv[1:])
    with ProcessPoolExecutor() as p:
        for fn, what in ((meshes, '*.bin'), (picture, '**/*.pngd')):
            fs = [f for f in sorted(glob.glob(os.path.join(ROOT, what), recursive=True)) if want(f)]
            r = list(p.map(fn, fs))
            print(f'{len(fs)} {what}: {sum(a for a, _ in r) / 1e6:.1f} -> {sum(b for _, b in r) / 1e6:.1f} MB', flush=True)
