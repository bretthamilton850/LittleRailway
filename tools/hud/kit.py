"""The workshop for the HUD's instruments: materials and parts for Blender (pip install bpy), and dial faces painted with
Pillow. Everything is measured in HUD pixels (the 915 by 412 screen of layout.json), x right, y up, z toward the viewer;
the middle of a picture is 0, 0. art.py puts the parts together, train by train."""
import math, os, random, subprocess, tempfile
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFont

U = 0.1          # Blender units in a pixel
DRAFT = 'DRAFT' in os.environ      # quick and rough, to look at a design
RES = 1.8 if DRAFT else 3.6        # pixels drawn for each HUD pixel
TMP = tempfile.mkdtemp()
_fonts = {}

def font(name):
    """the file of a font by its fontconfig name"""
    if name not in _fonts:
        _fonts[name] = subprocess.run(['fc-match', '-f', '%{file}', name], capture_output=True, text=True).stdout
    return _fonts[name]

def lin(h):
    """0xrrggbb as linear light"""
    o = []
    for k in (16, 8, 0):
        c = ((h >> k) & 255) / 255
        o.append(c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4)
    return (*o, 1.0)

# ---------- the studio ----------
def studio():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 6 if DRAFT else 22; s.cycles.use_denoising = True
    s.cycles.max_bounces = 6; s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False
    s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; nt = w.node_tree; N = nt.nodes; N.clear()
    # a room to be mirrored in the metal: light above, dark at the horizon, a warm floor
    co = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); cr = N.new('ShaderNodeValToRGB'); ma = N.new('ShaderNodeMath')
    ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = .5; ma.inputs[2].default_value = .5
    nt.links.new(co.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Y'], ma.inputs[0]); nt.links.new(ma.outputs[0], cr.inputs[0])
    e = cr.color_ramp.elements; e[0].position = 0; e[0].color = (.10, .085, .07, 1); e[1].position = 1; e[1].color = (.95, .98, 1.05, 1)
    for p, c in ((.36, (.24, .21, .18, 1)), (.43, (.06, .06, .065, 1)), (.485, (.50, .50, .51, 1)), (.60, (.62, .63, .66, 1))):
        q = e.new(p); q.color = c
    bg = N.new('ShaderNodeBackground'); bg.inputs[1].default_value = .85; out = N.new('ShaderNodeOutputWorld')
    nt.links.new(cr.outputs[0], bg.inputs[0]); nt.links.new(bg.outputs[0], out.inputs[0])
    def area(loc, size, power, col=(1, 1, 1), sy=None):
        l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = col
        if sy: l.shape = 'RECTANGLE'; l.size_y = sy
        o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    area((-13, 17, 24), 9, 2700, (1, .97, .92)); area((18, 4, 16), 2.2, 520, (.85, .92, 1), 16); area((2, -20, 18), 12, 420, (1, .93, .85))
    _mats.clear()

def shoot(path, w, h, catcher=None, hang=False):
    s = bpy.context.scene
    if catcher is not None:   # a surface that shows only the shadow falling on it
        o = plate(rect(w * 3, h * 3, 1), .2, catcher - .2, paint(0x808080)); o.is_shadow_catcher = True
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(w, h) * U; cam.clip_end = 200
    o = bpy.data.objects.new('c', cam); o.location = (0, 0, 60); s.collection.objects.link(o); s.camera = o
    s.render.resolution_x = round(w * RES); s.render.resolution_y = round(h * RES); s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    # the shadow round it dies away before the picture's edge, so no box shows
    im = Image.open(path).convert('RGBA'); A = np.asarray(im).astype(np.float32); al = A[..., 3] / 255; H, W = al.shape
    yy, xx = np.mgrid[0:H, 0:W]; e = np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy) if not hang else H - 1 - yy) / (7 * RES)
    soft = np.clip((al - .14) / .86, 0, 1) * np.clip(e, 0, 1) ** .8; dark = A[..., :3].max(2) < 26
    c = np.clip((A[..., :3] / 255 - .025) * 1.15, 0, 1); A[..., :3] = (c + .10 * (c - .42) * c * (1 - c) * 4).clip(0, 1) * 255   # a little more contrast
    A[..., 3] = np.where((al < .93) & dark, soft, al) * 255; Image.fromarray(A.round().astype(np.uint8), 'RGBA').save(path)

