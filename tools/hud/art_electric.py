"""The electrics', bullet trains' and trams' instruments. See art.py."""
from kit import *
import art
from art import *
from art_diesel import mushroom, lamp_seat
engine = art.engine
N4 = [k / 4 for k in range(5)]
def down(word, size, x, y0, step, z, m, f, d=.4):
    for i, c in enumerate(word): text(c, size, x, y0 - step * i, z, m, f, d)

@engine('electric', max=140, rect=[214, 122], digits=[dict(x=66, y=56, s=33, c='#ffb347', a='c', f='mono')], bars=[dict(k='spd', x=20, y=81, w=94, h=8, n=24, c='#ff9a2e', over='#ff4a3c', off='#2c2620')],
        words=[dict(k='dir', x=165, y=42, s=8, c='#ffffff', t=['FORWARD', 'REVERSE']), dict(k='pw', x=165, y=70, s=11, c='#ffd21f'), dict(k='br', x=165, y=98, s=11, c='#ff7a60')])
class Waratah:
    """Sydney's Waratah, 2011: the train management screen in charcoal, orange and yellow"""
    def gauge():
        p = Paper(194, 102, '#121315'); g = 'Inter:bold'; c = '#9aa0a6'; p.box(0, 0, 194, 11, '#e8781e'); p.text('TRAIN MANAGEMENT · A42', 6, 5.6, 4, '#ffffff', g, 'lm'); p.text('T1', 187, 5.6, 5, '#ffffff', g, 'rm'); p.text('km/h', 104, 20, 4.6, c, g, 'rm'); p.text('SPEED', 10, 20, 4, c, g, 'lm')
        for v in range(0, 141, 20): p.text(str(v), 10 + 94 * v / 140, 85.6, 3.3, c, g)
        for k, t in enumerate(('DIRECTION', 'POWER', 'BRAKE')): p.box(119, 15 + k * 28, 70, 25, '#1e2023', 2, '#3a3e43', .5); p.text(t, 123, 19.6 + k * 28, 3, c, g, 'lm')
        for k in range(4): p.box(10 + k * 24, 90, 21, 8, '#1e2023', 1.4, '#f8c81c' if k == 0 else '#3a3e43', .6)
        C = plastic(0x35383c, .5); plate(rect(212, 120, 9), 9, -3, C, 3, [rect(192, 100, 4)[::-1]]); plate(rect(198, 106, 4), 1.4, -.5, BLK(), .1); face(p.save(), 194, 102, 1.4, dict(rough=.1, coat=.2, emit=.6), r=4); [cyl(1.6, 1, (x, y, 5.6), plastic(0x1a1b1d)) for x in (-101, 101) for y in (-30, -10, 10, 30)]
    def lever():
        slotted(rect(80, 187, 14), 6, plastic(0x35383c, .5), 14, 3); plate(rect(74, 2.6, 1, 0, 87), .5, 6, paint(0xf4a248, .3, .4), .1); w = paint(0xffffff, .5, .1); Y = paint(0xf8c81c, .3, .5)
        for k, t in enumerate(N4): plate(rect(20, 15, 3, 27, LY(t)), 1.6, 6, Y if k else plastic(0x8d9298), .6); text(f'P{k}' if k else 'OFF', 7.4 if k else 5.4, 27, LY(t), 7.6, plastic(0x17181a), 'Inter:bold', .3)
        down('POWER', 6.4, -26, 28, 14, 6, w, 'Inter:bold')
    def handle():
        K = rubber(0x232528); plate(ring(16), 5, 5, plastic(0x1a1b1d), 1.6); plate([(-40, -7), (-36, -11), (36, -11), (40, -7), (40, 5), (34, 10), (-34, 10), (-40, 5)], 15, 10, K, 5.4); plate(rect(54, 3.4, 1.6, 0, 4), .8, 24.6, paint(0xf8c81c, .3, .5), .3); cyl(5, 2.4, (0, -4.4, 24), paint(0xd8281e, .25, .7))
    def brake(on): mushroom(on, plastic(0x35383c, .5), 0xf8c81c, 0xd8281e, 'Inter:bold', 0, ring2=plastic(0x1a1b1d))
    def horn():
        tube([(0, 80, 6), (0, PY + 12, 6)], 3, plastic(0x35383c), smooth=False); plate(rect(70, 38, 12, 0, PY + 1), 12, 2, plastic(0x35383c, .5), 4); plate(rect(56, 23, 6, 0, PY), 6, 13, paint(0xf4a248, .22, .8), 2.6); text('HORN', 9, 0, PY, 19, plastic(0x17181a), 'Inter:bold', .5, w=1.12)

@engine('class710', max=140, rect=[214, 122], piv=[72, 63], nrect=[100, 100], a0=-140, a1=140, digits=[dict(x=72, y=63, s=9.5, c='#10141a', a='c', f='sans', top=1)], arcs=[dict(k='spd', x=72, y=63, r=48, w=4, c='#f0954e', over='#ff3a2e')],
        words=[dict(k='dir', x=172, y=32, s=8.6, c='#ffffff', t=['FORWARD', 'REVERSE']), dict(k='pw', x=172, y=60, s=11, c='#9fd0ff'), dict(k='br', x=172, y=88, s=11, c='#ffb080')])
class Aventra:
    """The Class 710, 2019: a European train-control display: a drawn dial on a navy screen, Overground orange"""
    def gauge():
        p = Paper(198, 106, '#04132e'); g = 'Inter:medium'; c = '#e8eef8'; p.disc(64, 55, 50, '#071b3e'); scale(p, 64, 55, 43, 140, -140, 140, 20, 4, c, 6.4, g, (6, 1.2), (3, .6), 6.4); p.arc(64, 55, 48, 4, -140, 140, '#16305c'); p.text('km/h', 64, 90, 4, '#8fa6cc', g)
        for k, t in enumerate(('DIRECTION', 'POWER', 'BRAKE')): p.box(134, 8 + k * 28, 60, 25, '#0a2248', 0, '#24427a', .6); p.text(t, 137.6, 12.8 + k * 28, 3, '#8fa6cc', g, 'lm')
        p.box(134, 92, 60, 9, '#f0954e'); p.text('LIVERPOOL STREET', 164, 96.6, 3.4, '#10141a', 'Inter:bold')
        K = plastic(0x2c3038, .45); plate(rect(212, 120, 5), 9, -3, K, 2.4, [rect(196, 104, 2)[::-1]]); face(p.save(), 198, 106, 1.4, dict(rough=.12, coat=.2, emit=.6), r=2); [plate(rect(5, 8, 1, x, y), 2, 5.4, plastic(0x8a9098), .6) for x in (-102, 102) for y in (-40, -24, -8, 8, 24, 40)]
    def needle(): hand(glow(0xf4f6fa, .8), 33, 3.6, 0, 'baton'); lathe([(0, 4), (13, 4), (13, 5.6), (0, 5.6)], glow(0xf4f6fa, .8))
    def lever():
        slotted(rect(80, 187, (30, 6, 30, 6)), 6, plastic(0x2c3038, .45), 14, 3.4); O = paint(0xf0954e, .25, .7); plate(rect(20, LH - 27, 9), 1.2, 6, O, .4, [rect(16.4, LH - 31, 7.6)[::-1]]); w = paint(0xffffff, .5, .1)
        for k, t in enumerate(N4): text(str(k), 9, 26, LY(t), 6, w, 'Inter:medium', .4); plate(rect(6, 1.6, .7, 15.4, LY(t)), .5, 6, O, .1)
        plate([(-30, LY(.1)), (-27, LY(.1)), (-20, LY(.95)), (-32, LY(.95))][::1], .6, 6, O, .1); text('+', 9, -26, LY(1) + 11, 6, w, 'Inter:bold', .4); text('0', 7, -28.6, LY(0) - 1, 6, w, 'Inter:medium', .4)
    def handle():
        K = rubber(0x22252b); plate(ring(17), 4, 5, plastic(0x17191d), 1.6); o = lathe([(0, 0), (8, 0), *arc(8, 0, 9.6, 34, -1.5), *arc(9.6, 34, 11.6, 58, 1.2), *arc(11.6, 58, 0, 70, -5)], K, (-33, -1, 15), (1, .03, 0)); o.scale = (.9, 1, 1); torus(10.2, 1.2, (5, 0, 15), O := paint(0xf0954e, .25, .7), (1, 0, 0)); cyl(4.4, 2, (25, 1, 25.6), O)
    def brake(on):
        plate(rect(94, 94, (30, 8, 30, 8)), 6, 0, plastic(0x2c3038, .45), 3); w = paint(0xffffff, .5, .1); lathe([(0, 6), (38, 6), (38, 7.4), (0, 7.4)], paint(0xf6c21c, .3, .5)); lathe([(33, 7), (33, 12), (35, 13), (37, 12), (37.6, 7)], plastic(0x17191d)); z = 5 if on else 12
        lathe([(0, z), (31, z), *arc(31, z, 27, z + 9, 2), *arc(27, z + 9, 0, z + 12, -1)], glow(0xe8382a, .9) if on else paint(0xc8281e, .2, .8)); text('BRAKE', 8, 0, 0, z + 12.6, w, 'Inter:bold', .7, w=1.05)
    def horn():
        P = [(5 * math.cos(t * 1.15), 88 - t * 1.6, 7 + 5 * math.sin(t * 1.15)) for t in range(0, 70)]; tube(P, 1.7, rubber(0x202329)); K = plastic(0x2c3038, .45); plate(rect(22, 50, 10, 0, PY + 2), 9, 3, K, 4); plate(rect(72, 22, 11, 0, PY - 6), 14, 4, K, 5.4); plate(rect(58, 11.6, 5.4, 0, PY - 6), 1.6, 18, paint(0xf0954e, .25, .7), .6); text('HORN', 7.6, 0, PY - 6, 19.6, paint(0x10141a, .4), 'Inter:bold', .4, w=1.2)

