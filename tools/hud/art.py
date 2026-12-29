#!/usr/bin/env python3
"""Builds the driving instruments of every engine: speedometer, power lever, brake and whistle or horn pull, each engine's
own, into godot/data/hud/ (<engine>_<part>.pngd and hud.json, which tells hud.gd where the moving things go).
  pip install bpy pillow;  python3 tools/hud/art.py [engine ...] [part ...]      parts: gauge needle lever handle brake horn grip bat
"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'godot', 'data', 'hud')
LW, LH = 82.4, 189.5                      # the lever's picture; the handle runs between 24 px from either end
LY = lambda t: -LH / 2 + 24 + t * (LH - 48)
HW, HH = 104, 60                          # the handle's
BR = 99                                   # the brake's
PW, PH, PY = 92, 134, -40                 # the pull's: the handle's middle is at PY, the cord runs up off the top
ART = {}; INFO = {}
def engine(id, **info):
    def f(c): ART[id] = {k: v for k, v in vars(c).items() if callable(v) or isinstance(v, staticmethod)}; INFO[id] = info; return c
    return f

# ---------- pieces many engines are put together from ----------
def bezel(m, r=66, w=10, h=9, style='round'):
    """the ring round a dial, its inside wall down to the face at z 2"""
    i = r - w
    P = {'round': [(i, 2), (i, h - 2), *arc(i, h - 2, r, h - 5, -3.4, 12), (r, 0)],
         'flat': [(i, 2), (i + 1.5, h - 2.5), (i + 2.5, h - 1.6), (r - 1.6, h - 1.6), (r, h - 3), (r, 0)],
         'step': [(i, 2), (i, h), (i + w * .3, h), (i + w * .36, h - 2), (i + w * .64, h - 2), (i + w * .7, h - 4.2), (r - .5, h - 4.2), (r, h - 5), (r, 0)],
         'cove': [(i, 2), (i + .5, h), (i + 2, h), *arc(i + 2, h, r - 1.5, h - 5, 2, 10), (r, h - 5.5), (r, 0)]}[style]
    lathe(P, m, n=128)
    plate(ring(i + 1), 1.5, .2, paint(0x111111, .6, 0))

def around(n, r, z, sr, m, kind='slot', t0=0):
    for k in range(n):
        a = math.radians(t0 + k * 360 / n); screw(r * math.sin(a), r * math.cos(a), z, sr, m, kind)

def hand(m, L=48, w=2.6, tail=12, style='spade', hub=None, hr=5.5, tip=None):
    """a pointer straight up from the middle"""
    if style == 'spade': P = [(-w * .45, -tail), (w * .45, -tail), (w * .5, L * .62), (w * 1.35, L * .72), (0, L), (-w * 1.35, L * .72), (-w * .5, L * .62)]
    elif style == 'taper': P = [(-w * .8, -tail), (w * .8, -tail), (w * .25, L), (-w * .25, L)]
    elif style == 'baton': P = [(-w * .5, -tail), (w * .5, -tail), (w * .5, L - w), (0, L), (-w * .5, L - w)]
    elif style == 'sword': P = [(-w * .3, -tail), (w * .3, -tail), (w * .3, 4), (w, L * .3), (0, L), (-w, L * .3), (-w * .3, 4)]
    plate(P, 1.2, 4, m, .35)
    if style != 'baton': plate(ring(w * 1.5, 0, -tail), 1.2, 4, m, .35)
    if tip: plate([(-w * .36, L * .7), (w * .36, L * .7), (w * .25, L), (-w * .25, L)], .5, 5.1, tip, .1)
    if hub: lathe([(hr, 4), (hr, 6), *arc(hr, 6, 0, 8.2, -1.3)], hub)

def slotted(outline, depth, m, sw=9, bevel=1.6, z=0, dark=0x0b0b0c):
    """a lever's plate with the slot the lever runs in"""
    plate(outline, depth, z, m, bevel, [rect(sw, LH - 34, sw / 2)[::-1]]); plate(rect(sw + 4, LH - 30, 3), .6, z - .2, paint(dark, .8, 0, 0), .1)

def fixed(m, xs, ys, z, r=2.2, kind='slot'):
    for x in xs:
        for y in ys: screw(x, y, z, r, m, kind)

def bar(y0, y1, w0, w1, m, z0=3, z1=12, d=5):
    """the lever's arm standing out of the slot"""
    tube([(0, y0, z0), (0, (y0 + y1) / 2, (z0 + z1) / 2 + 2), (0, y1, z1)], d, m, [w0, (w0 + w1) / 2, w1])

def turned(m, L, r, at, prof='grip', axis=(1, 0, 0)):
    """a turned handle L long about an axis"""
    k = {'grip': [(.0, .0), (.62, .0), (.8, .05), (.72, .14), (.86, .3), (1, .52), (.94, .74), (.78, .88), (.7, .95), (.4, 1), (0, 1)],
         'barrel': [(0, 0), (.6, .0), (.78, .05), (.93, .25), (1, .5), (.93, .75), (.78, .95), (.6, 1), (0, 1)],
         'plain': [(0, 0), (.8, 0), (.95, .02), (1, .06), (1, .94), (.95, .98), (.8, 1), (0, 1)],
         'pear': [(0, 0), (.45, 0), (.5, .08), (.42, .2), (.6, .42), (.95, .68), (1, .82), (.8, .96), (.4, 1), (0, 1)]}[prof]
    # through the points, rounded
    P = []
    for (a, b), (c, d) in zip(k, k[1:]): P += [(r * (a + (c - a) * t), L * (b + (d - b) * t)) for t in (0, .33, .67)]
    P.append((r * k[-1][0], L * k[-1][1])); ax = Vector(axis).normalized(); o = lathe(P, m, tuple(Vector(at) - ax * L / 2), axis)
    s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1; return o

