"""The diesels' instruments (and the battery locomotive's). See art.py."""
from kit import *
import art
from art import *
engine = art.engine
N8 = [k / 8 for k in range(9)]

def lamp_seat(x, y, r, m, z=2.2):   # a jewel's setting on a dial (x, y from its middle, y up)
    lathe([(r, z), (r, z + 1.6), (r + 1.3, z + 1.6), (r + 1.8, z)], m, (x, y, 0), n=40)

@engine('diesel', max=120, a0=-135, a1=135, lamps=[dict(k='F', x=60, y=107, r=4, c='#7dff6a'), dict(k='R', x=80, y=107, r=4, c='#ff5038')])
class FT:
    """The FT, 1939: the first freight diesel: pale green enamel, nickel, black bakelite, gold lettering"""
    def gauge():
        p = Paper(110, 110, '#141513'); g = 'Carlito:bold'; c = '#f2e8c8'; scale(p, 55, 55, 50, 120, -135, 135, 20, 4, c, 9, g, (8, 1.8), (4, .8), 8, rim=.7, mid=(6, 1.1)); p.arc(55, 55, 45.5, 3, 101, 112.5, '#d8a02a'); p.arc(55, 55, 45.5, 3, 112.5, 135, '#c03020')
        p.text('SOUTHERN', 55, 37, 4.4, '#d8b04a', 'Gelasio:bold', track=.7); p.text('KM PER HOUR', 55, 69, 3, c, g, track=.3); p.text('FWD', 45, 82, 3, c, g); p.text('REV', 65, 82, 3, c, g)
        E = paint(0xaebdae, .28, .6, .1); plate(ring(69), 4, -2, E, 1.6); lathe([(55, 2), (55, 7), (57, 8.6), (64, 8), *arc(64, 8, 67, 4, -1), (67, 0)], E, n=128); torus(55.6, 1.1, (0, 0, 8), CHROME(.12, .2)); around(4, 61.4, 8, 2.7, CHROME(.18, .2), 'slot', 45); face(p.save(), 110, 110, 2.2, dict(rough=.35, coat=.5), True); [lamp_seat(s * 10, -37, 4, CHROME(.15)) for s in (-1, 1)]
    def needle(): hand(paint(0xf2e8c8, .3, .4), 45, 2.2, 13, 'baton', bakelite(), 6)
    def lever():
        slotted(rect(80, 187, 12), 5, paint(0xaebdae, .28, .6, .1, .05), 10, 2.4); plate(rect(22, 168, 3, 25, 0), 1, 5, paint(0x181a18, .4, .3), .3); gd = paint(0xe0bc58, .3, .5)
        for k, t in enumerate(N8): text(str(k) if k else 'IDLE', 7.4 if k else 5, 25, LY(t), 6, gd, 'Carlito:bold', .5); plate(rect(5, 1.2, .3, 10.5, LY(t)), .6, 5, CHROME(.2), .1)
        for i, c in enumerate('THROTTLE'): text(c, 6.4, -24, 38 - 11 * i, 5, paint(0x2b5a48, .4, .3), 'Gelasio:bold', .5)
        plate(rect(72, 1.4, .5, 0, 85), .5, 5, gd, .1); plate(rect(72, 1.4, .5, 0, -85), .5, 5, gd, .1); fixed(CHROME(.2, .2), (-33, 33), (-80, 80), 5, 2.2)
    def handle():
        n = CHROME(.12, .2); cyl(9, 7, (0, 0, 6), n, bevel=1.5); tube([(0, 0, 11), (-14, 0, 14), (-30, 0, 15)], 3.6, n, [1.4, 1, .9]); cyl(6, 5, (-26, 0, 15), n, (-1, 0, 0)); ball(12.5, (-36, 0, 15), bakelite()); screw(0, 0, 13, 5, n)
    def brake(on):
        E = paint(0xe6e2d4, .3, .6, .1); lathe([(0, 0), (47, 0), (47, 4), (44, 6), (0, 6)], E); g = paint(0x2b5a48, .35, .4); bent_text('BRAKE', 8, 36.6, 180, 5.8, g, 'Gelasio:bold', 1.1, True, .8); a = math.radians(-60 if not on else 25); bent_text('REL', 5, 38, -60, 5.8, g, 'Gelasio:bold', 1.1, False, .6); bent_text('APPLY', 5, 38, 25, 5.8, paint(0xb03020, .4), 'Gelasio:bold', 1.1, False, .6)
        d = Vector((math.sin(a), math.cos(a))); lathe([(0, 6), (22, 6), (22, 11), (18, 15), (0, 15)], BRASS(.15, .3)); around(3, 17, 14.6, 2.2, BRASS(.3), 'hex'); tube([(*(d * 2), 18), (*(d * 18), 21), (*(d * 30), 20)], 4.4, BRASS(.14, .25), [1.7, 1, .9]); turned(bakelite(), 18, 6, (*(d * 34), 20), 'barrel', (*d, 0)); dome(8, 18, 5, BRASS(.14, .25))
    def horn():
        tube([(0, 80, 7), (0, PY + 16, 7)], 2, leather(0x5a3a22), smooth=False); cyl(4.6, 9, (0, PY + 23, 8), CHROME(.12, .2), (0, -1, 0)); turned(wood(0xb87a3c, 0x6a3a18, 'y'), 48, 13, (0, PY - 6, 10), 'pear', (0, -1, 0)); text('HORN', 7, 0, PY - 15, 21.6, paint(0xf6e6b8, .3, .5), 'Gelasio:bold', .8)