@engine('cta7000', max=100, rect=[214, 122], digits=[dict(x=96, y=53, s=40, c='#ff3a2a', a='c', f='seg', ghost=3)], bars=[dict(k='thr', x=184, y=24, w=12, h=66, n=12, c='#3dff8a', off='#23282b', vert=1), dict(k='brk', x=164, y=24, w=12, h=66, n=12, c='#ffb02e', off='#23282b', vert=1)],
        lamps=[dict(k='F', x=30, y=40, r=5.4, c='#7dff6a'), dict(k='R', x=30, y=66, r=5.4, c='#ff5038')])
class CTA:
    """Chicago's 7000-series, 2020: brushed stainless, a bright red LED speedometer, transit blue"""
    def gauge():
        S = ALU('x'); plate(rect(212, 120, 6), 6, -3, S, 1.8, [rect(104, 60, 3, -9, 8)[::-1], rect(42, 80, 3, 72.6, 4)[::-1]]); k0 = plastic(0x17191b); p = Paper(106, 62, '#120606'); face(p.save(), 106, 62, .4, dict(rough=.06, coat=.6), x=-9, y=8); p = Paper(44, 82, '#101315'); face(p.save(), 44, 82, .4, dict(rough=.06, coat=.6), x=72.6, y=4)
        plate(rect(212, 12, .5, 0, -52), .5, 2.9, paint(0x1c56a8, .3, .6), .1); text('CHICAGO · BROWN LINE', 5, 0, -52, 3.4, paint(0xffffff, .4), 'Inter:bold', .3, w=1.15); text('MILES?', .01, 0, 0, -9, k0); text('km/h', 6, -9, -31, 3, k0, 'Inter:bold', .3); text('BRK', 4.6, 62.6, -41, 3, k0, 'Inter:bold', .3); text('PWR', 4.6, 83, -41, 3, k0, 'Inter:bold', .3)
        [lamp_seat(-77, y, 5.4, CHROME(.12), 2.6) for y in (21, -5)]; text('F', 5, -92, 21, 3, k0, 'Inter:bold', .3); text('R', 5, -92, -5, 3, k0, 'Inter:bold', .3); fixed(STEEL(.18, .2), (-100, 100), (-38, 54), 3, 2.4, 'hex')
    def lever():
        slotted(rect(80, 187, 6), 6, crackle(0x202326), 14, 2); S = ALU('y'); plate(rect(24, 172, 3, 26, 0), 1.6, 6, S, .5); k0 = plastic(0x17191b)
        for k, t in enumerate(N4): text(f'P{k}' if k else 'COAST', 8 if k else 4.4, 26, LY(t), 7.6, paint(0x1c56a8, .3, .5) if k else k0, 'Inter:bold', .4)
        down('POWER', 6.6, -25, 28, 14, 6, paint(0xffffff, .5, .1), 'Inter:bold'); fixed(STEEL(.18, .2), (-35, 35), (-88, 88), 6, 2, 'cross')
    def handle():
        S = metal(0xd8dcdf, .16, .1); plate(rect(40, 26, 5), 6, 5, plastic(0x17191b), 1.6); tube([(0, 0, 10), (0, 0, 18)], 6, S, smooth=False); turned(rubber(0x1b1d20), 72, 9, (0, 0, 19), 'plain'); [cyl(9.6, 6, (s * 36 - 3, 0, 19), S, (1, 0, 0)) for s in (-1, 1)]; [torus(9.1, .6, (x, 0, 19), paint(0x0a0b0c, .7, 0), (1, 0, 0)) for x in range(-27, 28, 6)]
    def brake(on):
        plate(rect(94, 94, 6), 6, 0, ALU('x'), 1.8); fixed(STEEL(.18, .2), (-40, 40), (-40, 40), 6, 2.4, 'hex'); lathe([(0, 6), (40, 6), (40, 6.8), (0, 6.8)], paint(0xf6c21c, .35, .3)); z = 7 if on else 14; R = glow(0xf03020, .9) if on else paint(0xc8221a, .15, .9); lathe([(24, 6), (24, 14), (22, 14), (22, 6)], STEEL(.15, .1)); lathe([(0, z), (33, z), *arc(33, z, 33, z + 8, 2.4), *arc(33, z + 8, 0, z + 13, -2)], R); text('BRAKE', 8.4, 0, 0, z + 12.8, paint(0xffffff, .4, .2), 'Inter:bold', .8, w=1.1)
    def horn():
        R = [paint(0xc8221a, .6, .1), paint(0xa81a14, .6, .1)]; rope([(0, 80, 6), (0, PY + 18, 6)], 3.2, R, .3); ball(8.6, (0, PY + 17, 8), paint(0xc8221a, .15, .9)); plate(rect(72, 26, 4, 0, PY - 5), 10, 4, ALU('x'), 2.2); plate(rect(60, 14, 2, 0, PY - 5), .8, 14, paint(0x1c56a8, .3, .6), .2); text('HORN', 8.4, 0, PY - 5, 14.8, paint(0xffffff, .4), 'Inter:bold', .4, w=1.2)

@engine('shinkansen', max=320, rect=[214, 122], piv=[62, 64], nrect=[104, 104], a0=-130, a1=130, digits=[dict(x=161, y=55, s=25, c='#ff4a30', a='c', f='seg', ghost=3)], words=[dict(k='dir', x=138, y=89, s=8, c='#dfe6ff', t=['前', '後'], f='cjk'), dict(k='pw', x=163, y=89, s=9, c='#9affc0'), dict(k='br', x=188, y=89, s=9, c='#ffa080')], arcs=[dict(k='spd', x=62, y=64, r=49, w=2.6, c='#8fa4ff', over='#ff5038')])
class S500:
    """The 500 Series, 1997: a silver aircraft pod: a round dial beside red LED figures, periwinkle"""
    def gauge():
        S = metal(0xccd2da, .2, .08, 'x'); plate(rect(212, 120, (34, 58, 58, 34)), 8, -3, S, 3.6); g = 'Inter:medium'; p = Paper(100, 100, '#0d1020'); scale(p, 50, 50, 46, 320, -130, 130, 40, 4, '#ffffff', 6.4, g, (6.4, 1.4), (3, .6), 7); p.arc(50, 50, 50, 3, -130, 130, '#20264a'); p.text('km/h', 50, 71, 4.4, '#aab6e8', g); p.text('ATC', 50, 85, 4, '#7c8ad2', 'Inter:bold')
        face(p.save(), 100, 100, 5.4, dict(rough=.12, coat=.4, emit=.3), True, x=-45, y=-3); o = lathe([(50, 5), (50, 8.6), *arc(50, 8.6, 55, 5, -1.6)], paint(0x7c8ad2, .2, .9), (-45, -3, 0), n=128)
        p = Paper(82, 34, '#160707'); plate(rect(88, 40, 6, 56, 6), 2.6, 4.4, paint(0x7c8ad2, .2, .9), 1); face(p.save(), 82, 34, 7.2, dict(rough=.08, coat=.5), x=56, y=6, r=3); p = Paper(82, 16, '#0d1020'); face(p.save(), 82, 16, 5.4, dict(rough=.1, coat=.4), x=56, y=-26, r=3); text('JR500', 6.4, 40, 38, 5, paint(0x3a4680, .3), 'Inter:medium', .3, w=1.2); [cyl(2.6, 1.6, (72 + 9 * k, 38, 4.6), lens(c, .7)) for k, c in enumerate((0x5fe08a, 0xf2c02a, 0xe04030))]
    def needle(): hand(paint(0xff5a3c, .3, .5), 41, 2.6, 10, 'taper', metal(0xccd2da, .12, .05), 7)
    def lever():
        slotted(rect(80, 187, 40), 7, metal(0xccd2da, .2, .08, 'y'), 14, 4); P = paint(0x7c8ad2, .2, .9); plate(rect(28, LH - 24, 14), 1.8, 7, P, .8, [rect(14, LH - 34, 7)[::-1]]); k0 = paint(0x2a3260, .4)
        for k, t in enumerate(N4): text(str(k) if k else '切', 8.4, 27, LY(t) * .93, 7, k0, 'Inter:medium' if k else 'IPAGothic', .4)
        text('力', 9, -27, 16, 7, k0, 'IPAGothic', .4); text('行', 9, -27, 0, 7, k0, 'IPAGothic', .4)
    def handle():
        S = metal(0xdde2e8, .1, .04); plate([(-46, 0), (-40, -8), (0, -11), (40, -8), (46, 0), (40, 7), (0, 10), (-40, 7)], 13, 9, S, 5.4); plate([(-36, 0), (0, -5.4), (36, 0), (0, 5)], 1, 21.6, paint(0x7c8ad2, .2, .9), .4)
    def brake(on):
        lathe([(0, 0), (47, 0), (47, 4), *arc(47, 4, 40, 8, -1.4), (0, 8)], metal(0xccd2da, .2, .08, 'x')); lathe([(0, 7), (38, 7), (38, 9), (0, 9)], paint(0x2a3260, .3, .5)); text('BRAKE', 7.4, 0, -27, 9, paint(0xffffff, .4), 'Inter:medium', .4, w=1.08); a = math.radians(-55 if not on else 55); d = Vector((math.sin(a), math.cos(a))); n = Vector((d.y, -d.x)); o = Vector((0, -6)); S = metal(0xdde2e8, .1, .04)
        P = [o + d * -9 + n * 9, o + d * 24 + n * 5, o + d * 42 + n * 7, o + d * 46, o + d * 42 - n * 7, o + d * 24 - n * 5, o + d * -9 - n * 9]; plate([(q.x, q.y) for q in P[::-1]], 9, 10, S, 3.4); P = [o + d * 27 + n * 3.4, o + d * 41 + n * 5, o + d * 43, o + d * 41 - n * 5, o + d * 27 - n * 3.4]; plate([(q.x, q.y) for q in P[::-1]], 1, 18.8, glow(0xff4a30, .9) if on else paint(0xe0382a, .2, .8), .4); lathe([(0, 18), (6, 18), (6, 20), (0, 20.4)], paint(0x7c8ad2, .2, .9), (0, -6, 0))
    def horn():
        S = metal(0xdde2e8, .1, .04); tube([(0, 80, 7), (0, PY + 10, 7)], 2.6, S, smooth=False); lathe([(0, 0), (4, 0), *arc(4, 0, 12, 16, -2), (12, 18), (0, 18)], paint(0x7c8ad2, .2, .9), (0, PY + 28, 7), (0, -1, 0)); plate(rect(74, 24, 12, 0, PY - 3), 14, 3, S, 6); text('警笛', 7.6, -19, PY - 3, 17, paint(0x2a3260, .4), 'IPAGothic', .5); text('HORN', 6.6, 13, PY - 3, 17, paint(0x2a3260, .4), 'Inter:medium', .5)