def tag(t, x, y, w, h, m, tm, f='Carlito:bold', size=6.5, z=4, r=2, screws=None, depth=1.6):
    """a little name plate"""
    plate(rect(w, h, r, x, y), depth, z, m, .5); text(t, size, x, y, z + depth, tm, f, .5)
    if screws:
        for s in (-1, 1): screw(x + s * (w / 2 - 3.2), y, z + depth, 1.4, screws)

def dome(r, z0, h, m, n=10): lathe([(r, z0 - .5), *arc(r, z0, 0, z0 + h, -h * .42, n)], m)
def knurl(r, h, z, m, teeth=36, d=.8): plate(ring(r, wob=d, lobes=teeth, n=teeth * 8), h, z, m, .5)

BLK = lambda: paint(0x16181a, .35, .3)
SHUT = [0]

# =====================================================================  steam  =====================================================================
@engine('steam', max=160, a0=-130, a1=130, words=[dict(k='dir', x=70, y=102.7, s=5.3, c='#f3e7c2', t=['FORE GEAR', 'BACK GEAR'])])
class A3:
    """The Flying Scotsman: polished brass on Brunswick green, enamel dials lettered in Gill Sans"""
    def gauge():
        p = Paper(114, 114, '#f4eedd'); p.disc(57, 57, 55.6, None, '#1b1b1b', .5); g = 'Gillius ADF:bold'
        scale(p, 57, 57, 51, 160, -130, 130, 20, 4, '#15161a', 8.2, g, (7, 1.6), (4, .7), 7.5, rim=.8); p.arc(57, 57, 49, 3.4, 105.6, 130, '#b3261a')
        p.text('SPEED INDICATOR', 57, 37.5, 3.6, '#15161a', g, track=.3); p.text('KM PER HOUR', 57, 43, 3.2, '#15161a', 'Gillius ADF', track=.3); p.text('60103', 57, 73, 5, '#2f5e38', g, track=.6)
        p.box(35.5, 83.5, 43, 11.5, '#17120c', 2, '#b78a35', 1)
        plate(ring(68.5), 3, -2, paint(0x24502f), 1); bezel(BRASS(.13, .25), 66, 9.5, 10); face(p.save(), 114, 114, 2.2, dict(rough=.25, coat=.6), True); around(6, 61.2, 7.4, 2, BRASS(.25), t0=30)
    def needle(): hand(paint(0x10131a, .25, .6), 47, 2.6, 13, 'spade', BRASS(.12), 5.2)
    def lever():
        o = rect(80, 187, 9); slotted(o, 5, paint(0x2f6a3c, .22, .8), 11, 2)
        for q, w, c in ((4.2, 2.2, 0x0f0f10), (6.6, 1, 0xe07a2a)): plate(rect(80 - 2 * q, 187 - 2 * q, 9 - q * .6), .35, 4.8, paint(c, .3, .5), .1, [rect(80 - 2 * q - 2 * w, 187 - 2 * q - 2 * w, 8 - q * .6)[::-1]])
        plate(rect(27, 176, 5), 2, 5, BRASS(.16, .3), .7, [rect(11, LH - 34, 5.5)[::-1]])
        for k in range(21):
            y = LY(k / 20); L = 5.4 if k % 5 == 0 else 3; [plate(rect(L, .8, .1, s * (13 - L / 2), y), .3, 6.9, paint(0x2a1c08, .6, 0), .05) for s in (-1, 1)]
        for t, y in (('OPEN', 1), ('¾', .75), ('½', .5), ('¼', .25), ('SHUT', 0)):
            if len(t) > 1: text(t, 4.3, 0, LY(y) + (13.5 if t == 'OPEN' else -13.5), 6.8, paint(0x2a1c08, .5, 0), 'Gillius ADF:bold', .4)
            else: text(t, 6.6, 23.4, LY(y), 5, paint(0xf0dfae, .35, .4), 'Gillius ADF:bold', .9)
        fixed(BRASS(.25), (-33, 33), (-86.5, 86.5), 5, 2.4)
    def handle():
        tube([(-46, -2, 15), (-22, 0, 14.5), (22, 0, 14.5), (46, -2, 15)], 4.4, STEEL(.13, .2), [1, 1.1, 1.1, 1]); [ball(6.4, (s * 45, -2, 15), STEEL(.1, .15)) for s in (-1, 1)]
        cyl(10.5, 9, (0, 0, 8), STEEL(.18, .3), bevel=1.6); knurl(6.5, 3.5, 17, BRASS(.2), 6, .9); ball(3.4, (0, 0, 20.5), BRASS(.15))
    def brake(on):
        lathe([(0, 0), (47, 0), (47, 3), (45, 5), (0, 5)], paint(0x2f6a3c, .22, .8)); torus(45.4, 1.6, (0, 0, 4.6), BRASS(.15)); plate(ring(31), 3, 5, BRASS(.17), 1); bent_text('BRAKE', 7.8, 37, 180, 4.8, paint(0xf0dfae, .35, .4), 'Gillius ADF:bold', 1.12, True, 1.2)
        bent_text('VACUUM', 4.6, 37.4, 0, 4.8, paint(0xf0dfae, .35, .4), 'Gillius ADF:bold', 1.12, False, 1)
        a = math.radians(-52 if not on else 38); d = Vector((math.sin(a), math.cos(a))); w = paint(0xeae6da, .2, .8)
        tube([(*(d * -8), 12), (*(d * 14), 14), (*(d * 30), 15)], 3.6, STEEL(.12, .2), [1.5, 1.2, 1]); lathe([(0, 7), (12, 7), (12, 12), (9, 15), *arc(9, 15, 0, 20, -2)], BRASS(.13)); turned(w, 22, 6.2, (*(d * 32), 15), 'barrel', (*d, 0))
    def horn():
        chain(0, -22, 75, 4.6, BRASS(.14)); W = wood(0xa8632c, 0x5a2a10, 'x'); turned(W, 66, 12, (0, PY, 10), 'barrel'); [torus(9.6, 1.6, (s * 25, PY, 10), BRASS(.13), (1, 0, 0)) for s in (-1, 1)]
        torus(6, 1.7, (0, PY + 15, 8), BRASS(.13)); text('WHISTLE', 6.6, 0, PY, 21.4, paint(0xf6e6b8, .3, .5), 'Gillius ADF:bold', .8)