@engine('gp9', max=120, a0=-120, a1=120, piv=[70, 80], nrect=[120, 120], lamps=[dict(k='F', x=21, y=119, r=4.4, c='#7dff6a'), dict(k='R', x=119, y=119, r=4.4, c='#ff5038')])
class GP9:
    """The GP9, 1950s and worn: a square speed recorder in a black wrinkle case with its strip of paper; slate paint rubbed through at the edges"""
    def gauge():
        p = Paper(118, 118, '#e9e4d2'); g = 'Inter:bold'; c = '#17191b'; scale(p, 59, 69, 49, 120, -120, 120, 20, 4, c, 8.2, g, (7, 1.6), (3.6, .7), 7.2, rim=.8, mid=(5.4, 1)); p.arc(59, 69, 47.6, 2.6, 88, 120, '#c03020'); p.text('SPEED RECORDER', 59, 10.5, 3.6, c, g, track=.5); p.text('KM/H', 59, 85, 4, c, g, track=.3)
        p.box(38, 97, 42, 15, '#fbf8ec', 1, '#8a8676', .6)   # the paper strip with its trace
        for k in range(8): p.line((38 + k * 6, 97), (38 + k * 6, 112), .25, '#b8c8b0')
        T = [(38, 108), (43, 104), (48, 101), (53, 101.5), (58, 100), (62, 104), (66, 107), (71, 102), (76, 100.6), (80, 101)]; [p.line(a, b, .7, '#a02a5a') for a, b in zip(T, T[1:])]; p.text('F', 10.5, 98, 4, c, g); p.text('R', 107.5, 98, 4, c, g)
        K = crackle(0x232528); plate(rect(138, 138, 9), 9, -3, K, 3, [rect(116, 116, 5)[::-1]]); plate(rect(120, 120, 5), 1.5, -.5, paint(0x101010, .7, 0), .1); face(p.save(), 118, 118, 2.2, dict(rough=.4, coat=.45), r=4)
        for x in (-1, 1): [screw(x * 63.5, y, 5.7, 2.6, STEEL(.25, .6)) for y in (-63.5, 63.5)]; lamp_seat(x * 49, -49, 4.4, STEEL(.2))
    def needle(): hand(paint(0x17191b, .3, .3), 43, 2.4, 11, 'taper', STEEL(.18, .4), 6)
    def lever():
        S = paint(0x6d7d8c, .4, .25, .15, .55); slotted(rect(80, 187, 3), 5, S, 11, 1.6); w = paint(0xe8e8e0, .5, .1)
        for k, t in enumerate(N8):
            if k: text(str(k), 7, 24, LY(t), 5, w, 'Inter:bold', .4)
            else: text('IDLE', 5.2, 24, LY(t), 5, w, 'Inter:bold', .4)
            plate(rect(6, 1, .2, 11, LY(t)), .4, 5, w, .1)
        tag('THROTTLE', -24, 0, 17, 92, paint(0x17191b, .4, .3), w, size=.1, r=1.5)
        for i, c in enumerate('THROTTLE'): text(c, 6.4, -24, 35 - 10 * i, 6.6, w, 'Inter:bold', .4)
        fixed(STEEL(.3, .7), (-34, 34), (-88, 88), 5, 2.4)
    def handle():
        st = STEEL(.18, .5); cyl(8, 7, (0, 0, 6), st); tube([(0, 0, 12), (12, 1, 14), (19, 0, 14)], 3.2, st); turned(wood(0xc08a4a, 0x6e4420, 'x'), 34, 9.4, (33, 0, 14), 'grip'); torus(6.4, 1.4, (17.5, 0, 14), BRASS(.2), (1, 0, 0)); screw(0, 0, 13, 5, st, 'hex')
    def brake(on):
        plate(rect(94, 94, 12), 5, 0, paint(0x6d7d8c, .4, .25, .15, .55), 2); w = paint(0xe8e8e0, .5, .1); text('BRAKE', 8, 0, -36.5, 5, w, 'Inter:bold', .5, w=1.15); fixed(STEEL(.3, .7), (-39, 39), (-39, 39), 5, 2.2); W = paint(0xe2e0d4, .3, .5, .1, .1)
        lathe([(0, 5), (27, 5), (27, 10), (23, 14), (0, 14)], W, (0, 5, 0)); around(0, 1, 1, 1, W); a = math.radians(-75 if not on else 5); d = Vector((math.sin(a), math.cos(a))); o = Vector((0, 5)); q = lambda k: (*(o + d * k), 20)
        tube([q(-9), q(12), q(30)], 4.2, STEEL(.16, .4), [1.7, 1.1, .9]); turned(paint(0xb8281e, .25, .7), 22, 6.4, q(32), 'grip', (*d, 0)); screw(0, 5, 22, 6, STEEL(.25, .5), 'hex')
    def horn():
        tube([(0, 80, 6), (0, PY + 18, 6)], 3, STEEL(.25, .5), smooth=False); plate(rect(20, 14, 3, 0, PY + 20), 8, 4, IRON(.35, .5), 2); P = [(-30, PY + 6, 10), (-18, PY + 12, 11), (0, PY + 13, 11), (18, PY + 12, 11), (30, PY + 6, 10)]; tube(P, 3, STEEL(.18, .4)); screw(0, PY + 20, 12, 4, STEEL(.25, .5), 'hex')
        Y = paint(0xe8b428, .3, .5, .1, .08); turned(Y, 66, 8.6, (0, PY - 1, 10), 'plain'); text('HORN', 7.6, 0, PY - 1, 18.2, paint(0x17191b, .4, .2), 'Inter:bold', .6, w=1.3)

