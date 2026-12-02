class_name Cabs
## Driver's cab interiors, built around each engine's eye position (vehicle space: +z forward, +x left, y up from the rail).
## The outside of the engine is only seen from outside, so the cab needs its own walls, roof, windows and controls.
## Geometry is vertex-coloured boxes, cylinders and wheels; gauge faces and screens come from a small texture
## painted at start-up, so the whole cab is two draw calls.

static var steam_dark := false
const CAB_LAYER := 2   # render layer 2: the cab interiors

# colours
const BRASS := 0x9a8650
const COPPER := 0x8f5a38
const STEEL := 0x9aa0a6
const BLACK := 0x1a1a1a
const WOOD := 0x6b4428

class MB:
	var st := SurfaceTool.new()
	var tt := SurfaceTool.new()   # textured quads (gauge faces, screens)
	var has_t := false
	func _init() -> void:
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		tt.begin(Mesh.PRIMITIVE_TRIANGLES)
	func _vc(col: int, metal: float) -> Color:
		var lc := LRData.lin(col)
		return Color(sqrt(lc.r), sqrt(lc.g), sqrt(lc.b), metal * 0.55)   # indoors, half-metal reads better than mirrors of the sky
	func tri(a: Vector3, b: Vector3, c: Vector3, n: Vector3, vc: Color, uv2: Vector2) -> void:
		for p in [a, b, c]:
			st.set_color(vc)
			st.set_uv2(uv2)
			st.set_normal(n)
			st.add_vertex(p)
	## a box; mode/rough go to UV2 the way the exported meshes do, colour is stored with the sqrt curve
	func box(c: Vector3, sz: Vector3, col: int, rough := 0.8, mode := 0, em := 0.0, metal := 0.0, rot := Basis()) -> void:
		var vc := _vc(col, metal)
		var h := sz / 2
		var faces := [[Vector3(1, 0, 0), Vector3(0, 1, 0), Vector3(0, 0, 1)], [Vector3(-1, 0, 0), Vector3(0, 1, 0), Vector3(0, 0, -1)],
			[Vector3(0, 1, 0), Vector3(0, 0, 1), Vector3(1, 0, 0)], [Vector3(0, -1, 0), Vector3(0, 0, -1), Vector3(1, 0, 0)],
			[Vector3(0, 0, 1), Vector3(-1, 0, 0), Vector3(0, 1, 0)], [Vector3(0, 0, -1), Vector3(1, 0, 0), Vector3(0, 1, 0)]]
		for f in faces:
			var n: Vector3 = f[0]
			var u: Vector3 = f[1]
			var v: Vector3 = f[2]
			var o := Vector3(n.x * h.x, n.y * h.y, n.z * h.z)
			var du := Vector3(u.x * h.x, u.y * h.y, u.z * h.z)
			var dv := Vector3(v.x * h.x, v.y * h.y, v.z * h.z)
			var q := [o - du - dv, o + du - dv, o + du + dv, o - du + dv]
			for i in [0, 2, 1, 0, 3, 2]:
				st.set_color(Color(vc.r, vc.g, vc.b, metal * 0.55))
				st.set_uv2(Vector2(mode * 2 + rough, em))
				st.set_normal(rot * n)
				st.add_vertex(c + rot * q[i])
	## a cylinder from a to b (capped), radius r
	func cyl(a: Vector3, b: Vector3, r: float, col: int, rough := 0.4, metal := 0.0, seg := 12, em := 0.0, r2 := -1.0) -> void:
		var vc := _vc(col, metal)
		var uv2 := Vector2(rough, em)
		var ax := (b - a).normalized()
		var u := ax.cross(Vector3.UP if absf(ax.y) < 0.9 else Vector3.RIGHT).normalized()
		var v := ax.cross(u)
		var rb := r if r2 < 0 else r2
		for k in seg:
			var t0 := k * TAU / seg
			var t1 := (k + 1) * TAU / seg
			var d0 := u * cos(t0) + v * sin(t0)
			var d1 := u * cos(t1) + v * sin(t1)
			tri(a + d0 * r, b + d1 * rb, b + d0 * rb, d0, vc, uv2)
			tri(a + d0 * r, a + d1 * r, b + d1 * rb, d1, vc, uv2)
			tri(a, a + d1 * r, a + d0 * r, -ax, vc, uv2)
			tri(b, b + d0 * rb, b + d1 * rb, ax, vc, uv2)
	## a hand wheel: rim and spokes, facing along n
	func wheel(c: Vector3, n: Vector3, r: float, col: int, spokes := 4, thick := 0.018) -> void:
		n = n.normalized()
		var u := n.cross(Vector3.UP if absf(n.y) < 0.9 else Vector3.RIGHT).normalized()
		var v := n.cross(u)
		var seg := 14
		for k in seg:
			var p0 := c + (u * cos(k * TAU / seg) + v * sin(k * TAU / seg)) * r
			var p1 := c + (u * cos((k + 1) * TAU / seg) + v * sin((k + 1) * TAU / seg)) * r
			cyl(p0, p1, thick, col, 0.3, 0.9, 6)
		for k in spokes:
			var d := u * cos(k * TAU / spokes + 0.4) + v * sin(k * TAU / spokes + 0.4)
			cyl(c, c + d * r, thick * 0.7, col, 0.3, 0.9, 5)
		cyl(c - n * 0.02, c + n * 0.03, r * 0.18, col, 0.3, 0.9, 10)
	## a textured quad: centre, half-extents along u and v, atlas rect (x, y, w, h in 0..1)
	func quad(c: Vector3, u: Vector3, v: Vector3, rect: Rect2, em := 0.0, rough := 0.3) -> void:
		has_t = true
		var n := u.cross(v).normalized()
		var p := [c - u - v, c + u - v, c + u + v, c - u + v]
		var t := [Vector2(rect.position.x, rect.end.y), Vector2(rect.end.x, rect.end.y), Vector2(rect.end.x, rect.position.y), rect.position]
		for i in [0, 1, 2, 0, 2, 3]:
			tt.set_color(Color(1, 1, 1, 0))
			tt.set_uv(t[i])
			tt.set_uv2(Vector2(rough, em))
			tt.set_normal(n)
			tt.add_vertex(p[i])
	## a round gauge: bezel, textured face, needle
	func gauge(c: Vector3, n: Vector3, r: float, face: Rect2, needle_ang := 0.6, bezel := BRASS) -> void:
		n = n.normalized()
		var u := n.cross(Vector3.UP if absf(n.y) < 0.9 else Vector3.RIGHT).normalized() * -1.0
		var v := u.cross(n) * -1.0
		cyl(c - n * 0.035, c + n * 0.004, r * 1.14, bezel, 0.3, 0.9, 16)
		quad(c + n * 0.006, u * r, v * r, face, 0.12)
		var tip := c + n * 0.012 + (u * sin(needle_ang) + v * cos(needle_ang)) * r * 0.82
		cyl(c + n * 0.012, tip, 0.004, 0x111111, 0.5, 0.0, 4)
	## a lever with a ball knob
	func lever(pivot: Vector3, dir: Vector3, length: float, col: int, knob: int, r := 0.014) -> void:
		var tip := pivot + dir.normalized() * length
		cyl(pivot, tip, r, col, 0.3, 0.8, 8)
		cyl(tip - dir.normalized() * 0.03, tip + dir.normalized() * 0.05, r * 2.6, knob, 0.4, 0.0, 10)
	func mesh() -> ArrayMesh:
		var m := st.commit()
		# On Low and Medium the cab is drawn unshaded with its light baked in: it fills most of the screen, and full
		# lighting on every one of those pixels was what halved the frame rate in the cab on tablets.
		var cheap := LR.quality < 2
		var rm := "cull_disabled, unshaded" if cheap else "cull_disabled"
		var mat := ShaderMaterial.new()
		mat.shader = Mats.lit_shader(rm, false)
		mat.set_shader_parameter("indoor", 1.0)
		mat.render_priority = -127   # draw the cab first, so the scenery hidden behind it is skipped instead of drawn and covered
		if cheap:
			mat.set_shader_parameter("flat_lit", 1.0)
			mat.set_shader_parameter("proc_far", 0.0)   # no grain or rivet bumps worked out per pixel on Low and Medium
		m.surface_set_material(0, mat)
		if has_t:
			tt.commit(m)
			var tm := ShaderMaterial.new()
			tm.shader = Mats.lit_shader(rm, false)
			tm.render_priority = -127
			if cheap:
				tm.set_shader_parameter("flat_lit", 1.0)
				tm.set_shader_parameter("proc_far", 0.0)
			tm.set_shader_parameter("tex", Cabs.atlas())
			tm.set_shader_parameter("use_tex", true)
			tm.set_shader_parameter("indoor", 1.0)
			m.surface_set_material(1, tm)
		return m

