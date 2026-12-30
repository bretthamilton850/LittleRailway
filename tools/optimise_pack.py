#!/usr/bin/env python3
"""Cut draw calls in an exported Godot pack without changing what is drawn.

  * static scenery chunks with the same material are merged into one mesh per 512 m cell
  * tree tiles that share a mesh are merged into one MultiMesh per 384 m cell

usage: optimise_pack.py godot/data/<name>   (rewrites <name>.json and <name>.bin)
"""
import json, sys
import numpy as np
from packing import pack, unpack

KINDS = {'v3': (np.float32, 3), 'v2': (np.float32, 2), 'f32': (np.float32, 1), 'i32': (np.int32, 1), 'c8': (np.uint8, 4)}
GEO = ('p', 'n', 'c', 'm', 'u', 'i')
CHUNK_CELL = 512.0
TREE_CELL = 384.0
MAX_VERTS = 60000


def is_rec(x):
    return isinstance(x, list) and len(x) == 5 and isinstance(x[4], str) and x[4] in KINDS and all(isinstance(v, (int, float)) for v in x[:4])


class Pack:
    def __init__(self, base):
        self.base = base
        self.meta = json.load(open(base + '.json'))
        self.bin = open(base + '.bin', 'rb').read()
        self.parts = []
        self.off = 0
        self.copied = {}

    def get(self, rec):
        o, z, raw, cnt, kind = rec
        dt, w = KINDS[kind]
        a = np.frombuffer(unpack(self.bin[int(o):int(o) + int(z)]), dtype=dt)
        return a.reshape(-1, w) if w > 1 else a

    def put(self, a, kind):
        """new data goes on the end of the old bin; the final remap copies whatever is still used into a fresh one"""
        raw = np.ascontiguousarray(a).tobytes()
        z = pack(raw)
        rec = [len(self.bin), len(z), len(raw), len(raw) // {'v3': 12, 'v2': 8, 'f32': 4, 'i32': 4, 'c8': 4}[kind], kind]
        self.bin += z
        return rec

    def copy(self, rec):
        k = int(rec[0])
        if k not in self.copied:
            z = self.bin[k:k + int(rec[1])]
            self.copied[k] = [self.off] + list(rec[1:])
            self.parts.append(z)
            self.off += len(z)
        return list(self.copied[k])

    def remap(self, x):
        if is_rec(x):
            return self.copy(x)
        if isinstance(x, list):
            return [self.remap(v) for v in x]
        if isinstance(x, dict):
            return {k: self.remap(v) for k, v in x.items()}
        return x


def mat_key(r):
    return json.dumps({k: v for k, v in r.items() if k not in GEO + ('aabb', 'inst')}, sort_keys=True) + ('|u' if 'u' in r else '')


def split_chunk(P, c):
    """cut a chunk into CHUNK_CELL pieces by triangle centre, so a pack optimised with bigger cells can be re-cut"""
    if 'aabb' not in c or c.get('far'):   # far meshes are drawn whole at any distance
        return [c]
    b = c['aabb']
    if b[3] <= CHUNK_CELL * 1.05 and b[5] <= CHUNK_CELL * 1.05:
        return [c]
    pos = P.get(c['p']).reshape(-1, 3)
    idx = P.get(c['i']).reshape(-1, 3)
    cen = pos[idx].mean(axis=1)
    cx = np.floor(cen[:, 0] / CHUNK_CELL).astype(int)
    cz = np.floor(cen[:, 2] / CHUNK_CELL).astype(int)
    keys = cx * 100003 + cz
    arrs = {k: P.get(c[k]) for k in GEO if k in c and k != 'i'}
    out = []
    for key in np.unique(keys):
        tri = idx[keys == key]
        used, inv = np.unique(tri.ravel(), return_inverse=True)
        m = {k: v for k, v in c.items() if k not in GEO + ('aabb',)}
        for k, a in arrs.items():
            m[k] = P.put(a[used], c[k][4])
        m['i'] = P.put(inv.astype(np.int32), 'i32')
        pp = pos[used]
        lo, hi = pp.min(axis=0), pp.max(axis=0)
        m['aabb'] = [float(lo[0]), float(lo[1]), float(lo[2]), float(hi[0] - lo[0]), float(hi[1] - lo[1]), float(hi[2] - lo[2])]
        out.append(m)
    return out


def merge_chunks(P, chunks):
    groups = {}
    keep = []
    chunks = [piece for c in chunks for piece in split_chunk(P, c)]
    for c in chunks:
        if 'aabb' not in c or c.get('far'):
            keep.append(c)
            continue
        b = c['aabb']
        cx, cz = b[0] + b[3] / 2, b[2] + b[5] / 2
        key = (mat_key(c), int(np.floor(cx / CHUNK_CELL)), int(np.floor(cz / CHUNK_CELL)))
        groups.setdefault(key, []).append(c)
    out = list(keep)
    for key, rs in groups.items():
        if len(rs) == 1:
            out.append(rs[0])
            continue
        # split into batches below the vertex cap
        batch, nv = [], 0
        batches = []
        for r in rs:
            v = int(r['p'][3])
            if batch and nv + v > MAX_VERTS:
                batches.append(batch)
                batch, nv = [], 0
            batch.append(r)
            nv += v
        if batch:
            batches.append(batch)
        for bt in batches:
            if len(bt) == 1:
                out.append(bt[0])
                continue
            arrs = {k: [] for k in GEO if k in bt[0]}
            base = 0
            lo = np.array([1e30] * 3)
            hi = np.array([-1e30] * 3)
            for r in bt:
                for k in arrs:
                    a = P.get(r[k])
                    if k == 'i':
                        a = a + base
                    arrs[k].append(a)
                base += int(r['p'][3])
                b = r['aabb']
                lo = np.minimum(lo, b[:3])
                hi = np.maximum(hi, [b[0] + b[3], b[1] + b[4], b[2] + b[5]])
            m = {k: v for k, v in bt[0].items() if k not in GEO + ('aabb',)}
            for k, parts in arrs.items():
                m[k] = P.put(np.concatenate(parts), bt[0][k][4])
            m['aabb'] = [float(lo[0]), float(lo[1]), float(lo[2]), float(hi[0] - lo[0]), float(hi[1] - lo[1]), float(hi[2] - lo[2])]
            out.append(m)
    return out


def merge_trees(P, meshes, trees):
    groups = {}
    keep = []
    for t in trees:
        r = meshes[t]
        if r is None or 'inst' not in r or r['inst'].get('dyn'):
            keep.append(t)
            continue
        key = json.dumps({k: v for k, v in r.items() if k != 'inst'}, sort_keys=True)
        groups.setdefault(key, []).append(t)
    new = list(keep)
    dropped = set()
    for key, ts in groups.items():
        r0 = meshes[ts[0]]
        bufs = [P.get(meshes[t]['inst']['buf']).reshape(-1, 16) for t in ts]
        allb = np.concatenate(bufs)
        cx = np.floor(allb[:, 3] / TREE_CELL).astype(int)
        cz = np.floor(allb[:, 11] / TREE_CELL).astype(int)
        cells = {}
        for i, k in enumerate(zip(cx, cz)):
            cells.setdefault(k, []).append(i)
        for k, idx in cells.items():
            sub = allb[idx]
            rec = {kk: vv for kk, vv in r0.items() if kk != 'inst'}
            rec['inst'] = {'buf': P.put(sub.astype(np.float32).ravel(), 'f32'), 'n': len(idx), 'dyn': False}
            meshes.append(rec)
            new.append(len(meshes) - 1)
        dropped.update(ts)
    return new, dropped


def optimise(base):
    P = Pack(base)
    M = P.meta
    n_ch, n_tr = len(M['chunks']), len(M['trees'])
    M['chunks'] = merge_chunks(P, M['chunks'])
    meshes = list(M['meshes'])
    trees, dropped = merge_trees(P, meshes, M['trees'])
    for i in dropped:
        meshes[i] = None
    M['meshes'] = meshes
    M['trees'] = trees
    out = P.remap(M)
    old = len(P.bin)
    with open(base + '.bin', 'wb') as f:
        f.write(b''.join(P.parts))
    with open(base + '.json', 'w') as f:
        json.dump(out, f, separators=(',', ':'))
    print('%s: chunks %d -> %d, tree tiles %d -> %d, bin %.1f -> %.1f MB' % (base, n_ch, len(out['chunks']), n_tr, len(out['trees']), old / 1e6, P.off / 1e6))


if __name__ == '__main__':
    for b in sys.argv[1:]:
        optimise(b)