@engine('f7', max=160, a0=-150, a1=90, words=[dict(k='dir', x=93, y=100, s=8.5, c='#ffd24a', t=['FWD', 'REV'])])
class F7:
    """The Warbonnet F7: a chrome streamliner's dash in red, yellow and silver"""
    def gauge():
        p = Paper(112, 112, '#1b1c1e'); g = 'Archivo Black'; c = '#f6f2e6'; p.poly([(56, 56), (112, 62), (112, 112), (52, 112)], '#b8261e')
        for k, q in enumerate(('#f0c030', '#1b1c1e', '#f0c030')): p.line((56 - k * 1.8, 56), (51 - k * 2, 112), 1.8, q); p.line((56, 56 - k * 1.8), (112, 61 - k * 2), 1.8, q)
        scale(p, 56, 56, 51, 160, -150, 90, 20, 4, c, 6, g, (8, 2), (4.4, .8), 7.4, mid=(6, 1.2)); p.arc(56, 56, 52.6, 1.6, 66, 90, '#ff4a34'); p.text('SPEED', 47, 36, 4, '#f0c030', g, track=.4); p.text('KM/H', 40, 69, 3.6, c, g)
        S = metal(0xd9dcde, .22, .1, 'x'); plate(rect(138, 138, (69, 69, 69, 14)), 4, -2, S, 1.6); bezel(CHROME(.05), 66, 10, 10, 'cove'); face(p.save(), 112, 112, 2.2, dict(rough=.3, coat=.7), True); screw(60, -60, 2, 3, CHROME(.15))
    def needle(): hand(paint(0xffd02c, .3, .5), 47, 2.6, 14, 'taper', CHROME(.05), 6.6)
    def lever():
        slotted(rect(80, 187, 16), 5, paint(0xd23a30, .2, .9), 10, 2.4); Y = paint(0xf4c838, .25, .7)
        for q in (3.6, 7.4): plate(rect(80 - 2 * q, 187 - 2 * q, 16 - q), .4, 4.8, Y, .1, [rect(80 - 2 * q - 3, 187 - 2 * q - 3, 14.6 - q)[::-1]])
        plate(rect(38, 164, 6), 1.4, 5, metal(0xd9dcde, .24, .1, 'y'), .5, [rect(10, LH - 34, 5)[::-1]]); k0 = paint(0x1b1c1e, .4, .2)
        for k, t in enumerate(N8): text(str(k) if k else 'I', 5.6, 12.6, LY(t), 6.4, k0, 'Archivo Black', .4); plate(rect(6, 1.1, .2, -11.5, LY(t)), .4, 6.4, k0, .1)
    def handle():
        c = CHROME(.05); lathe([(0, 6), (12, 6), (12, 9), *arc(12, 9, 0, 18, -3)], c); tube([(0, 0, 14), (18, 0, 17), (34, 0, 17)], 3.6, c, [1.5, 1, 1]); lathe([(0, 0), (4, 0), (5, 3), *arc(5, 3, 10.5, 13, 1.5), *arc(10.5, 13, 0, 24, -5)], paint(0x141517, .14, .9), (28, 0, 17), (1, 0, 0)); torus(4.6, 1, (28, 0, 17), c, (1, 0, 0))
    def brake(on):
        lathe([(0, 0), (47, 0), (47, 3), (43.5, 5), (0, 5)], metal(0xd9dcde, .22, .1, 'x')); lathe([(0, 4), (39, 4), (39, 5.6), (0, 5.6)], paint(0xd23a30, .2, .9)); torus(39.4, 1.1, (0, 0, 5.4), paint(0xf4c838, .25, .7)); bent_text('BRAKE', 8.2, 30.6, 180, 5.6, paint(0xf6f2e6, .3, .5), 'Archivo Black', 1.12, True, .9)
        a = math.radians(-50 if not on else 45); d = Vector((math.sin(a), math.cos(a))); c = CHROME(.05); lathe([(0, 5), (15, 5), (15, 13), (12, 16), (0, 16)], c); tube([(0, 0, 18), (*(d * 16), 20), (*(d * 27), 20)], 4, c, [1.7, 1.1, .9]); turned(paint(0xd0241a, .16, .9), 24, 7, (*(d * 33), 20), 'barrel', (*d, 0)); dome(8.4, 17, 5.5, c)
    def horn():
        rope([(0, 80, 6), (0, PY + 18, 6)], 3, [paint(0xd23a30, .6, .1), paint(0xf4c838, .6, .1), paint(0xd23a30, .6, .1)], .3); c = CHROME(.05); lathe([(0, 0), (4, 0), (5, 4), (9, 9), (9, 12), (0, 12)], c, (0, PY + 24, 9), (0, -1, 0)); W = wood(0xa8602c, 0x5e2c10, 'x'); turned(W, 60, 11, (0, PY + 1, 10), 'grip'); [ball(6.6, (s * 30, PY + 1, 10), c, (.8, 1, 1)) for s in (-1, 1)]
        tag('HORN', 0, PY - 18, 34, 12, paint(0xd23a30, .2, .9), paint(0xffe07a, .3, .5), 'Archivo Black', 6.4, 5); [tube([(s * 12, PY - 7, 8), (s * 12, PY - 13, 7)], .9, c, smooth=False) for s in (-1, 1)]