# ---------- the painted texture: gauge faces and cab screens ----------
static var _atlas: ImageTexture
const A_PRESS := Rect2(0, 0, 0.25, 0.25)      # white dial, black ticks, red line
const A_VAC := Rect2(0.25, 0, 0.25, 0.25)      # cream dial, two scales
const A_AIR := Rect2(0.5, 0, 0.25, 0.25)       # black dial, white ticks (diesel)
const A_SPEED := Rect2(0.75, 0, 0.25, 0.25)    # black dial with an orange arc
const A_SCREEN1 := Rect2(0, 0.25, 0.5, 0.3)    # train status screen
const A_SCREEN2 := Rect2(0.5, 0.25, 0.5, 0.3)  # speed and brake screen
const A_BUTTONS := Rect2(0, 0.6, 0.5, 0.15)    # row of lit buttons
const A_PLATE := Rect2(0.5, 0.6, 0.5, 0.15)    # brass maker's plate

static func atlas() -> ImageTexture:
	if _atlas:
		return _atlas
	var S := 512
	var im := Image.create(S, S, false, Image.FORMAT_RGBA8)
	im.fill(Color(0.2, 0.2, 0.2))
	_dial(im, Rect2i(0, 0, 128, 128), Color(0.96, 0.95, 0.9), Color(0.08, 0.08, 0.08), Color(0.8, 0.1, 0.08), 0.78)
	_dial(im, Rect2i(128, 0, 128, 128), Color(0.93, 0.89, 0.78), Color(0.12, 0.1, 0.08), Color(0.1, 0.1, 0.5), 0.5)
	_dial(im, Rect2i(256, 0, 128, 128), Color(0.07, 0.07, 0.08), Color(0.92, 0.92, 0.9), Color(0.9, 0.2, 0.1), 0.82)
	_dial(im, Rect2i(384, 0, 128, 128), Color(0.05, 0.06, 0.07), Color(0.9, 0.9, 0.9), Color(1.0, 0.55, 0.1), 0.65, true)
	_screen(im, Rect2i(0, 128, 256, 154), 1)
	_screen(im, Rect2i(256, 128, 256, 154), 2)
	# buttons
	im.fill_rect(Rect2i(0, 307, 256, 77), Color(0.13, 0.14, 0.15))
	var bc := [Color(0.1, 0.75, 0.3), Color(0.95, 0.75, 0.1), Color(0.9, 0.15, 0.1), Color(0.2, 0.5, 0.95), Color(0.9, 0.9, 0.9)]
	for i in 10:
		var x := 10 + (i % 5) * 49
		var y := 314 + (i / 5) * 34
		im.fill_rect(Rect2i(x, y, 40, 26), Color(0.05, 0.05, 0.05))
		im.fill_rect(Rect2i(x + 3, y + 3, 34, 20), bc[(i * 3) % 5] * (0.55 if i % 3 == 0 else 1.0))
	# brass plate
	im.fill_rect(Rect2i(256, 307, 256, 77), Color(0.72, 0.56, 0.24))
	im.fill_rect(Rect2i(262, 313, 244, 65), Color(0.2, 0.16, 0.1))
	for i in 3:
		im.fill_rect(Rect2i(280, 324 + i * 16, 210 - i * 40, 6), Color(0.85, 0.7, 0.35))
	im.generate_mipmaps()
	_atlas = ImageTexture.create_from_image(im)
	return _atlas