@engine('zero', max=240, rect=[214, 122], strip=dict(x0=20, x1=194, y=52, h=34, c='#e0301c'), digits=[dict(x=107, y=99, s=11.5, c='#1c2a3a', a='c', f='sans')], words=[dict(k='dir', x=46, y=99, s=8.5, c='#22456e', t=['前', '後'], f='cjk'), dict(k='pw', x=158, y=99, s=8, c='#1c6a3a'), dict(k='br', x=184, y=99, s=8, c='#b0261a')], lamps=[dict(k='brk', x=171, y=20, r=4, c='#ff5038'), dict(k='thr', x=188, y=20, r=4, c='#7dff6a')])
class Zero:
    """The first Shinkansen, 1964: a long straight speedometer like a radio's dial, ivory and blue enamel"""
    def gauge():
        E = paint(0xb9cdc2, .28, .6, .1); plate(rect(212, 120, 14), 8, -3, E, 3.4); p = Paper(188, 50, '#f4efdc'); g = 'Inter:medium'; X = lambda v: 7 + 174 * v / 240
        for v in range(0, 241, 5): L, w = (13, 1.3) if v % 20 == 0 else ((9, .8) if v % 10 == 0 else (6, .5)); p.line((X(v), 27), (X(v), 27 - L), w, '#1c2a3a')
        for v in range(0, 241, 20): p.text(str(v), X(v), 34 + (0 if v % 40 == 0 else 0), 5.4 if v % 40 == 0 else 4.2, '#1c2a3a', g)
        p.box(X(220), 26, 181 - X(220), 2, '#c8301e'); p.box(7, 26.6, X(220) - 7, .8, '#1c2a3a'); p.text('速 度 計', 48, 7, 5, '#22456e', 'IPAGothic'); p.text('km/h', 176, 44, 4.4, '#22456e', g)
        plate(rect(198, 60, 7, 0, 10), 5, 3.4, paint(0x2b5a94, .2, .9), 2, [rect(186, 48, 4, 0, 10)[::-1]]); face(p.save(), 188, 50, 5.4, dict(rough=.3, coat=.5), x=0, y=10, r=4); [lamp_seat(x, 41, 4, CHROME(.1), 4.6) for x in (64, 81)]
        for x, w in ((-61, 34), (0, 52), (64, 58)): plate(rect(w, 19, 3, x, -38), 1.4, 4.6, paint(0xf4efdc, .3, .5), .5)
        fixed(CHROME(.12), (-98, 98), (-52, 52), 4.8, 2.6, 'slot'); text('東海道新幹線', 5, -40, 47, 5, paint(0x2b5a94, .3, .5), 'IPAGothic', .5)
    def lever():
        slotted(rect(80, 187, 8), 6, paint(0xb9cdc2, .28, .6, .1), 10, 2.6); B = paint(0x2b5a94, .2, .9); plate(rect(28, 170, 4, 24, 0), 1.2, 6, paint(0xf4efdc, .3, .5), .4); k0 = paint(0x1c2a3a, .4)
        for k, t in enumerate(N4): text(str(k) if k else '切', 9, 24, LY(t), 7.2, B if k else paint(0xb0261a, .4), 'Inter:medium' if k else 'IPAGothic', .4)
        [text(c, 9, -24, 24 - 16 * i, 6, k0, 'IPAGothic', .4) for i, c in enumerate('主幹制御')]; fixed(CHROME(.12), (-34, 34), (-87.5, 87.5), 6, 2.4)
    def handle():
        c = CHROME(.07); lathe([(0, 6), (13, 6), (13, 10), (9, 12), (0, 12)], c); tube([(0, 0, 13), (-20, 0, 16), (-24, 0, 16)], 4, c, [1.4, 1, 1]); lathe([(0, 0), (6, 0), (7, 4), *arc(7, 4, 12.4, 18, 1), *arc(12.4, 18, 0, 29, -5)], paint(0x1a1c22, .1, 1), (-18, 0, 16), (-1, 0, 0)); ball(4.6, (0, 0, 14), paint(0x2b5a94, .2, .9))
    def brake(on):
        lathe([(0, 0), (47, 0), (47, 4), (44, 6), (0, 6)], paint(0xb9cdc2, .28, .6, .1)); torus(45, 1.2, (0, 0, 5), CHROME(.1)); B = paint(0x2b5a94, .2, .9); bent_text('BRAKE', 7.6, 36.4, 180, 5.8, B, 'Inter:medium', 1.15, True, .6); text('ブレーキ', 5.4, 0, 36.6, 5.8, B, 'IPAGothic', .5); a = math.radians(-72 if not on else 45); d = Vector((math.sin(a), math.cos(a))); c = CHROME(.07)
        lathe([(0, 6), (23, 6), (23, 10), (17, 15), (0, 15)], c); tube([(0, 0, 17), (*(d * 16), 20), (*(d * 26), 20)], 4, c, [1.7, 1.1, .9]); turned(paint(0xf2ead2, .15, .9), 24, 7, (*(d * 33), 20), 'pear', (*d, 0)); dome(7, 17, 4, B)
    def horn():
        tube([(0, 80, 6), (0, PY + 18, 6)], 2.2, paint(0xf2ead2, .5, .2), smooth=False); c = CHROME(.07); lathe([(0, 0), (3.6, 0), (4.4, 8), (6, 10), (0, 10)], c, (0, PY + 26, 8), (0, -1, 0)); tube([(-29, PY - 10, 9), (0, PY + 17, 9), (29, PY - 10, 9)], 2.4, c, smooth=False); turned(paint(0xf2ead2, .15, .9), 66, 8.6, (0, PY - 11, 9), 'plain'); text('警笛 HORN', 6.4, 0, PY - 11, 17.2, B := paint(0x2b5a94, .3, .5), 'IPAGothic', .6)

@engine('tgv', max=300, rect=[214, 122], piv=[107, 61], nrect=[116, 116], a0=-140, a1=140, digits=[dict(x=34, y=62, s=16, c='#ffb02e', a='c', f='seg', ghost=3)], words=[dict(k='dir', x=35, y=99, s=8, c='#ffe2b0', t=['AVANT', 'ARRIÈRE'])], bars=[dict(k='thr', x=172, y=24, w=9, h=70, n=14, c='#ffb02e', off='#2a211a', vert=1), dict(k='brk', x=191, y=24, w=9, h=70, n=14, c='#ff5a3c', off='#2a211a', vert=1)])
class TGV:
    """The TGV Sud-Est, 1981: chocolate leather, burnt orange, a big black Tachro dial between meters"""
    def gauge():
        plate(rect(212, 120, 16), 7, -3, leather(0x5e3a26), 3.4); g = 'Inter:bold'; p = Paper(104, 104, '#111112'); scale(p, 52, 52, 48.6, 300, -140, 140, 50, 5, '#ffffff', 7.4, g, (8, 1.8), (4.4, .8), 7.6); p.arc(52, 52, 50, 1.6, 112, 140, '#e8641e'); p.text('VITESSE', 52, 35, 3.8, '#e8a070', g, track=.4); p.text('km/h', 52, 70, 4.4, '#ffffff', g); p.text('TGV', 52, 86, 6, '#e8641e', 'Archivo Black', track=.4)
        lathe([(52, 3), (52, 9), (53.4, 10.4), (57, 10), *arc(57, 10, 59.4, 5, -1), (59.4, 3)], ALU('x'), n=128); face(p.save(), 104, 104, 4.4, dict(rough=.4, coat=.45), True); K = plastic(0x141414, .4)
        plate(rect(44, 34, 3, -72, 0), 2, 3.6, K, .6); q = Paper(40, 26, '#140c04'); face(q.save(), 40, 26, 5.8, dict(rough=.08, coat=.6), x=-72, y=-1); text('27 0', .01, 0, 0, -9, K); plate(rect(50, 16, 3, -72, -35), 2, 3.6, paint(0xc85a1e, .25, .7), .6); plate(rect(42, 88, 3, 79, 0), 2, 3.6, K, .6); w = paint(0xffe2b0, .5); text('EFFORT', 4, 79, 40.5, 5.6, w, 'Inter:bold', .3); text('T', 5, 69.4, -38.6, 5.6, w, 'Inter:bold', .3); text('F', 5, 88.4, -38.6, 5.6, w, 'Inter:bold', .3)
        plate(rect(50, 14, 2, -72, 36), 1.4, 3.6, ALU('x'), .4); text('LIMITE 270', 4.4, -72, 36, 5, paint(0x141414, .5), 'Inter:bold', .3)
    def needle(): hand(paint(0xff6a1e, .3, .5), 45, 3, 13, 'taper', paint(0x1a1a1a, .3, .4), 8)
    def lever():
        slotted(rect(80, 187, 12), 6, leather(0x5e3a26), 14, 3); O = paint(0xd8641e, .22, .8); plate(rect(22, LH - 26, 4), 1.4, 6, ALU('y'), .5, [rect(14, LH - 34, 4)[::-1]]); w = paint(0xffe2b0, .4, .2)
        for k, t in enumerate(N4): text(str(k), 8.4, 26, LY(t), 6, w, 'Inter:bold', .5); plate(rect(5, 1.6, .6, 14.6, LY(t)), .6, 6, O, .1)
        down('TRACTION', 5.6, -26, 38, 11, 6, w, 'Inter:bold')
    def handle():   # the rim of the controller's wheel, leather bound
        L = leather(0x3a241a); P = [(60 * math.sin(a), -72 + 72 * math.cos(a) + 3, 14) for a in (-.86, -.6, -.3, 0, .3, .6, .86)]; tube(P, 7, L); [tube([(60 * math.sin(a) * .92, -72 + 70 * math.cos(a) - 6, 14), (60 * math.sin(a) * 1.02, -72 + 72 * math.cos(a) + 11, 14)], .7, paint(0xc89a6a, .6), smooth=False) for a in ()]
        A = metal(0xd4d8db, .16, .1); plate([(-5, -28), (5, -28), (3.4, -4), (-3.4, -4)], 6, 9, A, 2); plate(rect(17, 16, 3, 0, 3), 9, 13, A, 2.6); plate(rect(11, 5, 1.4, 0, 3), .8, 21.8, paint(0xd8641e, .22, .8), .3)
    def brake(on):
        plate(rect(94, 94, 16), 6, 0, leather(0x5e3a26), 3); lathe([(0, 5), (38, 5), (38, 7), (0, 7)], ALU('x')); a = math.radians(-60 if not on else 40); d = Vector((math.sin(a), math.cos(a))); n = Vector((d.y, -d.x)); A = metal(0xd4d8db, .16, .1); lathe([(0, 7), (13, 7), (13, 14), (0, 15)], plastic(0x141414)); tube([(0, 0, 15), (*(d * 18), 19), (*(d * 24), 19)], 4, A); R = glow(0xf04a24, .7) if on else paint(0xc8341a, .16, .9); turned(R, 34, 7, (*(d * 28), 19), 'plain', (n.x, n.y, 0)); text('FREIN', 5, 0, 32, 7, plastic(0x141414), 'Inter:bold', .4); plate(rect(46, 13, 2, 0, -33), 1.4, 6.4, plastic(0x141414), .4); text('BRAKE', 7, 0, -33, 7.8, paint(0xffe2b0, .4, .2), 'Inter:bold', .4, w=1.06)
    def horn():
        plate(rect(9, 112, 2, 0, PY + 70), 2.4, 4, leather(0x7a4a2c), .8); [plate(rect(.7, 112, .3, x, PY + 70), .4, 6.2, paint(0xd8b088, .6), .1) for x in (-3.2, 3.2)]; A = metal(0xd4d8db, .16, .1); torus(8, 2, (0, PY + 13, 7), A, s=(1.1, .9, 1)); plate(rect(76, 24, 11, 0, PY - 5), 13, 3, leather(0x3a241a), 5.4); plate(rect(58, 13, 4, 0, PY - 5), 1.6, 15.6, paint(0xd8641e, .22, .8), .6); text('HORN', 7.6, 0, PY - 5, 17.2, paint(0xfff2dc, .4, .2), 'Inter:bold', .5, w=1.1)