@engine('black5', max=160, a0=-128, a1=128, words=[dict(k='dir', x=70, y=99.7, s=5.8, c='#e9dcb4', t=['FORWARD', 'BACKWARD'])])
class Black5:
    """The Black Five: a workaday engine: black iron, copper pipe, worn steel, red lining"""
    def gauge():
        p = Paper(110, 110, '#131416'); g = 'Gelasio:bold'; scale(p, 55, 55, 50, 160, -128, 128, 20, 2, '#efe6cc', 7.6, g, (8, 2), (5, 1), 7, rim=1.1); p.arc(55, 55, 45, 3, 104, 128, '#a8301f')
        p.text('KM. PER HR.', 55, 37, 4.2, '#efe6cc', g, track=.4); p.box(33, 78.5, 44, 12, '#000', 1, '#8a7f66', .7)
        cast = paint(0x2c2e31, .5, .1, .5); plate(ring(68, wob=.4, lobes=3), 4, -2, cast, 1.4)
        for k in range(3): a = math.radians(60 + 120 * k); plate(ring(8.5, 61 * math.sin(a), 61 * math.cos(a)), 6, -2, cast, 1.6)
        lathe([(55, 2), (55, 7), (57, 9), (61, 9), *arc(61, 9, 64.5, 5, -1.2), (64.5, 0)], cast, n=128); torus(55.6, 1.3, (0, 0, 8), COPPER(.18)); face(p.save(), 110, 110, 2.2, dict(rough=.45, coat=.3), True)
        for k in range(3): a = math.radians(60 + 120 * k); screw(62 * math.sin(a), 62 * math.cos(a), 5, 4.6, STEEL(.3, .7), 'hex')
    def needle(): hand(paint(0xf0e8d2, .4, .2), 45, 2.8, 12, 'sword', STEEL(.2), 5)
    def lever():
        cast = paint(0x34363a, .42, .2, .35, .12); plate(rect(78, 186, (22, 22, 7, 7)), 5, 0, cast, 1.8, [rect(12, LH - 34, 6)[::-1]]); plate(rect(17, LH - 30, 3), .6, -.2, paint(0x070707, .8, 0), .1)
        plate(rect(69, 177, (18, 18, 4, 4)), .35, 4.8, paint(0xb02a1e, .3, .4), .1, [rect(66.6, 174.6, (17, 17, 3, 3))[::-1]])
        st = STEEL(.22, .6); tube([(-9.6, LY(0) - 6, 6), (-9.6, LY(1) + 6, 6)], 1.7, st, smooth=False); tube([(9.6, LY(0) - 6, 6), (9.6, LY(1) + 6, 6)], 1.7, st, smooth=False)
        for t, y in (('FULL', 1), ('SHUT', 0)): text(t, 6.4, -25, LY(y), 5, paint(0xe8dcb8, .4, .2), 'Gelasio:bold', .7)
        for k in range(1, 10): text(str(k), 5.4, 25, LY(k / 10), 5, paint(0xe8dcb8, .4, .2), 'Gelasio:bold', .7); plate(rect(5, 1, .2, 16, LY(k / 10)), .5, 5, paint(0xe8dcb8, .4, .2), .1)
        fixed(STEEL(.3, .7), (-31, 31), (-84,), 5, 3, 'hex'); fixed(STEEL(.3, .7), (0,), (87.5,), 5, 2.6, 'hex')
    def handle():
        st = STEEL(.2, .55); P = [(-44, 3, 13), (-30, 0, 14), (0, 0, 14), (30, 0, 14), (44, 3, 13)]; tube(P, 5, st, [1.15, 1, 1.35, 1, 1.15]); [ball(5.9, (s * 44, 3, 13), st, (.9, 1, 1)) for s in (-1, 1)]
        plate(ring(11), 8, 7, st, 2); screw(0, 0, 15, 6.4, IRON(.4), 'hex'); cyl(2.8, 3, (0, 0, 20), st)
    def brake(on):
        cast = paint(0x2c2e31, .5, .15, .5); lathe([(0, 0), (46, 0), (46, 4), (43, 6.5), (0, 6.5)], cast); cp = COPPER(.17); tube([(-49, -20, 3), (-38, -26, 9), (-22, -36, 9), (-6, -50, 4)], 4, cp); tube([(49, -20, 3), (38, -26, 9), (22, -36, 9), (6, -50, 4)], 4, cp)
        bent_text('BRAKE', 8, 37, 0, 6.3, paint(0xe8dcb8, .4, .2), 'Gelasio:bold', 1.15, False, .9)
        a = math.radians(-55 if not on else 55); lathe([(0, 6), (27, 6), (27, 10), (24, 13), (15, 14), *arc(15, 14, 0, 18, -2)], bakelite(0x1d1512)); d = Vector((math.sin(a), math.cos(a))); n = Vector((d.y, -d.x))
        for s in (-1, 1): tube([(*(d * 6 * s), 13), (*(d * 24 * s), 15), (*(d * 35 * s), 14)], 5.4, STEEL(.18, .5), [1.2, .85, 1.15])
        cyl(8, 6, (0, 0, 14), BRASS(.2, .5)); screw(0, 0, 20, 4, BRASS(.3), 'hex'); plate([(q.x, q.y) for q in (d * 44 + n * 0, d * 37 + n * 4, d * 37 - n * 4)], 1, 6.4, paint(0xb02a1e), .2)
    def horn():
        st = STEEL(.18, .4); tube([(0, 80, 6), (0, PY + 21, 6)], 2.5, st, smooth=False); cyl(5, 7, (0, PY + 23.5, 6), BRASS(.18), (0, -1, 0)); m = STEEL(.13, .3)
        tube([(0, PY + 18, 8), (-15, PY + 13, 9), (-23, PY - 3, 9), (-22, PY - 13, 9)], 3.1, m); tube([(0, PY + 18, 8), (15, PY + 13, 9), (23, PY - 3, 9), (22, PY - 13, 9)], 3.1, m); turned(bakelite(0x201612), 52, 7.6, (0, PY - 13, 9), 'plain'); [cyl(8.4, 3, (s * 26 - 1.5, PY - 13, 9), BRASS(.18), (1, 0, 0)) for s in (-1, 1)]
        text('WHISTLE', 6, 0, PY - 13, 16.2, paint(0xe8dcb8, .4, .2), 'Gelasio:bold', .8)