static func _dial(im: Image, r: Rect2i, face: Color, ink: Color, red: Color, red_at: float, arc := false) -> void:
	var c := Vector2(r.position) + Vector2(r.size) / 2
	var R := r.size.x / 2.0 - 2
	for y in r.size.y:
		for x in r.size.x:
			var p := Vector2(r.position.x + x, r.position.y + y)
			var d := p.distance_to(c)
			var col := Color(0.25, 0.25, 0.25)
			if d < R:
				col = face
				if d > R - 3:
					col = ink
				var a := fposmod(atan2(p.x - c.x, -(p.y - c.y)) + PI, TAU) / TAU   # 0 at the bottom, clockwise
				var on_scale := a > 0.125 and a < 0.875
				var t := (a - 0.125) / 0.75
				if on_scale:
					var major := absf(fmod(t * 10.0 + 0.5, 1.0) - 0.5) < 0.04
					var minor := absf(fmod(t * 50.0 + 0.5, 1.0) - 0.5) < 0.1
					if (major and d > R * 0.66 and d < R - 5) or (minor and d > R * 0.8 and d < R - 5):
						col = ink
					if t > red_at and d > R * 0.7 and d < R * 0.78:
						col = red
					if arc and d > R * 0.58 and d < R * 0.62 and t < red_at:
						col = red
				if d < R * 0.08:
					col = ink
			im.set_pixel(p.x, p.y, col)
	# a little maker's label under the centre
	im.fill_rect(Rect2i(int(c.x) - 14, int(c.y) + int(R * 0.35), 28, 5), ink * 0.8 + face * 0.2)

static func _screen(im: Image, r: Rect2i, kind: int) -> void:
	var p := r.position
	im.fill_rect(r, Color(0.02, 0.03, 0.05))
	im.fill_rect(Rect2i(p.x + 4, p.y + 4, r.size.x - 8, 18), Color(0.05, 0.22, 0.42))
	for i in 5:
		im.fill_rect(Rect2i(p.x + 8 + i * 48, p.y + 8, 40, 10), Color(0.75, 0.82, 0.9) * (1.0 if i == 0 else 0.5))
	if kind == 1:
		# the train in eight cars, each with door and brake status
		for i in 8:
			var x := p.x + 10 + i * 30
			im.fill_rect(Rect2i(x, p.y + 40, 26, 22), Color(0.6, 0.64, 0.68))
			im.fill_rect(Rect2i(x + 2, p.y + 68, 22, 8), Color(0.1, 0.8, 0.3))
			im.fill_rect(Rect2i(x + 2, p.y + 80, 22, 8), Color(0.1, 0.8, 0.3) if i != 3 else Color(0.95, 0.7, 0.1))
		for i in 4:
			im.fill_rect(Rect2i(p.x + 10, p.y + 100 + i * 12, 150 - i * 25, 6), Color(0.5, 0.6, 0.7))
		im.fill_rect(Rect2i(p.x + 180, p.y + 100, 60, 40), Color(0.05, 0.3, 0.15))
	else:
		# a speed arc and the brake pressures as bars
		var c := Vector2(p.x + 80, p.y + 100)
		for y in range(p.y + 30, p.y + 150):
			for x in range(p.x + 10, p.x + 150):
				var d := Vector2(x, y).distance_to(c)
				var a := atan2(x - c.x, -(y - c.y))
				if d > 52 and d < 60 and a > -2.2 and a < 2.2:
					im.set_pixel(x, y, Color(0.2, 0.85, 0.35) if a < 0.3 else Color(0.25, 0.28, 0.3))
		im.fill_rect(Rect2i(int(c.x) - 18, int(c.y) - 8, 36, 16), Color(0.85, 0.9, 0.95))
		for i in 3:
			im.fill_rect(Rect2i(p.x + 170 + i * 26, p.y + 50, 16, 90), Color(0.15, 0.17, 0.2))
			im.fill_rect(Rect2i(p.x + 170 + i * 26, p.y + 50 + 30 + i * 12, 16, 60 - i * 12), [Color(0.95, 0.75, 0.1), Color(0.2, 0.6, 0.95), Color(0.9, 0.25, 0.15)][i])

## a wall in the plane x = const (or z = const) with rectangular openings, made of strips around them
static func wall(mb: MB, axis: String, at: float, a0: float, a1: float, y0: float, y1: float, holes: Array, col: int, rough := 0.8, mode := 0, th := 0.06, frame := 0x2a2a2a) -> void:
	# holes: [a_min, a_max, y_min, y_max] in the wall's own (a = z for x-walls, a = x for z-walls)
	var cuts_a := [a0, a1]
	var cuts_y := [y0, y1]
	for h in holes:
		cuts_a += [h[0], h[1]]
		cuts_y += [h[2], h[3]]
	cuts_a.sort()
	cuts_y.sort()
	for i in cuts_a.size() - 1:
		for j in cuts_y.size() - 1:
			var am: float = (cuts_a[i] + cuts_a[i + 1]) / 2
			var ym: float = (cuts_y[j] + cuts_y[j + 1]) / 2
			var da: float = cuts_a[i + 1] - cuts_a[i]
			var dy: float = cuts_y[j + 1] - cuts_y[j]
			if da < 0.001 or dy < 0.001:
				continue
			var inside := false
			for h in holes:
				if am > h[0] and am < h[1] and ym > h[2] and ym < h[3]:
					inside = true
			if inside:
				continue
			if axis == "x":
				mb.box(Vector3(at, ym, am), Vector3(th, dy, da), col, rough, mode)
			else:
				mb.box(Vector3(am, ym, at), Vector3(da, dy, th), col, rough, mode)
	for h in holes:   # window frames, all four sides
		var w: float = h[1] - h[0]
		var hh: float = h[3] - h[2]
		if axis == "x":
			for yy in [h[2], h[3]]:
				mb.box(Vector3(at, yy, (h[0] + h[1]) / 2), Vector3(th + 0.04, 0.045, w + 0.04), frame, 0.5, 0, 0, 0.3)
			for aa in [h[0], h[1]]:
				mb.box(Vector3(at, (h[2] + h[3]) / 2, aa), Vector3(th + 0.04, hh, 0.045), frame, 0.5, 0, 0, 0.3)
		else:
			for yy in [h[2], h[3]]:
				mb.box(Vector3((h[0] + h[1]) / 2, yy, at), Vector3(w + 0.04, 0.045, th + 0.04), frame, 0.5, 0, 0, 0.3)
			for aa in [h[0], h[1]]:
				mb.box(Vector3(aa, (h[2] + h[3]) / 2, at), Vector3(0.045, hh, th + 0.04), frame, 0.5, 0, 0, 0.3)