@engine('e5', max=350, rect=[214, 122], piv=[62, 62], nrect=[104, 104], a0=-126, a1=126, digits=[dict(x=62, y=64, s=17, c='#ffffff', a='c', f='sans', top=1)], arcs=[dict(k='spd', x=62, y=62, r=49, w=5, c='#38d0b0', over='#ff3a50')], bars=[dict(k='thr', x=131, y=43, w=64, h=8, n=16, c='#38d0b0', off='#16302e'), dict(k='brk', x=131, y=66, w=64, h=8, n=16, c='#ff5a8c', off='#331a26')],
        words=[dict(k='dir', x=163, y=88, s=9, c='#dff6f0', t=['前進', '後進'], f='cjk')])
class E5:
    """The E5 "Hayabusa", 2011: one glass screen in a pale grey cowl, evergreen and white with the pink line between"""
    def gauge():
        W = plastic(0xd2d8da, .3); K = plastic(0x4a5a5c, .5); G = paint(0x1f9a84, .16, 1); P_ = paint(0xe8508c, .2, .9); g = 'Inter:medium'
        plate([(-104, -50), (-98, -58), (-20, -61), (80, -57), (106, -40), (106, 38), (92, 54), (20, 60), (-84, 58), (-102, 46)], 8, -3, W, 4); plate([(-98, -44), (-92, -51), (-20, -54), (77, -50), (99, -36), (99, 35), (88, 47), (20, 53), (-81, 51), (-96, 41)], 2.4, 4.6, K, 1)
        p = Paper(184, 92, '#07100f'); scale(p, 43, 46, 41, 350, -126, 126, 50, 5, '#e8f4f0', 6.2, g, (5.4, 1.2), (2.8, .6), 7.4); p.text('km/h', 43, 60, 4.6, '#7fb8aa', g); p.box(92, 10, 82, 13, '#10211f', 2, '#1f4a42', .6)
        q = lambda t, y: p.text(t, 102 if len(t) < 3 else 107, y, 5, '#8fd8c8', 'IPAGothic'); q('力行', 18); q('ブレーキ', 41); p.text('ATC 320', 160, 84, 5, '#38d0b0', g); p.box(92, 69, 82, 1, '#1f4a42', .2)
        face(p.save(), 184, 92, 7.4, dict(rough=.08, coat=.5, emit=.55), x=0, y=0, r=6)
        plate([(-90, -46.6), (-20, -49.6), (60, -47.4), (60, -49.6), (-20, -52), (-90, -48.8)][::-1], .8, 7.2, P_, .2); plate([(20, 55.4), (88, 49.6), (90, 51.4), (20, 57.6), (-60, 57), (-60, 54.8)], .8, 5.4, G, .2)
    def needle(): hand(paint(0xff5a96, .3, .5), 38, 2.6, 8, 'taper', plastic(0x0a1412), 3)
    def lever():
        slotted(rect(80, 187, 26), 7, plastic(0xd2d8da, .3), 13, 4); G = paint(0x1f9a84, .16, 1); plate(rect(24, 170, 8, 26, 0), 1.6, 7, G, .6); w = paint(0xffffff, .4, .2)
        for k, t in enumerate(N4): text('P%d' % (k * 3) if k else '切', 8, 26, LY(t) * .95, 8.6, w, 'Inter:bold' if k else 'IPAGothic', .4)
        plate(rect(3, 166, 1, 11.4, 0), .8, 7, paint(0xe8508c, .2, .9), .2); k0 = plastic(0x4a5a5c, .5); text('力', 10, -27, 12, 7, k0, 'IPAGothic', .4); text('行', 10, -27, -6, 7, k0, 'IPAGothic', .4)
    def handle():   # the T grip of the master controller
        tube([(0, 0, 8), (0, 0, 20)], 6, metal(0xc8ccd0, .2, .1)); P = [(-40, -7), (-30, -10), (30, -10), (40, -7), (43, 0), (40, 7), (30, 10), (-30, 10), (-40, 7), (-43, 0)]; plate(P, 14, 14, plastic(0x23292b, .34), 6); plate(rect(46, 3, 1.4, 0, 0), .8, 28, paint(0x38b8a0, .2, .9), .2)
    def brake(on):
        plate(rect(94, 94, 30), 7, 0, plastic(0xd2d8da, .3), 3.4); lathe([(0, 6.6), (39, 6.6), (39, 8), (0, 8)], plastic(0x4a5a5c, .5)); text('BRAKE', 7.8, 0, -26, 8, paint(0xffffff, .4, .2), 'Inter:bold', .4, w=1.1)
        for k in range(9): b = math.radians(-64 + 16 * k); cyl(1.6, 1, (34 * math.sin(b), 34 * math.cos(b), 8), glow(0xff5a8c, .9) if on and k > 4 else paint(0xd8e0de, .4, .2))
        a = math.radians(-52 if not on else 52); d = Vector((math.sin(a), math.cos(a))); n = Vector((d.y, -d.x)); lathe([(0, 8), (12, 8), (11, 14), (0, 15)], plastic(0x15171a)); tube([(0, 0, 13), (*(d * 14), 18), (*(d * 24), 19)], 4.2, metal(0xc8ccd0, .2, .1))
        P = [d * 18 + n * 8, d * 36 + n * 9, d * 41 + n * 4, d * 41 - n * 4, d * 36 - n * 9, d * 18 - n * 8]; plate([(q.x, q.y) for q in P[::-1]], 11, 13, glow(0xe8386c, .6) if on else plastic(0x23292b, .34), 4)
    def horn():   # evergreen over white, the pink line between: the train's own colours
        tube([(0, 80, 6), (0, PY + 14, 6)], 2.4, metal(0xc8ccd0, .2, .1), smooth=False); O = [(-42, PY + 2), (-34, PY + 11), (0, PY + 14), (34, PY + 11), (42, PY + 2), (39, PY - 12), (30, PY - 17), (-30, PY - 17), (-39, PY - 12)]; plate(O, 12, 3, plastic(0xdde2e4, .28), 5)
        plate([(-36, PY + 1), (-31, PY + 8.4), (0, PY + 11), (31, PY + 8.4), (36, PY + 1)], 1.4, 14.6, paint(0x1f9a84, .16, 1), .5); plate(rect(72, 2.4, 1, 0, PY - .8), 1.2, 14.8, paint(0xe8508c, .2, .9), .2); text('HORN', 8.4, 0, PY - 9, 14.8, plastic(0x23404a), 'Inter:bold', .5, w=1.2)

@engine('ice3', max=330, rect=[214, 122], piv=[66, 61], nrect=[110, 110], a0=-135, a1=135, digits=[dict(x=66, y=88, s=11, c='#12301e', a='c', f='sans', top=1)], lamps=[dict(k='thr', x=138, y=101, r=3.6, c='#7dff8a'), dict(k='brk', x=151, y=101, r=3.6, c='#ff5038')],
        words=[dict(k='dir', x=170, y=30, s=8, c='#cfe6ff', t=['VORWÄRTS', 'RÜCKWÄRTS']), dict(k='pw', x=149, y=66, s=11, c='#9affb0'), dict(k='br', x=190, y=66, s=11, c='#ffa080')])