@engine('jupiter', max=100, a0=-130, a1=130, words=[dict(k='dir', x=70, y=100.6, s=6.2, c='#f6dfa0', t=['FORWARD', 'BACKWARD'])])
class Jupiter:
    """The Jupiter, 1868: blue and vermilion lined in gold, turned brass, an enamel clock face with a scrolled hand"""
    BL, RD, GD, F = 0x2f55b8, 0xb8322a, 0xe0b850, 'Gelasio:bold'
    def curl(x, y, s, m, z, flip=1, turn=0, r=1.1):
        P = []
        for k in range(17):
            t = k / 16; a = math.radians(-60 + 400 * t); q = s * (1 - .78 * t); P.append((q * math.cos(a) * flip, q * math.sin(a)))
        c, d = math.cos(turn), math.sin(turn); tube([(x + a * c - b * d, y + a * d + b * c, z) for a, b in P], r, m, [1 - .45 * k / 16 for k in range(17)])
    def gauge():
        J = Jupiter; p = Paper(110, 110, '#fbf7ea'); F = J.F; scale(p, 55, 55, 49.5, 100, -130, 130, 10, 5, '#1c1a18', 8.4, F, (7, 1.7), (4, .7), 7.6, rim=.9); p.disc(55, 55, 26, None, '#b8322a', .7); p.disc(55, 55, 24.6, None, '#c79a3a', .5)
        p.text('KILOMETRES', 55, 41, 3.8, '#2f55b8', F, track=.35); p.text('PER HOUR', 55, 46, 3.2, '#2f55b8', F, track=.3); p.text('No. 60', 55, 68.5, 6, '#b8322a', F, track=.3); p.box(35, 79.5, 40, 12.4, '#1c2a5a', 2, '#c79a3a', .9)
        plate(ring(67, wob=2.4, lobes=8, n=192), 4, -2, paint(J.BL, .22, .9), 1.6); plate(ring(65.2, wob=2.2, lobes=8, n=192), .5, 1.9, paint(J.GD, .3, .4), .1, [ring(64.2, wob=2.2, lobes=8, n=192)[::-1]])
        B = BRASS(.12, .25); lathe([(54, 2), (54, 8), (55, 9), (56, 7.6), (57, 9.6), *arc(57, 9.6, 61.5, 5, 1.6), (61.5, 2)], B, n=128)
        for k in range(8): a = math.radians(22.5 + 45 * k); screw(65.4 * math.sin(a), 65.4 * math.cos(a), 2, 2, BRASS(.2, .3))
        face(p.save(), 110, 110, 2.2, dict(rough=.16, coat=.9), True)
    def needle():
        m = paint(0x14161a, .25, .6); plate([(-1, -4), (1, -4), (.8, 26), (-.8, 26)], 1.2, 4, m, .3); plate(ring(4.2, 0, 27, 40), 1.2, 4, m, .3, [ring(2.3, 0, 27, 30)[::-1]]); plate([(-1.8, 31), (1.8, 31), (3.4, 35), (0, 48), (-3.4, 35)], 1.2, 4, m, .35); plate(ring(3.4, 0, -11), 1.2, 4, m, .35); plate(rect(2, 10, .4, 0, -6), 1.2, 4, m, .3); lathe([(5.4, 4), (5.4, 6.4), *arc(5.4, 6.4, 0, 8.6, -1.4)], BRASS(.1))
    def lever():
        J = Jupiter; slotted(rect(80, 187, 12), 5, paint(J.BL, .22, .9), 12, 2); g = paint(J.GD, .3, .4)
        for q, w in ((3.6, 1.7), (6.6, .7)): plate(rect(80 - 2 * q, 187 - 2 * q, 12 - q * .8), .35, 4.8, g, .1, [rect(80 - 2 * q - 2 * w, 187 - 2 * q - 2 * w, 11 - q * .8)[::-1]])
        plate(rect(30, 170, 14), .8, 4.9, paint(J.RD, .24, .8), .3, [rect(12, LH - 34, 6)[::-1]]); plate(rect(31.6, 171.6, 14.8), .5, 4.8, g, .1, [rect(29.6, 169.6, 14)[::-1]])
        B = BRASS(.14, .3)
        for s in (-1, 1):
            tube([(s * 9.4, LY(0) - 6, 6.6), (s * 9.4, LY(1) + 6, 6.6)], 1.5, B, smooth=False)
            for k in range(21): y = LY(k / 20); L = 3.6 if k % 5 == 0 else 1.8; plate(rect(L, .9, .1, s * (14.4 - L / 2), y), .3, 5.8, g, .05)
            for y in (54, -54): J.curl(s * 26, y, 5.4, g, 5.4, s, 0); J.curl(s * 26, y - 11, 4.2, g, 5.4, -s, math.pi)
            J.curl(s * 26, 0, 5, g, 5.4, s, 0, 1)
        for t, y in (('OPEN', 1), ('SHUT', 0)): text(t, 5.2, 0, LY(y) + (13.2 if y else -13.2), 5.7, paint(0xf8e6b0, .35, .4), J.F, .5)
        fixed(B, (-33, 33), (-86.5, 86.5), 5, 2.4)
    def handle():
        st = STEEL(.12, .25); B = BRASS(.12, .25); W = paint(0xa8281e, .16, .95); tube([(-20, 0, 14), (20, 0, 14)], 4.2, st, smooth=False); [turned(W, 31, 7.4, (s * 31, 0, 14), 'pear', (s, 0, 0)) for s in (-1, 1)]; [lathe([(0, 0), (6.2, 0), (6.8, 1.6), (6.2, 3.2), (0, 3.2)], B, (s * 13, 0, 14), (s, 0, 0)) for s in (-1, 1)]
        lathe([(0, 6), (12, 6), (12, 8), (10, 9), (10, 13), (8, 14), (8, 16), *arc(8, 16, 0, 21, -2)], B); plate([(4.4 * (1 if k % 2 == 0 else .42) * math.sin(k * math.pi / 5), 4.4 * (1 if k % 2 == 0 else .42) * math.cos(k * math.pi / 5)) for k in range(10)][::-1], 1.6, 19.6, paint(0xa8281e, .2, .8), .3)
    def brake(on):
        J = Jupiter; lathe([(0, 0), (47, 0), (47, 3), (45, 5), (0, 5)], paint(J.BL, .22, .9)); torus(45.6, 1.5, (0, 0, 4.4), BRASS(.13)); torus(29.6, .8, (0, 0, 5), BRASS(.13)); bent_text('BRAKE', 8, 37.2, 180, 4.8, paint(0xf8e6b0, .35, .4), J.F, 1.14, True, .8); g = paint(J.GD, .3, .4)
        J.curl(-9, 37.5, 4.8, g, 5.4, -1); J.curl(9, 37.5, 4.8, g, 5.4, 1); B = BRASS(.13, .3); a = math.radians(-55 if not on else 40); d = Vector((math.sin(a), math.cos(a))); lathe([(0, 5), (24, 5), (24, 7), (21, 9), (21, 13), (18, 15), (0, 15)], B)
        for k in range(6): q = math.radians(60 * k + 30); screw(22 * math.sin(q), 22 * math.cos(q), 7, 1.8, BRASS(.22))
        tube([(*(d * -11), 18), (*(d * 10), 20), (*(d * 24), 20)], 4, IRON(.3, .4), [1.4, 1.2, .9]); turned(bakelite(0x141210), 24, 6.4, (*(d * 33), 20), 'grip', (*d, 0)); lathe([(0, 15), (10, 15), (10, 20), *arc(10, 20, 0, 26, -2.4)], B)
    def horn():
        hp = [paint(0xb8925c, .85, 0, .3), paint(0xa67e4a, .85, 0, .3), paint(0xc6a470, .85, 0, .3)]; rope([(0, 80, 8), (0, PY + 15, 8)], 3.4, hp, .22); B = BRASS(.12, .25); lathe([(0, 0), (5, 0), (6.4, 3), (5, 6), (7, 9), (0, 10)], B, (0, PY + 21, 8), (0, -1, 0))
        turned(paint(0xa8281e, .16, .95), 74, 11.4, (0, PY, 10), 'barrel'); [torus(9.8, 1.7, (s * 27, PY, 10), B, (1, 0, 0)) for s in (-1, 1)]; [ball(4.4, (s * 38.5, PY, 10), B) for s in (-1, 1)]; text('WHISTLE', 7, 0, PY, 21, paint(0xf8e6b0, .3, .5), Jupiter.F, .8)