## rivet rows: little domes along a line
static func rivets(mb: MB, a: Vector3, b: Vector3, n: int, out: Vector3, col: int) -> void:
	for k in n:
		var p := a.lerp(b, (k + 0.5) / n)
		mb.box(p + out * 0.006, Vector3(0.022, 0.022, 0.022), col, 0.45, 0, 0, 0.3)

static func build(id: String, eye: Vector3) -> MeshInstance3D:
	var mb := MB.new()
	match id:
		"steam", "bigboy":
			steam_dark = id == "bigboy"
			_steam(mb, eye)
		"diesel": _diesel(mb, eye)
		_: _electric(mb, eye)
	var mi := MeshInstance3D.new()
	mi.mesh = mb.mesh()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# the cab and its lamps live on their own render layer: a lamp here lights only the cab, so the ground, track and
	# train under it aren't drawn over again for every lamp. Low and Medium have no lamps at all (the cab's own fill
	# light in the shader is enough); High adds a warm lamp and, on the footplate, the fire's glow.
	mi.layers = CAB_LAYER
	if LR.quality >= 2:
		var lamp := OmniLight3D.new()
		lamp.position = eye + Vector3(-eye.x * 0.6, 0.35, -0.3)
		lamp.light_color = Color(1.0, 0.82, 0.62) if id in ["steam", "bigboy"] else Color(1.0, 0.95, 0.88)
		lamp.light_energy = 1.1 if id in ["steam", "bigboy"] else 0.7
		lamp.omni_range = 3.4
		lamp.shadow_enabled = false
		lamp.light_cull_mask = CAB_LAYER
		mi.add_child(lamp)
		if id in ["steam", "bigboy"]:
			var fire := OmniLight3D.new()
			fire.position = Vector3(0, eye.y - 1.65 + 0.8, eye.z + 0.25)
			fire.light_color = Color(1.0, 0.55, 0.2)
			fire.light_energy = 0.9
			fire.omni_range = 2.6
			fire.shadow_enabled = false
			fire.light_cull_mask = CAB_LAYER
			mi.add_child(fire)
	return mi