class ICE3:
    """The ICE 3, 2000: a dark panel leaning out of a pale curved desk, a black dial, rows of coloured lamps, one red stripe"""
    def gauge():
        D = plastic(0xaab0bc, .4); K = plastic(0x343a42, .5); g = 'Inter:medium'; plate([(-106, -54), (-100, -59), (0, -61), (100, -59), (106, -54), (106, 44), (96, 56), (0, 61), (-96, 56), (-106, 44)], 8, -3, D, 3.4)
        plate([(-99, -47), (0, -51), (99, -47), (99, 42), (91, 50), (0, 54), (-91, 50), (-99, 42)], 2.4, 4.4, K, 1); p = Paper(98, 98, '#0b0c0e'); scale(p, 49, 49, 45.6, 330, -135, 135, 30, 3, '#ffffff', 6.2, g, (6.4, 1.4), (3.4, .7), 6.8); p.arc(49, 49, 47.4, 2, 110.5, 135, '#e0382c'); p.text('km/h', 49, 63, 4.2, '#aeb6c0', g); p.box(33, 69, 32, 13, '#a9c9a4', 1.6, '#5c6470', .8)
        face(p.save(), 98, 98, 7, dict(rough=.12, coat=.4, emit=.25), True, x=-41, y=0); lathe([(48.6, 6), (48.6, 10), *arc(48.6, 10, 53, 6.6, -1.4), (53, 6)], plastic(0x15171a, .3), (-41, 0, 0), n=128)
        q = Paper(82, 24, '#0a1c34'); q.text('RICHTUNG', 41, 5.4, 3, '#7f9cc4', g); face(q.save(), 82, 24, 7.6, dict(rough=.1, coat=.3, emit=.5), x=63, y=32, r=2)
        for x, t in ((42, 'ZUGKRAFT'), (84, 'BREMSE')): q = Paper(39, 26, '#0a1c34'); q.text(t, 19.5, 5.2, 3, '#7f9cc4', g); face(q.save(), 39, 26, 7.6, dict(rough=.1, coat=.3, emit=.5), x=x, y=-2, r=2)
        C = (0xd8281e, 0xf0c428, 0x3a6ad8, 0xe8ecee, 0x2ea85a, 0x5c6470)
        for j in range(2): [cyl(2.7, 1.8, (27 + 8 * k, -23 - 8 * j, 6.8), lens(C[(k * 5 + j * 3) % 6], .8 if (k + j) % 3 == 0 else .1)) for k in range(10)]
        [lamp_seat(x, -40, 6.8, plastic(0x15171a), 4.4) for x in (31, 44)]; plate(rect(44, 3, 1, 76, -40), 1, 6.8, paint(0xe0322a, .2, .8), .3)
    def needle(): hand(paint(0xf4f6f8, .3, .4), 39, 2.8, 11, 'taper', plastic(0x202226), 7)
    def lever():
        slotted(rect(80, 187, 20), 7, plastic(0xaab0bc, .4), 12, 4); K = plastic(0x343a42, .5); plate(rect(23, 172, 5, 26, 0), 1.6, 7, K, .6); w = paint(0xf0f2f4, .4, .2)
        for k, t in enumerate(N4): text(str(k * 25), 7.2, 27, LY(t), 8.6, w, 'Inter:bold', .4); plate(rect(6, 1.4, .4, 12, LY(t)), .6, 7, K, .1)
        [text(c, 5.6, -26, 40 - 11 * i, 7, K, 'Inter:bold', .4) for i, c in enumerate('ZUGKRAFT')]; plate(rect(3, 168, 1, -35, 0), .8, 7, paint(0xe0322a, .2, .8), .2)
    def handle():   # the grey ball on its stem
        plate(rect(26, 34, 5), 5, 5, plastic(0xc4c9d0, .35), 1.8); lathe([(0, 9), (7, 9), (5, 14), (4.6, 20), (0, 20)], metal(0xc8ccd0, .2, .1)); ball(17.5, (0, 0, 27), plastic(0x7c838e, .28)); torus(9, .7, (0, 0, 41.8), plastic(0x5c636e))
    def brake(on):   # the wedge-handled lever on its notched quarter circle
        plate(rect(94, 94, 22), 7, 0, plastic(0xaab0bc, .4), 3.4); K = plastic(0x343a42, .5); lathe([(0, 6.6), (39, 6.6), (39, 8), (0, 8)], K); w = paint(0xf0f2f4, .4, .2); text('BRAKE', 7.8, 0, -25, 8, w, 'Inter:bold', .4, w=1.1)
        for k in range(11): b = math.radians(-65 + 13 * k); cyl(1.1, 1, (34 * math.sin(b), 34 * math.cos(b), 8), glow(0xff5038, .8) if on and k > 6 else w)
        a = math.radians(-55 if not on else 55); d = Vector((math.sin(a), math.cos(a))); n = Vector((d.y, -d.x)); tube([(0, 0, 12), (*(d * 12), 17), (*(d * 20), 18)], 4, metal(0xc8ccd0, .2, .1)); lathe([(0, 8), (12, 8), (11, 14), (0, 15)], plastic(0x15171a))
        P = [d * 14 + n * 6, d * 34 + n * 10, d * 38 + n * 7, d * 38 - n * 7, d * 34 - n * 10, d * 14 - n * 6]; plate([(q.x, q.y) for q in P[::-1]], 11, 13, glow(0xf03426, .6) if on else plastic(0x7c838e, .3), 3.6); P = [d * 26 + n * 6, d * 31 + n * 7.4, d * 31 - n * 7.4, d * 26 - n * 6]; plate([(q.x, q.y) for q in P[::-1]], .8, 23.8, paint(0xe0322a, .2, .8), .2)
    def horn():
        tube([(0, 80, 6), (0, PY + 16, 6)], 2.4, plastic(0x343a42), smooth=False); plate([(-39, PY + 4), (-34, PY + 10), (0, PY + 13), (34, PY + 10), (39, PY + 4), (37, PY - 12), (30, PY - 17), (-30, PY - 17), (-37, PY - 12)], 13, 3, plastic(0xd2d6dc, .3), 5); plate(rect(62, 3.4, 1, 0, PY + 5), 1, 15.6, paint(0xe0322a, .2, .8), .2); text('HORN', 9, 0, PY - 5.6, 15.8, plastic(0x343a42), 'Inter:bold', .5, w=1.2)

@engine('re460', max=240, rect=[214, 122], piv=[84, 61], nrect=[108, 108], a0=-144, a1=144, digits=[dict(x=84, y=61, s=9.5, c='#101418', a='c', f='sans', top=1)], arcs=[dict(k='spd', x=84, y=61, r=51.6, w=4.4, c='#c8ccd2', over='#ff3a2e')], bars=[dict(k='thr', x=14, y=20, w=8, h=82, n=16, c='#5fa8ff', off='#1a2634', vert=1)],
        words=[dict(k='dir', x=176, y=34, s=7, c='#ffffff', t=['VORWÄRTS', 'RÜCKWÄRTS']), dict(k='pw', x=176, y=61, s=11, c='#5fa8ff'), dict(k='br', x=176, y=88, s=11, c='#ff8a78')])
class Re460:
    """Switzerland's Re 460: the ETCS display in a grey-blue desk, federal red"""
    def gauge():
        p = Paper(198, 106, '#031122'); g = 'Inter:medium'; c = '#ffffff'; p.arc(76, 53, 51.6, 4.4, -144, 144, '#26343f'); scale(p, 76, 53, 46, 240, -144, 144, 20, 2, c, 5.2, g, (6, 1), (3, .7), 5.4, skip=(20, 60, 100, 140, 180, 220)); p.text('km/h', 76, 91, 4, '#a8b4c0', g)
        p.box(5, 9, 10, 84, None, 0, '#4a5a68', .5); p.text('kN', 10, 98, 3.6, '#a8b4c0', g)
        for k, t in enumerate(('RICHTUNG', 'ZUGKRAFT', 'BREMSE')): p.box(138, 8 + k * 28, 56, 25, '#0a2036', 0, '#4a5a68', .5); p.text(t, 141, 12.6 + k * 28, 3, '#a8b4c0', g, 'lm')
        p.box(138, 92, 56, 9, '#d8281e'); p.text('SBB  CFF  FFS', 166, 96.6, 3.8, '#ffffff', 'Inter:bold')
        plate(rect(212, 120, 7), 8, -3, plastic(0x7f94a6, .45), 2.6, [rect(200, 108, 4)[::-1]]); plate(rect(204, 112, 4), 5, -2, plastic(0x23282d), 1, [rect(196, 104, 2)[::-1]]); face(p.save(), 198, 106, 1.4, dict(rough=.12, coat=.2, emit=.6), r=2)
    def needle(): hand(glow(0xc8ccd2, .9), 41, 3, 0, 'baton'); lathe([(0, 4), (13, 4), (13, 5.4), (0, 5.4)], glow(0xc8ccd2, .9))
    def lever():
        slotted(rect(80, 187, 9), 6, plastic(0x7f94a6, .45), 14, 3); L = plastic(0xd4d9dd, .4); plate(rect(24, 174, 4, 26, 0), 1.4, 6, L, .5); k0 = plastic(0x23282d); R = paint(0xd8281e, .25, .7)
        for k, t in enumerate(N4): text(str(k), 8.6, 26, LY(t), 7.4, R if k == 0 else k0, 'Inter:bold', .4)
        plate([(-24, LY(1)), (-31, LY(1) - 9), (-26.4, LY(1) - 9), (-26.4, LY(0)), (-21.6, LY(0)), (-21.6, LY(1) - 9), (-17, LY(1) - 9)], 1, 6, L, .3)
    def handle():
        L = plastic(0xd4d9dd, .35); K = plastic(0x23282d); plate(rect(36, 24, 8), 5, 5, K, 1.8); lathe([(9, 0), (9, 5), (11, 9), (16, 10), *arc(16, 10, 18, 17, 1.4), *arc(18, 17, 0, 24, -4)], L, (0, 0, 8)); torus(16.8, 1.3, (0, 0, 20), paint(0xd8281e, .25, .7)); lathe([(0, 31), (6.4, 31), (6.4, 32.6), (0, 32.8)], K); [plate([(s * a, b) for a, b in ((20, 3.4), (38, 2.4), (42, 0), (38, -2.4), (20, -3.4))][::s], 5, 9, L, 2) for s in (-1, 1)]
    def brake(on):
        plate(rect(94, 94, 9), 6, 0, plastic(0x7f94a6, .45), 2.6); L = plastic(0xd4d9dd, .4); plate(rect(82, 82, 6), 1.2, 6, L, .4); k0 = plastic(0x23282d); text('BRAKE', 7.6, 0, -32.6, 7.2, k0, 'Inter:bold', .4, w=1.1); a = math.radians(-50 if not on else 50); d = Vector((math.sin(a), math.cos(a))); n = Vector((d.y, -d.x)); lathe([(0, 7), (18, 7), (18, 11), (14, 14), (0, 14)], k0)
        R = glow(0xf03426, .7) if on else paint(0xd8281e, .2, .8); tube([(0, 0, 14), (*(d * 14), 18), (*(d * 22), 18)], 4.6, metal(0xd4d8db, .16, .1)); P = [d * 18 + n * 16, d * 30 + n * 17, d * 34 + n * 9, d * 35, d * 34 - n * 9, d * 30 - n * 17, d * 18 - n * 16, d * 22]; plate([(q.x, q.y) for q in P[::-1]], 11, 13, R, 4)
    def horn():
        tube([(0, 80, 6), (0, PY + 16, 6)], 2.6, metal(0xd4d8db, .16, .1), smooth=False); plate(rect(20, 30, 5, 0, PY + 15), 8, 3, plastic(0x7f94a6, .45), 2.6); plate(rect(74, 26, 5, 0, PY - 5), 12, 3, plastic(0xd4d9dd, .35), 4); plate(rect(62, 15, 3, 0, PY - 5), 1.4, 14.6, paint(0xd8281e, .25, .7), .5); text('HORN', 8.4, 0, PY - 5, 16, paint(0xffffff, .4, .2), 'Inter:bold', .5, w=1.2)