# ---------- materials ----------
_mats = {}
def _mat(key, build):
    if key not in _mats:
        m = bpy.data.materials.new(str(key)); m.use_nodes = True
        build(m.node_tree, m.node_tree.nodes['Principled BSDF']); _mats[key] = m
    return _mats[key]

def _noise(nt, scale, detail=4, stretch=None):
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
    co = nt.nodes.new('ShaderNodeTexCoord')
    if stretch:
        mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch
        nt.links.new(co.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs['Vector'])
    else: nt.links.new(co.outputs['Object'], n.inputs['Vector'])
    return n.outputs[0]

def _ramp(nt, src, a, b, p0=.35, p1=.65):
    r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = p0, p1; e[0].color, e[1].color = a, b
    nt.links.new(src, r.inputs[0]); return r.outputs[0]

def _bump(nt, b, src, k, dist=.02):
    n = nt.nodes.new('ShaderNodeBump'); n.inputs['Strength'].default_value = k; n.inputs['Distance'].default_value = dist
    nt.links.new(src, n.inputs['Height']); nt.links.new(n.outputs[0], b.inputs['Normal'])

def metal(c, rough=.2, wear=.35, brushed=None):
    """polished or worn metal; brushed 'x' or 'y': fine lines that way"""
    def f(nt, b):
        L = lin(c); d = tuple(v * (1 - wear * .5) for v in L[:3]) + (1,)
        b.inputs['Metallic'].default_value = 1
        if wear < .16:   # clean
            b.inputs['Base Color'].default_value = L; b.inputs['Roughness'].default_value = rough
            if brushed: _bump(nt, b, _noise(nt, 14, 3, (.03, 1, 1) if brushed == 'x' else (1, .03, 1)), .22, .015)
            return
        nt.links.new(_ramp(nt, _noise(nt, .35, 5), d, L, .25, .6), b.inputs['Base Color'])
        r = _ramp(nt, _noise(nt, 2.2, 8), (rough * .7,) * 3 + (1,), (min(1, rough * 1.7 + wear * .15),) * 3 + (1,)); nt.links.new(r, b.inputs['Roughness'])
        if brushed: _bump(nt, b, _noise(nt, 14, 3, (.03, 1, 1) if brushed == 'x' else (1, .03, 1)), .35, .02)
        else: _bump(nt, b, _noise(nt, 6, 6), .06 + wear * .12, .015)
    return _mat(('metal', c, rough, wear, brushed), f)

BRASS = lambda r=.17, w=.35: metal(0xf2c25a, r, w)
COPPER = lambda r=.2, w=.4: metal(0xe08a5a, r, w)
CHROME = lambda r=.06, w=.05: metal(0xf2f5f8, r, w)
STEEL = lambda r=.26, w=.4: metal(0xc6cacd, r, w)
IRON = lambda r=.45, w=.5: metal(0x8a8d90, r, w)
ALU = lambda way='x': metal(0xd4d8db, .32, .1, way)

def paint(c, rough=.3, coat=.35, orange=.05, wear=0):
    """paint: a clear coat, a little orange peel; wear: rubbed to a paler, duller patch here and there"""
    def f(nt, b):
        L = lin(c)
        if wear: nt.links.new(_ramp(nt, _noise(nt, .55, 10), L, tuple(v * (1 - wear) + .32 * wear for v in L[:3]) + (1,), .5, .72), b.inputs['Base Color'])
        else: b.inputs['Base Color'].default_value = L
        b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12
        if orange: _bump(nt, b, _noise(nt, 5, 3), orange, .03)
    return _mat(('paint', c, rough, coat, orange, wear), f)

def crackle(c):   # wrinkle finish, as on instrument cases
    def f(nt, b): b.inputs['Base Color'].default_value = lin(c); b.inputs['Roughness'].default_value = .42; _bump(nt, b, _noise(nt, 9, 2), .75, .05)
    return _mat(('crackle', c), f)

def plastic(c, rough=.38): return paint(c, rough, .08, .02)
def rubber(c=0x1c1d1f): return paint(c, .62, 0, .1)
def bakelite(c=0x17120f): return paint(c, .16, .6, .01)

def leather(c):
    def f(nt, b):
        b.inputs['Base Color'].default_value = lin(c); b.inputs['Roughness'].default_value = .5
        v = nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 7; co = nt.nodes.new('ShaderNodeTexCoord')
        nt.links.new(co.outputs['Object'], v.inputs['Vector']); _bump(nt, b, v.outputs[0], .5, .05)
    return _mat(('leather', c), f)