## LNER A3: open-backed cab behind the boiler, spectacle windows either side of the firebox, brass fittings
static func _steam(mb: MB, e: Vector3) -> void:
	var fl := e.y - 1.65
	var ro := e.y + 0.55
	var zf := e.z + 1.05    # spectacle plate
	var zb := e.z - 1.55    # open back toward the tender
	var W := 1.38
	var sd := signf(e.x)    # the driver's side
	var green := 0x22242a if steam_dark else 0x3f7a45   # the Big Boy's cab is Union Pacific black
	var cream := 0x8a8478 if steam_dark else 0xcfc09a
	var zc := (zf + zb) / 2
	# floor: boards with a steel fall plate at the back
	for k in 9:
		var x := -W + (k + 0.5) * (2 * W / 9.0)
		mb.box(Vector3(x, fl - 0.04, zc + 0.2), Vector3(2 * W / 9.0 - 0.012, 0.08, zf - zb - 0.4), 0x5a4632 if k % 2 else 0x634d36, 0.92, 2)
	mb.box(Vector3(0, fl - 0.03, zb + 0.18), Vector3(1.4, 0.04, 0.5), 0x50545a, 0.45, 3, 0, 0.6)
	# roof: arched, lined with cream, a ventilator and a lamp
	for k in 8:
		var a0 := -0.55 + k * 0.1375
		var a1 := a0 + 0.1375
		var y0 := ro - 0.12 + cos(a0 * 1.6) * 0.18
		var y1 := ro - 0.12 + cos(a1 * 1.6) * 0.18
		var x0 := sin(a0) * W * 1.6
		var x1 := sin(a1) * W * 1.6
		var m := Vector3((x0 + x1) / 2, (y0 + y1) / 2, zc - 0.1)
		mb.box(m, Vector3(Vector2(x1 - x0, y1 - y0).length() + 0.01, 0.05, zf - zb + 0.3), cream, 0.75, 0, 0, 0, Basis(Vector3(0, 0, 1), atan2(y1 - y0, x1 - x0)))
	mb.box(Vector3(0, ro + 0.02, zc - 0.2), Vector3(0.5, 0.06, 0.6), 0x8a8478, 0.7)
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 0.6, ro - 0.02, zc), Vector3(0.05, 0.08, zf - zb), WOOD, 0.6, 2)
	mb.cyl(Vector3(0, ro - 0.02, zc + 0.4), Vector3(0, ro - 0.12, zc + 0.4), 0.07, 0xfff0c8, 0.3, 0.0, 10, 1.6)
	# cab sides: solid below the waist, a window at the front, open cut-out behind, wooden arm rests
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zf, fl, ro, [[zb + 0.15, zf - 0.75, fl + 1.05, ro - 0.12], [zf - 0.62, zf - 0.12, fl + 1.2, ro - 0.25]], green, 0.55, 6, 0.06, 0x3a2a1a)
		mb.box(Vector3(sx * (W - 0.06), fl + 1.02, zc), Vector3(0.14, 0.07, zf - zb), WOOD, 0.55, 2)
		rivets(mb, Vector3(sx * (W - 0.035), fl + 0.15, zb + 0.1), Vector3(sx * (W - 0.035), fl + 0.15, zf - 0.1), 14, Vector3(-sx, 0, 0), green)
		mb.cyl(Vector3(sx * (W - 0.1), fl + 0.3, zb + 0.05), Vector3(sx * (W - 0.1), fl + 1.7, zb + 0.05), 0.016, BRASS, 0.25, 0.9, 8)   # grab rails
		mb.box(Vector3(sx * 1.0, fl + 0.62, zb + 0.55), Vector3(0.48, 0.07, 0.42), WOOD, 0.7, 2)   # tip-up seats
		mb.box(Vector3(sx * 1.0, fl + 0.67, zb + 0.55), Vector3(0.44, 0.04, 0.38), 0x3a2418, 0.9)
		mb.cyl(Vector3(sx * 1.2, fl + 0.6, zb + 0.55), Vector3(sx * 1.36, fl + 0.6, zb + 0.55), 0.03, BLACK, 0.5, 0.3)
	# spectacle plate around the firebox, with round-cornered windows
	wall(mb, "z", zf, -W, W, fl, ro, [[0.55, 1.15, fl + 1.55, fl + 2.05], [-1.15, -0.55, fl + 1.55, fl + 2.05]], green, 0.6, 6, 0.06, BRASS)
	# backhead: the round-topped firebox end, black, with the fittings on it
	var bz := zf - 0.34
	mb.box(Vector3(0, fl + 0.85, bz), Vector3(1.6, 1.7, 0.6), 0x2a2a2a, 0.55, 6, 0, 0.2)
	mb.cyl(Vector3(0, fl + 1.7, bz - 0.3), Vector3(0, fl + 1.7, bz + 0.3), 0.8, 0x2a2a2a, 0.55, 0.2, 24)
	mb.box(Vector3(0, fl + 1.98, bz + 0.2), Vector3(1.7, 0.6, 0.4), 0x2a2a2a, 0.55, 6, 0, 0.2)
	var bf := bz - 0.305   # front face of the backhead, toward the crew
	# firehole: a ring, two sliding doors open a crack, the fire behind
	mb.box(Vector3(0, fl + 0.78, bf + 0.01), Vector3(0.62, 0.46, 0.02), 0xff7a1a, 0.5, 0, 4.0)
	mb.box(Vector3(0, fl + 0.78, bf + 0.03), Vector3(0.48, 0.3, 0.01), 0xffc060, 0.5, 0, 5.0)
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 0.2, fl + 0.78, bf - 0.03), Vector3(0.26, 0.5, 0.04), 0x2a2a2a, 0.4, 0, 0, 0.6)
		mb.box(Vector3(sx * 0.3, fl + 0.78, bf - 0.06), Vector3(0.04, 0.06, 0.06), BRASS, 0.3, 0, 0, 0.9)
	mb.box(Vector3(0, fl + 1.07, bf - 0.03), Vector3(0.8, 0.06, 0.05), STEEL, 0.4, 0, 0, 0.8)
	mb.box(Vector3(0, fl + 0.49, bf - 0.03), Vector3(0.8, 0.06, 0.05), STEEL, 0.4, 0, 0, 0.8)
	mb.box(Vector3(0, fl + 0.3, bf - 0.1), Vector3(0.9, 0.06, 0.2), STEEL, 0.5, 0, 0, 0.7)   # firing step
	# gauges: boiler pressure in the middle, vacuum brake and steam heat on the driver's side
	mb.gauge(Vector3(0, fl + 2.08, bf - 0.03), Vector3(0, 0, -1), 0.13, A_PRESS, 1.5)
	mb.gauge(Vector3(sd * 0.42, fl + 1.86, bf - 0.03), Vector3(-sd * 0.25, 0, -1), 0.1, A_VAC, 0.2)
	mb.gauge(Vector3(-sd * 0.42, fl + 1.86, bf - 0.03), Vector3(sd * 0.25, 0, -1), 0.08, A_PRESS, -0.6)
	mb.quad(Vector3(0, fl + 1.48, bf - 0.012), Vector3(0.16, 0, 0), Vector3(0, 0.045, 0), A_PLATE, 0.0, 0.3)
	# water gauge glasses with brass frames and shut-off cocks, either side of the firehole
	for sx in [-1, 1]:
		var gx: float = sx * 0.6
		mb.box(Vector3(gx, fl + 1.3, bf - 0.04), Vector3(0.11, 0.55, 0.05), BRASS, 0.3, 0, 0, 0.9)
		mb.box(Vector3(gx, fl + 1.3, bf - 0.07), Vector3(0.05, 0.46, 0.02), 0xd8e8f0, 0.05, 0, 0.12)
		mb.box(Vector3(gx, fl + 1.22, bf - 0.075), Vector3(0.04, 0.3, 0.015), 0x6a8a9a, 0.05, 0, 0.1)   # the water level
		for yy in [fl + 1.58, fl + 1.02]:
			mb.cyl(Vector3(gx, yy, bf - 0.03), Vector3(gx, yy, bf - 0.12), 0.025, BRASS, 0.3, 0.9, 8)
			mb.lever(Vector3(gx, yy, bf - 0.12), Vector3(sx, 0, 0), 0.09, BRASS, BLACK, 0.008)
	# the steam fountain on top: a manifold with a row of valve hand wheels for injectors, blower, ejector
	var fy := fl + 2.32
	mb.cyl(Vector3(-0.42, fy, bf + 0.05), Vector3(0.42, fy, bf + 0.05), 0.06, BRASS, 0.28, 0.9, 12)
	for k in 5:
		var x := -0.36 + k * 0.18
		mb.cyl(Vector3(x, fy, bf + 0.05), Vector3(x, fy, bf - 0.12), 0.022, BRASS, 0.3, 0.9, 8)
		mb.wheel(Vector3(x, fy, bf - 0.14), Vector3(0, 0, -1), 0.055, 0x8a2a1a if k % 2 else 0x2a2a2a, 4, 0.008)
	# copper and brass pipe runs over the backhead and down the sides
	for sx in [-1, 1]:
		mb.cyl(Vector3(sx * 0.42, fy, bf + 0.02), Vector3(sx * 0.5, fl + 2.0, bf - 0.015), 0.016, COPPER, 0.35, 0.9, 8)
		mb.cyl(Vector3(sx * 0.5, fl + 2.0, bf - 0.015), Vector3(sx * 0.5, fl + 1.62, bf - 0.015), 0.016, COPPER, 0.35, 0.9, 8)
		mb.cyl(Vector3(sx * 0.74, fl + 1.0, bf + 0.02), Vector3(sx * 0.74, fl + 0.1, bf), 0.022, COPPER, 0.35, 0.9, 8)
	mb.cyl(Vector3(-0.5, fl + 1.66, bf - 0.03), Vector3(0.5, fl + 1.66, bf - 0.03), 0.018, COPPER, 0.35, 0.9, 8)
	# regulator: a long brass handle pivoting on the backhead, reaching across to the driver
	var rp := Vector3(0.0, fl + 1.95, bf - 0.08)
	mb.cyl(rp, rp + Vector3(0, 0, 0.08), 0.05, BRASS, 0.25, 0.9, 12)
	mb.lever(rp, Vector3(sd * 0.7, -0.75, -0.12), 0.42, BRASS, BLACK, 0.017)
	# driver's side: vacuum brake handle, screw reverser on its pedestal with the cut-off scale, sanding lever
	var dx := sd * 0.95
	mb.box(Vector3(dx, fl + 1.42, bf - 0.08), Vector3(0.16, 0.22, 0.14), 0x2a2a2a, 0.45, 0, 0, 0.6)
	mb.lever(Vector3(dx, fl + 1.48, bf - 0.15), Vector3(-sd * 0.3, 0.2, -1.0), 0.24, STEEL, 0x7a1a12, 0.012)
	var rz := zf - 0.82
	mb.box(Vector3(dx + sd * 0.05, fl + 0.5, rz), Vector3(0.18, 1.0, 0.2), 0x23262a, 0.5, 6, 0, 0.4)
	mb.box(Vector3(dx + sd * 0.05, fl + 1.02, rz), Vector3(0.24, 0.08, 0.26), BRASS, 0.3, 0, 0, 0.9)
	mb.wheel(Vector3(dx + sd * 0.05, fl + 1.12, rz - 0.18), Vector3(0, 0.25, -1), 0.17, 0x2a2a2a, 3, 0.016)
	mb.cyl(Vector3(dx + sd * 0.05, fl + 1.12, rz - 0.18), Vector3(dx + sd * 0.05, fl + 1.12, rz + 0.3), 0.022, STEEL, 0.3, 0.8, 8)
	mb.quad(Vector3(dx - sd * 0.06, fl + 1.07, rz), Vector3(0, 0, 0.1), Vector3(0, 0.035, 0), A_PLATE, 0.0, 0.3)
	mb.lever(Vector3(dx, fl + 0.05, rz + 0.25), Vector3(0, 1, -0.15), 0.6, STEEL, BLACK, 0.012)   # sander
	# whistle handle and the fireman's injector levers on the other side
	mb.lever(Vector3(sd * 0.3, fl + 2.42, bf - 0.05), Vector3(sd * 0.2, -0.3, -1), 0.2, BRASS, 0xe8e0c8, 0.01)
	for k in 2:
		mb.lever(Vector3(-sd * (0.95 - k * 0.12), fl + 0.6, bf - 0.05), Vector3(0, 0.6, -1), 0.3, STEEL, 0x7a1a12, 0.011)
	# tender front beyond the fall plate: shovelling plate, coal doors, tool boxes, the coal
	var tz := zb - 0.35
	mb.box(Vector3(0, fl + 0.5, tz - 0.15), Vector3(2 * W - 0.1, 1.0, 0.08), green, 0.55, 6)
	mb.box(Vector3(0, fl + 0.6, tz - 0.05), Vector3(0.7, 0.5, 0.05), 0x50545a, 0.45, 3, 0, 0.6)
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 0.95, fl + 1.2, tz - 0.25), Vector3(0.6, 0.9, 0.3), green, 0.55, 6)
		mb.box(Vector3(sx * 0.95, fl + 1.66, tz - 0.25), Vector3(0.62, 0.04, 0.32), BLACK, 0.5)
	var R := RandomNumberGenerator.new()
	R.seed = 7
	mb.box(Vector3(0, fl + 1.0, tz - 0.6), Vector3(1.3, 0.6, 0.7), 0x121214, 0.6)
	for k in 60:
		var c := Vector3(R.randf_range(-0.62, 0.62), fl + 1.3 + R.randf() * 0.25, tz - 0.3 - R.randf() * 0.6)
		var s := 0.05 + R.randf() * 0.07
		mb.box(c, Vector3(s, s * 0.8, s * 1.1), 0x0e0e10 if k % 2 else 0x222226, 0.3 + R.randf() * 0.3, 0, 0, 0.2, Basis.from_euler(Vector3(R.randf() * 3, R.randf() * 3, R.randf() * 3)))
	# the shovel, leaning on the tender
	mb.cyl(Vector3(-sd * 0.55, fl + 0.05, tz + 0.05), Vector3(-sd * 0.5, fl + 1.0, tz - 0.05), 0.016, WOOD, 0.6, 0.0, 6)
	mb.box(Vector3(-sd * 0.56, fl + 0.12, tz + 0.06), Vector3(0.26, 0.3, 0.03), 0x3a3c3e, 0.4, 0, 0, 0.7, Basis(Vector3(1, 0, 0), 0.08))