@engine('ea', max=160, a0=-135, a1=135, words=[dict(k='dir', x=70, y=108, s=8, c='#f0cf78', t=['FWD', 'REV'])])
class EA:
    """The Capitol Limited's EA, 1937: royal blue and gold leaf, stainless flutes, an art deco dial"""
    B = 0x2f55a8
    def gauge():
        p = Paper(114, 114, '#1d3c86'); g = 'Poiret One' if 'Poiret' in font('Poiret One') else 'Gillius ADF:bold'; gd = '#e8c25a'; g = 'Limelight' if 'Limelight' in font('Limelight') else 'Gillius ADF:bold'
        for k in range(48): a = math.radians(k * 7.5); p.poly([(57, 57), (57 + 34 * math.sin(a - .03), 57 - 34 * math.cos(a - .03)), (57 + 34 * math.sin(a + .03), 57 - 34 * math.cos(a + .03))], '#2a4d9c')
        p.disc(57, 57, 34, None, gd, .7); scale(p, 57, 57, 54, 160, -135, 135, 20, 2, gd, 9, g, (5, 2.4), (5, .8), 8, rim=1); p.arc(57, 57, 49.4, 2, 112, 135, '#e05038'); p.text('CAPITOL LIMITED', 57, 42, 3.2, gd, g, track=.3); p.text('KM PER HOUR', 57, 71, 3, gd, g, track=.3)
        ch = metal(0xe8ecef, .08, .05); lathe([(57, 2), (57, 10), (59, 11), (60, 9), (62, 9.6), (63, 7.4), (65, 8), (66, 5.6), (68, 6), (69, 3.4), (69, 0)], ch, n=128); plate(ring(58), 1.5, .2, BLK()); face(p.save(), 114, 114, 2.2, dict(rough=.3, coat=.7), True)
    def needle(): hand(BRASS(.12, .1), 49, 2.6, 15, 'sword', BRASS(.08, .1), 6)
    def lever():
        slotted(rect(80, 187, (40, 40, 6, 6)), 5, paint(0x2f55a8, .2, .9), 10, 2.4); gd = BRASS(.12, .1); plate(rect(72, 179, (36, 36, 3, 3)), .5, 4.8, gd, .1, [rect(70, 177, (35, 35, 2, 2))[::-1]]); st = metal(0xe8ecef, .12, .05)
        for s in (-1, 1): [tube([(s * (9.5 + 3.2 * k), LY(0) - 5, 5), (s * (9.5 + 3.2 * k), LY(1) + 5 - k * 3, 5)], 1.4, st, smooth=False) for k in range(3)]
        for k, t in enumerate(N8): text(str(k) if k else 'IDLE', 6.4 if k else 4.8, 26.5, LY(t) if k else LY(t), 5, gd, 'Gillius ADF:bold', .8)
        for i, c in enumerate('THROTTLE'): text(c, 5.8, -26.5, 38 - 11 * i, 5, gd, 'Gillius ADF:bold', .8)
    def handle():
        c = metal(0xeef2f5, .05, .04); ball(15, (0, 0, 14), c, (1, 1, .8)); [torus(11 + k * 3.4 - 2, .8, (0, 0, 22.5 - k * 2.2), paint(0x2f55a8, .2, .9)) for k in range(2)]
        for s in (-1, 1): plate([(s * a, b) for a, b in ((12, 5), (34, 3.4), (42, 0), (34, -3.4), (12, -5))][::s], 6, 11, c, 2.6); plate([(s * a, b) for a, b in ((18, .8), (36, .6), (36, -.6), (18, -.8))][::s], .8, 16.8, paint(0x2f55a8, .2, .9), .2)
    def brake(on):
        lathe([(0, 0), (47, 0), (47, 3), (0, 3)], metal(0xe8ecef, .1, .05)); lathe([(0, 2), (43, 2), (43, 6), (40, 8), (0, 8)], paint(0x7488a4, .25, .7)); gd = BRASS(.12, .1); bent_text('BRAKE', 7.6, 33, 180, 8, gd, 'Gillius ADF:bold', 1.2, True, 1); a = math.radians(-65 if not on else 35); d = Vector((math.sin(a), math.cos(a))); c = metal(0xeef2f5, .05, .04)
        [lathe([(0, 8 + k * 3), (24 - k * 5, 8 + k * 3), (24 - k * 5, 10.4 + k * 3), (22.8 - k * 5, 11 + k * 3), (0, 11 + k * 3)], c) for k in range(3)]; n = Vector((d.y, -d.x)); P = [d * -10 + n * 5, d * 34 + n * 5.4, d * 42 + n * 3, d * 45, d * 42 - n * 3, d * 34 - n * 5.4, d * -10 - n * 5]; plate([(q.x, q.y) for q in P[::-1]], 7, 16, paint(0x2f55a8, .2, .9), 2.6); P = [d * 4 + n * 1, d * 38 + n * .8, d * 38 - n * .8, d * 4 - n * 1]; plate([(q.x, q.y) for q in P[::-1]], .8, 22.8, gd, .2); dome(6, 22, 4, c)
    def horn():
        rope([(0, 80, 5), (0, PY + 18, 5)], 2.6, [paint(0x2f55a8, .5, .1), paint(0x24448c, .5, .1), BRASS(.3)], .4); c = metal(0xeef2f5, .05, .04); gd = BRASS(.12, .1)
        for k in range(4): plate(rect(20 + k * 13, 7.4, 3.6, 0, PY + 15 - k * 7.6), 9 + k * 1.2, 5, c if k % 2 == 0 else paint(0x2f55a8, .2, .9), 2.6)
        plate(rect(66, 15, 7, 0, PY - 18), 13, 5, c, 4.4); text('HORN', 7.6, 0, PY - 18, 18, paint(0x24448c, .3, .5), 'Gillius ADF:bold', .7, w=1.3)