@engine('wclass', max=60, a0=-130, a1=130, words=[dict(k='dir', x=70, y=101, s=6.2, c='#f0dca0', t=['FORWARD', 'REVERSE'])])
class W8:
    """Melbourne's W class, 1930s and restored: brass, cream enamel, tramways green"""
    def gauge():
        p = Paper(108, 108, '#efe3c2'); g = 'Caladea'; g = 'Gelasio:bold'; c = '#20281e'; scale(p, 54, 54, 48, 60, -130, 130, 10, 5, c, 10.4, g, (8, 1.8), (4.4, .8), 9.4, rim=1); p.arc(54, 54, 46.6, 3, 86.6, 130, '#a83020'); p.disc(54, 54, 53, None, '#2d5a3c', 1.4); p.text('M · M · T · B', 54, 37, 4.4, '#2d5a3c', g, track=.4); p.text('KM. PER HOUR', 54, 69, 3.2, c, g, track=.3); p.box(33, 79, 42, 12, '#23402e', 5, '#b08a3a', .9)
        W = wood(0x8a5630, 0x4a2814, 'x'); plate(rect(138, 138, 10), 6, -3, W, 2.4); lathe([(54, 2), (54, 11), *arc(54, 11, 60, 10, -2), (60, 8), *arc(60, 8, 66, 5, -1.4), (67, 3), (67, 2)], BRASS(.13, .3), n=128); face(p.save(), 108, 108, 3.4, dict(rough=.25, coat=.6), True); fixed(BRASS(.2, .4), (-59.5, 59.5), (-59.5, 59.5), 3, 3)
    def needle(): hand(paint(0x20281e, .3, .4), 43, 2.6, 13, 'spade', BRASS(.12, .2), 6)
    def lever():
        slotted(rect(80, 187, (30, 30, 8, 8)), 6, paint(0x3f6b4a, .25, .8, .08), 11, 2.4); gd = paint(0xe8c878, .3, .5); plate(rect(72, 179, (26, 26, 5, 5)), .5, 5.8, gd, .1, [rect(69.6, 176.6, (25, 25, 4, 4))[::-1]]); plate(rect(26, 158, 4), 1.8, 6, BRASS(.15, .3), .6, [rect(11, LH - 34, 5)[::-1]]); k0 = paint(0x2a1c08, .5)
        for k, t in enumerate(N4): text(str(k) if k else 'OFF', 9 if k else 5.4, 25, LY(t), 6, gd, 'Gelasio:bold', .8); [plate(rect(5, 1.2, .2, s * 9.4, LY(t)), .4, 7.7, k0, .1) for s in (-1, 1)]
        text('POWER', 6.6, 0, 84.4, 7.9, k0, 'Gelasio:bold', .4) if 0 else down('POWER', 6.6, -25, 26, 13, 6, gd, 'Gelasio:bold', .8)
    def handle():
        B = BRASS(.11, .25); lathe([(0, 6), (14, 6), (14, 11), (11, 14), (8, 15), (8, 19), *arc(8, 19, 0, 23, -2)], B); P = [(0, 0, 15), (18, 1, 16), (36, 0, 16)]; tube(P, 5, B, [1.3, .9, .8]); tube([(0, 0, 15), (-16, 0, 15), (-24, 0, 15)], 5, B, [1.2, .9, .7]); turned(wood(0xa8602c, 0x54280e, 'y'), 21, 9, (38, 0, 21), 'pear', (0, 0, 1)); cyl(9, 3, (38, 0, 13), B)
    def brake(on):
        lathe([(0, 0), (47, 0), (47, 4), (44, 6), (0, 6)], paint(0x3f6b4a, .25, .8, .08)); torus(45, 1.4, (0, 0, 5), BRASS(.14)); gd = paint(0xe8c878, .3, .5); bent_text('BRAKE', 8, 36.2, 180, 5.8, gd, 'Gelasio:bold', 1.14, True, .9); bent_text('AIR', 5, 37, 0, 5.8, gd, 'Gelasio:bold', 1.2, False, .7); lathe([(0, 6), (25, 6), (25, 11), (20, 16), (0, 16)], IRON(.4, .4)); around(4, 21, 11, 2, BRASS(.2), 'hex', 45); a = math.radians(-62 if not on else 40); d = Vector((math.sin(a), math.cos(a))); B = BRASS(.11, .25)
        tube([(*(d * -13), 18), (0, 0, 20), (*(d * 22), 20)], 4.6, B, [.7, 1.4, .9]); turned(wood(0xa8602c, 0x54280e, 'x'), 24, 7.4, (*(d * 32), 20), 'grip', (*d, 0)); dome(8, 19, 5, B)
    def horn():
        plate(rect(8, 100, 2, 0, PY + 70), 2.6, 4, leather(0x8a5a34), .9); B = BRASS(.11, .25); plate(rect(13, 9, 2, 0, PY + 22), 5, 4, B, 1.4, [rect(8, 4, 1, 0, PY + 22)[::-1]]); torus(7, 1.8, (0, PY + 14, 8), B); lathe([(0, 0), (3, 0), (5, 2), *arc(5, 2, 13, 14, 2.4), *arc(13, 14, 21, 25, -2.4), (22, 27), (20, 28), (0, 26)], B, (0, PY + 9, 9), (0, -1, 0)); text('BELL', 6.6, 0, PY - 11.6, 26, paint(0x3a2408, .5), 'Gelasio:bold', 1, w=1.1); ball(3.4, (0, PY - 20, 9), IRON(.35))

@engine('zclass', max=80, rect=[214, 122], piv=[70, 61], nrect=[108, 108], a0=-135, a1=135, hands=[dict(k='brk', x=159, y=45, L=20, w=1.8, a0=-120, a1=120, c='#ff5a3c')], words=[dict(k='pw', x=135, y=97, s=9, c='#7dff9a')], lamps=[dict(k='F', x=161, y=97, r=5.4, c='#7dff6a'), dict(k='R', x=183, y=97, r=5.4, c='#ff5038')])
class Z3:
    """The Z class, 1979: West German panels: black, square push buttons, VDO dials"""
    def gauge():
        plate(rect(212, 120, 5), 7, -3, crackle(0x1b1d1f), 1.8); g = 'Inter:medium'; p = Paper(100, 100, '#0c0d0e'); scale(p, 50, 50, 46.6, 80, -135, 135, 10, 5, '#f4f6f4', 7.8, g, (7, 1.8), (4, .8), 7.4); p.text('km/h', 50, 69, 5, '#f4f6f4', g); p.arc(50, 50, 48.6, 1.6, 101, 135, '#e8a22c'); face(p.save(), 100, 100, 4.4, dict(rough=.4, coat=.45), True, x=-37, y=0); lathe([(50, 3), (50, 8), (51.4, 9), (54.6, 9), (56, 7), (56, 3)], plastic(0x26292c, .4), (-37, 0, 0), n=128)
        q = Paper(46, 46, '#0c0d0e'); [q.line((23 + 21.6 * math.sin(math.radians(-120 + k * 24)), 23 - 21.6 * math.cos(math.radians(-120 + k * 24))), (23 + (17 if k % 2 == 0 else 19) * math.sin(math.radians(-120 + k * 24)), 23 - (17 if k % 2 == 0 else 19) * math.cos(math.radians(-120 + k * 24))), 1 if k % 2 == 0 else .6, '#f4f6f4') for k in range(11)]; q.text('bar', 23, 35.6, 4.4, '#f4f6f4', g); q.text('BRAKE', 23, 14, 3, '#e8a22c', 'Inter:bold'); face(q.save(), 46, 46, 4.4, dict(rough=.4, coat=.45), True, x=52, y=16); lathe([(23, 3), (23, 7), (24, 8), (26, 8), (27, 6), (27, 3)], plastic(0x26292c, .4), (52, 16, 0), n=80)
        plate(rect(30, 15, 2, 28, -36), 1.6, 3.6, plastic(0x0a0b0c), .4); [lamp_seat(x, -36, 5.4, plastic(0x3a3e42), 3.8) for x in (54, 76)]; w = paint(0xf4f6f4, .5); text('V', 4.4, 54, -51, 4, w, 'Inter:bold', .3); text('R', 4.4, 76, -51, 4, w, 'Inter:bold', .3); text('STUFE', 3.6, 28, -51, 4, w, 'Inter:bold', .3)
        for k, c in enumerate((0xe8c02a, 0x2a9a5a, 0x3a6ac8, 0xd84a2a)): plate(rect(10, 10, 1.6, 96, 42 - k * 13), 4, 3.6, lens(c, .3), 1.4)
        plate(rect(9, 100, 1, 96, -2), .01, -9, w, 0); fixed(STEEL(.25), (-100,), (-52, 52), 4, 2, 'cross')
    def needle(): hand(paint(0xff8a1e, .3, .4), 42, 2.6, 10, 'baton', plastic(0x26292c, .35), 7)
    def lever():
        slotted(rect(80, 187, 4), 6, plastic(0xb8ae94, .5), 16, 1.8); plate(rect(22, LH - 26, 2), 1.4, 6, plastic(0x1b1d1f), .4, [rect(15, LH - 34, 2)[::-1]])
        for k, t in enumerate(N4): plate(rect(15, 13, 2, 26.6, LY(t)), 3, 6, plastic(0x1b1d1f) if k else plastic(0xc8301e), 1); text(str(k), 7.6, 26.6, LY(t), 9, paint(0xffffff, .5), 'Inter:bold', .3)
        plate(rect(15, 34, 2, -26.6, 0), 3, 6, plastic(0x2f62b0), 1); [text(c, 6.4, -26.6, 10.4 - 10.4 * i, 9, paint(0xffffff, .5), 'Inter:bold', .3) for i, c in enumerate('PWR')]; fixed(STEEL(.25), (-35, 35), (-88, 88), 6, 2, 'cross')
    def handle():
        K = plastic(0x1f2225, .42); plate(rect(62, 30, 4), 9, 7, K, 3); [plate(rect(56, 2.2, 1, 0, y), 2, 15.4, plastic(0x34383c, .42), .8) for y in (-11, -7, -3, 1, 5, 9)]; plate(rect(62, 3, .8, 0, -.8), 1, 17.4, paint(0xffffff, .4), .3); [plate(rect(10, 16, 3, s * 36, 0), 7, 7, plastic(0x2f62b0, .4), 2) for s in (-1, 1)]
    def brake(on):   # the pedal
        plate(rect(94, 94, 4), 5, 0, plastic(0xb8ae94, .5), 1.8); ST = metal(0xa8acb0, .3, .3); plate(rect(80, 64, 6, 0, 8), 4, 4, plastic(0x1b1d1f), 1); z = 6 if on else 13; k = .93 if on else 1; R = paint(0xb8281e, .3, .4) if not on else glow(0xe83a28, .5); plate(rect(72 * k, 56 * k, 8, 0, 8), 6, z, ST, 2); plate(rect(66 * k, 50 * k, 6, 0, 8), 3, z + 4.4, R, 1.2)
        [plate(rect(60 * k, 3, 1.4, 0, 8 + y * k), 1.6, z + 7, paint(0x7a1810, .5, .1) if not on else R, .6) for y in (-20, -14, 14, 20)]; text('BRAKE', 9 * k, 0, 8, z + 7.4, paint(0xffffff, .4, .2), 'Inter:bold', .8, w=1.12); text('BREMSE', 5.4, 0, -36.6, 5, plastic(0x1b1d1f), 'Inter:bold', .4, w=1.2)
    def horn():
        plate(rect(12, 120, 2, 0, PY + 72), 3, 2, plastic(0xb8ae94, .5), 1); plate(rect(70, 42, 5, 0, PY + 2), 9, 1, plastic(0x1b1d1f, .5), 2.6); plate(rect(54, 26, 3, 0, PY + 1), 7, 9, lens(0xf0b820, .25), 2.2); text('BELL', 9.4, 0, PY + 1, 16, plastic(0x1b1d1f), 'Inter:bold', .5, w=1.12); fixed(STEEL(.25), (-31, 31), (PY - 15, PY + 19), 9.6, 1.6, 'cross')