def wood(a, d, way='y', coat=.7):
    """varnished wood with its grain along x or y"""
    def f(nt, b):
        st = (1, .07, 1) if way == 'y' else (.07, 1, 1); n = _noise(nt, 2.4, 9, st)
        nt.links.new(_ramp(nt, n, lin(d), lin(a), .32, .66), b.inputs['Base Color']); b.inputs['Roughness'].default_value = .34
        b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08; _bump(nt, b, n, .12, .03)
    return _mat(('wood', a, d, way, coat), f)

def glow(c, k=2.0):
    def f(nt, b): b.inputs['Base Color'].default_value = lin(c); b.inputs['Emission Color'].default_value = lin(c); b.inputs['Emission Strength'].default_value = k
    return _mat(('glow', c, k), f)

def lens(c, k=.25):   # coloured glass, unlit or nearly
    def f(nt, b):
        b.inputs['Base Color'].default_value = lin(c); b.inputs['Roughness'].default_value = .05; b.inputs['Coat Weight'].default_value = 1
        b.inputs['Emission Color'].default_value = lin(c); b.inputs['Emission Strength'].default_value = k
    return _mat(('lens', c, k), f)

def picture(path, rough=.5, coat=0., emit=0.):
    def f(nt, b):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); nt.links.new(t.outputs[0], b.inputs['Base Color'])
        b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .03
        if emit: nt.links.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    return _mat(('pic', path), f)

# ---------- parts ----------
def _add(o, m=None, smooth=True):
    bpy.context.scene.collection.objects.link(o)
    if m:
        o.data.materials.clear(); o.data.materials.append(m)
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    return o

def rect(w, h, r=4, x=0, y=0, n=8):
    """a rectangle with round corners, r one radius or four (from the top right, anticlockwise)"""
    rs = r if isinstance(r, (list, tuple)) else [r] * 4; P = []
    for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        q = max(.01, min(rs[k], w / 2, h / 2)); cx, cy = x + sx * (w / 2 - q), y + sy * (h / 2 - q)
        for j in range(n + 1):
            a = (k + j / n) * math.pi / 2; P.append((cx + q * math.cos(a), cy + q * math.sin(a)))
    return P

def ring(r, x=0, y=0, n=72, wob=0, lobes=0): return [(x + (r + wob * math.cos(lobes * a)) * math.cos(a), y + (r + wob * math.cos(lobes * a)) * math.sin(a)) for a in (k / n * 2 * math.pi for k in range(n))]
def ngon(r, n, x=0, y=0, t=0): return [(x + r * math.cos(t + k / n * 2 * math.pi), y + r * math.sin(t + k / n * 2 * math.pi)) for k in range(n)]

def plate(outline, depth, z=0, m=None, bevel=1.0, holes=()):
    """a flat piece cut to an outline, holes through it, its edges rounded over; z its back"""
    cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; b = min(bevel, depth / 2.02)
    for pts in (outline, *holes):
        s = cu.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
        for q, (x, y) in zip(s.points, pts): q.co = (x * U, y * U, 0, 1)
    cu.extrude = (depth / 2 - b) * U; cu.bevel_depth = b * U; cu.bevel_resolution = 4; cu.offset = -b * U
    o = bpy.data.objects.new('p', cu); o.location = (0, 0, (z + depth / 2) * U); return _add(o, m)

