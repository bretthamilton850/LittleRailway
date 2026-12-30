#!/usr/bin/env python3
"""Check that every station fits the longest train its route can see.

Each engine and route has a category (passenger, freight, tram). A route is worked by every engine
of its category, and stations must take MAX_WAGONS coaches behind the longest of them. Reads the exported data
in godot/data, so run tools/export_godot.py first.

    python3 tools/check_platforms.py
"""
import json, os, sys
import numpy as np
from packing import unpack

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'godot', 'data')
MAX_WAGONS = 10
MAX_BY_FIT = {'commuter': 6, 'tram': 0}   # world.js MAX_CAT: commuter trains are capped at six cars, trams run as built
GAP = 0.5   # coupler gap between vehicles


def train_len(V, eng, car, n):
    """Length of `eng` hauling n cars of kind `car`, as godot/scripts/train.gd builds it."""
    keys = [eng]
    if eng == 'steam':
        keys.append('tender')
    elif eng == 'bigboy':
        keys.append('tender_bigboy')
    elif eng == 'qj':
        keys.append('tender_qj')
    elif eng == 'hudson':
        keys.append('tender_hudson')
    elif eng == 'black5':
        keys.append('tender_black5')
    elif eng == 'jupiter':
        keys.append('tender_jupiter')
    elif eng == 'ea':
        keys.append('booster_ea')
    elif eng == 'gclass':
        keys.append('gmid_gclass')
    keys += [('coach|%s|%d' % (eng, min(k, 1) if eng == 'jupiter' else int(k in (0, n - 1)) if eng == 'ice3' else int(k == 1) if eng == 'e5' else k % 2)) if car == 'coach' else car for k in range(n)]
    if eng == 'electric':
        keys.append('rearcab')
    elif ('rearcab_' + eng) in V:
        keys.append('rearcab_' + eng)
    return sum(V[k]['len'] for k in keys) + GAP * (len(keys) - 1)


def load_arr(name, rec, cols=1):
    o, nz, nraw, cnt, kind = rec
    with open(os.path.join(DATA, name + '.bin'), 'rb') as f:
        f.seek(o); raw = unpack(f.read(nz))
    a = np.frombuffer(raw, dtype=np.float32)
    return a.reshape(-1, cols) if cols > 1 else a


def bridged(name, route):
    """Per track point: 2 where the line crosses a bridge or viaduct (the ground more than 2.2 m below the rails,
    as world.js buildBridges decides), 1 in a tunnel, else 0."""
    tr, hf = route['tr'], route['hf']
    P = load_arr(name, tr['P'], 3)
    fl = load_arr(name, tr['flag']).astype(int)
    H = load_arr(name, hf['HF']).reshape(hf['GNZ'] + 1, hf['GNX'] + 1)
    gx = np.clip((P[:, 0] - hf['GX0']) / hf['TST'], 0, hf['GNX'] - 1.001)
    gz = np.clip((P[:, 2] - hf['GZ0']) / hf['TST'], 0, hf['GNZ'] - 1.001)
    ix, iz = gx.astype(int), gz.astype(int); fx, fz = gx - ix, gz - iz
    h = (H[iz, ix] * (1 - fx) + H[iz, ix + 1] * fx) * (1 - fz) + (H[iz + 1, ix] * (1 - fx) + H[iz + 1, ix + 1] * fx) * fz
    out = np.where(fl & 1, 1, 0)
    out[(h < P[:, 1] - 2.2) & ((fl & (1 | 4 | 8)) == 0)] = 2
    return out


DECK = 31.6   # a turntable's far edge, measured from its end of the line (props.js: 2 * TT_R + .4)