@engine('gclass', max=80, rect=[214, 122], look='g', digits=[dict(x=107, y=66, s=34, c='#ffffff', a='c', f='sans')], arcs=[dict(k='spd', x=107, y=76, r=63, w=7, a0=-90, a1=90, c='#8ad83c', over='#ff5a3c')], words=[dict(k='dir', x=33, y=103, s=7, c='#ffffff', t=['FORWARD', 'REVERSE']), dict(k='pw', x=158, y=100, s=10, c='#8ad83c'), dict(k='br', x=188, y=100, s=10, c='#ff8a70')])
class G:
    """The G class, brand new: an edge-to-edge glass display, bright tramways green, a soft joystick"""
    def gauge():
        p = Paper(206, 114, '#0c1410'); g = 'Inter:bold'; c = '#9ab4a4'; X, Y = 103, 72; p.arc(X, Y, 63, 7, -90, 90, '#20302a')
        for v in range(0, 81, 20): a = math.radians(-90 + 180 * v / 80); p.text(str(v), X + 48 * math.sin(a), Y - 48 * math.cos(a) - (3 if v in (0, 80) else 0), 5, c, g)
        p.text('km/h', X, 84, 5, c, g); p.box(4, 88, 50, 22, '#16241c', 5); p.box(140, 88, 62, 22, '#16241c', 5); p.text('POWER', 154, 105.6, 2.8, c, g); p.text('BRAKE', 184, 105.6, 2.8, c, g); p.box(60, 92, 74, 15, '#6abf2a', 7); p.text('35  CITY CIRCLE' if 0 else 'YARRA TRAMWAY' if 0 else 'NEXT STOP', 97, 99.8, 4.6, '#0c1410', g)
        plate(rect(212, 120, 16), 8, -4, plastic(0x3a3f42, .5), 3); plate(rect(210, 118, 15), 1.6, 3.4, paint(0x070908, .06, 1), .7); face(p.save(), 206, 114, 5.2, dict(rough=.05, coat=.3, emit=.6), r=13)
    def lever():
        slotted(rect(80, 187, 34), 7, plastic(0x3a3f42, .5), 14, 5); plate(rect(22, LH - 26, 11), 1.4, 6.6, glow(0x8ad83c, .8), .5, [rect(17.6, LH - 30.4, 8.8)[::-1]]); w = paint(0xffffff, .5)
        for k, t in enumerate(N4): (text(str(k), 9, 26, LY(t) * (1 if 0 < k < 4 else .97), 7, w, 'Inter:bold', .3))
        [plate([(-31, y - 3), (-25, y + 3), (-19, y - 3), (-19, y - .4), (-25, y + 5.6), (-31, y - .4)], .6, 7, glow(0x8ad83c, .7), .1) for y in (12, 0, -12)]
    def handle():
        K = rubber(0x24282a); plate(ring(18), 5, 6, plastic(0x17191a), 2); torus(17, 1.2, (0, 0, 10.6), glow(0x8ad83c, 2)); lathe([(0, 9), (9, 9), (7, 15), *arc(7, 15, 15, 24, 1), *arc(15, 24, 0, 34, -5)], K).scale = (1.35, .95, 1); plate(rect(20, 6, 3), 1, 33, glow(0x8ad83c, 1), .3)
    def brake(on): mushroom(on, plastic(0x3a3f42, .5), 0x20302a, 0xe8382a, 'Inter:bold', 0, square=30, r=33, ring2=glow(0xff5a3c, 1.6) if on else metal(0xd4dadc, .15, .05))
    def horn():
        tube([(0, 80, 5), (0, PY + 14, 5)], 3.4, plastic(0x3a3f42, .5), smooth=False); torus(3.6, .9, (0, PY + 30, 5), glow(0x8ad83c, 1.6), (0, 1, 0)); lathe([(0, 0), (20, 0), *arc(20, 0, 24, 8, 1.4), (24, 9), (0, 9)], plastic(0x3a3f42, .5), (0, PY, 2)); torus(20, 1.4, (0, PY, 10.8), glow(0x8ad83c, 1.8)); lathe([(0, 10), (18, 10), (18, 13), *arc(18, 13, 0, 17, -1.4)], paint(0xe8eeea, .15, .8), (0, PY, 0)); text('BELL', 8.4, 0, PY, 17, plastic(0x17191a), 'Inter:bold', .5, w=1.06)

