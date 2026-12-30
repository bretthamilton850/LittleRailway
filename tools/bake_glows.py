"""Finds the lamps in the baked routes and writes where they are, for the glow round them at night (godot/scripts/glows.gd).

A lamp is a small thing that gives off its own light (`e` in models/): .75 or more and up to 2.6 m across, or from .28 and less
than a metre (the bigger faint ones are lit windows, which the materials brighten by themselves). Read back from
the baked .bin, so any route can be done without exporting it again; export_godot.py runs it after each route it exports.

    python3 tools/bake_glows.py            every route
    python3 tools/bake_glows.py rathole    only these

<route>_glow.json: {"n": how many, "d": [x, y, z, red, green, blue, size, light, ...]}, x y z and size in tenths of a metre,
colours 0-255, light e x 10. Lamps closer together than a metre and a half count as one.
"""
import glob, json, os, sys
import numpy as np
from packing import unpack

DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'godot', 'data')
E_MIN, SIZE_MAX, NEAR = 0.28, 2.6, 1.5
KT = {'v3': (np.float32, 3), 'v2': (np.float32, 2), 'f32': (np.float32, 1), 'i32': (np.int32, 1), 'c8': (np.uint8, 4)}


def arr(b, rec):
    dt, k = KT[rec[4]]
    a = np.frombuffer(unpack(b[rec[0]:rec[0] + rec[1]]), dt)
    return a.reshape(-1, k) if k > 1 else a


def lamps_in(P, C, M, I):
    """The separate glowing pieces of a mesh: (middle, colour, size, light) of each."""
    T = I.reshape(-1, 3)
    e = M[:, 1]
    T = T[(e[T] >= E_MIN).all(axis=1)]
    if not len(T):
        return []
    # join triangles that touch: vertices at the same place are one (each face has its own corners)
    used, inv = np.unique(T.ravel(), return_inverse=True)
    pos = np.round(P[used] * 50).astype(np.int64)
    _, w = np.unique(pos, axis=0, return_inverse=True)
    w = w.ravel()
    par = np.arange(w.max() + 1)

    def find(a):
        while par[a] != a:
            par[a] = par[par[a]]
            a = par[a]
        return a
    for a, b, c in w[inv].reshape(-1, 3):
        ra, rb, rc = find(a), find(b), find(c)
        par[rb] = ra
        par[find(rc)] = ra
    root = np.array([find(a) for a in w])
    out = []
    order = np.argsort(root, kind='stable')
    cuts = np.flatnonzero(np.diff(root[order])) + 1
    for g in np.split(order, cuts):
        v = used[g]
        p = P[v]
        lo, hi = p.min(0), p.max(0)
        size = float((hi - lo).max())
        if size > SIZE_MAX or size < 0.02:
            continue
        ev = float(e[v].mean())
        if ev < 0.75 and size > 1.0:
            continue
        col = (C[v, :3].astype(np.float32) / 255.0) ** 2   # (stored with a square-root curve)
        cm = col.mean(0)
        if ev < 0.75 and cm[1] < 0.25 * cm[0]:   # an unlit red lens
            continue
        out.append(((lo + hi) / 2, cm, size, max(ev, 1.0)))
    return out


def ground(meta, b):
    hf = meta['hf']
    H = arr(b, hf['HF']).reshape(hf['GNZ'] + 1, hf['GNX'] + 1)
    x0, z0, t = hf['GX0'], hf['GZ0'], hf['TST']

    def at(x, z):
        c = min(max(int((x - x0) / t), 0), hf['GNX']); r = min(max(int((z - z0) / t), 0), hf['GNZ'])
        return H[r, c]
    return at


def bake(name):
    meta = json.load(open(os.path.join(DATA, name + '.json')))
    if 'chunks' not in meta:
        return None
    b = open(os.path.join(DATA, name + '.bin'), 'rb').read()
    found = []
    for c in meta['chunks']:
        if c.get('terrain') or c.get('water'):
            continue
        M = arr(b, c['m'])
        if not (M[:, 1] >= E_MIN).any():
            continue
        far = bool(c.get('far'))
        if far:
            continue
        found += lamps_in(arr(b, c['p']), arr(b, c['c']), M, arr(b, c['i']))
    at = ground(meta, b)
    found = [f for f in found if f[0][1] > at(f[0][0], f[0][2]) - 1.5]   # not those down in the tunnels
    # near neighbours are one lamp
    grid, keep = {}, []
    for p, col, size, e in sorted(found, key=lambda f: -f[3] * f[2]):
        k = tuple(int(v // NEAR) for v in p)
        near = False
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    for q in grid.get((k[0] + dx, k[1] + dy, k[2] + dz), ()):
                        near = near or float(np.linalg.norm(q - p)) < NEAR
        if near:
            continue
        grid.setdefault(k, []).append(p)
        keep.append((p, col, size, e))
    d = []
    for p, col, size, e in keep:
        c = col / max(float(col.max()), 1e-3)
        d += [int(round(v * 10)) for v in p] + [int(round(v * 255)) for v in c] + [max(1, int(round(size * 10))), int(round(min(e, 5) * 10))]
    json.dump({'n': len(keep), 'd': d}, open(os.path.join(DATA, name + '_glow.json'), 'w'), separators=(',', ':'))
    return len(keep)


if __name__ == '__main__':
    names = sys.argv[1:] or sorted(os.path.basename(f)[:-5] for f in glob.glob(os.path.join(DATA, '*.json')) if not f.endswith('_glow.json'))
    for n in names:
        k = bake(n)
        if k is not None:
            print(f'{n:14s} {k:5d} lamps')