@engine('dda40x', max=120, a0=-125, a1=125, piv=[70, 74], nrect=[130, 130], lamps=[dict(k='F', x=48, y=122, r=4.2, c='#7dff6a'), dict(k='R', x=92, y=122, r=4.2, c='#ff5038')])
class DDA:
    """The Centennial, 1969: a green-faced speed recorder in a beige steel box, a chunky black T-lever, armour yellow"""
    def gauge():
        p = Paper(120, 120, '#2e6b4e'); g = 'Inter:bold'; c = '#f4f6ea'; scale(p, 60, 64, 52, 120, -125, 125, 10, 2, c, 8, g, (7, 1.6), (4, .8), 7.6, rim=.9, skip=(10, 30, 50, 70, 90, 110)); p.arc(60, 64, 50.4, 2.8, 93.7, 125, '#e8b428'); p.text('SPEED', 60, 44, 4.4, c, g, track=.4); p.text('KM/H', 60, 80, 3.8, c, g); p.text('6936', 60, 96, 5, '#e8b428', g, track=.6); p.text('F', 48, 112, 3.4, c, g); p.text('R', 72, 112, 3.4, c, g)
        E = paint(0xd6caa8, .35, .3, .15); plate(rect(138, 138, 5), 10, -3, E, 1.6, [rect(118, 118, 9)[::-1]]); plate(rect(121, 121, 5), 1.4, -.4, BLK(), .1); face(p.save(), 120, 120, 2.2, dict(rough=.35, coat=.5), r=8); plate(rect(138, 5, .5, 0, -66.4), .6, 6.9, paint(0xc8281e, .3, .5), .1)
        for x in (-1, 1): [screw(x * 63.4, y, 7, 2.3, STEEL(.2, .3), 'cross') for y in (-58, 63.4)]; lamp_seat(x * 22, -52, 4.2, CHROME(.15))
    def needle(): hand(paint(0xf4f6ea, .3, .4), 47, 2.8, 12, 'baton', paint(0x141517, .3, .4), 7)
    def lever():
        slotted(rect(80, 187, 4), 5, paint(0xd6caa8, .35, .3, .15), 13, 1.4); K = paint(0x1a1c1e, .4, .2); plate(rect(24, 176, 2, 25.4, 0), .8, 5, K, .2); w = paint(0xf4f6ea, .4, .2)
        for k, t in enumerate(N8): (lambda y: (text(str(k) if k else 'IDLE', 8 if k else 5.6, 25.4, y, 5.8, w, 'Inter:bold', .4)))(LY(t))
        plate(rect(74, 13, 1, 0, 0), .01, -9, K, 0); [text(c, 6, -24, 36 - 10.4 * i, 5, K, 'Inter:bold', .4) for i, c in enumerate('THROTTLE')]; plate(rect(3, 187 - 10, .4, -36, 0), .5, 5, paint(0xf0b820, .3, .5), .1); plate(rect(1.2, 187 - 10, .3, -33, 0), .5, 5, paint(0xc8281e, .3, .5), .1)
    def handle():
        K = rubber(0x202225); plate(rect(84, 19, 6), 13, 9, K, 5); [plate(rect(1.6, 15, .8, x, 0), .8, 21.8, paint(0x0c0d0e, .7, 0), .3) for x in (-34, -30, -26, -22, 22, 26, 30, 34)]; plate(rect(26, 11, 2), 1, 21.8, paint(0xf0b820, .3, .5), .4); text('POWER', 4.6, 0, 0, 22.8, paint(0x141517, .5), 'Inter:bold', .3)
    def brake(on):
        plate(rect(94, 94, 5), 5, 0, paint(0x8e959b, .35, .3, .12), 1.4); K = paint(0x1a1c1e, .4, .2); fixed(STEEL(.2, .3), (-40, 40), (-40, 40), 5, 2.2, 'cross'); plate(rect(62, 14, 2, 0, -35), .8, 5, K, .2); text('BRAKE', 7.6, 0, -35, 5.8, paint(0xf4f6ea, .4, .2), 'Inter:bold', .4, w=1.15)
        lathe([(0, 5), (25, 5), (25, 11), (22, 14), (0, 14)], K, (0, 8, 0)); a = math.radians(-70 if not on else 0); d = Vector((math.sin(a), math.cos(a))); o = Vector((0, 8)); q = lambda k, z=19: (*(o + d * k), z); tube([q(-6), q(10), q(20)], 5, STEEL(.16, .2), [1.6, 1.2, 1]); turned(paint(0xd42a1e, .25, .6), 20, 7.4, q(28), 'plain', (*d, 0)); cyl(9, 5, (0, 8, 14), STEEL(.16, .2)); [text(t, 4.6, x, y, 5, K, 'Inter:bold', .3) for t, x, y in (('REL', -36, 27), ('FULL', 22, 40))]
    def horn():
        tube([(0, 80, 7), (0, PY + 10, 8)], 3.4, STEEL(.16, .2), smooth=False); torus(5, 1.4, (0, PY + 26, 8), K := rubber(), (0, 1, 0)); torus(5, 1.4, (0, PY + 30, 8), K, (0, 1, 0)); torus(5, 1.4, (0, PY + 34, 8), K, (0, 1, 0))
        plate([(-34, PY + 8), (34, PY + 8), (38, PY - 2), (30, PY - 17), (-30, PY - 17), (-38, PY - 2)][::-1], 14, 5, paint(0xf0b820, .25, .6), 4); text('HORN', 9, 0, PY - 5, 19, paint(0x1a1c1e, .4, .2), 'Inter:bold', .7, w=1.15); plate(rect(50, 1.6, .7, 0, PY - 13.4), .6, 18.8, paint(0xc8281e, .3, .5), .2)

@engine('gp40', max=120, a0=-135, a1=135, words=[dict(k='dir', x=70, y=101, s=8, c='#ffd98a', t=['FWD', 'REV'])])
class GP40:
    """The Rocky Mountaineer's GP40: a black aircraft-style dial in navy and gold, cream handles"""
    def gauge():
        p = Paper(108, 108, '#0e1116'); g = 'Fira Sans Medium'; c = '#ffffff'; scale(p, 54, 54, 50, 120, -135, 135, 10, 2, c, 7.4, g, (7, 1.6), (4, .8), 7.4, skip=(10, 30, 50, 70, 90, 110)); p.arc(54, 54, 51.4, 1.8, -135, 101, '#3fae5a'); p.arc(54, 54, 51.4, 1.8, 101, 135, '#e8a22c')
        P = [(34, 47), (43, 36), (47, 40), (54, 29), (61, 39), (65, 35), (74, 47)]; p.poly(P, '#d6ab68'); p.poly([(50.5, 34.5), (54, 29), (57.5, 34), (55.6, 36), (54, 34.4), (52, 36.4)], '#ffffff'); p.text('KM/H', 54, 68, 4.4, c, g); p.box(37, 80, 34, 12, '#1c2438', 2, '#d6ab68', .7)
        N = paint(0x33447c, .22, .9); plate(rect(138, 138, 24), 6, -3, N, 2.6); plate(ring(67.4), 2, 2.4, metal(0xe8c078, .16, .1), .8); lathe([(54, 2), (54, 9), (55.4, 10.4), (62, 10.4), (64, 8), (64, 2)], paint(0x15171b, .4, .3), n=128); face(p.save(), 108, 108, 4.7, dict(rough=.4, coat=.5), True); fixed(CHROME(.12), (-59.5, 59.5), (-59.5, 59.5), 3, 2.6, 'cross')
    def needle(): hand(paint(0xff7a1e, .3, .5), 45, 2.8, 12, 'taper', paint(0x15171b, .3, .4), 7, paint(0xffffff, .3, .5))
    def lever():
        slotted(rect(80, 187, 14), 5, paint(0x191b1f, .32, .4, .12), 11, 2.4); gd = metal(0xe8c078, .16, .1); w = paint(0xffffff, .4, .2); plate(rect(75, 182, 12), .5, 4.8, gd, .1, [rect(73, 180, 11.4)[::-1]])
        for k, t in enumerate(N8): lathe([(0, 5), (6.6, 5), (6.6, 6.2), (0, 6.2)], N := paint(0x33447c, .22, .9), (24, LY(t), 0), n=40); text(str(k), 7, 24, LY(t), 6.2, w, 'Fira Sans Medium', .4); plate(rect(6, 1.2, .3, 12, LY(t)), .5, 5, gd, .1)
        [text(c, 6, -24, 36 - 10.4 * i, 5, gd, 'Fira Sans Medium', .5) for i, c in enumerate('THROTTLE')]
    def handle():
        c = paint(0xeee0ba, .2, .8); st = CHROME(.08); cyl(9, 8, (0, 0, 6), st); tube([(0, 0, 13), (-14, 0, 15), (-20, 0, 15)], 3.8, st); turned(c, 38, 9, (-32, 0, 15), 'barrel'); tube([(0, 0, 13), (14, 0, 15), (18, 0, 15)], 3.8, st); ball(6, (20, 0, 15), c)
    def brake(on):
        lathe([(0, 0), (47, 0), (47, 4), (44, 6), (0, 6)], paint(0x191b1f, .32, .4, .12)); torus(45, 1.3, (0, 0, 5), metal(0xe8c078, .16, .1)); bent_text('BRAKE', 8.2, 36.4, 180, 5.8, paint(0xffffff, .4, .2), 'Fira Sans Medium', 1.15, True, .7); a = math.radians(-45 if not on else 55); d = Vector((math.sin(a), math.cos(a))); lathe([(0, 6), (19, 6), (19, 14), (16, 17), (0, 17)], paint(0x33447c, .22, .9))
        tube([(0, 0, 19), (*(d * 14), 21), (*(d * 22), 21)], 4.4, CHROME(.08), [1.5, 1.1, 1]); turned(paint(0xeee0ba, .2, .8), 28, 8, (*(d * 30), 21), 'pear', (*d, 0)); dome(8, 18, 5, CHROME(.08)); bent_text('ON', 5, 38, 55, 5.8, paint(0xff7a1e, .4), 'Fira Sans Medium', 1.1, False, .5); bent_text('OFF', 5, 38, -45, 5.8, paint(0x9adf9a, .4), 'Fira Sans Medium', 1.1, False, .5)
    def horn():
        rope([(0, 80, 6), (0, PY + 20, 6)], 3.4, [paint(0x33447c, .6, .1), paint(0x2a3868, .6, .1), paint(0xe8c078, .6, .1)], .26); gd = metal(0xe8c078, .16, .1); lathe([(0, 0), (5.4, 0), (6, 6), (8, 8), (8, 11), (0, 11)], gd, (0, PY + 25, 9), (0, -1, 0)); turned(paint(0x33447c, .18, .95), 58, 11.6, (0, PY - 1, 10), 'plain'); [cyl(12.6, 4.4, (s * 27 - 2.2, PY - 1, 10), gd, (1, 0, 0)) for s in (-1, 1)]; text('HORN', 8, 0, PY - 1, 21.2, paint(0xffffff, .3, .3), 'Fira Sans Medium', .7, w=1.15)