@engine('hudson', max=160, a0=-120, a1=120, words=[dict(k='dir', x=70, y=100, s=7.5, c='#e8edf0', t=['AHEAD', 'BACK'])])
class Hudson:
    """The 20th Century's Hudson: 1938 streamlining: grey enamel, stepped chrome, deco numerals"""
    G = 0x9aa1a8
    def gauge():
        p = Paper(112, 112, '#1c2127'); g = 'Anton'; w = '#eef2f4'; scale(p, 56, 56, 51.5, 160, -120, 120, 20, 4, w, 8.6, g, (9, 2.2), (4, .8), 8, mid=(6, 1.1)); p.arc(56, 56, 52.6, 1.2, 98, 120, '#e8462e')
        for k in range(3): p.line((56 - 18 + k * 3, 38 + k * 2.2), (56 + 18 - k * 3, 38 + k * 2.2), .8, '#aeb7bf')
        p.text('VALVE PILOT', 56, 33.5, 3.4, w, g, track=.7); p.text('KM / H', 56, 70, 4.2, '#aeb7bf', g, track=.6); p.box(35, 80.5, 42, 11, '#07090b', 5.5, '#aeb7bf', .7)
        plate(rect(137, 137, 30), 3, -2, paint(0x7d858d, .28, .6), 1.4); bezel(CHROME(.05), 66, 10, 11, 'step'); face(p.save(), 112, 112, 2.2, dict(rough=.4, coat=.6), True)
        for sx in (-1, 1):
            for sy in (-1, 1): screw(sx * 57.5, sy * 57.5, 1, 2.6, CHROME(.12), 'slot')
    def needle(): hand(paint(0xe8462e, .3, .5), 47, 2.2, 14, 'taper', CHROME(.05), 6)
    def lever():
        slotted(rect(80, 187, 26), 5, paint(0x8a929a, .26, .7), 10, 2.2); ch = CHROME(.06)
        for s in (-1, 1):
            for k in range(3): tube([(s * (18 + k * 5.4), LY(0) + 14 + k * 9, 5), (s * (18 + k * 5.4), LY(1) - 14 - k * 9, 5)], 1.15, ch, smooth=False)
        plate(rect(20, 160, 10), 1.6, 5, ch, .6, [rect(10, LH - 34, 5)[::-1]])
        text('OPEN', 5.8, 0, 87, 5, paint(0xf4f7f9, .4, .3), 'Gillius ADF:bold', .5, w=1.2); text('SHUT', 5.8, 0, -87, 5, paint(0xf4f7f9, .4, .3), 'Gillius ADF:bold', .5, w=1.2)
    def handle():
        ch = CHROME(.05); tube([(-6, 0, 14), (47, 0, 14)], 3.4, ch, smooth=False); turned(rubber(0x15171a), 48, 7.4, (-26, 0, 14), 'plain')
        for k in range(5): torus(7.5, .7, (-42 + k * 8, 0, 14), paint(0x2a2d31, .5, .1), (1, 0, 0))
        ball(7.6, (-49, 0, 14), ch, (.7, 1, 1)); lathe([(0, 6), (12, 6), (12, 9), (9.5, 9.5), (9.5, 12), (7, 12.5), (7, 15), *arc(7, 15, 0, 21, -2)], ch); ball(5, (46, 0, 14), ch)
    def brake(on):
        lathe([(0, 0), (47, 0), (47, 2.5), (43, 5), (0, 5)], paint(0x8a929a, .26, .7)); [torus(44.5 - k * 3, .8, (0, 0, 4.5 + k * .35), CHROME(.06)) for k in range(3)]
        bent_text('BRAKE', 7.4, 31.4, 180, 5, paint(0xf4f7f9, .4, .3), 'Gillius ADF:bold', 1.2, True, .8); lathe([(0, 4), (24, 4), (24, 9), (21, 12), (0, 12)], BRASS(.14, .25)); a = math.radians(-40 if not on else 40); d = Vector((math.sin(a), math.cos(a)))
        tube([(*(d * -12), 15), (*(d * 10), 17), (*(d * 24), 17)], 4, CHROME(.06), [1.5, 1.2, .9]); turned(rubber(0x15171a), 22, 6, (*(d * 32), 17), 'plain', (*d, 0)); ball(5, (*(d * 44), 17), CHROME(.05), (1, 1, .8)); dome(9, 17, 8, CHROME(.05))
    def horn():
        rope([(0, 80, 5), (0, PY + 20, 5)], 3, [paint(0x1a1c1f, .7, 0), paint(0x2a2d31, .7, 0)]); ch = CHROME(.05)
        lathe([(0, 0), (5, 0), (5.6, 5), (7, 10), *arc(7, 10, 21, 32, 3, 12), *arc(21, 32, 0, 44, 5, 14)], ch, (0, PY + 25, 9), (0, -1, 0)).scale = (1.25, .55, 1)
        plate(rect(46, 13, 6.5, 0, PY - 7.5), 3, 20.6, rubber(0x15171a), 1); text('WHISTLE', 6.4, 0, PY - 7.5, 23.6, paint(0xf4f7f9, .4, .3), 'Gillius ADF:bold', .6, w=1.12)