def lathe(prof, m, at=(0, 0, 0), axis=(0, 0, 1), n=72):
    """a turned part: [(radius, height)...] about an axis"""
    me = bpy.data.meshes.new('l'); bm = bmesh.new(); rows = []
    for r, h in prof:
        rows.append([bm.verts.new((r * U * math.cos(a), r * U * math.sin(a), h * U)) for a in (k / n * 2 * math.pi for k in range(n))])
    for a, b in zip(rows, rows[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('l', me); o.location = tuple(v * U for v in at); o.rotation_euler = Vector(axis).to_track_quat('Z', 'Y').to_euler(); return _add(o, m)

def arc(r0, h0, r1, h1, bulge, n=8):
    """points of a curved profile from one place to the next, bulging outward"""
    if r1 == 0: bulge = abs(bulge)   # closing over the axis: always a dome
    dx, dy = r1 - r0, h1 - h0; L = math.hypot(dx, dy) or 1
    return [(r0 + dx * t + dy / L * bulge * math.sin(math.pi * t), h0 + dy * t - dx / L * bulge * math.sin(math.pi * t)) for t in (k / n for k in range(n + 1))]

def cyl(r, h, at, m, axis=(0, 0, 1), bevel=.8, r2=None):
    r2 = r if r2 is None else r2; b = min(bevel, h / 2.1, r / 2, r2 / 2)
    return lathe([(0, 0), (r - b, 0), (r - b * .3, b * .3), (r, b), (r2, h - b), (r2 - b * .3, h - b * .3), (r2 - b, h), (0, h)], m, at, axis)

def ball(r, at, m, s=(1, 1, 1)):
    me = bpy.data.meshes.new('b'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=r * U); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('b', me); o.location = tuple(v * U for v in at); o.scale = s; return _add(o, m)

def torus(R, r, at, m, axis=(0, 0, 1), s=(1, 1, 1)):
    n = 20; o = lathe([(R + r * math.cos(a), r * math.sin(a)) for a in (k / n * 2 * math.pi for k in range(n + 1))], m, at, axis); o.scale = s; return o

def tube(pts, r, m, radii=None, smooth=True, closed=False):
    """a rod along points [x, y, z]; radii: how thick at each"""
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r * U; cu.bevel_resolution = 6; cu.use_fill_caps = True; cu.resolution_u = 10
    s = cu.splines.new('NURBS' if smooth and len(pts) > 2 else 'POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = closed
    if s.type == 'NURBS': s.order_u = 3; s.use_endpoint_u = not closed
    for k, (q, p) in enumerate(zip(s.points, pts)): q.co = (*(v * U for v in p), 1); q.radius = radii[k] if radii else 1
    return _add(bpy.data.objects.new('t', cu), m)

def rope(pts, r, mats, turns=.35, strands=3):
    """a laid rope from one point to another: strands wound round each other"""
    a, b = map(Vector, pts); L = (b - a).length; d = (b - a) / L; u = d.orthogonal().normalized(); v = d.cross(u); n = max(12, int(L * 1.3))
    for k in range(strands):
        P = []
        for j in range(n + 1):
            t = j / n; an = t * L * turns + k / strands * 2 * math.pi; P.append(a + d * (t * L) + (u * math.cos(an) + v * math.sin(an)) * r * .5)
        tube(P, r * .56, mats[k % len(mats)])

def chain(x, y0, y1, r, m, w=.32):
    """round links hanging from y1 down to y0, every other one edge on"""
    y = y0; k = 0
    while y < y1:
        o = torus(r, r * w, (x, y, 5), m, (0, 0, 1) if k % 2 == 0 else (1, 0, .35)); o.scale = (.8, 1.25, 1) if k % 2 == 0 else (1, 1.25, 1); y += r * 1.75; k += 1

def text(t, size, x, y, z, m, f='Carlito:bold', depth=.6, align='CENTER', w=1.0, turn=0):
    """raised lettering; size is the height of its capitals"""
    cu = bpy.data.curves.new('x', 'FONT'); cu.body = t; cu.font = bpy.data.fonts.load(font(f), check_existing=True); cu.align_x = align; cu.align_y = 'CENTER'
    cu.size = size * 1.42 * U; cu.extrude = depth / 2 * U; cu.bevel_depth = min(.12, depth / 5) * U; cu.space_character = w
    o = bpy.data.objects.new('x', cu); o.location = (x * U, y * U, (z + depth / 2 + .1) * U); o.rotation_euler = (0, 0, turn); return _add(o, m)

def bent_text(t, size, r, mid, z, m, f='Carlito:bold', gap=1.0, inside=False, depth=.5):
    """lettering round a circle, mid the angle (degrees clockwise from the top) of its middle"""
    im = ImageFont.truetype(font(f), 100); ws = [im.getlength(c) / 100 * size * 1.42 * gap for c in t]; tot = sum(ws); a = -tot / 2
    for c, w in zip(t, ws):
        q = (a + w / 2) / r; a += w; an = math.radians(mid) + (-q if inside else q)
        text(c, size, r * math.sin(an), r * math.cos(an), z, m, f, depth, turn=-an + (math.pi if inside else 0))

def screw(x, y, z, r, m, kind='slot', turn=None):
    a = random.random() * 3 if turn is None else turn; dk = paint(0x0c0c0d, .6, 0, 0)
    if kind == 'hex': plate(ngon(r, 6, x, y, a), r * .8, z, m, r * .16); cyl(r * .5, r * .35, (x, y, z + r * .75), m); return
    lathe([(0, 0), (r, 0), *arc(r, r * .15, 0, r * .55, -r * .16)], m, (x, y, z))
    for t in ((a,) if kind == 'slot' else (a, a + math.pi / 2)):
        o = plate(rect(r * 1.75 if kind == 'slot' else r * 1.15, r * .3, .05), .3, 0, dk, .02); o.location = (x * U, y * U, (z + r * .55) * U); o.rotation_euler = (0, 0, t)

def face(path, w, h, z, m_kw=None, round_=False, r=2, x=0, y=0):
    """a picture laid flat (a dial, a screen, a printed plate)"""
    me = bpy.data.meshes.new('f'); out = ring(w / 2, x, y, 96) if round_ else rect(w, h, r, x, y)
    me.from_pydata([(a * U, b * U, z * U) for a, b in out], [], [list(range(len(out)))]); uv = me.uv_layers.new()
    for k, (a, b) in enumerate(out): uv.data[k].uv = ((a - x) / w + .5, (b - y) / h + .5)
    o = bpy.data.objects.new('f', me); return _add(o, picture(path, **(m_kw or {})), False)

# ---------- painted faces ----------
_n = [0]
class Paper:
    """a picture painted in HUD pixels, y down from the top left, drawn large and scaled down"""
    def __init__(s, w, h, bg, k=10):
        s.w, s.h, s.k = w, h, k; s.im = Image.new('RGB', (round(w * k), round(h * k)), bg); s.d = ImageDraw.Draw(s.im)
    def text(s, t, x, y, size, col, f='Carlito:bold', anchor='mm', track=0):
        F = ImageFont.truetype(font(f), round(size * s.k * 1.42))
        if not track: s.d.text((x * s.k, y * s.k), t, col, F, anchor=anchor); return
        ws = [F.getlength(c) + track * s.k for c in t]; a = x * s.k - (sum(ws) - track * s.k) / 2
        for c, w in zip(t, ws): s.d.text((a, y * s.k), c, col, F, anchor='l' + anchor[1]); a += w
    def line(s, a, b, w, col): s.d.line([a[0] * s.k, a[1] * s.k, b[0] * s.k, b[1] * s.k], col, max(1, round(w * s.k)))
    def disc(s, x, y, r, col, line=None, w=1): s.d.ellipse([(x - r) * s.k, (y - r) * s.k, (x + r) * s.k, (y + r) * s.k], col, line, max(1, round(w * s.k)))
    def box(s, x, y, w, h, col=None, r=0, line=None, lw=1): s.d.rounded_rectangle([x * s.k, y * s.k, (x + w) * s.k, (y + h) * s.k], r * s.k, col, line, max(1, round(lw * s.k)))
    def poly(s, P, col): s.d.polygon([(x * s.k, y * s.k) for x, y in P], col)
    def arc(s, x, y, r, w, a0, a1, col):   # degrees clockwise from the top
        s.d.arc([(x - r) * s.k, (y - r) * s.k, (x + r) * s.k, (y + r) * s.k], a0 - 90, a1 - 90, col, max(1, round(w * s.k)))
    def save(s):
        _n[0] += 1; p = f'{TMP}/f{_n[0]}.png'; s.im.resize((round(s.w * s.k / 2), round(s.h * s.k / 2)), Image.LANCZOS).save(p); return p

def scale(p, x, y, r, mx, a0, a1, step, sub, col, num=7, f='Carlito:bold', major=(6, 1.3), minor=(3.4, .6), inset=6.5, rim=None, upright=True, skip=(), mid=None):
    """a dial's graduations and numbers on paper p"""
    A = lambda v: math.radians(a0 + (a1 - a0) * v / mx); P = lambda a, q: (x + q * math.sin(a), y - q * math.cos(a)); n = round(mx / step * sub)
    if rim: p.arc(x, y, r, rim, a0 - .4, a1 + .4, col)
    for k in range(n + 1):
        v = k * step / sub; big = k % sub == 0; L, w = major if big else (mid if mid and k % sub * 2 == sub else minor); p.line(P(A(v), r), P(A(v), r - L), w, col)
        if big and round(v) not in skip: p.text(str(round(v)), *P(A(v), r - major[0] - inset), num, col, f)
    return lambda v, q: P(A(v), q)