@engine('hst', max=240, a0=-135, a1=135, words=[dict(k='dir', x=70, y=103, s=8.6, c='#ffd21f', t=['FWD', 'REV'])])
class HST:
    """The InterCity 125, 1976: teal desk, a plain black dial in British Rail's lettering, black balls on chrome"""
    def gauge():
        p = Paper(112, 112, '#111315'); g = 'Inter:medium'; c = '#ffffff'; scale(p, 56, 56, 52, 240, -135, 135, 40, 4, c, 8.6, g, (9, 2), (5, 1), 8.6, mid=(7, 1.3)); A = math.radians(-135 + 270 * 200 / 240); p.poly([(56 + 53.6 * math.sin(A + q), 56 - 53.6 * math.cos(A + q)) for q in (-.05, .05)] + [(56 + 46 * math.sin(A), 56 - 46 * math.cos(A))], '#ffd21f')
        p.text('km/h', 56, 71, 6, c, g); p.poly([(44, 40), (62, 40), (59, 37.4), (62.6, 37.4), (67, 41.3), (62.6, 45.2), (59, 45.2), (62, 42.4), (44, 42.4)], '#ffd21f'); p.box(39, 83, 34, 11.4, '#000', 1, '#5a6066', .5)
        T = paint(0x3f7f86, .4, .15, .15); plate(rect(138, 138, 12), 6, -3, T, 2.4); lathe([(56, 2), (56, 8), (57, 9), (61, 9), (63.5, 6), (63.5, 2)], paint(0x1a1c1e, .5, .1), n=128); face(p.save(), 112, 112, 3.6, dict(rough=.5, coat=.35), True); fixed(paint(0x1a1c1e, .4, .2), (-60, 60), (-60, 60), 3, 2.8, 'cross')
    def needle(): hand(paint(0xffffff, .3, .3), 48, 3, 12, 'baton', paint(0x1a1c1e, .35, .3), 8)
    def lever():
        slotted(rect(80, 187, 10), 5, paint(0x3f7f86, .4, .15, .15), 12, 2.4); plate(rect(30, 172, 3, 22, 0), .7, 5, paint(0x15171a, .5, .1), .2); w = paint(0xffffff, .5, .1)
        for k, t in enumerate(N8):
            if k == 0: text('OFF', 6.4, 22.4, LY(t), 5.7, w, 'Inter:medium', .3)
            else: text(str(k), 8, 22.4, LY(t), 5.7, w, 'Inter:medium', .3)
        [text(c, 7, -25, 33 - 13 * i, 5, w, 'Inter:medium', .4) for i, c in enumerate('POWER')]; plate(rect(9, 1.4, .4, -25, 46), .5, 5, paint(0xffd21f, .4), .1); plate(rect(9, 1.4, .4, -25, -32), .5, 5, paint(0xffd21f, .4), .1)
    def handle():
        c = CHROME(.06); lathe([(0, 5), (13, 5), (13, 7), (9, 11), (6, 13), (0, 13)], rubber()); tube([(0, 0, 10), (0, 2, 16), (0, 3, 19)], 4, c, smooth=False); ball(16, (0, 3, 20), paint(0x111214, .1, 1)); cyl(7, 3.4, (0, 3, 34), c)
        [plate(rect(12, 3, 1.4, s * 22, 0), 5, 6, c, 1.2) for s in (-1, 1)]
    def brake(on):
        plate(rect(94, 94, 14), 5, 0, paint(0x3f7f86, .4, .15, .15), 2.4); lathe([(0, 5), (32, 5), (32, 6.4), (0, 6.4)], paint(0x15171a, .5, .1), (0, 6, 0)); w = paint(0xffffff, .5, .1); text('BRAKE', 8.4, 0, -36, 5, w, 'Inter:medium', .5, w=1.1); a = math.radians(-60 if not on else 60); d = Vector((math.sin(a), math.cos(a))); o = Vector((0, -4)); q = lambda k, z: (*(o + d * k), z)
        for k in range(8): t = math.radians(-60 + k * 120 / 7); tube([(28 * math.sin(t), -4 + 28 * math.cos(t) + 4, 6.4), (31 * math.sin(t), -4 + 31 * math.cos(t) + 4, 6.4)], .5 + k * .16, paint(0xffd21f if k < 6 else 0xe03a2a, .4), smooth=False)
        cyl(10, 7, (0, -4, 6), rubber()); tube([q(0, 12), q(16, 17), q(27, 19)], 3.8, CHROME(.06)); ball(10.5, q(33, 20), paint(0xc8241a, .1, 1))
    def horn():
        c = CHROME(.06); tube([(0, 80, 8), (0, PY + 14, 9)], 3, c, smooth=False); lathe([(0, 0), (4, 0), (8, 5), (8, 8), (0, 8)], rubber(), (0, PY + 21, 9), (0, -1, 0)); ball(17, (0, PY - 2, 12), paint(0x111214, .1, 1), (1.45, 1, .9)); text('HORN', 8, 0, PY - 2, 26.6, paint(0xffd21f, .4, .2), 'Inter:bold', .6, w=1.1)