@engine('bigboy', max=120, a0=-135, a1=135, words=[dict(k='dir', x=70, y=101, s=8, c='#ffffff', t=['FWD', 'REV'])])
class BigBoy:
    """The Big Boy: 540 tons of it: a heavy cast case in cab green, toothed steel, red wheels, the lettering plain and large"""
    def gauge():
        p = Paper(108, 108, '#f3f1ea'); g = 'Fira Sans ExtraBold'; scale(p, 54, 54, 48.5, 120, -135, 135, 20, 4, '#101214', 10, g, (8, 2.4), (4.4, .9), 8.6, rim=1.2, mid=(6, 1.4)); p.arc(54, 54, 47, 4, 112.5, 135, '#c4261c')
        p.text('SPEED', 54, 38, 5, '#101214', g, track=.6); p.text('KM/H', 54, 66, 4.4, '#101214', g, track=.5); p.box(38, 79, 32, 12.6, '#1c5a3c', 1.5, '#101214', .8)
        G = paint(0x3f7a5a, .34, .4, .2, .08); plate(ngon(73.5, 8, 0, 0, math.pi / 8), 6, -3, G, 2.4); lathe([(54, 2), (54, 11), (56, 13), (63, 13), (66, 10), (66, 0)], G, n=128); torus(55, 1.5, (0, 0, 12.4), STEEL(.15, .3)); face(p.save(), 108, 108, 3.8, dict(rough=.3, coat=.5), True)
        around(8, 60, 13, 2.9, STEEL(.25, .5), 'hex', 22.5)
    def needle(): hand(paint(0x101214, .3, .4), 44, 3.6, 13, 'spade', STEEL(.12), 6.2)
    def lever():
        G = paint(0x3f7a5a, .34, .4, .2, .08); slotted(rect(81, 188, 5), 5, G, 13, 2); st = STEEL(.22, .5)
        T = []; y = LY(0) - 5; x0 = 10  # the toothed quadrant the latch bites on, down both sides of the slot
        n = 24; dy = (LY(1) - LY(0) + 10) / n
        for k in range(n): T += [(x0 + 11, y + k * dy), (x0 + 15.5, y + (k + .28) * dy), (x0 + 15.5, y + (k + .62) * dy), (x0 + 11, y + (k + .9) * dy)]
        R = [(x0 - 2, y), *T, (x0 + 11, y + n * dy), (x0 - 2, y + n * dy)]; plate(R, 4, 5, st, .7); plate([(-a, b) for a, b in R][::-1], 4, 5, st, .7)
        w = paint(0xf3f1ea, .35, .3)
        for t, q in (('FULL', 1), ('OFF', 0)): text(t, 7, -.5, LY(q) + (18.3 if q else -17.6), 5, w, 'Fira Sans ExtraBold', .8)
        for k in range(1, 5): text(str(k), 7, 33.4, LY(k / 5), 5, w, 'Fira Sans ExtraBold', .8)
        fixed(st, (-34, 34), (-87.5, 87.5), 5, 2.8, 'hex')
    def handle():
        st = STEEL(.2, .5); R = paint(0xc4342a, .28, .6); plate([(-47, -4.6), (47, -4.6), (50, 0), (47, 4.6), (12, 8), (-12, 8), (-47, 4.6)], 7, 10, st, 2); turned(R, 32, 7.4, (-34, 0, 14), 'plain'); turned(R, 32, 7.4, (34, 0, 14), 'plain')
        tube([(-16, 13, 13), (-30, 14.5, 14), (-46, 12, 14)], 2.4, st); tube([(16, 13, 13), (30, 14.5, 14), (46, 12, 14)], 2.4, st); plate(ring(11.5), 5, 16, st, 1.6); screw(0, 0, 21, 6, IRON(.35), 'hex')
    def brake(on):
        G = paint(0x3f7a5a, .34, .4, .2, .08); plate(ngon(50, 8, 0, 0, math.pi / 8), 5, 0, G, 2); around(8, 42, 5, 2.4, STEEL(.25, .5), 'hex', 22.5); lathe([(0, 4), (34, 4), (34, 10), (31, 13), (0, 13)], BRASS(.2, .5)); a = math.radians(-58 if not on else 30); d = Vector((math.sin(a), math.cos(a)))
        bent_text('BRAKE', 7.8, 25, 180, 12.8, paint(0x2a1808, .5, 0), 'Fira Sans ExtraBold', 1.12, True, .7); lathe([(0, 12), (14, 12), (14, 18), (11, 21), *arc(11, 21, 0, 25, -2)], IRON(.35, .5)); tube([(*(d * 4), 20), (*(d * 24), 23), (*(d * 47), 21)], 4.6, IRON(.35, .5), [1.6, 1, .9]); turned(paint(0xc4342a, .28, .6), 24, 6.6, (*(d * 37), 22), 'plain', (*d, 0))
    def horn():
        chain(0, -23, 76, 6, IRON(.32, .5), .3); st = STEEL(.2, .4); torus(8, 2.4, (0, PY + 15, 8), st); plate(rect(12, 18, 3, 0, PY + 6), 8, 5, st, 2); R = paint(0xc4342a, .28, .6); turned(R, 74, 10, (0, PY - 6, 12), 'plain'); [cyl(11, 5, (s * 37 - 2.5, PY - 6, 12), st, (1, 0, 0)) for s in (-1, 1)]; text('WHISTLE', 7.4, 0, PY - 6, 21.6, paint(0xf3f1ea, .35, .3), 'Fira Sans ExtraBold', .8)