@engine('remodelado', max=60, rect=[214, 122], piv=[107, 61], nrect=[112, 112], a0=-135, a1=135, hands=[dict(k='brk', x=182, y=61, L=17, w=1.8, a0=-130, a1=130, c='#141414'), dict(k='thr', x=32, y=61, L=17, w=1.8, a0=-130, a1=130, c='#141414')], words=[dict(k='dir', x=107, y=91.8, s=6, c='#ffe9a0', t=['FRENTE', 'ATRÁS'])])
class Lisbon:
    """Lisbon's Remodelado: varnished wood, brass and a border of blue and white tiles"""
    def gauge():
        W = wood(0xb87840, 0x6e3a1a, 'x'); plate(rect(212, 120, 8), 6, -3, W, 2.6); t = Paper(200, 14, '#f0ece0')
        for k in range(15): x = 6.6 + k * 13.35; b = '#2f5ea8'; t.box(x - 6.4, .4, 12.8, 13.2, '#f0ece0', 0, '#c0bcae', .3); t.poly([(x, 1.4), (x + 5.4, 7), (x, 12.6), (x - 5.4, 7)], b); t.poly([(x, 4), (x + 3, 7), (x, 10), (x - 3, 7)], '#f0ece0'); t.disc(x, 7, 1.4, '#e0b030'); [t.disc(x + i * 6.2, 7 + j * 6.2, 2.2, b) for i in (-1, 1) for j in (-1, 1)]
        f = t.save(); [face(f, 200, 14, 3.3, dict(rough=.12, coat=.9), y=y) for y in (50, -50)]; g = 'Gelasio:bold'; p = Paper(96, 96, '#14120f'); c = '#f6ecd0'; scale(p, 48, 48, 44, 60, -135, 135, 10, 5, c, 8.6, g, (7.4, 1.7), (4, .7), 8, rim=.7); p.arc(48, 48, 43, 2.6, 90, 135, '#c83a24'); p.text('KM/H', 48, 33, 4, '#e8c050', g); p.box(32.5, 74, 31, 9.4, '#2a1a0c', 2, '#a88038', .7); p.text('28', 48, 62, 6, '#e8c050', g)
        lathe([(48, 3), (48, 10), *arc(48, 10, 57, 6, -2.6), (58, 3)], BRASS(.12, .25), n=128); face(p.save(), 96, 96, 4, dict(rough=.3, coat=.6), True)
        for x, a, b, w in ((-75, 'FORÇA', '0       4', 0), (75, 'FREIO', '0       7', 1)):
            q = Paper(44, 44, '#f4ecd6'); [q.line((22 + 20 * math.sin(math.radians(-130 + k * 32.5)), 22 - 20 * math.cos(math.radians(-130 + k * 32.5))), (22 + (15 if k % 2 == 0 else 17) * math.sin(math.radians(-130 + k * 32.5)), 22 - (15 if k % 2 == 0 else 17) * math.cos(math.radians(-130 + k * 32.5))), 1.1 if k % 2 == 0 else .6, '#1c1812') for k in range(9)]; q.text(a, 22, 34.4, 3.8, '#a83020' if w else '#1c5a34', g); face(q.save(), 44, 44, 4, dict(rough=.3, coat=.6), True, x=x); lathe([(22, 3), (22, 7), *arc(22, 7, 27, 4.4, -1.4), (27.4, 3)], BRASS(.12, .25), (x, 0, 0), n=80)
        fixed(BRASS(.2, .3), (-101.6, 101.6), (-32, 32), 3.2, 2.2)
    def needle(): hand(paint(0xf6ecd0, .3, .4), 39, 2.4, 11, 'spade', BRASS(.1, .2), 5.4)
    def lever():
        slotted(rect(80, 187, 6), 6, wood(0xb87840, 0x6e3a1a, 'y'), 11, 2.6); B = BRASS(.14, .25); plate(rect(30, 162, 15), 1.8, 6, B, .6, [rect(11, LH - 34, 5)[::-1]]); k0 = paint(0x2a1c08, .5)
        t = Paper(10, 166, '#f0ece0')
        for k in range(16): y = 5.2 + k * 10.37; t.poly([(5, y - 4.6), (9.4, y), (5, y + 4.6), (.6, y)], '#2f5ea8'); t.disc(5, y, 1.6, '#e0b030')
        face(t.save(), 10, 166, 6.3, dict(rough=.12, coat=.9), x=-28.6)
        for k, q in enumerate(N4): lathe([(0, 6), (7.6, 6), (7.6, 7.6), (0, 7.8)], paint(0xf4ecd6, .2, .8), (28, LY(q), 0), n=40); text(str(k), 8, 28, LY(q), 7.8, k0 if k else paint(0xa83020, .4), 'Gelasio:bold', .3)
        fixed(B, (-35, 35), (-88, 88), 6, 2.2)
    def handle():
        B = BRASS(.1, .2); lathe([(0, 6), (15, 6), (15, 9), (10, 13), (7, 14), (7, 19), *arc(7, 19, 0, 22, -2)], B); tube([(0, 0, 15), (-15, 5, 17), (-31, 4, 17), (-37, 0, 17)], 4.2, B, [1.3, 1, .9, .9]); lathe([(0, 0), (4, 0), *arc(4, 0, 10.6, 10, 2), *arc(10.6, 10, 0, 21, -4.4)], wood(0x7a3a1c, 0x3a1608, 'y'), (-37, 0, 16)); tube([(0, 0, 15), (12, -2, 15), (22, 0, 15)], 4.2, B, [1.2, .9, .6]); ball(4, (23, 0, 15), B)
    def brake(on):
        lathe([(0, 0), (47, 0), (47, 4), (44, 6), (0, 6)], wood(0xb87840, 0x6e3a1a, 'x')); B = BRASS(.12, .25); torus(45, 1.5, (0, 0, 5), B); lathe([(0, 5), (29, 5), (29, 7), (0, 7)], B); c = paint(0xf4ecd6, .3, .5); bent_text('BRAKE', 7.8, 36.6, 180, 5.8, c, 'Gelasio:bold', 1.16, True, .9); bent_text('FREIO', 5.6, 37, 0, 5.8, c, 'Gelasio:bold', 1.16, False, .8); a = 0 if not on else math.pi / 5  # the hand brake's wheel, wound round
        torus(25, 3, (0, 0, 17), IRON(.28, .4)); [tube([(0, 0, 18), (25 * math.sin(a + k * math.pi / 2), 25 * math.cos(a + k * math.pi / 2), 17)], 2.4, IRON(.28, .4), [1.6, 1], smooth=False) for k in range(4)]; dome(7.4, 18, 6, B); q = a + math.pi / 4 * (1 if not on else 1); lathe([(0, 0), (3, 0), *arc(3, 0, 7, 10, 1), *arc(7, 10, 0, 18, -3)], paint(0xc83a24, .2, .9), (25 * math.sin(q - .8 + (1.6 if on else 0)), 25 * math.cos(q - .8 + (1.6 if on else 0)), 18))
    def horn():
        h = [paint(0xc8b48a, .8, 0, .2), paint(0xb8a478, .8, 0, .2)]; rope([(0, 80, 6), (0, PY + 21, 6)], 3.6, h, .3); B = BRASS(.1, .2); torus(5.4, 1.6, (0, PY + 18, 7), B); lathe([(0, 0), (4, 0), (6, 3), *arc(6, 3, 11, 16, 1.6), *arc(11, 16, 24, 29, -4), (24.6, 31), (22, 32), (0, 30)], paint(0xecd05e, .2, .9), (0, PY + 15, 9), (0, -1, 0)); torus(23.4, 1.5, (0, PY - 14.6, 9), B, (0, 1, 0)); text('28', 9, 0, PY - 3, 24, paint(0x2f5ea8, .3, .5), 'Gelasio:bold', .8); plate(rect(40, 10, 2, 0, PY - 20), 2, 26, B, .6); text('BELL', 5.6, 0, PY - 20, 28, paint(0x2a1c08, .5), 'Gelasio:bold', .4, w=1.3)

@engine('cablecar', max=20, a0=-135, a1=135, rect=[124, 124], nrect=[124, 124], ovr=15)
class Cable:
    """The cable car: 1887: maroon and gold leaf, cast brass, an oak grip"""
    def gauge():
        p = Paper(94, 94, '#f2ead2'); g = 'Gelasio:bold'; c = '#2a1210'; scale(p, 47, 47, 42, 20, -135, 135, 5, 5, c, 10, g, (8, 2), (4.4, .9), 9, rim=1); p.arc(47, 47, 40.6, 3, 67.5, 135, '#b02a20'); p.text('POWELL', 47, 31.6, 3.6, '#7a1f1c', g, track=.3); p.text('& HYDE STS.', 47, 36.6, 3, '#7a1f1c', g); p.text('KM/H', 47, 62, 4, c, g, track=.2); p.disc(47, 76, 7, '#7a1f1c', '#c9a24a', 1); p.text('19', 47, 76.2, 5.6, '#f2ead2', g)
        plate(ring(60.6, wob=1.2, lobes=12, n=240), 4, -2, paint(0x8a2a28, .2, .9), 1.4); lathe([(47, 2), (47, 9), *arc(47, 9, 52, 8.4, -1.6), (52.4, 6.4), *arc(52.4, 6.4, 57.4, 4, -1.4), (57.6, 2)], BRASS(.12, .3), n=128); face(p.save(), 94, 94, 2.4, dict(rough=.25, coat=.6), True); around(8, 55, 5, 1.6, BRASS(.2), t0=22.5)
    def needle(): hand(paint(0x7a1f1c, .3, .5), 38, 2.6, 12, 'spade', BRASS(.1, .2), 5.6)
    def grip_base():
        plate(rect(190, 204, 18), 5, -3, paint(0x7a2422, .24, .9), 2.6); gd = paint(0xe0bc58, .3, .5); plate(rect(180, 194, 14), .5, 1.8, gd, .1, [rect(177.6, 191.6, 13)[::-1]]); B = BRASS(.14, .3); O = wood(0xb07a40, 0x6a3e1a, 'x'); plate(rect(150, 12, 2, 0, -77), 9, 1, O, 1.6); cy = -75.6; r0 = 60; P = [((r0 + 10) * math.sin(a), cy + (r0 + 10) * math.cos(a)) for a in (k / 40 * 1.3 - .72 for k in range(41))]; T = []
        for k in range(20): a = .58 - k * .065; T += [((r0 + (0 if j else -5)) * math.sin(a - j * .02), cy + (r0 + (0 if j else -5)) * math.cos(a - j * .02)) for j in (0, 1)]
        plate((P + T)[::-1], 5, 3, IRON(.3, .4), 1.2); w = paint(0xf2ead2, .3, .5)
    def grip():      # stands upright, its pivot 66 px below the middle of its picture
        S = STEEL(.16, .35); tube([(0, -66, 12), (0, 40, 13)], 4.6, S, [1.4, .9], smooth=False); tube([(8, -50, 14), (8, 34, 14)], 1.5, IRON(.3), smooth=False); plate(rect(14, 9, 2, 5, -4), 6, 11, BRASS(.13, .3), 1.4); lathe([(0, 8), (13, 8), (13, 15), *arc(13, 15, 0, 20, -2)], BRASS(.13, .3), (0, -66, 0)); screw(0, -66, 19.6, 5, STEEL(.2, .4), 'hex'); turned(wood(0xb87a3c, 0x6a3a18, 'y'), 44, 8.6, (0, 56, 14), 'grip', (0, 1, 0)); cyl(7, 5, (0, 32, 14), BRASS(.13, .3), (0, 1, 0)); tube([(8, 32, 14), (13, 44, 15), (13, 62, 15)], 1.8, S)
    def horn():
        h = [paint(0xd8ccb0, .8, 0, .2), paint(0xc8bc9c, .8, 0, .2), paint(0x8a2a28, .8, 0, .2)]; rope([(0, 80, 6), (0, PY + 22, 6)], 4.4, h, .22); torus(4.8, 2.4, (0, PY + 20, 7), h[0], (0, 1, .3)); W = wood(0xb87a3c, 0x6a3a18, 'x'); turned(W, 58, 10, (0, PY + 9, 9), 'grip'); B = BRASS(.12, .3); [cyl(8, 4, (s * 27 - 2, PY + 9, 9), B, (1, 0, 0)) for s in (-1, 1)]; tag('BELL', 0, PY - 13, 44, 15, B, paint(0x5a1614, .4), 'Gelasio:bold', 8, 5, 3); [tube([(s * 16, PY + 1, 8), (s * 16, PY - 7, 7)], 1, B, smooth=False) for s in (-1, 1)]