## EMD FT: a high cab behind the nose, two-pane windscreen, control stand on the left of the engineer
static func _diesel(mb: MB, e: Vector3) -> void:
	var fl := e.y - 1.55
	var ro := e.y + 0.75
	var zf := e.z + 1.0
	var zb := e.z - 1.65
	var W := 1.48
	var sd := signf(e.x)
	var wall_c := 0x8a9a80
	var low_c := 0x5c6a56
	var zc := (zf + zb) / 2
	# floor: rubber matting with treads; ceiling light cream
	mb.box(Vector3(0, fl - 0.04, zc), Vector3(2 * W, 0.08, zf - zb), 0x2c2c2a, 0.95)
	for k in 14:
		mb.box(Vector3(e.x, fl + 0.003, zb + 0.3 + k * 0.17), Vector3(0.9, 0.01, 0.05), 0x222220, 0.95)
	mb.box(Vector3(0, ro + 0.04, zc), Vector3(2 * W, 0.08, zf - zb), 0xe2dccb, 0.8)
	mb.cyl(Vector3(0, ro, zc), Vector3(0, ro - 0.08, zc), 0.12, 0xfff4d8, 0.3, 0.0, 12, 1.4)
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zf, fl, ro, [[zb + 0.5, zf - 0.25, fl + 1.15, ro - 0.2]], wall_c, 0.65, 6, 0.06, 0x2a2e2a)
		mb.box(Vector3(sx * (W - 0.04), fl + 0.5, zc), Vector3(0.03, 1.0, zf - zb), low_c, 0.7, 6)
		mb.box(Vector3(sx * (W - 0.07), fl + 1.12, zc + 0.3), Vector3(0.1, 0.06, 1.6), 0x3a2a1a, 0.6, 2)   # arm rest
		rivets(mb, Vector3(sx * (W - 0.035), ro - 0.1, zb + 0.1), Vector3(sx * (W - 0.035), ro - 0.1, zf - 0.1), 16, Vector3(-sx, 0, 0), wall_c)
	wall(mb, "z", zf, -W, W, fl, ro, [[0.08, W - 0.15, fl + 1.2, ro - 0.12], [-W + 0.15, -0.08, fl + 1.2, ro - 0.12]], wall_c, 0.65, 6, 0.06, 0x2a2e2a)
	wall(mb, "z", zb, -W, W, fl, ro, [[-0.4, 0.4, fl, fl + 2.0]], wall_c, 0.65, 6)
	mb.box(Vector3(0, fl + 1.0, zb + 0.03), Vector3(0.82, 2.02, 0.04), 0x5a6a54, 0.6, 6)   # engine-room door
	mb.box(Vector3(0, fl + 1.55, zb + 0.06), Vector3(0.4, 0.45, 0.02), 0x15191c, 0.05, 0, 0.05)
	mb.cyl(Vector3(-0.3, fl + 1.0, zb + 0.06), Vector3(-0.3, fl + 1.0, zb + 0.14), 0.025, STEEL, 0.3, 0.9)
	# windscreen: centre post, wipers, sun visors
	for sx in [-1, 1]:
		mb.cyl(Vector3(sx * 0.7, ro - 0.14, zf - 0.03), Vector3(sx * 0.7 + 0.1, fl + 1.3, zf - 0.03), 0.008, 0x111111, 0.5, 0.0, 5)
		mb.box(Vector3(sx * 0.75, ro - 0.08, zf - 0.15), Vector3(0.6, 0.02, 0.25), 0x2a3a2c, 0.5, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.35))
	# the dashboard under the windscreen with gauges: main reservoir/brake pipe, speed, load
	mb.box(Vector3(0, fl + 1.12, zf - 0.3), Vector3(2 * W, 0.16, 0.6), 0x4a5248, 0.6, 6)
	mb.box(Vector3(0, fl + 0.5, zf - 0.08), Vector3(2 * W, 1.0, 0.1), low_c, 0.7, 6)
	var gz := zf - 0.5
	var gp := Vector3(e.x, fl + 1.25, gz)
	mb.box(gp + Vector3(0, 0, 0.06), Vector3(0.95, 0.3, 0.06), 0x3a4038, 0.5, 6, 0, 0.0, Basis(Vector3(1, 0, 0), -0.35))
	var gn := Vector3(0, 0.34, -1)
	mb.gauge(gp + Vector3(sd * 0.3, 0.02, 0.0), gn, 0.1, A_AIR, 0.9, STEEL)
	mb.gauge(gp + Vector3(0, 0.02, 0.0), gn, 0.12, A_SPEED, -0.5, STEEL)
	mb.gauge(gp + Vector3(-sd * 0.3, 0.02, 0.0), gn, 0.1, A_AIR, -0.3, STEEL)
	# control stand at the engineer's side: throttle quadrant, reverser, dynamic brake
	var cs := Vector3(e.x + sd * 0.5, fl + 0.6, e.z + 0.3)
	mb.box(cs, Vector3(0.36, 1.2, 0.62), 0x4a5248, 0.55, 6)
	mb.box(cs + Vector3(0, 0.62, 0), Vector3(0.4, 0.05, 0.66), 0x1e2022, 0.5)
	mb.box(cs + Vector3(0, 0.66, 0), Vector3(0.05, 0.05, 0.5), 0x8a8a84, 0.4, 0, 0, 0.6)   # notched quadrant
	mb.lever(cs + Vector3(0, 0.66, 0.1), Vector3(-sd * 0.2, 1, 0.35), 0.24, STEEL, BLACK, 0.012)   # throttle
	mb.lever(cs + Vector3(sd * 0.1, 0.66, -0.15), Vector3(-sd * 0.3, 1, -0.2), 0.16, STEEL, 0x7a1a12, 0.012)   # reverser
	mb.lever(cs + Vector3(-sd * 0.1, 0.66, -0.25), Vector3(0, 1, 0.1), 0.14, STEEL, 0xb8901a, 0.01)
	# brake stand on the other hand: automatic and independent brake valves
	var bs := Vector3(e.x - sd * 0.55, fl + 0.55, e.z + 0.45)
	mb.cyl(bs - Vector3(0, 0.55, 0), bs + Vector3(0, 0.45, 0), 0.06, 0x2a2e30, 0.5, 0.5, 10)
	for k in 2:
		var bv := bs + Vector3(0, 0.45 + k * 0.16, 0)
		mb.cyl(bv, bv + Vector3(0, 0.1, 0), 0.09 - k * 0.015, 0x3a3e40, 0.45, 0.6, 14)
		mb.lever(bv + Vector3(0, 0.1, 0), Vector3(sd * 0.6, 0.1, -0.8), 0.28 - k * 0.06, STEEL, BLACK, 0.012)
	# horn valve handle and bell rope over the windscreen
	mb.lever(Vector3(e.x, ro - 0.08, zf - 0.4), Vector3(0, -1, 0.2), 0.22, STEEL, BLACK, 0.01)
	mb.cyl(Vector3(-W + 0.2, ro - 0.12, zc), Vector3(W - 0.2, ro - 0.12, zc), 0.008, 0xd8c8a0, 0.9, 0.0, 4)
	# seats: engineer's and fireman's, padded with backs, on columns
	for sx in [-1, 1]:
		var sp := Vector3(sx * absf(e.x), fl, e.z - 0.35)
		mb.cyl(sp, sp + Vector3(0, 0.48, 0), 0.04, 0x2a2a2a, 0.5, 0.6, 8)
		mb.box(sp + Vector3(0, 0.52, 0), Vector3(0.5, 0.1, 0.48), 0x4a3424, 0.85)
		mb.box(sp + Vector3(0, 0.9, -0.24), Vector3(0.48, 0.62, 0.09), 0x4a3424, 0.85, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.12))
	# a cab heater and the fire extinguisher
	mb.box(Vector3(-sd * 1.1, fl + 0.25, zb + 0.4), Vector3(0.4, 0.5, 0.25), 0x3a3e3a, 0.6, 6)
	mb.cyl(Vector3(sd * 1.25, fl + 0.02, zb + 0.3), Vector3(sd * 1.25, fl + 0.55, zb + 0.3), 0.07, 0xb01a12, 0.35, 0.1, 12)