def check_yards(V, j, engs, route):
    """Freight: 10 wagons stood centred on the loading and unloading zones must stay off the turntables, and an
    ore train must be able to draw every hopper over the loader and the dump without running out of track."""
    L, bad = route['tr']['L'], 0
    for e in engs:
        full = train_len(V, e['id'], j['car'], MAX_WAGONS)
        car = V[j['car']]['len']
        lw = MAX_WAGONS * car + GAP * (MAX_WAGONS - 1)
        eng = full - lw - GAP
        zones = [('load', route['sites']['load']), ('unload', route['sites']['unload'])]
        zones += [(z.get('name', 'load %d' % k), z) for k, z in enumerate(route['sites'].get('loads', []))]   # the Rathole's freight towns
        for name, z in zones:
            c = z['c']
            a, b = c - lw / 2, c + lw / 2 + GAP + eng   # wagons centred on the zone, engine in front
            ok = a >= DECK and b <= L - DECK
            if j['car'] in ('ore', 'coal'):   # the train draws forward until the last hopper is over the chute/dump
                ok = ok and c + full - car / 2 <= L - 1.0
                if name == 'load' and not j.get('yard'):   # and backs up to put the first one under it, with its tail still on the line
                    ok = ok and c + eng + GAP + car / 2 >= full + 0.5
            bad += not ok
            print('   %s %-6s %-8s yard  %5.0f-%5.0fm of %5.0fm' % ('ok' if ok else '!!', e['id'], name, a, b, L))
    return bad


def main():
    meta = json.load(open(os.path.join(DATA, 'vehicles.json')))
    V, E, J = meta['vehicles'], meta['engines'], meta['jobs']
    bad = 0
    print('%-11s %-11s %-12s %8s %9s' % ('route', 'category', 'engine', 'usual', 'most cars'))
    for j in J:
        tail = (2 * V[j['tail']]['len'] + 2 * V['coach|%s|0' % j['tail']]['len'] + 4 * GAP) if 'tail' in j else 0   # a second train coupled on behind (train.gd)
        engs = [e for e in E if e['cat'] == j['cat'] and ('engs' not in j or e['id'] in j['engs'])]
        if not engs and 'engs' in j:   # its own engines aren't built yet (the cable car): check the ground only
            print('%-11s %-11s (its own engine is not built yet)' % (j['id'], j['cat']))
        elif not engs:
            print('!! %s (%s) has no engines' % (j['id'], j['cat'])); bad += 1; continue
        need = 0
        for e in engs:
            usual = train_len(V, e['id'], j['car'], e['wagons']) + tail
            full = usual if tail else train_len(V, e['id'], j['car'], MAX_BY_FIT.get(j.get('fit', j['cat']), MAX_WAGONS))
            need = max(need, full)
            print('%-11s %-11s %-12s %7.0fm %8.0fm' % (j['id'], j['cat'], e['id'], usual, full))
        for rid in j.get('scenes', {'': j['id']}).values():   # one scene, or one for each engine (the Chicago limiteds)
            route = json.load(open(os.path.join(DATA, rid + '.json')))
            if j['kind'] == 'freight':
                bad += check_yards(V, j, engs, route)
            for st in route['stn']:
                ok = st['PL'] >= need + 2
                bad += not ok
                print('   %s %-22s platform %4.0fm  (needs %.0fm)' % ('ok' if ok else '!!', st['name'], st['PL'], need + 2))
                if st.get('br'):   # a station on a branch line (its own track, laid on the ground by the scene)
                    continue
                fl, ds = bridged(rid, route), route['tr']['ds']
                idx = [(round(st['ps'] / ds) + q) % len(fl) for q in range(round(st['PL'] / ds) + 1)]
                br = sum(1 for i in idx if fl[i] & 2) * ds
                tu = sum(1 for i in idx if fl[i] & 1) * ds
                if br > 0 or (tu > 0 and not st.get('under')):
                    print('   !! %s: %.0fm of platform on a bridge, %.0fm in a tunnel' % (st['name'], br, tu)); bad += 1
                if not route['tr']['closed'] and (st['ps'] < 0 or st['ps'] + st['PL'] > route['tr']['L']):
                    print('   !! %s runs off the end of the line' % st['name']); bad += 1
    print('all stations fit %d cars' % MAX_WAGONS if not bad else '%d problem(s)' % bad)
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