@engine('nrclass', max=120, a0=-120, a1=120, piv=[70, 70], nrect=[120, 120], look='nr',
        digits=[dict(x=70, y=82, s=25, c='#ffffff', a='c', f='sans')], arcs=[dict(k='spd', x=70, y=70, r=53, w=6, c='#ffc62e', over='#ff5a3c')], words=[dict(k='dir', x=70, y=114, s=9, c='#8fe08f', t=['FORWARD', 'REVERSE']), dict(k='pw', x=50, y=128, s=8, c='#ffc62e'), dict(k='br', x=91, y=128, s=8, c='#ff7a60')])
class NR:
    """The Indian Pacific's NR class, 1996: a colour screen in a moulded blue desk, soft black grips"""
    B = 0x6f8fc0
    def gauge():
        p = Paper(124, 124, '#0b1322'); g = 'Inter:bold'; c = '#d8e4f4'; p.arc(62, 62, 56, 6, -120, 120, '#1d2c48'); scale(p, 62, 62, 48.5, 120, -120, 120, 20, 2, c, 6.6, g, (4, 1.2), (2.6, .7), 6.4); p.text('km/h', 62, 89.5, 4.6, '#8aa0c0', g); p.line((8, 112), (116, 112), .5, '#2a3c5c'); p.text('POWER', 12, 120, 3.2, '#8aa0c0', g, 'lm'); p.text('BRAKE', 112, 120, 3.2, '#8aa0c0', g, 'rm'); 
        B = plastic(0x6f8fc0, .45); plate(rect(139, 139, 18), 12, -4, B, 5, [rect(122, 122, 6)[::-1]]); plate(rect(128, 128, 8), 6, -2, plastic(0x17191c), 1.6, [rect(120, 120, 4)[::-1]]); face(p.save(), 124, 124, 1.6, dict(rough=.12, coat=.2, emit=.55), r=4)
    def lever():
        slotted(rect(80, 187, 20), 7, plastic(0x6f8fc0, .45), 16, 5); plate(rect(19, LH - 28, 8), 2, 6, plastic(0x17191c), .9, [rect(13, LH - 34, 6)[::-1]]); w = paint(0xffffff, .5, .1); Y = paint(0xffc62e, .4)
        P = [(17, LY(0)), (18.6, LY(0)), (29, LY(1)), (17, LY(1))]; plate(P, .5, 6.9, Y, .1); [text(str(k) if k else '0', 6.6, 32.6, LY(t), 7, w, 'Inter:bold', .3) for k, t in enumerate(N8)]; [text(c, 6, -27, 33 - 13 * i, 7, w, 'Inter:bold', .3) for i, c in enumerate('POWER')]
    def handle():
        K = rubber(0x26282c); o = lathe([(0, 0), (9, 0), *arc(9, 0, 12, 14, 2), *arc(12, 14, 11, 40, 1.4), *arc(11, 40, 0, 52, -6)], K, (-26, 0, 14), (1, 0, 0)); o.scale = (.85, 1, 1); [torus(11.8, .7, (x, 0, 14), paint(0x101113, .7, 0), (1, 0, 0), (.85, 1, 1)) for x in (-6, -1, 4, 9)]
        plate(ring(15), 4, 5, plastic(0x17191c), 1.4); cyl(5, 3, (19, 0, 23.4), paint(0xe02a20, .2, .8)); plate(rect(4, 14, 1.6, -28.5, 0), 14, 7, paint(0xffc62e, .3, .5), 1.6)
    def brake(on):
        plate(rect(94, 94, 22), 7, 0, plastic(0x6f8fc0, .45), 4.6); lathe([(0, 6), (34, 6), (34, 7), (31, 7), (28, 5.6), (0, 5.6)], plastic(0x17191c), (0, 5, 0)); text('BRAKE', 7.8, 0, -37, 7, paint(0xffffff, .5, .1), 'Inter:bold', .4, w=1.1); a = math.radians(-50 if not on else 50); d = Vector((math.sin(a), math.cos(a))); n = Vector((d.y, -d.x)); o = Vector((0, 1))
        P = [d * -8 + n * 7, d * 20 + n * 6, d * 38 + n * 9, d * 41, d * 38 - n * 9, d * 20 - n * 6, d * -8 - n * 7, d * -12]; plate([((o + q).x, (o + q).y) for q in P[::-1]], 12, 8, plastic(0x1d1f23), 4); P = [d * 22 + n * 5.4, d * 36 + n * 7.4, d * 38.6, d * 36 - n * 7.4, d * 22 - n * 5.4]; plate([((o + q).x, (o + q).y) for q in P[::-1]], 6, 16, paint(0xd8281e, .3, .5), 2.4)
    def horn():
        P = [(5.2 * math.cos(t * 1.1), 66 + 20 - t * 1.55, 7 + 5.2 * math.sin(t * 1.1)) for t in range(0, 70)]; tube(P, 1.8, rubber(0x202226)); K = rubber(0x26282c); plate([(-12, PY + 18), (12, PY + 18), (34, PY + 6), (36, PY - 8), (30, PY - 16), (-30, PY - 16), (-36, PY - 8), (-34, PY + 6)][::-1], 16, 4, K, 5); plate(rect(50, 14, 6, 0, PY - 5), 4, 18.5, paint(0xffc62e, .3, .5), 1.6); text('HORN', 7.6, 0, PY - 5, 22.4, paint(0x17191c, .5), 'Inter:bold', .4, w=1.15)