## Waratah: a modern cab with a wide windscreen, a wraparound desk with screens and the master controller
static func _electric(mb: MB, e: Vector3) -> void:
	var fl := e.y - 1.6
	var ro := e.y + 0.65
	var zf := e.z + 0.95
	var zb := e.z - 1.5
	var W := 1.45
	var sd := signf(e.x)
	var wc := 0xd4d8dc
	var zc := (zf + zb) / 2
	mb.box(Vector3(0, fl - 0.04, zc), Vector3(2 * W, 0.08, zf - zb), 0x2e3236, 0.95)
	mb.box(Vector3(0, ro + 0.04, zc), Vector3(2 * W, 0.08, zf - zb), 0xe8eaec, 0.6)
	mb.box(Vector3(0, ro - 0.01, zc), Vector3(1.0, 0.02, 0.5), 0xfffcf0, 0.3, 0, 1.2)   # ceiling light panel
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zf, fl, ro, [[zb + 0.3, zf - 0.3, fl + 1.1, ro - 0.15]], wc, 0.55, 6, 0.06, 0x3a3e42)
		mb.box(Vector3(sx * (W - 0.04), fl + 0.55, zc), Vector3(0.03, 1.1, zf - zb), 0x8a9096, 0.6, 6)
	# windscreen surround, roller blinds, wiper
	wall(mb, "z", zf, -W, W, fl, ro, [[-W + 0.12, W - 0.12, fl + 1.05, ro - 0.1]], 0x2b2f33, 0.5, 6)
	mb.box(Vector3(0, ro - 0.12, zf - 0.08), Vector3(2 * W - 0.3, 0.12, 0.1), 0x3a3e42, 0.5)
	mb.box(Vector3(e.x, ro - 0.22, zf - 0.1), Vector3(0.9, 0.12, 0.02), 0x2a2e32, 0.7, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.1))
	mb.cyl(Vector3(-0.2, fl + 1.1, zf - 0.04), Vector3(0.4, ro - 0.2, zf - 0.04), 0.01, 0x111111, 0.5, 0.0, 5)
	wall(mb, "z", zb, -W, W, fl, ro, [[-0.45, 0.45, fl, fl + 2.0]], wc, 0.55, 6)
	mb.box(Vector3(0, fl + 1.0, zb + 0.03), Vector3(0.88, 2.0, 0.04), 0xb8bcc0, 0.5, 6)
	# the desk: a sloped wraparound console
	var dz := zf - 0.5
	mb.box(Vector3(0, fl + 0.45, zf - 0.35), Vector3(2 * W, 0.9, 0.6), 0x50565c, 0.65, 6)
	mb.box(Vector3(0, fl + 1.0, dz + 0.12), Vector3(2 * W - 0.1, 0.08, 0.86), 0x5e646a, 0.55, 6, 0, 0.0, Basis(Vector3(1, 0, 0), -0.1))
	# screens: train management on one side, speed and brakes on the other, buttons between
	var sn := Vector3(0, 0.55, -1).normalized()
	for k in 2:
		var c := Vector3(e.x + (0.33 if k == 0 else -0.33) * sd, fl + 1.17, zf - 0.34)
		var tilt := Basis(Vector3(1, 0, 0), 0.5)   # leaning back toward the driver
		mb.box(c, Vector3(0.46, 0.32, 0.04), 0x15181b, 0.3, 0, 0, 0.0, tilt)
		mb.box(c + tilt * Vector3(0, -0.12, 0.08), Vector3(0.1, 0.12, 0.12), 0x2a2e32, 0.5, 0, 0, 0.0)
		mb.quad(c + tilt * Vector3(0, 0, -0.023), tilt * Vector3(-0.2, 0, 0), tilt * Vector3(0, 0.14, 0), A_SCREEN1 if k == 0 else A_SCREEN2, 1.1)
	mb.quad(Vector3(e.x, fl + 1.03, dz + 0.05), Vector3(0.22, 0, 0), Vector3(0, 0.04, -0.06), A_BUTTONS, 0.9)
	mb.quad(Vector3(-e.x, fl + 1.04, dz + 0.12), Vector3(0.22, 0, 0), Vector3(0, 0.04, -0.06), A_BUTTONS, 0.9)
	# the combined power/brake controller (a T-handle) under the driver's left hand, deadman pedal
	var mc := Vector3(e.x + sd * 0.42, fl + 1.02, e.z + 0.45)
	mb.box(mc, Vector3(0.16, 0.06, 0.34), 0x1a1c1e, 0.5)
	mb.box(mc + Vector3(0, 0.035, 0), Vector3(0.025, 0.02, 0.28), 0x555a5e, 0.4, 0, 0, 0.5)
	mb.cyl(mc + Vector3(0, 0.03, 0.05), mc + Vector3(0, 0.2, 0.08), 0.016, 0x2a2a2a, 0.4, 0.5, 8)
	mb.cyl(mc + Vector3(-0.07, 0.2, 0.08), mc + Vector3(0.07, 0.2, 0.08), 0.022, 0xffc20e, 0.5, 0.0, 10)
	mb.box(Vector3(e.x, fl + 0.06, e.z + 0.55), Vector3(0.3, 0.05, 0.22), 0x3a3a3a, 0.7, 0, 0, 0.0, Basis(Vector3(1, 0, 0), -0.3))
	# radio handset and the horn button
	mb.box(Vector3(-e.x * 0.2, fl + 1.06, dz + 0.1), Vector3(0.08, 0.04, 0.22), 0x1a1a1a, 0.5)
	mb.cyl(Vector3(e.x - sd * 0.45, fl + 1.02, dz + 0.15), Vector3(e.x - sd * 0.45, fl + 1.05, dz + 0.15), 0.035, 0xd02a1a, 0.4)
	# the driver's seat: a high-backed seat in Sydney Trains blue on a column, and a jump seat
	var sp := Vector3(e.x, fl, e.z - 0.25)
	mb.cyl(sp, sp + Vector3(0, 0.45, 0), 0.05, 0x2a2a2a, 0.5, 0.6, 10)
	mb.box(sp + Vector3(0, 0.5, 0), Vector3(0.54, 0.12, 0.52), 0x1f2a44, 0.9)
	mb.box(sp + Vector3(0, 1.0, -0.27), Vector3(0.52, 0.85, 0.12), 0x1f2a44, 0.9, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.12))
	mb.box(sp + Vector3(0, 1.48, -0.3), Vector3(0.3, 0.16, 0.1), 0x1f2a44, 0.9)
	for sx in [-1, 1]:
		mb.box(sp + Vector3(sx * 0.32, 0.72, -0.02), Vector3(0.06, 0.05, 0.36), 0x2a2a2a, 0.6)
	mb.box(Vector3(-e.x, fl + 0.6, zb + 0.35), Vector3(0.45, 0.06, 0.35), 0x3a3e44, 0.8)