@engine('qj', max=100, a0=-135, a1=135, words=[dict(k='dir', x=70, y=100.5, s=8, c='#ffe9a8', t=['前进', '后退'], f='cjk')])
class QJ:
    """The QJ: Datong, 1970s: red paint, a white dial, brass plates in Chinese"""
    F = 'WenQuanYi Zen Hei'
    def gauge():
        F = 'WenQuanYi Zen Hei'; p = Paper(112, 112, '#f6f4ec'); scale(p, 56, 56, 50, 100, -135, 135, 10, 5, '#14161a', 7.6, 'Carlito:bold', (7, 1.5), (3.6, .6), 7, rim=.9); p.arc(56, 56, 48.6, 3.2, 81, 135, '#d0261a')
        p.text('速度', 56, 36, 7, '#c0241a', F, track=2); p.text('公里/小时', 56, 68, 4, '#14161a', F); p.poly([(56 + 4 * math.sin(k * math.pi / 5) * (1 if k % 2 == 0 else .4), 45.5 - 4 * math.cos(k * math.pi / 5) * (1 if k % 2 == 0 else .4)) for k in range(10)], '#c0241a'); p.box(39.5, 81, 33, 12.6, '#a81f17', 1.5, '#c79a3a', .9)
        R = paint(0xc8322a, .25, .7, .08); plate(ring(69), 4, -2, R, 1.6); lathe([(56, 2), (56, 8), *arc(56, 8, 66, 5, -3), (66, 0)], R, n=128); torus(56.4, 1.4, (0, 0, 8), BRASS(.14)); face(p.save(), 112, 112, 2.2, dict(rough=.25, coat=.6), True); around(4, 62.5, 7.6, 2.8, BRASS(.22), 'hex', 45)
    def needle(): hand(paint(0xc8261c, .3, .5), 46, 2.4, 12, 'spade', BRASS(.14), 5)
    def lever():
        F = 'WenQuanYi Zen Hei'; slotted(rect(80, 187, 6), 5, paint(0xc8322a, .25, .7, .08), 12, 2); B = BRASS(.18, .35)
        for s in (-1, 1): plate(rect(13, 148, 2, s * 14.5, 0), 1.6, 5, B, .5); [plate(rect(6 if k % 5 == 0 else 3.6, .9, .1, s * (20.5 - (3 if k % 5 == 0 else 1.8)), LY(k / 20)), .3, 6.5, paint(0x2a1605, .6, 0), .05) for k in range(21)]
        cr = paint(0xffe9a8, .35, .4)
        for q, t in ((1, '开'), (0, '关')): text(t, 9.4, 31, LY(q), 5, cr, F, .7)
        for k, t in enumerate('调节阀'): text(t, 8.4, -31, 16 - 16 * k, 5, cr, F, .7)
        fixed(B, (-34, 34), (-88, 88), 5, 2.4)
    def handle():
        R = paint(0xb8261e, .24, .8); st = STEEL(.2, .4); tube([(-45, 0, 14), (45, 0, 14)], 4, st, smooth=False); turned(R, 36, 7.6, (-30, 0, 14), 'grip', (-1, 0, 0)); turned(R, 36, 7.6, (30, 0, 14), 'grip'); lathe([(0, 6), (11, 6), (11, 17), *arc(11, 17, 0, 22, -2)], BRASS(.15)); text('★', 9, 0, 0, 21, R, 'DejaVu Sans', .6)
    def brake(on):
        F = 'WenQuanYi Zen Hei'; lathe([(0, 0), (47, 0), (47, 4), (44, 6), (0, 6)], paint(0x2d5f48, .3, .5, .1)); torus(45.5, 1.4, (0, 0, 5.4), BRASS(.16)); cr = paint(0xffe9a8, .35, .4); bent_text('BRAKE', 7, 36, 180, 5.8, cr, 'Carlito:bold', 1.2, True, .8); text('制', 9, -9, 35, 5.8, cr, F, .8); text('动', 9, 9, 35, 5.8, cr, F, .8)
        a = math.radians(-70 if not on else 20); d = Vector((math.sin(a), math.cos(a))); lathe([(0, 6), (21, 6), (21, 11), (17, 14), (0, 14)], IRON(.4, .5)); tube([(*(d * -20), 17), (0, 0, 19), (*(d * 22), 18)], 4.2, STEEL(.18, .3), [.8, 1.4, 1]); turned(bakelite(), 24, 6.6, (*(d * 33), 18), 'pear', (*d, 0)); ball(5, (*(d * -21), 17), STEEL(.15)); dome(8, 19, 6, BRASS(.14))
    def horn():
        hp = [paint(0xb08a54, .85, 0, .3), paint(0xa07a46, .85, 0, .3), paint(0xbc9862, .85, 0, .3)]; rope([(0, 80, 8), (0, PY + 24, 8)], 6.6, hp, .16); torus(6.4, 3.2, (0, PY + 21, 9), hp[0], (0, 1, .3)); torus(6.2, 3.2, (0, PY + 16, 9), hp[2], (0, 1, -.3))
        R = [paint(0xd0281e, .6, .1), paint(0xb01e16, .6, .1)]; cyl(8.5, 5, (0, PY + 14, 9), BRASS(.15), (0, -1, 0)); random.seed(4)
        for k in range(46): a = random.random() * 6.283; q = random.random() ** .5; x, z = q * math.cos(a), q * math.sin(a); tube([(x * 6, PY + 10, 9 + z * 6), (x * 10, PY - 4, 9 + z * 9), (x * 14, PY - 21 + random.random() * 3, 9 + z * 9)], 1.5, R[k % 2])
        plate(rect(46, 13, 2, 0, PY + 1), 2, 19, BRASS(.16), .6); text('汽笛 WHISTLE', 5, 0, PY + 1, 21, paint(0x7a120c, .4, .2), 'WenQuanYi Zen Hei', .5)