@engine('fortescue', max=100, rect=[214, 122], look='fb', digits=[dict(x=74, y=55, s=38, c='#ffffff', a='c', f='sans')], bars=[dict(k='spd', x=18, y=84, w=112, h=9, n=20, c='#b07cff', over='#ff5a7a', off='#2a2440')],
        words=[dict(k='dir', x=172, y=29, s=7.6, c='#c8a8ff', t=['FORWARD', 'REVERSE']), dict(k='pw', x=172, y=56, s=11, c='#8affc0'), dict(k='br', x=172, y=84.5, s=11, c='#ff8a70')])
class Fortescue:
    """The battery locomotive, brand new: one wide violet screen, a joystick with a ring of light"""
    def gauge():
        p = Paper(198, 106, '#171226'); g = 'Inter:bold'; c = '#a090c8'; p.box(4, 4, 126, 98, '#1e1833', 5); [p.box(134, 4 + k * 28.4, 60, 25.4, '#1e1833', 4) for k in range(3)]; p.text('SPEED', 14, 13, 4, c, g, 'lm', 0); p.text('km/h', 122, 13, 4.6, c, g, 'rm'); [p.text(t, 139, 9.4 + k * 28.4, 3, c, g, 'lm') for k, t in enumerate(('DIRECTION', 'POWER', 'BRAKE'))]; p.box(134, 89.2, 60, 12.8, '#1e1833', 4); p.text('0% DIESEL', 164, 95.8, 4, '#5fd68a', g)
        for v in range(0, 101, 20): p.text(str(v), 10 + 112 * v / 100, 91, 3.4, c, g)
        plate(rect(212, 120, 11), 9, -3, metal(0xc8ccd2, .3, .1, 'x'), 3, [rect(196, 104, 5)[::-1]]); face(p.save(), 198, 106, 1.6, dict(rough=.1, coat=.2, emit=.6), r=5); [screw(x, y, 5.4, 1.7, STEEL(.2), 'cross') for x in (-101.6, 101.6) for y in (-54, 54)]
    def bat():   # the frame of the battery's own screen
        p = Paper(114, 70, '#171226'); plate(rect(126, 82, 10), 9, -3, metal(0xc8ccd2, .3, .1, 'x'), 3, [rect(112, 68, 5)[::-1]]); face(p.save(), 114, 70, 1.6, dict(rough=.1, coat=.2, emit=.6), r=5)
    def lever():
        slotted(rect(80, 187, 24), 7, plastic(0x8d8088, .5), 14, 4); plate(rect(20, LH - 26, 10), 2, 6, metal(0xc8ccd2, .25, .1), .9, [rect(13, LH - 34, 6)[::-1]]); w = paint(0xffffff, .5, .1)
        for k in range(5): y = LY(k / 4); plate(rect(13, 13, 4, 27, y), 1.4, 7, plastic(0x2a2440), .5); text(str(k), 7, 27, y, 8.4, w, 'Inter:bold', .3)
        plate([(-22, LY(.12)), (-30, LY(.93)), (-18, LY(.93))], .7, 7, glow(0x7a3cff, .5), .15); text('E', 8, -25, LY(.02), 7, w, 'Inter:bold', .3)
    def handle():
        plate(ring(19), 5, 5, plastic(0x202226), 1.6); torus(16, 1.5, (0, 0, 10.4), glow(0x7a3cff, 1.1)); lathe([(0, 9), (9, 9), (7.5, 14), *arc(7.5, 14, 14, 22, 1), *arc(14, 22, 0, 30, -4)], rubber(0x2a2c31)); lathe([(0, 29), (5, 29), (5, 31), (0, 31.4)], metal(0xc8ccd2, .2, .1)); [plate([(s * a, b) for a, b in ((22, -4), (28, 0), (22, 4))][::s], 1.2, 5, glow(0x7a3cff, .7), .2) for s in (-1, 1)]
    def brake(on): mushroom(on, plastic(0x8d8088, .5), 0xf2c02a, 0xe02818, 'Inter:bold', 0x2a2440, square=20)
    def horn():
        P = [(4.6 * math.cos(t * 1.2), 88 - t * 1.4, 7 + 4.6 * math.sin(t * 1.2)) for t in range(0, 76)]; tube(P, 1.6, rubber(0x202226)); plate(rect(64, 34, 12, 0, PY + 1), 15, 4, plastic(0xe8eaec, .4), 5); plate(rect(50, 20, 8, 0, PY), 4, 18, paint(0xf2a01e, .25, .6), 2); text('HORN', 8, 0, PY, 22, paint(0x2a2440, .5), 'Inter:bold', .4, w=1.1); cyl(2, 1.4, (26, PY + 13, 18.4), glow(0x5fd68a, 2))

def mushroom(on, base, ringc, cap, f, tc, square=0, r=30, word='BRAKE', ring2=None, wc=0xffffff):
    """a big push button in a collar"""
    if square: plate(rect(95, 95, square), 6, 0, base, 2.6)
    else: lathe([(0, 0), (47, 0), (47, 4), (44, 6), (0, 6)], base)
    lathe([(0, 5.6), (42, 5.6), (42, 7), (0, 7)], paint(ringc, .35, .4)); lathe([(r + 2, 6), (r + 2, 13), (r + 4, 14), (r + 6.5, 13), (r + 8, 7)], ring2 or metal(0xc8ccd2, .2, .1)); z = 6 if on else 13
    lathe([(0, z), (r, z), (r, z + 5), *arc(r, z + 5, 0, z + 12, -3)], glow(cap, .9) if on else paint(cap, .18, .9)); text(word, 8.4, 0, 0, z + 12.4, paint(wc, .4, .2), f, .8, w=1.06)
art.mushroom = mushroom