# ---------- making the pictures ----------
def make(id, part):
    A = ART[id]; f = lambda n: (A[n].__func__ if isinstance(A[n], staticmethod) else A[n]); I = INFO[id]; gw, gh = I.get('rect', (140, 140)); jobs = {'gauge': [('gauge', gw, gh, -2.2, ())], 'needle': [('needle', *I.get('nrect', (gw, gh)), None, ())], 'lever': [('lever', LW, LH, -.2, ())], 'handle': [('handle', HW, HH, 5, ())], 'brake': [('brake', BR, BR, -.2, (False,)), ('brake', BR, BR, -.2, (True,))], 'horn': [('horn', PW, PH, None, ())], 'grip': [('grip_base', 196, 210, -3, ()), ('grip', 60, 164, 3, ())], 'bat': [('bat', 128, 84, -2.2, ())]}[part]
    for n, w, h, cat, a in jobs:
        if n not in A: continue
        studio(); random.seed(id + n); f(n)(*a); p = os.path.join(kit.TMP, 'x.png'); shoot(p, w, h, cat, n == 'horn')
        fn = f'{id}_{n}' + ('_on' if a == (True,) else ''); Image.open(p).save(os.path.join(OUT, fn + '.pngd'), 'PNG'); print(fn, flush=True)

if __name__ == '__main__':
    sys.modules['art'] = sys.modules['__main__']; import art_diesel, art_electric
    os.makedirs(OUT, exist_ok=True); P = ['gauge', 'needle', 'lever', 'handle', 'brake', 'horn', 'grip', 'bat']; a = sys.argv[1:]
    for id in [x for x in a if x in ART] or ART:
        for part in [x for x in a if x in P] or P:
            try: make(id, part)
            except Exception as e: print('FAILED', id, part, repr(e), flush=True)
    for id, I in INFO.items():   # words the game's own fonts have no letters for, as pictures
        for w in I.get('words', ()):
            if w.get('f') == 'cjk':
                for k, t in enumerate(w['t']):
                    F = ImageFont.truetype(font('IPAGothic' if id != 'qj' else 'WenQuanYi Zen Hei'), 64); x0, y0, x1, y1 = F.getbbox(t); im = Image.new('RGBA', (x1 - x0 + 4, y1 - y0 + 4), (255, 255, 255, 0)); ImageDraw.Draw(im).text((2 - x0, 2 - y0), t, (255, 255, 255, 255), F); im.save(os.path.join(OUT, f'{id}_w{k}.pngd'), 'PNG')
    json.dump(INFO, open(os.path.join(OUT, 'hud.json'), 'w'), ensure_ascii=False, indent=0)
