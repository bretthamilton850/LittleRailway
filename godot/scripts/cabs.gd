class_name Cabs
## Driver's cab interiors, built around each engine's eye position (vehicle space: +z forward, +x left, y up from the rail).
## The outside of the engine is only seen from outside, so the cab needs its own walls, roof, windows and controls.
## Geometry is vertex-coloured boxes, cylinders and wheels; gauge faces and screens come from a small texture
## painted at start-up, so the whole cab is two draw calls.

const CAB_LAYER := 2   # render layer 2: the cab interiors

# colours
const BRASS := 0x9a8650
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
	## a round face cut from a square of the atlas: a fan of triangles, so the grey corners of the square never show
	func disc(c: Vector3, u: Vector3, v: Vector3, rect: Rect2, em := 0.0, rough := 0.3, seg := 24) -> void:
		has_t = true
		var n := u.cross(v).normalized()
		var tc := rect.get_center()
		var tr := rect.size * 0.5 * 0.92   # just inside the painted rim, clear of the grey around it
		for k in seg:
			var a0 := k * TAU / seg
			var a1 := (k + 1) * TAU / seg
			var ps := [c, c + u * cos(a0) + v * sin(a0), c + u * cos(a1) + v * sin(a1)]
			var ts := [tc, tc + Vector2(cos(a0) * tr.x, -sin(a0) * tr.y), tc + Vector2(cos(a1) * tr.x, -sin(a1) * tr.y)]
			for i in 3:
				tt.set_color(Color(1, 1, 1, 0))
				tt.set_uv(ts[i])
				tt.set_uv2(Vector2(rough, em))
				tt.set_normal(n)
				tt.add_vertex(ps[i])
	## a round gauge: bezel, textured face, needle
	func gauge(c: Vector3, n: Vector3, r: float, face: Rect2, needle_ang := 0.6, bezel := BRASS) -> void:
		n = n.normalized()
		var u := n.cross(Vector3.UP if absf(n.y) < 0.9 else Vector3.RIGHT).normalized() * -1.0
		var v := u.cross(n) * -1.0
		cyl(c - n * 0.035, c + n * 0.004, r * 1.14, bezel, 0.3, 0.9, 16)
		disc(c + n * 0.006, u * r, v * r, face, 0.12)
		var tip := c + n * 0.012 + (u * sin(needle_ang) + v * cos(needle_ang)) * r * 0.82
		cyl(c + n * 0.012, tip, 0.004, 0x111111, 0.5, 0.0, 4)
	## a lever with a ball knob
	func lever(pivot: Vector3, dir: Vector3, length: float, col: int, knob: int, r := 0.014) -> void:
		var tip := pivot + dir.normalized() * length
		cyl(pivot, tip, r, col, 0.3, 0.8, 8)
		cyl(tip - dir.normalized() * 0.03, tip + dir.normalized() * 0.05, r * 2.6, knob, 0.4, 0.0, 10)
	## a ball (a black knob on a controller handle)
	func ball(c: Vector3, r: float, col: int, rough := 0.4, metal := 0.0) -> void:
		var vc := _vc(col, metal)
		var uv2 := Vector2(rough, 0.0)
		var nu := 12
		var nv := 8
		for i in nv:
			for j in nu:
				var p := []
				for q in [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]:
					var th: float = PI * q[0] / nv
					var ph: float = TAU * q[1] / nu
					p.append(Vector3(sin(th) * cos(ph), cos(th), sin(th) * sin(ph)))
				tri(c + p[0] * r, c + p[2] * r, c + p[1] * r, (p[0] + p[1] + p[2]).normalized(), vc, uv2)
				tri(c + p[0] * r, c + p[3] * r, c + p[2] * r, (p[0] + p[2] + p[3]).normalized(), vc, uv2)
	## for outside parts seen from the cab (the Shinkansen's nose): lit like the rest of the scenery, not the cab
	func mesh_outdoor() -> ArrayMesh:
		var m := st.commit()
		var mat := ShaderMaterial.new()
		mat.shader = Mats.lit_shader("cull_disabled", false)
		m.surface_set_material(0, mat)
		return m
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
			tm.set_shader_parameter("tex", Cabs._gp40_atlas() if Cabs.own_atlas == "gp40" else (Cabs._fb_atlas() if Cabs.own_atlas == "fortescue" else (Cabs._ct7_atlas() if Cabs.own_atlas == "cta7000" else (Cabs._ice_atlas() if Cabs.own_atlas == "ice3" else (Cabs._e5_atlas() if Cabs.own_atlas in ["e5", "e6"] else Cabs.atlas())))))
			tm.set_shader_parameter("use_tex", true)
			tm.set_shader_parameter("indoor", 1.0)
			m.surface_set_material(1, tm)
		return m

# ---------- the painted texture: gauge faces and cab screens ----------
static var _atlas: ImageTexture
const A_PRESS := Rect2(0, 0, 0.125, 0.125)      # white dial, black ticks, red line
const A_VAC := Rect2(0.125, 0, 0.125, 0.125)      # cream dial, two scales
const A_AIR := Rect2(0.25, 0, 0.125, 0.125)       # black dial, white ticks (diesel)
const A_SPEED := Rect2(0.375, 0, 0.125, 0.125)    # black dial with an orange arc
const A_SCREEN1 := Rect2(0, 0.125, 0.25, 0.15)    # train status screen
const A_SCREEN2 := Rect2(0.25, 0.125, 0.25, 0.15)  # speed and brake screen
const A_BUTTONS := Rect2(0, 0.3, 0.25, 0.075)    # row of lit buttons
const A_PLATE := Rect2(0.25, 0.3, 0.25, 0.075)    # brass maker's plate
const A_AWS := Rect2(0, 0.39, 0.0625, 0.0625)    # the AWS "sunflower": black, or yellow and black when warning
const A_WHITE := Rect2(0.0625, 0.39, 0.0625, 0.0625)   # BR white speedometer face
const A_ATC := Rect2(0.125, 0.39, 0.0625, 0.0625)     # Shinkansen ATC speedometer: black, with the signal lamps round the rim
const A_GSPEED := Rect2(0.1875, 0.390625, 0.109375, 0.109375)   # G class: the digital speedometer screen, green arc on navy
const A_TABLET := Rect2(0.296875, 0.390625, 0.203125, 0.109375) # G class: the driver's touch screen, a grid of icons
const A_LEDPANEL := Rect2(0, 0.453125, 0.1875, 0.046875)     # a black push-button panel with lit legends and an amber readout
const A_LCD := Rect2(0, 0.27734375, 0.125, 0.021484375)      # a small green-on-black LCD line (the W's traction display)
const A_WTCMS := Rect2(0, 0.5, 0.25, 0.171875)              # Waratah: the train management screen (bar graphs, speed dial)
const A_WLIGHT := Rect2(0.25, 0.5, 0.25, 0.171875)            # Waratah: the lighting and systems screen, a grid of green fields
const A_WBTN := Rect2(0, 0.671875, 0.125, 0.15625)           # Waratah: a black panel of round coloured push buttons
const A_WLIT := Rect2(0.125, 0.671875, 0.046875, 0.15625)     # Waratah: a column of lit square buttons
const A_WCOL := Rect2(0.171875, 0.671875, 0.0625, 0.15625)    # Waratah: a column of small black buttons
const A_WBTN2 := Rect2(0.234375, 0.671875, 0.125, 0.15625)    # Waratah: the right-hand panel, a small display over buttons
const A_WRADIO := Rect2(0.359375, 0.671875, 0.140625, 0.09375)   # Waratah: the radio's display and keys
const A_RDMI := Rect2(0, 0.828125, 0.140625, 0.125)          # Re 460: the ETCS screen, a speed dial on pale grey in a ring of keys
const A_RGSM := Rect2(0.140625, 0.828125, 0.140625, 0.125)    # Re 460: the GSM-R radio screen
const A_RBARS := Rect2(0.28125, 0.828125, 0.09375, 0.125)     # Re 460: two bar gauges (line volts, current) over a small LCD
const A_RKEYS := Rect2(0.375, 0.828125, 0.125, 0.09375)       # Re 460: the keypad
const A_RPANEL := Rect2(0.375, 0.921875, 0.125, 0.078125)     # Re 460: the panel beside the ETCS screen: label, LCD, buttons
const A_RDIAL := Rect2(0.359375, 0.765625, 0.0625, 0.0625)    # Re 460: the wiper switch's scale

static func atlas() -> ImageTexture:
	if _atlas:
		return _atlas
	var S := 512
	var im := Image.create(2 * S, 2 * S, false, Image.FORMAT_RGBA8)   # the lower half: the Waratah's and Re 460's; the right half: the GP9's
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
	# AWS sunflower: eight yellow petals on black
	var ac := Vector2(32, 431)
	for y in range(400, 464):
		for x in range(0, 64):
			var d := Vector2(x, y).distance_to(ac)
			var col := Color(0.25, 0.25, 0.25)
			if d < 30:
				col = Color(0.03, 0.03, 0.03)
				var a := atan2(y - ac.y, x - ac.x)
				if d > 8 and d < 26 and fmod(a + TAU + PI / 8, PI / 4) < PI / 8:
					col = Color(0.98, 0.8, 0.05)
			im.set_pixel(x, y, col)
	_dial(im, Rect2i(64, 400, 64, 64), Color(0.95, 0.95, 0.93), Color(0.05, 0.05, 0.05), Color(0.85, 0.1, 0.08), 0.9)
	_dial(im, Rect2i(128, 400, 64, 64), Color(0.04, 0.05, 0.06), Color(0.9, 0.92, 0.95), Color(0.95, 0.5, 0.1), 0.9)
	for k in 14:   # the ATC signal lamps: green up to the permitted speed, one lit orange
		var a := lerpf(PI * 0.75, PI * 2.25, k / 13.0)
		var p := Vector2(160, 432) + Vector2(cos(a), sin(a)) * 27
		var col := Color(0.1, 0.85, 0.3) if k < 12 else (Color(1.0, 0.55, 0.1) if k == 12 else Color(0.25, 0.25, 0.25))
		for dy in range(-2, 3):
			for dx in range(-2, 3):
				im.set_pixel(clampi(int(p.x) + dx, 128, 191), clampi(int(p.y) + dy, 400, 463), col)
	# brass plate
	im.fill_rect(Rect2i(256, 307, 256, 77), Color(0.72, 0.56, 0.24))
	im.fill_rect(Rect2i(262, 313, 244, 65), Color(0.2, 0.16, 0.1))
	for i in 3:
		im.fill_rect(Rect2i(280, 324 + i * 16, 210 - i * 40, 6), Color(0.85, 0.7, 0.35))
	_gspeed(im, Rect2i(192, 400, 112, 112))
	_tablet(im, Rect2i(304, 400, 208, 112))
	_ledpanel(im, Rect2i(0, 464, 192, 48))
	_lcd(im, Rect2i(0, 284, 128, 22))
	_wr_paint(im)
	_r4_paint(im)
	_gp_paint(im)
	_f7_paint(im)
	_tgv_paint(im)
	_c71_paint(im)
	_nr_paint(im)
	im.generate_mipmaps()
	_atlas = ImageTexture.create_from_image(im)
	return _atlas

## a filled round dot, for buttons and lamps
static func _dot(im: Image, c: Vector2i, r: int, col: Color) -> void:
	for y in range(-r, r + 1):
		for x in range(-r, r + 1):
			if x * x + y * y <= r * r:
				im.set_pixel(c.x + x, c.y + y, col)

## the Waratah's screens and panels, in the lower half of the atlas (from a photo of an A set's cab)
static func _wr_paint(im: Image) -> void:
	var ink := Color(0.85, 0.88, 0.92)
	var navy := Color(0.04, 0.07, 0.14)
	var key := Color(0.16, 0.36, 0.72)
	# the train management screen: a title bar, four bar graphs (line voltage, brake effort, air, current), the speed
	# dial with its red overspeed band and the figure in a box, soft keys along the bottom
	im.fill_rect(Rect2i(0, 512, 256, 176), Color(0.02, 0.02, 0.03))
	im.fill_rect(Rect2i(4, 516, 248, 168), navy)
	im.fill_rect(Rect2i(4, 516, 248, 14), Color(0.12, 0.18, 0.3))
	for k in 6:
		im.fill_rect(Rect2i(10 + k * 26, 521, 18 - (k % 2) * 6, 4), ink)
	var bars := [0.72, 0.55, 0.85, 0.4]
	var bcol := [Color(0.35, 0.85, 0.35), Color(0.95, 0.85, 0.25), Color(0.6, 0.85, 0.95), Color(0.95, 0.6, 0.2)]
	for k in 4:
		var x0 := 12 + k * 22
		im.fill_rect(Rect2i(x0, 540, 16, 104), Color(0.5, 0.55, 0.6))
		im.fill_rect(Rect2i(x0 + 2, 542, 12, 100), Color(0.03, 0.05, 0.1))
		var hb := int(100.0 * float(bars[k]))
		im.fill_rect(Rect2i(x0 + 2, 642 - hb, 12, hb), bcol[k])
		im.fill_rect(Rect2i(x0, 648, 16, 4), ink)
	var c := Vector2(184, 598)
	var R := 58.0
	for y in range(int(c.y - R), int(c.y + R) + 1):
		for x in range(int(c.x - R), int(c.x + R) + 1):
			var q := Vector2(x, y)
			var d := q.distance_to(c)
			if d > R:
				continue
			var col := navy
			var a := fposmod(atan2(q.x - c.x, -(q.y - c.y)) + PI, TAU) / TAU   # 0 at the bottom, clockwise
			if a > 0.125 and a < 0.875:
				var t := (a - 0.125) / 0.75
				if d > R - 7 and d < R - 1 and absf(fmod(t * 14.0 + 0.5, 1.0) - 0.5) < 0.1:
					col = ink
				if d > R - 13 and d < R - 9:
					col = Color(0.9, 0.15, 0.1) if t > 0.82 else Color(0.3, 0.36, 0.45)
			if d > R - 1.5:
				col = Color(0.5, 0.55, 0.6)
			im.set_pixel(x, y, col)
	for k in 40:   # the needle, near the bottom of the scale
		var t := 0.04
		var a := (0.125 + 0.75 * t) * TAU - PI
		var p := c + Vector2(sin(a), -cos(a)) * -1.0 * (k * 1.2)
		_dot(im, Vector2i(p), 1, Color(0.95, 0.95, 0.95))
	im.fill_rect(Rect2i(int(c.x) - 16, int(c.y) + 12, 32, 16), ink)
	im.fill_rect(Rect2i(int(c.x) - 12, int(c.y) + 15, 24, 10), navy)
	for k in 7:
		im.fill_rect(Rect2i(8 + k * 35, 664, 31, 16), key)
		im.fill_rect(Rect2i(14 + k * 35, 670, 18, 3), ink)
	# the lighting and systems screen: title bar, a column of labels and a grid of fields, most of them green
	im.fill_rect(Rect2i(256, 512, 256, 176), Color(0.02, 0.02, 0.03))
	im.fill_rect(Rect2i(260, 516, 248, 168), navy)
	im.fill_rect(Rect2i(260, 516, 248, 14), Color(0.12, 0.18, 0.3))
	im.fill_rect(Rect2i(266, 520, 40, 5), ink)
	for row in 7:
		var y := 538 + row * 17
		im.fill_rect(Rect2i(266, y + 4, 34 - (row % 3) * 6, 5), Color(0.7, 0.74, 0.8))
		for col in 5:
			var on := (row * 5 + col) % 7 != 3
			im.fill_rect(Rect2i(310 + col * 39, y, 35, 13), Color(0.25, 0.78, 0.32) if on else Color(0.3, 0.34, 0.4))
			im.fill_rect(Rect2i(316 + col * 39, y + 5, 20, 3), Color(0.06, 0.2, 0.08) if on else Color(0.6, 0.62, 0.66))
	for k in 7:
		im.fill_rect(Rect2i(264 + k * 35, 664, 31, 16), key)
		im.fill_rect(Rect2i(270 + k * 35, 670, 18, 3), ink)
	# the left-hand panel: round push buttons in bezels, a label under each
	im.fill_rect(Rect2i(0, 688, 128, 160), Color(0.07, 0.07, 0.08))
	var pc := [Color(0.92, 0.92, 0.9), Color(0.9, 0.15, 0.1), Color(0.2, 0.45, 0.9), Color(0.25, 0.75, 0.3), Color(0.95, 0.6, 0.15), Color(0.92, 0.92, 0.9)]
	for row in 4:
		for col in 3:
			var cc := Vector2i(24 + col * 40, 708 + row * 38)
			_dot(im, cc, 14, Color(0.22, 0.23, 0.24))
			_dot(im, cc, 10, pc[(row * 3 + col * 2) % 6])
			_dot(im, cc + Vector2i(-3, -3), 3, Color(1, 1, 1, 1) * 0.35 + pc[(row * 3 + col * 2) % 6] * 0.65)
			im.fill_rect(Rect2i(cc.x - 9, cc.y + 17, 18, 3), Color(0.7, 0.72, 0.74))
	# a column of lit square buttons
	im.fill_rect(Rect2i(128, 688, 48, 160), Color(0.06, 0.06, 0.07))
	var lc := [Color(0.95, 0.15, 0.1), Color(1.0, 0.55, 0.1), Color(0.95, 0.15, 0.1), Color(1.0, 0.55, 0.1), Color(0.2, 0.2, 0.22)]
	for k in 5:
		im.fill_rect(Rect2i(135, 696 + k * 30, 34, 24), Color(0.02, 0.02, 0.02))
		im.fill_rect(Rect2i(138, 699 + k * 30, 28, 18), lc[k])
		im.fill_rect(Rect2i(144, 704 + k * 30, 16, 6), lc[k].lightened(0.5))
	# a column of small black buttons with white rims
	im.fill_rect(Rect2i(176, 688, 64, 160), Color(0.07, 0.07, 0.08))
	for row in 5:
		for col in 2:
			var cc := Vector2i(192 + col * 32, 706 + row * 22)
			_dot(im, cc, 9, Color(0.8, 0.82, 0.84))
			_dot(im, cc, 7, Color(0.05, 0.05, 0.06))
	# the right-hand panel: a small display, then buttons
	im.fill_rect(Rect2i(240, 688, 128, 160), Color(0.07, 0.07, 0.08))
	im.fill_rect(Rect2i(250, 696, 108, 40), Color(0.02, 0.02, 0.02))
	im.fill_rect(Rect2i(254, 700, 100, 32), Color(0.1, 0.2, 0.34))
	for k in 3:
		im.fill_rect(Rect2i(260, 706 + k * 9, 60 - k * 14, 4), ink)
	var rc := [Color(0.05, 0.05, 0.06), Color(0.92, 0.92, 0.9), Color(0.9, 0.15, 0.1), Color(0.05, 0.05, 0.06), Color(0.2, 0.45, 0.9), Color(0.92, 0.92, 0.9)]
	for row in 3:
		for col in 3:
			var cc := Vector2i(266 + col * 38, 760 + row * 30)
			_dot(im, cc, 12, Color(0.25, 0.26, 0.27))
			_dot(im, cc, 9, rc[(row * 3 + col) % 6])
	# the radio: a grey case, a blue display, keys
	im.fill_rect(Rect2i(368, 688, 144, 96), Color(0.18, 0.19, 0.2))
	im.fill_rect(Rect2i(376, 694, 96, 44), Color(0.03, 0.03, 0.03))
	im.fill_rect(Rect2i(379, 697, 90, 38), Color(0.12, 0.28, 0.5))
	for k in 3:
		im.fill_rect(Rect2i(385, 703 + k * 11, 50 + (k % 2) * 20, 4), ink)
	for row in 4:
		for col in 3:
			im.fill_rect(Rect2i(478 + col * 11, 696 + row * 11, 8, 8), Color(0.45, 0.47, 0.5))
	for k in 6:
		im.fill_rect(Rect2i(378 + k * 22, 748, 18, 26), Color(0.08, 0.08, 0.09))
		im.fill_rect(Rect2i(381 + k * 22, 758, 12, 3), Color(0.7, 0.72, 0.74))

## the Re 460's screens and panels (from a photo of a cab with ETCS), in the lower half of the atlas
static func _r4_paint(im: Image) -> void:
	var frame := Color(0.17, 0.18, 0.19)
	var key := Color(0.3, 0.32, 0.34)
	var ink := Color(0.88, 0.9, 0.92)
	# the ETCS screen: a ring of small keys, the pale grey screen with the speed dial and its needle near zero
	for r in [Rect2i(0, 848, 144, 128), Rect2i(144, 848, 144, 128)]:
		im.fill_rect(r, frame)
		for k in 7:
			im.fill_rect(Rect2i(r.position.x + 4, r.position.y + 14 + k * 14, 8, 9), key)
			im.fill_rect(Rect2i(r.position.x + r.size.x - 12, r.position.y + 14 + k * 14, 8, 9), key)
		for k in 9:
			im.fill_rect(Rect2i(r.position.x + 16 + k * 13, r.position.y + r.size.y - 12, 9, 8), key)
			im.fill_rect(Rect2i(r.position.x + 16 + k * 13, r.position.y + 3, 9, 7), key)
	im.fill_rect(Rect2i(16, 862, 112, 98), Color(0.05, 0.05, 0.06))
	im.fill_rect(Rect2i(18, 864, 108, 94), Color(0.74, 0.76, 0.76))
	var c := Vector2(62, 910)
	for y in range(870, 952):
		for x in range(20, 104):
			var d := Vector2(x, y).distance_to(c)
			if d > 38 or d < 30:
				continue
			var a := fposmod(atan2(x - c.x, -(y - c.y)) + PI, TAU) / TAU
			if a > 0.1 and a < 0.9 and absf(fmod((a - 0.1) / 0.8 * 16.0 + 0.5, 1.0) - 0.5) < 0.12:
				im.set_pixel(x, y, Color(0.25, 0.27, 0.3))
	for k in 30:
		var a := (0.1 + 0.8 * 0.02) * TAU - PI
		var p := c + Vector2(sin(a), -cos(a)) * -1.0 * k
		_dot(im, Vector2i(p), 1, Color(0.2, 0.22, 0.25))
	_dot(im, Vector2i(c), 5, Color(0.2, 0.22, 0.25))
	im.fill_rect(Rect2i(108, 868, 14, 80), Color(0.82, 0.84, 0.84))
	for k in 5:
		im.fill_rect(Rect2i(110, 874 + k * 14, 10, 3), Color(0.3, 0.32, 0.36))
	im.fill_rect(Rect2i(84, 936, 18, 8), Color(0.3, 0.32, 0.36))
	# the GSM-R screen: black, a title line, a table with blue rules, icons down the left
	im.fill_rect(Rect2i(160, 862, 112, 98), Color(0.03, 0.03, 0.04))
	im.fill_rect(Rect2i(166, 866, 26, 6), Color(0.95, 0.5, 0.1))
	im.fill_rect(Rect2i(196, 866, 40, 5), ink)
	for k in 6:
		im.fill_rect(Rect2i(212, 876 + k * 13, 56, 1), Color(0.25, 0.4, 0.85))
		im.fill_rect(Rect2i(166, 880 + k * 12, 10, 7), Color(0.75, 0.77, 0.8))
	im.fill_rect(Rect2i(211, 876, 1, 78), Color(0.25, 0.4, 0.85))
	# two bar gauges over a small LCD
	im.fill_rect(Rect2i(288, 848, 96, 128), Color(0.14, 0.15, 0.16))
	for k in 2:
		var x0 := 298 + k * 40
		im.fill_rect(Rect2i(x0, 856, 34, 80), Color(0.05, 0.05, 0.05))
		im.fill_rect(Rect2i(x0 + 3, 859, 28, 74), Color(0.88, 0.9, 0.88))
		for t in 8:
			im.fill_rect(Rect2i(x0 + 18, 864 + t * 9, 10, 1), Color(0.15, 0.15, 0.15))
		im.fill_rect(Rect2i(x0 + 8, 880 if k == 0 else 870, 6, 50 if k == 0 else 60), Color(0.9, 0.15, 0.35) if k == 0 else Color(0.3, 0.75, 0.35))
	im.fill_rect(Rect2i(306, 946, 44, 16), Color(0.02, 0.02, 0.02))
	for k in 4:
		im.fill_rect(Rect2i(309 + k * 10, 950, 7, 8), Color(0.3, 0.9, 0.35))
	# the keypad: rows of grey keys with white marks, the long keys down the right
	im.fill_rect(Rect2i(384, 848, 128, 96), Color(0.1, 0.11, 0.12))
	for row in 4:
		for col in 3:
			im.fill_rect(Rect2i(392 + col * 24, 856 + row * 21, 20, 16), Color(0.24, 0.26, 0.28))
			im.fill_rect(Rect2i(399 + col * 24, 862 + row * 21, 6, 3), ink)
	for row in 4:
		im.fill_rect(Rect2i(468, 856 + row * 21, 38, 16), Color(0.24, 0.26, 0.28))
		im.fill_rect(Rect2i(474, 862 + row * 21, 24, 3), Color(0.95, 0.6, 0.3) if row % 2 == 0 else ink)
	# the panel beside the ETCS screen: a blue label, a small LCD, red and green buttons
	im.fill_rect(Rect2i(384, 944, 128, 80), Color(0.13, 0.14, 0.15))
	im.fill_rect(Rect2i(392, 952, 40, 20), Color(0.2, 0.45, 0.85))
	im.fill_rect(Rect2i(396, 958, 14, 3), ink)
	im.fill_rect(Rect2i(440, 984, 48, 14), Color(0.02, 0.02, 0.02))
	for k in 4:
		im.fill_rect(Rect2i(443 + k * 11, 987, 7, 8), Color(0.3, 0.9, 0.35))
	im.fill_rect(Rect2i(400, 1004, 12, 10), Color(0.85, 0.12, 0.1))
	im.fill_rect(Rect2i(420, 1004, 12, 10), Color(0.15, 0.7, 0.3))
	# the wiper switch's scale: ticks round a dark disc
	var dc := Vector2(400, 816)
	for y in range(784, 848):
		for x in range(368, 432):
			var d := Vector2(x, y).distance_to(dc)
			var col := Color(0.2, 0.21, 0.22)
			if d < 31:
				col = Color(0.12, 0.13, 0.14)
				var a := fposmod(atan2(x - dc.x, -(y - dc.y)) + PI, TAU) / TAU
				if d > 22 and d < 29 and a > 0.15 and a < 0.85 and absf(fmod((a - 0.15) / 0.7 * 6.0 + 0.5, 1.0) - 0.5) < 0.07:
					col = ink
			im.set_pixel(x, y, col)

## the G class's speedometer: a round scale drawn on its screen, lit green up to the speed, the figure in a box
static func _gspeed(im: Image, r: Rect2i) -> void:
	var p := r.position
	im.fill_rect(r, Color(0.02, 0.03, 0.06))
	im.fill_rect(Rect2i(p.x + 3, p.y + 3, r.size.x - 6, r.size.y - 6), Color(0.05, 0.08, 0.14))
	var c := Vector2(p.x + 56, p.y + 58)
	for y in r.size.y:
		for x in r.size.x:
			var q := Vector2(p.x + x, p.y + y)
			var d := q.distance_to(c)
			var a := fposmod(atan2(q.x - c.x, -(q.y - c.y)) + PI, TAU) / TAU   # 0 at the bottom, clockwise
			if a < 0.125 or a > 0.875:
				continue
			var t := (a - 0.125) / 0.75
			if d > 36 and d < 44:
				im.set_pixel(q.x, q.y, Color(0.45, 0.85, 0.2) if t < 0.45 else Color(0.2, 0.24, 0.3))
			elif d > 44 and d < 49 and absf(fmod(t * 8.0 + 0.5, 1.0) - 0.5) < 0.06:
				im.set_pixel(q.x, q.y, Color(0.9, 0.92, 0.95))
	im.fill_rect(Rect2i(int(c.x) - 15, int(c.y) - 9, 30, 18), Color(0.85, 0.9, 0.95))
	im.fill_rect(Rect2i(int(c.x) - 11, int(c.y) - 5, 8, 10), Color(0.05, 0.08, 0.14))
	im.fill_rect(Rect2i(int(c.x) + 2, int(c.y) - 5, 8, 10), Color(0.05, 0.08, 0.14))
	for k in 4:   # the side keys
		im.fill_rect(Rect2i(p.x + 4, p.y + 12 + k * 24, 10, 16), Color(0.2, 0.5, 0.9) if k == 0 else Color(0.25, 0.28, 0.32))
		im.fill_rect(Rect2i(p.x + r.size.x - 14, p.y + 12 + k * 24, 10, 16), Color(0.25, 0.28, 0.32))

## the G class's touch screen: a title bar and a grid of white keys with dark symbols
static func _tablet(im: Image, r: Rect2i) -> void:
	var p := r.position
	im.fill_rect(r, Color(0.04, 0.04, 0.05))
	im.fill_rect(Rect2i(p.x + 4, p.y + 4, r.size.x - 8, r.size.y - 8), Color(0.84, 0.86, 0.88))
	im.fill_rect(Rect2i(p.x + 4, p.y + 4, r.size.x - 8, 14), Color(0.1, 0.2, 0.36))
	for i in 3:
		im.fill_rect(Rect2i(p.x + 10 + i * 46, p.y + 8, 36, 6), Color(0.85, 0.9, 0.95))
	for row in 4:
		for col in 6:
			var x := p.x + 10 + col * 32
			var y := p.y + 24 + row * 21
			im.fill_rect(Rect2i(x, y, 26, 17), Color(0.98, 0.98, 0.99))
			im.fill_rect(Rect2i(x + 7 + (row + col) % 3 * 2, y + 4, 8 + (col % 2) * 4, 9 - (row % 2) * 3), Color(0.15, 0.18, 0.22))
	im.fill_rect(Rect2i(p.x + 170, p.y + 24, 30, 38), Color(0.95, 0.55, 0.1))

## a black push-button panel: two rows of square keys with lit legends, an amber readout at one end
static func _ledpanel(im: Image, r: Rect2i) -> void:
	var p := r.position
	im.fill_rect(r, Color(0.06, 0.06, 0.07))
	im.fill_rect(Rect2i(p.x + 4, p.y + 6, 44, 16), Color(0.02, 0.02, 0.02))
	for k in 5:
		im.fill_rect(Rect2i(p.x + 7 + k * 8, p.y + 10, 5, 8), Color(1.0, 0.6, 0.1))
	for row in 2:
		for col in 8:
			var x := p.x + 56 + col * 16
			var y := p.y + 4 + row * 22
			im.fill_rect(Rect2i(x, y, 13, 16), Color(0.32, 0.33, 0.35))
			var lit: bool = (row * 8 + col) % 5 == 1
			im.fill_rect(Rect2i(x + 2, y + 2, 9, 4), Color(0.2, 0.9, 0.3) if lit else Color(0.75, 0.76, 0.78))

## a small LCD line: green characters on black (the W's traction system display)
static func _lcd(im: Image, r: Rect2i) -> void:
	var p := r.position
	im.fill_rect(r, Color(0.1, 0.11, 0.1))
	im.fill_rect(Rect2i(p.x + 3, p.y + 3, r.size.x - 6, r.size.y - 6), Color(0.02, 0.06, 0.03))
	for k in 14:
		if k % 5 == 4:
			continue
		im.fill_rect(Rect2i(p.x + 7 + k * 8, p.y + 7, 6, 8), Color(0.3, 0.95, 0.45))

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

## wipers and the panes the rain lands on, filled in by the cab builders (see wipers.gd)
static var wipers: Array = []
static var panes: Array = []

## a wiper pivoting at p, its arm reaching along v cos(a) + u sin(a): parked at a0, sweeping to a1
static func _wiper(p: Vector3, u: Vector3, v: Vector3, length: float, a0: float, a1: float) -> void:
	wipers.append({"p": p, "u": u.normalized(), "v": v.normalized(), "len": length, "a0": a0, "a1": a1})

## a pane of glass (centre c, su by sv) wiped by the last wiper added, in that wiper's own directions
static func _pane(c: Vector3, su: float, sv: float) -> void:
	var w: Dictionary = wipers[-1]
	panes.append({"c": c, "u": w.u, "v": w.v, "su": su, "sv": sv, "w": wipers.size() - 1})

static func build(id: String, eye: Vector3) -> MeshInstance3D:
	# the Big Boy's model was moved back 1.1 m (its long front end, shiftV in engines.js): its cab is built where it
	# was and the whole cab moved back with it
	var off := -1.1 if id == "bigboy" else 0.0
	eye.z -= off
	var mb := MB.new()
	wipers = []
	panes = []
	own_atlas = id
	match id:
		"steam": _steam(mb, eye)
		"gp40": _gp40(mb, eye)
		"fortescue": _fortescue(mb, eye)
		"bigboy": _bigboy(mb, eye)
		"qj": _qj(mb, eye)
		"hudson": _hudson(mb, eye)
		"black5": _black5(mb, eye)
		"jupiter": _jupiter(mb, eye)
		"re460": _re460(mb, eye)
		"diesel": _diesel(mb, eye)
		"hst": _hst(mb, eye)
		"shinkansen": _shinkansen(mb, eye)
		"zero": _zero(mb, eye)
		"dda40x": _dda40x(mb, eye)
		"gp9": _gp9(mb, eye)
		"f7": _f7(mb, eye)
		"tgv": _tgv(mb, eye)
		"class710": _class710(mb, eye)
		"ice3": _ice3(mb, eye)
		"e5", "e6":
			_e5s = E5_SET[id]
			_e5(mb, eye)
		"cta7000": _cta7000(mb, eye)
		"nrclass": _nrclass(mb, eye)
		"ea": _ea(mb, eye)
		"wclass": _tram_w(mb, eye)
		"zclass": _tram_z(mb, eye)
		"gclass": _tram_g(mb, eye)
		"cablecar": _cablecar(mb, eye)
		"remodelado": _tram_l(mb, eye)
		_: _electric(mb, eye)
	var mi := MeshInstance3D.new()
	mi.mesh = mb.mesh()
	if id in ["steam", "bigboy", "qj", "hudson", "black5", "jupiter"]:
		for k in mi.mesh.get_surface_count():
			(mi.mesh.surface_get_material(k) as ShaderMaterial).set_shader_parameter("footplate", 1.0 if id in ["black5", "jupiter"] else 0.4)   # the older cabs' copper is painted duller already
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# the cab and its lamps live on their own render layer: a lamp here lights only the cab, so the ground, track and
	# train under it aren't drawn over again for every lamp. Low and Medium have no lamps at all (the cab's own fill
	# light in the shader is enough); High adds a warm lamp and, on the footplate, the fire's glow.
	mi.layers = CAB_LAYER
	mi.position.z = off
	if not wipers.is_empty():
		var rig := WiperRig.new()
		rig.setup(wipers, panes)
		mi.add_child(rig)
	if id == "ea":   # the EA's long sloping nose, its herald, headlight and stainless strip, ahead of the windshield
		var eb := MB.new()
		_ea_nose(eb)
		var em := MeshInstance3D.new()
		em.mesh = eb.mesh_outdoor()
		em.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.add_child(em)
	if id == "tgv":   # the long orange nose seen through the windscreen
		var tb := MB.new()
		_tgv_nose(tb)
		var tm := MeshInstance3D.new()
		tm.mesh = tb.mesh_outdoor()
		(tm.mesh.surface_get_material(0) as ShaderMaterial).set_shader_parameter("indoor", 1.0)
		tm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.add_child(tm)
	if id == "ice3":   # the bonnet seen over the dash
		var nb := MB.new()
		_ice3_nose(nb)
		var nm := MeshInstance3D.new()
		nm.mesh = nb.mesh_outdoor()
		(nm.mesh.surface_get_material(0) as ShaderMaterial).set_shader_parameter("indoor", 1.0)
		nm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.add_child(nm)
	if id == "e5" or id == "e6":   # the long nose ahead of the glass
		var nb := MB.new()
		_e5_nose(nb)
		var nm := MeshInstance3D.new()
		nm.mesh = nb.mesh_outdoor()
		(nm.mesh.surface_get_material(0) as ShaderMaterial).set_shader_parameter("indoor", 1.0)
		nm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.add_child(nm)
	if id == "f7":   # the nose seen through the windshield
		var fb := MB.new()
		_f7_nose(fb)
		var fm := MeshInstance3D.new()
		fm.mesh = fb.mesh_outdoor()
		(fm.mesh.surface_get_material(0) as ShaderMaterial).set_shader_parameter("indoor", 1.0)
		fm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.add_child(fm)
	if id == "gp40":   # the nose, the boxes and railings, and the long hood seen through the windows
		var qb := MB.new()
		_gp40_nose(qb)
		var qm := MeshInstance3D.new()
		qm.mesh = qb.mesh_outdoor()
		(qm.mesh.surface_get_material(0) as ShaderMaterial).set_shader_parameter("indoor", 1.0)
		qm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.add_child(qm)
	if id == "fortescue":   # the navy nose, the lamp block and the yellow railings ahead of the glass
		var kb := MB.new()
		_fortescue_nose(kb)
		var km := MeshInstance3D.new()
		km.mesh = kb.mesh_outdoor()
		(km.mesh.surface_get_material(0) as ShaderMaterial).set_shader_parameter("indoor", 1.0)
		km.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.add_child(km)
	if id == "gp9":   # the hoods seen through the windows
		var gb := MB.new()
		_gp9_nose(gb)
		var gm := MeshInstance3D.new()
		gm.mesh = gb.mesh_outdoor()
		# the short hood's top is seen at a grazing angle, where it mirrored the bright sky and read white, not red
		(gm.mesh.surface_get_material(0) as ShaderMaterial).set_shader_parameter("indoor", 1.0)
		gm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.add_child(gm)
	if id == "dda40x":   # the short cowl nose, its headlights and number boards, ahead of the windshields
		var db := MB.new()
		_dda40x_nose(db)
		var dm := MeshInstance3D.new()
		dm.mesh = db.mesh_outdoor()
		dm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.add_child(dm)
	if id == "zero":   # the 0 series' round nose ahead of the glass
		var zb := MB.new()
		_zero_nose(zb)
		var zm := MeshInstance3D.new()
		zm.mesh = zb.mesh_outdoor()
		zm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.add_child(zm)
	if id == "shinkansen":   # the long white nose ahead of the glass
		var nb := MB.new()
		_shinkansen_nose(nb)
		var nm := MeshInstance3D.new()
		nm.mesh = nb.mesh_outdoor()
		nm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.add_child(nm)
	if LR.quality >= 2:
		var lamp := OmniLight3D.new()
		lamp.position = eye + Vector3(-eye.x * 0.6, 0.35, -0.3)
		lamp.light_color = Color(1.0, 0.82, 0.62) if id in ["steam", "bigboy", "qj", "hudson", "black5", "jupiter"] else Color(1.0, 0.95, 0.88)
		lamp.light_energy = 1.1 if id in ["steam", "bigboy", "qj", "hudson", "black5", "jupiter"] else 0.7
		lamp.omni_range = 3.4
		lamp.shadow_enabled = false
		lamp.light_cull_mask = CAB_LAYER
		mi.add_child(lamp)
		if id in ["steam", "bigboy", "qj", "hudson", "black5", "jupiter"]:
			var fire := OmniLight3D.new()
			fire.position = Vector3(0, eye.y - 1.65 + 0.8, eye.z + 0.25)
			fire.light_color = Color(1.0, 0.55, 0.2)
			fire.light_energy = 0.9
			fire.omni_range = 2.6
			fire.shadow_enabled = false
			fire.light_cull_mask = CAB_LAYER
			mi.add_child(fire)
	return mi

## LNER A3 60103, from a photo of the preserved engine's cab: green sides with varnished window frames, a cream roof;
## the black backhead with the big oval fire door, copper pipes bending down either side of it, two brass injector
## wheels, the sight-feed lubricators, the gauges in a row up under the roof on the driver's side (the speedometer
## among them) and two on the fireman's; the white vacuum brake valve and the screw reverser at the driver's side;
## tall green seat backs on green pedestals with leather cushions at the back corners; a chequer-plate steel box on
## the floor, the fireman's bucket and brush, the AWS isolation box.
static func _steam(mb: MB, e: Vector3) -> void:
	var fl := e.y - 1.65
	var ro := e.y + 0.55
	var zf := e.z + 1.05    # spectacle plate
	var zb := e.z - 1.55    # open back toward the tender
	var W := 1.38
	var sd := signf(e.x)    # the driver's side
	var green := 0x2e5a36
	var cream := 0xd8cfb4
	var VARN := 0x4a3626     # varnished window frames
	var CU := 0x8e6a4e       # the copper pipes, dulled
	var gb := 0x1c1d1f
	var zc := (zf + zb) / 2
	var fine := LR.quality >= 1
	# floor: dark boards, a steel fall plate at the back
	for k in 9:
		var x := -W + (k + 0.5) * (2 * W / 9.0)
		mb.box(Vector3(x, fl - 0.04, zc + 0.2), Vector3(2 * W / 9.0 - 0.012, 0.08, zf - zb - 0.4), 0x3a2e22 if k % 2 else 0x42342a, 0.92, 2)
	mb.box(Vector3(0, fl - 0.03, zb + 0.18), Vector3(1.4, 0.04, 0.5), 0x50545a, 0.45, 3, 0, 0.6)
	# roof: arched and cream, a ventilator and a lamp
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
		mb.box(Vector3(sx * 0.6, ro - 0.02, zc), Vector3(0.05, 0.08, zf - zb), gb, 0.5)
	mb.cyl(Vector3(0, ro - 0.02, zc + 0.4), Vector3(0, ro - 0.12, zc + 0.4), 0.07, 0xfff0c8, 0.3, 0.0, 10, 1.6)
	# cab sides: green, a window at the front in a varnished frame, the open cut-out behind, arm rests
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zf, fl, ro, [[zb + 0.15, zf - 0.75, fl + 1.05, ro - 0.12], [zf - 0.62, zf - 0.12, fl + 1.2, ro - 0.25]], green, 0.4, 6, 0.08, VARN)
		mb.box(Vector3(sx * (W - 0.06), fl + 1.02, zc), Vector3(0.14, 0.07, zf - zb), VARN, 0.45, 2)
		rivets(mb, Vector3(sx * (W - 0.035), fl + 0.15, zb + 0.1), Vector3(sx * (W - 0.035), fl + 0.15, zf - 0.1), 14, Vector3(-sx, 0, 0), green)
		mb.cyl(Vector3(sx * (W - 0.1), fl + 0.3, zb + 0.05), Vector3(sx * (W - 0.1), fl + 1.7, zb + 0.05), 0.016, BRASS, 0.25, 0.9, 8)   # grab rails
		# the seat: a green pedestal, a green leather cushion, the tall rounded green back with brass rivets
		var sp := Vector3(sx * (W - 0.33), fl, zb + 0.55)
		mb.box(sp + Vector3(0, 0.42, 0), Vector3(0.5, 0.84, 0.55), green, 0.35, 6)
		mb.box(sp + Vector3(0, 0.82, 0), Vector3(0.52, 0.03, 0.57), 0x24442a, 0.4, 6)
		mb.box(sp + Vector3(-sx * 0.02, 0.9, 0.0), Vector3(0.46, 0.1, 0.46), 0x3f5a44, 0.55)
		mb.cyl(sp + Vector3(sx * 0.08, 0.95, -0.1), sp + Vector3(sx * 0.08, 1.95, -0.1), 0.3, green, 0.3, 0.1, 16)
		mb.box(sp + Vector3(-sx * 0.12, 1.45, -0.1), Vector3(0.32, 1.0, 0.62), green, 0.3, 6)
		for k in 6:
			mb.cyl(sp + Vector3(-sx * 0.28, 1.0 + k * 0.17, 0.2), sp + Vector3(-sx * 0.3, 1.0 + k * 0.17, 0.2), 0.008, BRASS, 0.3, 0.9, 5)
	# spectacle plate around the firebox, round-cornered windows in varnished frames
	wall(mb, "z", zf, -W, W, fl, ro, [[0.55, 1.15, fl + 1.55, fl + 2.05], [-1.15, -0.55, fl + 1.55, fl + 2.05]], green, 0.4, 6, 0.08, VARN)
	# the backhead: black, round-topped
	var bz := zf - 0.34
	mb.box(Vector3(0, fl + 0.85, bz), Vector3(1.6, 1.7, 0.6), gb, 0.35, 6, 0, 0.25)
	mb.cyl(Vector3(0, fl + 1.7, bz - 0.3), Vector3(0, fl + 1.7, bz + 0.3), 0.8, gb, 0.35, 0.25, 24)
	mb.box(Vector3(0, fl + 1.98, bz + 0.2), Vector3(1.7, 0.6, 0.4), gb, 0.35, 6, 0, 0.25)
	var bf := bz - 0.305   # front face of the backhead, toward the crew
	for k in 4:   # the plates it is built of, and their bolt heads
		mb.box(Vector3(-0.6 + k * 0.4, fl + 0.85, bf - 0.004), Vector3(0.01, 1.6, 0.01), 0x0a0a0b, 0.4)
		for j in 5:
			mb.cyl(Vector3(-0.6 + k * 0.4, fl + 0.2 + j * 0.32, bf), Vector3(-0.6 + k * 0.4, fl + 0.2 + j * 0.32, bf - 0.02), 0.016, gb, 0.35, 0.3, 6)
	# the fire door: a big black oval, its frame and latch bar, the fire glowing round its edge; a shelf over it
	var fd := Vector3(0, fl + 0.82, bf)
	for k in 16:   # the frame: an oval ring of short pieces
		var a := k / 16.0 * TAU
		var a2 := (k + 1) / 16.0 * TAU
		var p0 := fd + Vector3(cos(a) * 0.36, sin(a) * 0.27, -0.03)
		var p1 := fd + Vector3(cos(a2) * 0.36, sin(a2) * 0.27, -0.03)
		mb.cyl(p0, p1, 0.035, 0x262729, 0.5, 0.3, 6)
	mb.cyl(fd + Vector3(0, 0, 0.005), fd + Vector3(0, 0, -0.01), 0.33, 0xff7a1a, 0.5, 0.0, 20, 3.0)
	mb.box(fd + Vector3(0, 0, -0.04), Vector3(0.6, 0.44, 0.05), 0x232426, 0.55, 0, 0, 0.3)
	mb.box(fd + Vector3(0, 0, -0.07), Vector3(0.46, 0.3, 0.02), 0x2a2b2d, 0.55, 0, 0, 0.3)
	mb.box(fd + Vector3(0, 0.0, -0.1), Vector3(0.52, 0.035, 0.04), 0x3a3c3e, 0.45, 0, 0, 0.6)   # the latch bar
	mb.box(fd + Vector3(0.0, 0.02, -0.12), Vector3(0.05, 0.12, 0.04), 0x3a3c3e, 0.45, 0, 0, 0.6)
	mb.box(fd + Vector3(0, 0.5, -0.12), Vector3(0.95, 0.04, 0.24), 0x26272a, 0.5, 0, 0, 0.4)   # the shelf
	mb.box(fd + Vector3(0.1, 0.54, -0.14), Vector3(0.24, 0.05, 0.16), 0x8a8e94, 0.95)               # a rag on it
	mb.box(Vector3(0, fl + 0.3, bf - 0.1), Vector3(0.9, 0.06, 0.2), STEEL, 0.5, 0, 0, 0.7)   # firing step
	# copper pipes: pairs running down either side of the fire door from the top, bending at the shelf
	for sx in [-1, 1]:
		for j in 2:
			var x0: float = sx * (0.34 + j * 0.07)
			var x1: float = sx * (0.42 + j * 0.07)
			mb.cyl(Vector3(x0, fl + 1.95, bf - 0.04), Vector3(x0, fl + 1.35, bf - 0.04), 0.022, CU, 0.3, 0.9, 8)
			mb.cyl(Vector3(x0, fl + 1.35, bf - 0.04), Vector3(x1, fl + 1.15, bf - 0.05), 0.022, CU, 0.3, 0.9, 8)
			mb.cyl(Vector3(x1, fl + 1.15, bf - 0.05), Vector3(x1, fl + 0.05, bf - 0.05), 0.022, CU, 0.3, 0.9, 8)
		mb.cyl(Vector3(sx * 0.5, fl + 1.05, bf - 0.05), Vector3(sx * 0.75, fl + 1.05, bf - 0.04), 0.012, CU, 0.3, 0.9, 6)
	mb.cyl(Vector3(-0.5, fl + 1.32, bf - 0.03), Vector3(0.5, fl + 1.32, bf - 0.03), 0.016, CU, 0.3, 0.9, 8)
	# the two injector steam valves: brass handwheels on black bodies, with their little T-handled cocks above
	for sx in [-1, 1]:
		var ic := Vector3(sx * 0.32, fl + 1.62, bf - 0.08)
		mb.box(ic + Vector3(0, -0.06, 0.03), Vector3(0.12, 0.2, 0.1), 0x232426, 0.4, 0, 0, 0.4)
		mb.cyl(ic, ic + Vector3(0, 0, -0.06), 0.015, BRASS, 0.3, 0.9, 6)
		mb.wheel(ic + Vector3(0, 0, -0.07), Vector3(0, 0, -1), 0.085, BRASS, 4, 0.012)
		mb.lever(ic + Vector3(sx * 0.06, 0.16, 0.0), Vector3(sx * 0.6, 1, -0.3), 0.14, STEEL, STEEL, 0.009)
		mb.cyl(Vector3(sx * 0.32, fl + 1.5, bf - 0.06), Vector3(sx * 0.38, fl + 1.1, bf - 0.06), 0.02, CU, 0.3, 0.9, 6)
	# the sight-feed lubricators: two glass columns in brass at the top, the maker's plates between
	for sx in [-1, 1]:
		var lc := Vector3(sx * 0.13, fl + 1.78, bf - 0.06)
		mb.box(lc, Vector3(0.06, 0.26, 0.05), BRASS, 0.25, 0, 0, 0.9)
		mb.box(lc + Vector3(0, 0, -0.027), Vector3(0.035, 0.2, 0.008), 0xe8d68a, 0.08, 0, 0.25)
	mb.cyl(Vector3(0, fl + 1.62, bf - 0.02), Vector3(0, fl + 1.62, bf - 0.04), 0.05, BRASS, 0.3, 0.9, 14)
	mb.quad(Vector3(0, fl + 1.52, bf - 0.012), Vector3(0.09, 0, 0), Vector3(0, 0.025, 0), A_PLATE, 0.0, 0.3)
	# gauges: a row up under the roof on the driver's side (the speedometer the biggest), two on the fireman's
	var gy := fl + 2.05
	mb.gauge(Vector3(sd * 0.5, gy + 0.08, bf - 0.03), Vector3(-sd * 0.2, -0.25, -1), 0.12, A_SPEED, -0.3, BRASS)
	mb.gauge(Vector3(sd * 0.75, gy + 0.02, bf - 0.03), Vector3(-sd * 0.35, -0.25, -1), 0.09, A_VAC, 0.2, BRASS)
	mb.gauge(Vector3(sd * 0.93, gy - 0.08, bf - 0.03), Vector3(-sd * 0.45, -0.25, -1), 0.075, A_PRESS, -0.4, BRASS)
	mb.gauge(Vector3(sd * 1.07, gy - 0.2, bf - 0.03), Vector3(-sd * 0.55, -0.25, -1), 0.065, A_VAC, 0.6, BRASS)
	mb.gauge(Vector3(sd * 0.3, gy + 0.12, bf - 0.03), Vector3(-sd * 0.1, -0.25, -1), 0.08, A_PRESS, 1.2, BRASS)
	mb.gauge(Vector3(-sd * 0.42, gy + 0.1, bf - 0.03), Vector3(sd * 0.15, -0.25, -1), 0.12, A_PRESS, 1.5, BRASS)   # boiler pressure
	mb.gauge(Vector3(-sd * 0.64, gy + 0.02, bf - 0.03), Vector3(sd * 0.3, -0.25, -1), 0.075, A_PRESS, -0.6, BRASS)
	for k in 5:   # the copper gauge pipes curling down
		var x: float = sd * (0.3 + k * 0.19)
		mb.cyl(Vector3(x, gy - 0.05, bf - 0.03), Vector3(x * 0.9, gy - 0.35, bf - 0.03), 0.008, CU, 0.3, 0.9, 5)
	# the water gauge glass with its protector, on the driver's side, and the gauge cocks
	var wgx: float = sd * 0.62
	mb.box(Vector3(wgx, fl + 1.42, bf - 0.05), Vector3(0.16, 0.36, 0.06), BRASS, 0.3, 0, 0, 0.9)
	mb.box(Vector3(wgx, fl + 1.42, bf - 0.085), Vector3(0.11, 0.3, 0.01), 0xd8e8f0, 0.05, 0, 0.14)
	mb.box(Vector3(wgx, fl + 1.38, bf - 0.09), Vector3(0.03, 0.2, 0.01), 0x6a8a9a, 0.05, 0, 0.1)
	for yy in [fl + 1.64, fl + 1.2]:
		mb.cyl(Vector3(wgx, yy, bf - 0.03), Vector3(wgx, yy, bf - 0.1), 0.022, BRASS, 0.3, 0.9, 8)
		mb.lever(Vector3(wgx, yy, bf - 0.1), Vector3(sd, 0, 0), 0.08, BRASS, BLACK, 0.008)
	# regulator: a long brass handle across the top of the backhead, reaching to the driver
	var rp := Vector3(0.0, fl + 1.98, bf - 0.08)
	mb.cyl(rp, rp + Vector3(0, 0, 0.08), 0.05, BRASS, 0.25, 0.9, 12)
	mb.lever(rp, Vector3(sd * 0.7, -0.75, -0.12), 0.42, BRASS, BLACK, 0.017)
	# the driver's side: the white vacuum brake valve on its column, the screw reverser and its cut-off scale, sander
	var dx := sd * 0.95
	var vb := Vector3(sd * 0.86, fl + 0.98, bf - 0.16)
	mb.cyl(Vector3(vb.x, fl, vb.z), vb - Vector3(0, 0.12, 0), 0.045, gb, 0.4, 0.3, 10)
	mb.box(vb, Vector3(0.2, 0.22, 0.22), 0xd8dad8, 0.45, 0, 0, 0.2)
	mb.cyl(vb + Vector3(0, 0.11, 0), vb + Vector3(0, 0.22, 0), 0.09, 0xd8dad8, 0.45, 0.2, 14)
	mb.cyl(vb + Vector3(-sd * 0.1, -0.02, 0), vb + Vector3(-sd * 0.18, -0.02, 0), 0.05, 0xd8dad8, 0.45, 0.2, 10)
	mb.lever(vb + Vector3(0, 0.22, 0), Vector3(-sd * 0.3, 0.15, -1.0), 0.26, STEEL, 0x2a2a2a, 0.012)
	var rz := zf - 0.82
	mb.box(Vector3(dx + sd * 0.05, fl + 0.5, rz), Vector3(0.18, 1.0, 0.2), 0x23262a, 0.5, 6, 0, 0.4)
	mb.box(Vector3(dx + sd * 0.05, fl + 1.02, rz), Vector3(0.24, 0.08, 0.26), BRASS, 0.3, 0, 0, 0.9)
	mb.wheel(Vector3(dx + sd * 0.05, fl + 1.12, rz - 0.18), Vector3(0, 0.25, -1), 0.17, 0x2a2a2a, 3, 0.016)
	mb.cyl(Vector3(dx + sd * 0.05, fl + 1.12, rz - 0.18), Vector3(dx + sd * 0.05, fl + 1.12, rz + 0.3), 0.022, STEEL, 0.3, 0.8, 8)
	mb.quad(Vector3(dx - sd * 0.06, fl + 1.07, rz), Vector3(0, 0, 0.1), Vector3(0, 0.035, 0), A_PLATE, 0.0, 0.3)
	mb.lever(Vector3(dx, fl + 0.05, rz + 0.25), Vector3(0, 1, -0.15), 0.6, STEEL, BLACK, 0.012)   # sander
	mb.lever(Vector3(sd * 0.3, fl + 2.42, bf - 0.05), Vector3(sd * 0.2, -0.3, -1), 0.2, BRASS, 0xe8e0c8, 0.01)   # whistle
	# the fireman's side: injector water levers, the AWS isolation box under the window, the bucket and brush
	for k in 2:
		mb.lever(Vector3(-sd * (0.95 - k * 0.12), fl + 0.6, bf - 0.05), Vector3(0, 0.6, -1), 0.3, STEEL, 0x2a2a2a, 0.011)
	var ab := Vector3(-sd * (W - 0.12), fl + 0.85, zc + 0.35)
	mb.box(ab, Vector3(0.14, 0.4, 0.5), gb, 0.4, 0, 0, 0.3)
	mb.box(ab + Vector3(sd * 0.075, 0.1, 0.0), Vector3(0.01, 0.06, 0.3), 0xe8e0c8, 0.5)
	for dz2 in [-0.15, 0.15]:
		mb.cyl(ab + Vector3(sd * 0.07, -0.08, dz2), ab + Vector3(sd * 0.1, -0.08, dz2), 0.025, BRASS, 0.3, 0.9, 8)
	var bk := Vector3(-sd * 0.78, fl, zf - 0.75)
	mb.cyl(bk, bk + Vector3(0, 0.34, 0), 0.17, 0xb4b8bc, 0.3, 0.85, 16)
	mb.cyl(bk + Vector3(0, 0.3, 0), bk + Vector3(0, 0.34, 0), 0.185, 0x9aa0a6, 0.3, 0.85, 16)
	mb.box(bk + Vector3(sd * 0.25, 0.12, 0.2), Vector3(0.06, 0.04, 0.4), 0x5a3a20, 0.7, 0, 0, 0, Basis(Vector3(0, 0, 1), 0.6))
	mb.box(bk + Vector3(sd * 0.32, 0.06, 0.38), Vector3(0.1, 0.06, 0.14), 0x3a2a1a, 0.95)
	# the chequer-plate steel box on the floor in front of the fire door
	var tb := Vector3(0, fl + 0.28, bf - 0.5)
	mb.box(tb, Vector3(0.9, 0.52, 0.45), 0xa4a8ac, 0.35, 3, 0, 0.75)
	mb.box(tb + Vector3(0, 0.27, 0), Vector3(0.94, 0.03, 0.49), 0xb8bcc0, 0.3, 3, 0, 0.8)
	mb.box(tb + Vector3(0, 0.12, -0.23), Vector3(0.08, 0.12, 0.02), 0x4a4c4e, 0.4, 0, 0, 0.6)
	if fine:   # more pipework and small fittings on Medium and High
		for sx in [-1, 1]:
			for k in 3:
				mb.cyl(Vector3(sx * (0.62 + k * 0.08), fl + 1.0, bf - 0.03), Vector3(sx * (0.62 + k * 0.08), fl + 0.15, bf - 0.03), 0.01, CU, 0.3, 0.9, 5)
			mb.wheel(Vector3(sx * 0.7, fl + 0.85, bf - 0.08), Vector3(0, 0, -1), 0.05, BRASS, 3, 0.008)
			mb.box(Vector3(sx * 0.55, fl + 0.55, bf - 0.05), Vector3(0.1, 0.1, 0.06), 0x2a2b2d, 0.4, 0, 0, 0.4)
		for k in 5:
			mb.wheel(Vector3(-0.3 + k * 0.15, fl + 2.3, bf + 0.0), Vector3(0, 0, -1), 0.04, BRASS, 3, 0.007)
	# tender front beyond the fall plate: shovelling plate, coal doors, lockers, the coal
	var tz := zb - 0.35
	mb.box(Vector3(0, fl + 0.5, tz - 0.15), Vector3(2 * W - 0.1, 1.0, 0.08), green, 0.4, 6)
	mb.box(Vector3(0, fl + 0.6, tz - 0.05), Vector3(0.7, 0.5, 0.05), 0x50545a, 0.45, 3, 0, 0.6)
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 0.95, fl + 1.2, tz - 0.25), Vector3(0.6, 0.9, 0.3), green, 0.4, 6)
		mb.box(Vector3(sx * 0.95, fl + 1.66, tz - 0.25), Vector3(0.62, 0.04, 0.32), BLACK, 0.5)
	var R := RandomNumberGenerator.new()
	R.seed = 7
	mb.box(Vector3(0, fl + 1.0, tz - 0.6), Vector3(1.3, 0.6, 0.7), 0x121214, 0.6)
	for k in 60:
		var c := Vector3(R.randf_range(-0.62, 0.62), fl + 1.3 + R.randf() * 0.25, tz - 0.3 - R.randf() * 0.6)
		var s := 0.05 + R.randf() * 0.07
		mb.box(c, Vector3(s, s * 0.8, s * 1.1), 0x0e0e10 if k % 2 else 0x222226, 0.3 + R.randf() * 0.3, 0, 0, 0.2, Basis.from_euler(Vector3(R.randf() * 3, R.randf() * 3, R.randf() * 3)))
	mb.cyl(Vector3(-sd * 0.55, fl + 0.05, tz + 0.05), Vector3(-sd * 0.5, fl + 1.0, tz - 0.05), 0.016, WOOD, 0.6, 0.0, 6)   # the shovel
	mb.box(Vector3(-sd * 0.56, fl + 0.12, tz + 0.06), Vector3(0.26, 0.3, 0.03), 0x3a3c3e, 0.4, 0, 0, 0.7, Basis(Vector3(1, 0, 0), 0.08))

## The Jupiter, from two photos of the replica's cab: dark green matchboard all over under a boarded ceiling, vermilion
## window frames; the black backhead with the bronze turret on top and its red handwheels, the big brass steam gauge on
## its stand with two smaller ones beside it; the polished throttle lever slanting across to the engineer on the right,
## the round fire door on its chain; the brass injector and its lagged pipe on the fireman's side; the tall reversing
## lever with its red grip in a toothed quadrant, the brass brake valve by the window; buttoned black leather cushions
## on varnished boxes. The tender's logs behind.
static func _jupiter(mb: MB, e: Vector3) -> void:
	var fl := e.y - 1.65
	var zf := -2.34
	var zb := -4.2
	var W := 1.245
	var ye := fl + 1.92
	var zc := (zf + zb) / 2
	var GN := 0x64806f
	var GN2 := 0x587364
	var RD := 0x84504a
	var BK := 0x494c51
	var BR := 0xb8a272
	var BZ := 0x927a5e
	var CU := 0xa2836e
	var ST := 0xb0b4b8
	var WD := 0xa8927a
	var fine := LR.quality >= 1
	var pipe := func(pts: Array, r: float, col: int, rough := 0.35, metal := 0.85):
		for k in pts.size() - 1:
			mb.cyl(pts[k], pts[k + 1], r, col, rough, metal, 10)
			if k > 0:
				mb.ball(pts[k], r, col, rough, metal)
	var valve := func(p: Vector3, n: Vector3, r := 0.05):   # a red handwheel on its stem
		mb.cyl(p, p + n * 0.07, 0.012, BR, 0.3, 0.9, 6)
		mb.cyl(p + n * 0.015, p + n * 0.035, 0.024, BR, 0.3, 0.9, 6)
		mb.wheel(p + n * 0.075, n, r, RD, 4, 0.009)
	# the floor: worn planks; the iron fall plate
	for k in 13:
		var x := -W + (k + 0.5) * (2 * W / 13.0)
		mb.box(Vector3(x, fl - 0.03, zc), Vector3(2 * W / 13.0 - 0.012, 0.06, zf - zb), 0x70645a if k % 2 else 0x665a50, 0.85, 2)
	mb.box(Vector3(0, fl - 0.01, zb - 0.28), Vector3(1.3, 0.03, 0.62), 0x505358, 0.45, 3, 0, 0.6)
	# the ceiling: narrow green boards on two carlines, following the roof's low arch
	var ry := func(x: float) -> float:
		return ye + 0.02 + 0.2 * (1.0 - pow(x / 1.44, 2.0))
	for k in 20:
		var x0 := -1.3 + k * 0.13
		var y0: float = ry.call(x0)
		var y1: float = ry.call(x0 + 0.13)
		mb.box(Vector3(x0 + 0.065, (y0 + y1) / 2, zc), Vector3(0.124, 0.025, zf - zb + 0.55), GN if k % 2 else GN2, 0.5, 0, 0, 0, Basis(Vector3(0, 0, 1), atan2(y1 - y0, 0.13)))
	for z in [zf - 0.5, zb + 0.5]:
		for k in 10:
			var x0 := -1.25 + k * 0.25
			var y0: float = ry.call(x0)
			var y1: float = ry.call(x0 + 0.25)
			mb.box(Vector3(x0 + 0.125, (y0 + y1) / 2 - 0.045, z), Vector3(0.256, 0.07, 0.05), GN2, 0.5, 0, 0, 0, Basis(Vector3(0, 0, 1), atan2(y1 - y0, 0.25)))
	# the iron rod across, the bell rope along the fireman's side
	mb.cyl(Vector3(-0.45, ye + 0.08, zf - 0.72), Vector3(0.45, ye + 0.08, zf - 0.72), 0.014, 0x74787e, 0.4, 0.4, 8)
	for s in [-1, 1]:
		mb.box(Vector3(s * 0.45, ye + 0.13, zf - 0.72), Vector3(0.04, 0.14, 0.05), BR, 0.3, 0, 0, 0.8)
	var rp := Vector3(1.0, ye - 0.02, zf)
	for k in 8:
		var q := Vector3(1.0 - k * 0.03, ye - 0.02 - 0.09 * sin((k + 1) / 8.0 * PI), lerpf(zf, zb - 0.2, (k + 1) / 8.0))
		mb.cyl(rp, q, 0.012, 0xb09a72, 0.95, 0.0, 6)
		rp = q
	# the sides: matchboard, the wide window in vermilion with a leather arm rest
	for sx in [-1, 1]:
		var X: float = sx * W
		wall(mb, "x", X, zb, zf, fl, ye + 0.03, [[zb + 0.13, zf - 0.09, fl + 1.07, fl + 1.8]], GN, 0.5, 0, 0.035, RD)
		for k in 14:
			mb.box(Vector3(X - sx * 0.02, fl + 0.52, zb + (k + 0.5) * (zf - zb) / 14.0), Vector3(0.008, 1.02, 0.012), GN2, 0.6)
		mb.box(Vector3(X - sx * 0.01, fl + 1.43, zc - 0.42), Vector3(0.045, 0.72, 0.045), RD, 0.45)
		mb.box(Vector3(X - sx * 0.01, fl + 1.43, zc + 0.12), Vector3(0.045, 0.72, 0.045), RD, 0.45)
		mb.box(Vector3(X - sx * 0.05, fl + 1.075, zc - 0.05), Vector3(0.13, 0.06, 1.3), 0x47494d, 0.5)
		mb.box(Vector3(X - sx * 0.02, ye - 0.06, zc), Vector3(0.06, 0.1, zf - zb), GN2, 0.5)
		# the seat box in varnished pine, its buttoned leather cushion
		var sc := Vector3(sx * (W - 0.25), fl, zb + 0.66)
		mb.box(Vector3(sx * 0.925, fl + 0.22, zc + 0.02), Vector3(0.63, 0.44, zf - zb - 0.06), WD, 0.35, 2)   # the long box over the driving wheel
		mb.box(Vector3(sx * 0.925, fl + 0.445, zc + 0.02), Vector3(0.65, 0.02, zf - zb - 0.04), 0x9c866e, 0.4, 2)
		mb.box(sc + Vector3(0, 0.36, 0), Vector3(0.44, 0.72, 1.16), WD, 0.35, 2)
		mb.box(sc + Vector3(-sx * 0.222, 0.36, 0), Vector3(0.01, 0.6, 1.02), 0x9c866e, 0.35, 2)
		mb.box(sc + Vector3(-sx * 0.01, 0.75, 0), Vector3(0.48, 0.07, 1.2), 0x54575c, 0.35)
		for i in 3:
			for k in 8:
				var p := sc + Vector3((i - 1) * 0.15 - sx * 0.01, 0.757, -0.52 + k * 0.148)
				mb.ball(p, 0.074, 0x5a5d62 if (i + k) % 2 else 0x54575c, 0.32)
				if fine and i < 2 and k < 7:
					mb.ball(p + Vector3(0.075, 0.045, 0.074), 0.012, 0x55585c, 0.3)
		for k in 9:
			mb.ball(sc + Vector3(-sx * 0.25, 0.75, -0.54 + k * 0.135), 0.011, BR, 0.3, 0.8)
	# the front: a doorway either side of the boiler, seen past its shoulders
	wall(mb, "z", zf, -W, W, fl, ye + 0.02, [[0.84, 1.19, fl + 1.0, fl + 1.78], [-1.19, -0.84, fl + 1.0, fl + 1.78]], GN, 0.5, 0, 0.035, GN2)
	for k in 12:
		var xm := -W + (k + 0.5) * W / 6.0
		var yt: float = ry.call(xm)
		mb.box(Vector3(xm, (yt + ye) / 2, zf), Vector3(W / 6.0 + 0.004, yt - ye + 0.03, 0.035), GN, 0.5)
	# the backhead: black, round-shouldered, straight-sided below, rows of bolts round the edge
	var bz := -2.8
	var ol := []
	for k in 25:
		var t := k * PI / 24.0
		ol.append(Vector2(cos(t) * 0.68, 0.92 + sin(t) * 0.68))
	ol.append(Vector2(-0.62, 0.0))
	ol.append(Vector2(0.62, 0.0))
	var vc := mb._vc(BK, 0.3)
	var uv := Vector2(0.42, 0.0)
	var cen := Vector3(0, fl + 0.8, bz)
	for k in ol.size():
		var a: Vector2 = ol[k]
		var b: Vector2 = ol[(k + 1) % ol.size()]
		var A := Vector3(a.x, fl + a.y, bz)
		var B := Vector3(b.x, fl + b.y, bz)
		mb.tri(cen, A, B, Vector3(0, 0, -1), vc, uv)
		var n := Vector3(a.x + b.x, a.y + b.y - 1.6, 0).normalized()
		mb.tri(A, B, B + Vector3(0, 0, 0.5), n, vc, uv)
		mb.tri(A, B + Vector3(0, 0, 0.5), A + Vector3(0, 0, 0.5), n, vc, uv)
		for q in ([0.5] if k < 24 else [0.15, 0.32, 0.5, 0.68, 0.85]):
			var p := A.lerp(B, q).lerp(cen, 0.075)
			mb.cyl(p, p + Vector3(0, 0, -0.014), 0.014, BK, 0.4, 0.4, 6)
	if fine:
		for i in 5:
			for k in 6:
				var p := Vector3(-0.42 + i * 0.21, fl + 0.18 + k * 0.22, bz)
				if Vector2(p.x, p.y - fl - 0.48).length() > 0.3:
					mb.cyl(p, p + Vector3(0, 0, -0.008), 0.011, 0x6a6d73, 0.4, 0.4, 6)
	var on := func(x: float, y: float, d: float) -> Vector3:
		return Vector3(x, fl + y, bz - d)
	# the round fire door: a ring, the dished door with a chain to the lever over it, the glow round its edge
	var fd: Vector3 = on.call(0.03, 0.46, 0.0)
	mb.cyl(fd + Vector3(0, 0, 0.01), fd + Vector3(0, 0, -0.012), 0.245, 0xff7a1a, 0.5, 0.0, 26, 2.6)
	for k in 22:
		var a := k / 22.0 * TAU
		var b := (k + 1) / 22.0 * TAU
		mb.cyl(fd + Vector3(cos(a), sin(a), 0) * 0.27 + Vector3(0, 0, -0.015), fd + Vector3(cos(b), sin(b), 0) * 0.27 + Vector3(0, 0, -0.015), 0.024, 0x55585d, 0.5, 0.3, 6)
	mb.cyl(fd + Vector3(0, 0, -0.012), fd + Vector3(0, 0, -0.045), 0.228, 0x505358, 0.5, 0.3, 26)
	mb.cyl(fd + Vector3(0, 0, -0.045), fd + Vector3(0, 0, -0.065), 0.15, 0x585b61, 0.5, 0.3, 22, 0.0, 0.1)
	mb.box(fd + Vector3(0.0, 0.03, -0.065), Vector3(0.52, 0.035, 0.018), 0x6e7277, 0.4, 0, 0, 0.6)
	mb.box(fd + Vector3(-0.27, 0.03, -0.05), Vector3(0.05, 0.12, 0.05), 0x6e7277, 0.4, 0, 0, 0.6)
	mb.cyl(fd + Vector3(0.29, -0.12, -0.04), fd + Vector3(0.29, 0.18, -0.04), 0.018, 0x6e7277, 0.4, 0.6, 8)
	mb.box(on.call(0.03, 0.1, 0.12), Vector3(0.62, 0.03, 0.26), 0x5a5d62, 0.5, 3, 0, 0.5)
	# the turret: a fat bronze block across the top of the boiler, with its red handwheels before, above and below
	var tc: Vector3 = on.call(0.02, 1.66, 0.02)
	mb.cyl(tc + Vector3(0.27, 0, 0), tc - Vector3(0.27, 0, 0), 0.062, BZ, 0.4, 0.8, 14)
	mb.box(tc + Vector3(0, -0.005, 0), Vector3(0.2, 0.17, 0.15), BZ, 0.4, 0, 0, 0.8)
	mb.cyl(tc - Vector3(0, 0.2, 0), tc, 0.05, BZ, 0.4, 0.8, 12)
	for x in [-0.27, -0.12, 0.12, 0.27]:
		mb.cyl(tc + Vector3(x - 0.012, 0, 0), tc + Vector3(x + 0.012, 0, 0), 0.085, BZ, 0.4, 0.8, 14)
	for x in [-0.2, -0.05, 0.09, 0.2]:
		valve.call(tc + Vector3(x, -0.005, -0.06), Vector3(0, 0.1, -1).normalized(), 0.047)
	for x in [-0.2, 0.2]:
		mb.cyl(tc + Vector3(x, 0, 0), tc + Vector3(x, 0.11, 0), 0.028, BZ, 0.4, 0.8, 8)
		valve.call(tc + Vector3(x, 0.09, 0), Vector3(0, 1, -0.3).normalized(), 0.055)
	for x in [-0.12, 0.0, 0.13]:
		valve.call(tc + Vector3(x, -0.1, -0.05), Vector3(0, -0.35, -1).normalized(), 0.036)
	valve.call(tc + Vector3(0.28, 0, 0), Vector3(1, 0.1, -0.35).normalized(), 0.055)
	# the big brass steam gauge on its stand over the turret, two smaller ones beside it, one on the engineer's post
	mb.cyl(tc + Vector3(0.06, 0.05, 0.02), tc + Vector3(0.06, 0.2, 0.02), 0.018, BR, 0.3, 0.9, 8)
	mb.gauge(tc + Vector3(0.06, 0.3, -0.03), Vector3(-0.12, -0.12, -1), 0.13, A_VAC, 0.7, BR)
	mb.gauge(tc + Vector3(-0.17, 0.2, -0.04), Vector3(0.1, -0.1, -1), 0.082, A_PRESS, 0.5, BR)
	mb.gauge(tc + Vector3(-0.36, 0.24, -0.02), Vector3(0.2, -0.1, -1), 0.07, A_AIR, -0.5, BR)
	mb.gauge(Vector3(-0.77, fl + 1.86, zf - 0.08), Vector3(0.1, -0.1, -1), 0.062, A_PRESS, 1.0, BR)
	pipe.call([tc + Vector3(-0.17, 0.12, 0), tc + Vector3(-0.17, 0.02, 0.02), tc + Vector3(-0.12, -0.02, 0.02)], 0.009, CU)
	for k in 12:   # copper looping over from the big gauge to the wall
		var a := k / 12.0 * PI
		var b := (k + 1) / 12.0 * PI
		mb.cyl(tc + Vector3(0.0 - 0.13 * cos(a) - 0.06, 0.3 + 0.2 * sin(a), 0.04), tc + Vector3(0.0 - 0.13 * cos(b) - 0.06, 0.3 + 0.2 * sin(b), 0.04), 0.009, CU, 0.35, 0.85, 6)
	pipe.call([Vector3(-0.77, fl + 1.79, zf - 0.05), Vector3(-0.77, fl + 1.2, zf - 0.05), Vector3(-0.7, fl + 1.0, zf - 0.12)], 0.009, CU)
	# the throttle: its brass bracket on the backhead, the long polished lever across to the engineer, latched to a bar
	var tp: Vector3 = on.call(0.17, 1.2, 0.09)
	mb.box(on.call(0.02, 1.29, 0.05), Vector3(0.12, 0.16, 0.1), BR, 0.3, 0, 0, 0.8)
	mb.cyl(on.call(0.02, 1.27, 0.0), on.call(0.02, 1.27, 0.16), 0.032, ST, 0.25, 0.9, 10)
	var th: Vector3 = on.call(-0.56, 1.5, 0.17)
	mb.cyl(tp, th, 0.017, ST, 0.2, 0.9, 10)
	mb.cyl(th, th + (th - tp).normalized() * 0.14, 0.024, ST, 0.2, 0.9, 10)
	mb.ball(th + (th - tp).normalized() * 0.14, 0.027, ST, 0.2, 0.9)
	mb.cyl(tp + Vector3(0, 0, 0.09), tp + Vector3(0, 0, -0.03), 0.026, BR, 0.3, 0.9, 10)
	mb.cyl(on.call(-0.3, 1.36, 0.02), on.call(-0.3, 1.36, 0.19), 0.014, ST, 0.25, 0.9, 8)
	var cp: Vector3 = on.call(0.02, 1.2, 0.14)   # the chain down to the fire door
	for k in 17:
		var q := cp.lerp(fd + Vector3(0.0, 0.05, -0.09), (k + 1) / 17.0) + Vector3(0, 0, -0.05 * sin((k + 1) / 17.0 * PI))
		mb.cyl(cp, q, 0.011 if k % 2 else 0.006, 0x9a9ea2, 0.4, 0.8, 5)
		cp = q
	# the water glass and three gauge cocks, the lubricator's black drum with its glass, on the fireman's side
	var wg: Vector3 = on.call(0.36, 1.13, 0.05)
	mb.cyl(wg - Vector3(0, 0.15, 0), wg + Vector3(0, 0.15, 0), 0.042, 0x55585d, 0.4, 0.4, 14)
	mb.cyl(wg + Vector3(0, 0.15, 0), wg + Vector3(0, 0.2, 0), 0.03, BR, 0.3, 0.9, 10)
	mb.cyl(wg - Vector3(0, 0.2, 0), wg - Vector3(0, 0.15, 0), 0.03, BR, 0.3, 0.9, 10)
	mb.box(wg + Vector3(0, 0, -0.043), Vector3(0.022, 0.22, 0.008), 0xd8e6ea, 0.08, 0, 0.15)
	valve.call(wg + Vector3(0, -0.21, -0.02), Vector3(0, -0.2, -1).normalized(), 0.038)
	var w2: Vector3 = on.call(-0.27, 1.1, 0.05)
	for s in [-1, 1]:
		mb.box(w2 + Vector3(0, s * 0.13, 0), Vector3(0.05, 0.05, 0.07), BR, 0.3, 0, 0, 0.9)
	mb.cyl(w2 - Vector3(0, 0.12, 0.02), w2 + Vector3(0, 0.12, -0.02), 0.013, 0xdce8ec, 0.05, 0.0, 8, 0.12)
	for k in 3:
		var p: Vector3 = on.call(-0.42 + k * 0.045, 0.78 + k * 0.11, 0.0)
		mb.cyl(p, p + Vector3(0, 0, -0.09), 0.013, BR, 0.3, 0.9, 8)
		mb.lever(p + Vector3(0, 0, -0.07), Vector3(0.2, -1, 0), 0.055, BR, 0x3a2a20, 0.007)
	# the engineer's side of the backhead: the air pump's black valve block with its wheels and pipes
	mb.box(on.call(-0.46, 1.02, 0.09), Vector3(0.17, 0.2, 0.15), 0x55585d, 0.45, 0, 0, 0.4)
	mb.cyl(on.call(-0.46, 1.12, 0.09), on.call(-0.46, 1.2, 0.09), 0.055, 0x5d6066, 0.45, 0.4, 14)
	valve.call(on.call(-0.46, 1.01, 0.16), Vector3(0, 0, -1), 0.04)
	valve.call(on.call(-0.55, 0.92, 0.1), Vector3(-1, 0, -0.5).normalized(), 0.035)
	pipe.call([on.call(-0.43, 0.94, 0.08), on.call(-0.43, 0.5, 0.08), on.call(-0.5, 0.36, 0.08), on.call(-0.5, 0.0, 0.08)], 0.032, 0x55585d, 0.5, 0.4)
	pipe.call([on.call(-0.51, 0.94, 0.08), on.call(-0.51, 0.62, 0.08), on.call(-0.6, 0.5, 0.05), on.call(-0.6, 0.0, 0.05)], 0.018, CU)
	pipe.call([tc + Vector3(-0.27, 0, 0), on.call(-0.42, 1.6, 0.04), on.call(-0.49, 1.44, 0.05), on.call(-0.47, 1.2, 0.08)], 0.017, CU)
	# the fireman's side: the big brass injector on the wall, its lagged steam pipe from the turret, water pipe to the floor
	var ij := Vector3(0.83, fl + 1.02, bz - 0.12)
	pipe.call([tc + Vector3(0.27, -0.02, 0.02), tc + Vector3(0.42, -0.02, 0.0), Vector3(0.62, fl + 1.54, bz - 0.05), Vector3(0.78, fl + 1.42, bz - 0.12), Vector3(0.83, fl + 1.2, bz - 0.12)], 0.036, 0x65686d, 0.75, 0.1)
	mb.cyl(ij + Vector3(0, 0.2, 0), ij + Vector3(0, 0.13, 0), 0.06, BR, 0.3, 0.9, 8)
	mb.cyl(ij + Vector3(0, 0.14, 0), ij - Vector3(0, 0.12, 0), 0.062, 0xb08a60, 0.32, 0.85, 14)
	mb.cyl(ij + Vector3(0, 0, 0.14), ij + Vector3(0, 0, -0.22), 0.05, BR, 0.3, 0.9, 14)
	for z in [0.12, -0.12, -0.2]:
		mb.cyl(ij + Vector3(0, 0, z + 0.012), ij + Vector3(0, 0, z - 0.012), 0.068, BR, 0.3, 0.9, 6)
	valve.call(ij + Vector3(0, 0.02, -0.22), Vector3(-0.2, 0, -1).normalized(), 0.06)
	valve.call(ij + Vector3(-0.05, 0.06, -0.05), Vector3(-1, 0.2, -0.3).normalized(), 0.045)
	mb.lever(ij + Vector3(0, 0.2, -0.02), Vector3(-0.15, 1, -0.35), 0.24, ST, 0xd8dad8, 0.011)
	pipe.call([ij - Vector3(0, 0.1, 0), Vector3(0.83, fl + 0.6, bz - 0.12), Vector3(0.76, fl + 0.4, bz - 0.16), Vector3(0.76, fl, bz - 0.16)], 0.028, 0xb08a60)
	pipe.call([ij + Vector3(0, 0, 0.12), Vector3(0.86, fl + 0.98, zf - 0.06), Vector3(0.86, fl + 0.6, zf - 0.04), Vector3(0.7, fl + 0.5, zf - 0.04)], 0.022, CU)
	pipe.call([on.call(0.42, 0.95, 0.03), on.call(0.47, 0.6, 0.04), on.call(0.47, 0.0, 0.04)], 0.012, CU)
	pipe.call([on.call(0.52, 1.1, 0.03), on.call(0.55, 0.7, 0.04), on.call(0.55, 0.0, 0.04)], 0.009, CU)
	# the reversing lever: a tall steel bar with a red grip and latch, in its toothed quadrant on the floor
	var jx := -0.575
	var jz := bz - 0.22
	for dx in [-0.035, 0.035]:
		for k in 12:
			var a := -0.75 + k * 0.125
			var p0 := Vector3(jx + dx, fl - 0.35 + 0.98 * cos(a), jz + 0.98 * sin(a))
			var p1 := Vector3(jx + dx, fl - 0.35 + 0.98 * cos(a + 0.125), jz + 0.98 * sin(a + 0.125))
			mb.cyl(p0, p1, 0.02, 0x7c8085, 0.4, 0.7, 6)
			if dx < 0.0:
				mb.box(p0 + Vector3(0.035, 0.022, 0), Vector3(0.035, 0.022, 0.04), 0x9a9ea2, 0.4, 0, 0, 0.7)
	for a in [-0.75, 0.75]:
		mb.box(Vector3(jx, fl + 0.18, jz + 0.98 * sin(a)), Vector3(0.09, 0.4, 0.04), 0x606368, 0.5, 0, 0, 0.5)
	var jd := Vector3(0, 1, 0.12).normalized()
	var jb := Vector3(jx, fl - 0.05, jz - 0.06)
	mb.box(jb + jd * 0.6, Vector3(0.03, 1.24, 0.055), ST, 0.3, 0, 0, 0.85, Basis(Vector3(1, 0, 0), 0.12))
	mb.cyl(jb + jd * 1.16, jb + jd * 1.42, 0.027, 0x9c5e56, 0.35, 0.0, 12, 0.0, 0.022)
	mb.cyl(jb + jd * 1.14, jb + jd * 1.18, 0.034, BR, 0.3, 0.9, 10)
	mb.cyl(jb + jd * 0.95 + Vector3(0, 0, -0.05), jb + jd * 1.38 + Vector3(0, 0, -0.075), 0.01, ST, 0.3, 0.85, 7)
	mb.box(jb + jd * 0.93 + Vector3(0, 0, -0.03), Vector3(0.06, 0.16, 0.07), 0x9a9ea2, 0.35, 0, 0, 0.7)
	# the brake valve: brass on its column by the window, a black handle over it
	var bv := Vector3(-1.02, fl + 0.98, bz - 0.06)
	mb.cyl(Vector3(bv.x, fl, bv.z), bv, 0.026, BZ, 0.4, 0.8, 10)
	mb.cyl(bv - Vector3(0, 0.1, 0), bv + Vector3(0, 0.05, 0), 0.06, 0xa88a60, 0.32, 0.85, 16)
	mb.cyl(bv + Vector3(0, 0.05, 0), bv + Vector3(0, 0.1, 0), 0.078, BR, 0.3, 0.9, 16, 0.0, 0.04)
	mb.cyl(bv + Vector3(0.05, -0.04, 0), bv + Vector3(0.13, -0.04, 0), 0.026, BR, 0.3, 0.9, 10)
	mb.lever(bv + Vector3(0, 0.1, 0), Vector3(0.25, 0.4, -1), 0.21, 0x4a4c50, 0x303236, 0.012)
	# the whistle cord from the roof, a wooden toggle on it
	var wc := Vector3(-0.5, ye + 0.1, bz - 0.14)
	mb.cyl(wc, wc - Vector3(0, 0.26, 0), 0.006, 0xb09a72, 0.9, 0.0, 5)
	mb.cyl(wc - Vector3(0.055, 0.265, 0), wc - Vector3(-0.055, 0.265, 0), 0.016, 0x9a6a40, 0.5, 0.0, 10)
	# an oil can on the shelf, a lantern hung by the window
	mb.box(on.call(0.2, 0.86, 0.09), Vector3(0.36, 0.02, 0.14), 0x5a5d62, 0.5, 0, 0, 0.5)
	var oc: Vector3 = on.call(0.26, 0.87, 0.09)
	mb.cyl(oc, oc + Vector3(0, 0.09, 0), 0.045, BR, 0.3, 0.85, 14, 0.0, 0.03)
	mb.cyl(oc + Vector3(0, 0.09, 0), oc + Vector3(-0.09, 0.2, 0.0), 0.007, BR, 0.3, 0.85, 6)
	# behind: the tender's blue front with its toolboxes, and the logs piled to the roof
	var tz := zb - 0.72
	mb.box(Vector3(0, fl + 0.35, tz), Vector3(2.4, 0.9, 0.05), 0x5f719c, 0.4)
	var R := RandomNumberGenerator.new()
	R.seed = 11
	for i in 9:
		for k in 15:
			var p := Vector3(-1.05 + k * 0.15 + R.randf_range(-0.03, 0.03), fl + 0.84 + i * 0.125, tz - 0.12 - R.randf() * 0.08)
			var col: int = [0x9c8c74, 0x8c7a62, 0xa89a82, 0x7c6a50][R.randi() % 4]
			mb.box(p, Vector3(0.125, 0.11, 0.3), col, 0.9, 2, 0, 0, Basis.from_euler(Vector3(R.randf_range(-0.1, 0.1), R.randf_range(-0.12, 0.12), R.randf_range(-0.7, 0.7))))

## The Black Five, from a photo of a Stanier cab: dark red roof, ribs and window frames over black lower sides, a
## planked red-brown floor; the black backhead with the bronze steam manifold across its top, two small handwheels
## hanging under it, the long steel regulator handle slanting down toward the driver (on the left), a water gauge either
## side, copper pipes sweeping down past the brass sliding fire doors, the tray over them with the oil can, two brass
## drum gauges high on the fireman's side; the screw reverser on its black stand under the driver's window, his folding
## seat, the brass hand grip. The tender's front and the coal behind.
static func _black5(mb: MB, e: Vector3) -> void:
	var fl := e.y - 1.65
	var zf := e.z + 0.94   # just inside the outer shell's front plate
	var zb := e.z - 0.85
	var W := 1.29
	var ye := fl + 1.85      # the eaves
	var zc := (zf + zb) / 2
	var RD := 0x7e625d
	var RD2 := 0x6c5450
	var BK := 0x64676d
	var BZ := 0x96846c       # the manifold's old bronze
	var BR := 0xb8a880
	var CU := 0xa48a7a
	var ST := 0xa4a8ac
	var fine := LR.quality >= 1
	var pipe := func(pts: Array, r: float, col: int, rough := 0.35, metal := 0.85):
		for k in pts.size() - 1:
			mb.cyl(pts[k], pts[k + 1], r, col, rough, metal, 12)
			if k > 0:
				mb.ball(pts[k], r, col, rough, metal)
	var nut := func(p: Vector3, up: Vector3, r: float, h: float, col: int):   # a six-sided union nut
		mb.cyl(p - up * h / 2, p + up * h / 2, r, col, 0.3, 0.9, 6)
	# the floor: dark red-brown planks, a raised middle, the steel fall plate
	for k in 14:
		var x := -W + (k + 0.5) * (2 * W / 14.0)
		mb.box(Vector3(x, fl - 0.04, zc), Vector3(2 * W / 14.0 - 0.01, 0.08, zf - zb), 0x785650 if k % 2 else 0x6c4c47, 0.6, 2)
	mb.box(Vector3(0, fl - 0.02, zb - 0.12), Vector3(1.7, 0.03, 0.5), 0x4a4d50, 0.45, 3, 0, 0.6)
	# the roof: a shallow arch in dark red, its ribs with gussets at the eaves, the rail along each side
	var ry := func(x: float) -> float:
		return ye + 0.4 * (1.0 - pow(absf(x) / 1.36, 2.2)) - 0.03
	for k in 16:
		var x0 := -1.36 + k * 0.17
		var x1 := x0 + 0.17
		var y0: float = ry.call(x0)
		var y1: float = ry.call(x1)
		var L := Vector2(x1 - x0, y1 - y0).length()
		var R := Basis(Vector3(0, 0, 1), atan2(y1 - y0, x1 - x0))
		mb.box(Vector3((x0 + x1) / 2, (y0 + y1) / 2, zc - 0.13), Vector3(L + 0.012, 0.03, zf - zb + 0.26), RD, 0.6, 0, 0, 0, R)
		for z in [zf - 0.62, zb + 0.35, zb - 0.22]:
			mb.box(Vector3((x0 + x1) / 2, (y0 + y1) / 2 - 0.045, z), Vector3(L + 0.012, 0.07, 0.025), RD2, 0.55, 0, 0, 0, R)
	mb.box(Vector3(0, ry.call(0.0) - 0.03, zc + 0.05), Vector3(0.7, 0.03, 0.6), RD2, 0.6)
	# the sides: black below the arm rest, red above; two panes in red frames, the open rear with its black edge
	for sx in [-1, 1]:
		var X: float = sx * W
		mb.box(Vector3(X, fl + 0.6, zc), Vector3(0.05, 1.2, zf - zb), BK, 0.4, 6, 0, 0.2)
		wall(mb, "x", X, zb + 0.35, zf, fl + 1.2, ye + 0.02, [[zf - 0.62, zf - 0.1, fl + 1.27, fl + 1.74], [zf - 1.2, zf - 0.7, fl + 1.27, fl + 1.74]], RD, 0.5, 0, 0.05, RD2)
		mb.box(Vector3(X - sx * 0.04, fl + 1.2, zc + 0.15), Vector3(0.1, 0.05, zf - zb - 0.3), RD2, 0.45)
		mb.box(Vector3(X - sx * 0.03, ye - 0.03, zc), Vector3(0.05, 0.09, zf - zb), RD2, 0.5)
		mb.cyl(Vector3(X, fl + 1.2, zb + 0.35), Vector3(X, ye, zb + 0.35), 0.03, BK, 0.4, 0.2, 8)
		rivets(mb, Vector3(X - sx * 0.03, fl + 1.82, zb + 0.05), Vector3(X - sx * 0.03, fl + 1.82, zf - 0.05), 14, Vector3(-sx, 0, 0), RD2)
		rivets(mb, Vector3(X - sx * 0.028, fl + 0.12, zb + 0.05), Vector3(X - sx * 0.028, fl + 0.12, zf - 0.05), 12, Vector3(-sx, 0, 0), BK)
		# the half door at the back, green on the inside, with its hinges and spring
		var dp := Vector3(X - sx * 0.02, fl + 0.62, zb - 0.16)
		mb.box(dp, Vector3(0.03, 1.1, 0.34), 0x66766a, 0.5, 6)
		mb.box(dp + Vector3(-sx * 0.005, 0.56, 0), Vector3(0.05, 0.03, 0.36), 0x788a72, 0.5)
		for yy in [0.25, 0.95]:
			mb.box(Vector3(dp.x - sx * 0.025, fl + yy, zb + 0.0), Vector3(0.02, 0.08, 0.2), BK, 0.4, 0, 0, 0.4)
			mb.cyl(Vector3(dp.x - sx * 0.035, fl + yy - 0.05, zb), Vector3(dp.x - sx * 0.035, fl + yy + 0.05, zb), 0.014, ST, 0.4, 0.8, 6)
	# the front plate: red, its two windows beside the firebox, black at the foot
	mb.box(Vector3(0, fl + 0.6, zf), Vector3(2 * W, 1.2, 0.05), BK, 0.45, 6, 0, 0.2)
	wall(mb, "z", zf, -W, W, fl + 1.0, ye - 0.02, [[0.99, 1.23, fl + 1.1, fl + 1.72], [-1.23, -0.99, fl + 1.1, fl + 1.72]], RD, 0.5, 0, 0.05, RD2)
	for k in 14:
		var xm := -W + (k + 0.5) * W / 7.0
		var yt: float = ry.call(xm)
		mb.box(Vector3(xm, (yt + ye - 0.04) / 2, zf), Vector3(W / 7.0 + 0.004, yt - ye + 0.05, 0.05), RD, 0.5)
	# the backhead: black, wide shoulders, leaning away toward the top (its outline walked round, foot to shoulder)
	var ol := [Vector2(-0.72, 0.0), Vector2(-0.8, 0.35), Vector2(-0.85, 0.75)]
	for k in 21:   # over the top: a flattened arch
		var t := PI - k * PI / 20.0
		ol.append(Vector2(signf(cos(t)) * pow(absf(cos(t)), 0.72) * 0.87, 1.2 + pow(sin(t), 0.8) * 0.72))
	ol.append_array([Vector2(0.85, 0.75), Vector2(0.8, 0.35), Vector2(0.72, 0.0)])
	var bz := func(y: float) -> float:   # the face of the backhead at height y over the floor
		return zf - 0.62 + 0.13 * maxf(0.0, y - 0.75)
	var vc := mb._vc(BK, 0.35)
	var uv := Vector2(0.35, 0.0)
	var face := func(a: Vector3, b: Vector3, c: Vector3, n: Vector3):   # the side showing wound to match its normal
		if (b - a).cross(c - a).dot(n) > 0:
			mb.tri(a, c, b, n, vc, uv)
		else:
			mb.tri(a, b, c, n, vc, uv)
	var cen := Vector3(0, fl + 0.95, bz.call(0.95))
	for k in ol.size():
		var a: Vector2 = ol[k]
		var b: Vector2 = ol[(k + 1) % ol.size()]
		var A := Vector3(a.x, fl + a.y, bz.call(a.y))
		var B := Vector3(b.x, fl + b.y, bz.call(b.y))
		face.call(cen, A, B, Vector3(0, 0.1, -1).normalized())
		var n := Vector3(-(b.y - a.y), b.x - a.x, 0).normalized()
		if n.dot(Vector3(a.x + b.x, a.y + b.y - 1.9, 0)) < 0:
			n = -n
		var A2 := Vector3(A.x, A.y, zf)
		var B2 := Vector3(B.x, B.y, zf)
		face.call(A, A2, B2, n)
		face.call(A, B2, B, n)
		if a.y > 0.0 or b.y > 0.0:
			for q in (4 if a.y < 1.2 and b.y <= 1.2 else 1):
				var p := A.lerp(B, (q + 0.5) / (4.0 if a.y < 1.2 and b.y <= 1.2 else 1.0))
				mb.cyl(p.lerp(cen, 0.07), p.lerp(cen, 0.07) + Vector3(0, 0, -0.012), 0.013, BK, 0.35, 0.4, 6)
	var on := func(x: float, y: float, d: float) -> Vector3:   # a point d in front of the backhead
		return Vector3(x, fl + y, bz.call(y) - d)
	# the steam manifold across the top: a fat bronze pipe with flanges, bosses, valves on top and hanging below
	var m0: Vector3 = on.call(0.52, 1.74, 0.13)
	var m1: Vector3 = on.call(-0.56, 1.74, 0.13)
	mb.cyl(m0, m1, 0.05, BZ, 0.35, 0.85, 14)
	for x in [0.52, 0.46, 0.2, -0.1, -0.16, -0.5, -0.56]:
		var c: Vector3 = on.call(x, 1.74, 0.13)
		mb.cyl(c + Vector3(0.015, 0, 0), c - Vector3(0.015, 0, 0), 0.075, BZ, 0.35, 0.85, 14)
	for x in [0.33, 0.05, -0.33]:
		var c: Vector3 = on.call(x, 1.74, 0.13)
		mb.cyl(c + Vector3(0, -0.13, 0), c + Vector3(0, 0.09, 0), 0.045, BZ, 0.35, 0.85, 12)
		for yy in [0.09, -0.07, -0.13]:
			mb.cyl(c + Vector3(0, yy - 0.014, 0), c + Vector3(0, yy + 0.014, 0), 0.066, BZ, 0.35, 0.85, 12)
		mb.cyl(c + Vector3(0, 0, 0), c + Vector3(0, 0, -0.08), 0.042, BZ, 0.35, 0.85, 12)
		nut.call(c + Vector3(0, 0, -0.09), Vector3(0, 0, 1), 0.025, 0.03, BR)
	var tv: Vector3 = on.call(0.0, 1.88, 0.12)
	mb.cyl(tv + Vector3(0, -0.1, 0), tv, 0.035, BZ, 0.35, 0.85, 10)
	mb.cyl(tv + Vector3(0, 0.0, 0.05), tv + Vector3(0, 0.0, -0.07), 0.055, BZ, 0.35, 0.85, 14)
	mb.box(Vector3(0, fl + 1.74, bz.call(1.74) - 0.05), Vector3(0.9, 0.05, 0.12), BK, 0.4, 0, 0, 0.3)
	# the two handwheels under it (the injectors' steam valves), and the blower's out on the driver's side
	for x in [0.33, 0.05]:
		var c: Vector3 = on.call(x, 1.52, 0.12)
		mb.box(c + Vector3(0, 0, 0.04), Vector3(0.09, 0.14, 0.12), BZ, 0.4, 0, 0, 0.8)
		mb.cyl(c, c + Vector3(0, 0, -0.1), 0.013, BR, 0.3, 0.9, 6)
		mb.wheel(c + Vector3(0, 0, -0.11), Vector3(0, 0.1, -1), 0.068, 0xc8bc9c, 5, 0.011)
		mb.lever(c + Vector3(0, -0.06, -0.11), Vector3(0.1, -1, 0), 0.05, 0xc8bc9c, 0x7c6c4c, 0.008)
	# the regulator: its boss on the backhead, the flat steel arm slanting down to the driver, the round grip
	var rp: Vector3 = on.call(0.02, 1.4, 0.12)
	mb.cyl(rp + Vector3(0, 0, 0.13), rp + Vector3(0, 0, -0.03), 0.06, BZ, 0.35, 0.8, 14)
	nut.call(rp + Vector3(0, 0, -0.04), Vector3(0, 0, 1), 0.035, 0.04, ST)
	var r1 := rp + Vector3(0.24, -0.05, -0.05)
	var r2 := rp + Vector3(0.42, -0.36, -0.09)
	var r3 := rp + Vector3(0.52, -0.58, -0.11)
	mb.cyl(rp + Vector3(0, 0, -0.02), r1, 0.026, ST, 0.22, 0.9, 8)
	mb.ball(r1, 0.027, ST, 0.22, 0.9)
	mb.cyl(r1, r2, 0.024, ST, 0.22, 0.9, 8)
	mb.cyl(r2, r3, 0.021, ST, 0.18, 0.95, 12)
	mb.ball(r3, 0.021, ST, 0.18, 0.95)
	nut.call(r2, (r3 - r2).normalized(), 0.03, 0.02, ST)
	# a water gauge either side: brass cocks top and bottom, the glass between, the drain and its copper pipe
	for sx in [1, -1]:
		var gx: float = 0.2 if sx > 0 else -0.36
		var gt: Vector3 = on.call(gx, 1.5, 0.07)
		var gb: Vector3 = on.call(gx, 1.16, 0.07)
		mb.cyl(gt, gb, 0.018, 0xc8dce2, 0.05, 0.0, 10, 0.12)
		mb.cyl(gt.lerp(gb, 0.45), gb, 0.0195, 0x7f9ba6, 0.05, 0.0, 10, 0.08)
		for q in [gt, gb]:
			mb.cyl(q + Vector3(0, 0, 0.08), q, 0.022, BR, 0.3, 0.9, 8)
			nut.call(q, Vector3(0, 1, 0), 0.034, 0.05, BR)
			mb.lever(q + Vector3(-0.03, 0, -0.02), Vector3(-0.3, -1, -0.1), 0.09, BR, 0x7c6c4c, 0.008)
		mb.cyl(gt + Vector3(-0.07, 0.02, 0), gb + Vector3(-0.07, 0.0, 0), 0.007, ST, 0.3, 0.9, 6)
		nut.call(gb + Vector3(0, -0.1, 0), Vector3(0, 1, 0), 0.026, 0.05, BR)
		mb.cyl(gb, gb + Vector3(0, -0.12, 0), 0.015, BR, 0.3, 0.9, 6)
		mb.lever(gb + Vector3(0, -0.09, -0.02), Vector3(-1, 0, 0), 0.08, BR, 0x7c6c4c, 0.009)
		pipe.call([gb + Vector3(0, -0.12, 0), on.call(gx + sx * 0.02, 0.95, 0.06), on.call(gx + sx * 0.12, 0.8, 0.07), on.call(gx + sx * 0.14, 0.1, 0.09)], 0.012, CU)
	# the big copper pipes: two down the driver's side from the manifold, one each from the injector valves
	pipe.call([on.call(0.56, 1.74, 0.13), on.call(0.64, 1.7, 0.12), on.call(0.66, 1.6, 0.12), on.call(0.66, 0.75, 0.1), on.call(0.58, 0.02, 0.16)], 0.024, CU)
	pipe.call([on.call(0.33, 1.86, 0.12), on.call(0.6, 1.86, 0.12), on.call(0.72, 1.78, 0.12), on.call(0.73, 0.75, 0.1), on.call(0.65, 0.02, 0.16)], 0.022, CU)
	pipe.call([on.call(0.33, 1.45, 0.12), on.call(0.33, 1.25, 0.1), on.call(0.28, 1.1, 0.1), on.call(0.44, 0.98, 0.1), on.call(0.5, 0.86, 0.11), on.call(0.5, 0.05, 0.13)], 0.023, CU)
	pipe.call([on.call(0.05, 1.45, 0.12), on.call(0.03, 1.25, 0.1), on.call(-0.08, 1.08, 0.1), on.call(-0.38, 0.98, 0.1), on.call(-0.5, 0.82, 0.11), on.call(-0.53, 0.6, 0.11), on.call(-0.46, 0.03, 0.15)], 0.025, CU)
	for p in [on.call(0.66, 1.4, 0.12), on.call(0.66, 1.18, 0.11), on.call(0.33, 1.4, 0.12), on.call(0.05, 1.4, 0.12)]:
		nut.call(p, Vector3(0, 1, 0), 0.042, 0.05, BR)
	var bw: Vector3 = on.call(0.66, 1.29, 0.12)
	mb.ball(bw, 0.05, BR, 0.35, 0.85)
	mb.cyl(bw, bw + Vector3(0.08, 0, -0.1), 0.014, BR, 0.3, 0.9, 6)
	mb.wheel(bw + Vector3(0.085, 0, -0.11), Vector3(0.6, 0, -0.8), 0.06, 0xa07468, 5, 0.01)
	# the two gauges high on the fireman's side: brass drums, white faces turned toward the driver, their looped pipes
	for q in [[on.call(-0.62, 1.56, 0.2), 0.125, A_PRESS, 1.2], [on.call(-0.5, 1.28, 0.17), 0.082, A_PRESS, -0.5]]:
		var c: Vector3 = q[0]
		var r: float = q[1]
		var n := Vector3(0.62, 0.02, -0.8).normalized()
		mb.cyl(c - n * 0.14, c - n * 0.005, r * 1.04, BR, 0.3, 0.85, 22)
		mb.gauge(c, n, r, q[2], q[3], BR)
		mb.cyl(c - n * 0.13, c - n * 0.13 + Vector3(0, 0, 0.12), 0.03, BZ, 0.4, 0.7, 8)
		var ft := c - n * 0.07 + Vector3(0, -r, 0)
		nut.call(ft + Vector3(0, -0.03, 0), Vector3(0, 1, 0), 0.03, 0.05, BR)
		nut.call(ft + Vector3(0, -0.09, 0), Vector3(0, 1, 0), 0.036, 0.05, BR)
		if r > 0.1:
			pipe.call([ft + Vector3(0.0, -0.11, 0), ft + Vector3(0.03, -0.26, 0), ft + Vector3(0, -0.32, 0), ft + Vector3(-0.05, -0.26, 0), ft + Vector3(-0.03, -0.11, 0.02)], 0.009, CU)
		else:
			pipe.call([ft + Vector3(0, -0.11, 0), ft + Vector3(0.0, -0.18, 0), on.call(-0.58, 0.85, 0.08), on.call(-0.6, 0.1, 0.1)], 0.012, CU)
	# the fire doors: two brass sliders on a brass back plate with their swinging links, the fire in the gap between,
	# the deflector tray under them; the black shelf above with an oil can keeping warm
	var fd: Vector3 = on.call(0.0, 0.6, 0.0)
	mb.box(fd + Vector3(0, 0, -0.015), Vector3(0.88, 0.42, 0.03), 0xa08868, 0.45, 0, 0, 0.7)
	mb.box(fd + Vector3(0, 0, -0.034), Vector3(0.36, 0.3, 0.01), 0xff7a1a, 0.5, 0, 3.0)
	for sx in [1, -1]:
		mb.box(fd + Vector3(sx * 0.125, 0, -0.065), Vector3(0.2, 0.36, 0.05), 0xaa9a74, 0.4, 0, 0, 0.8)
		mb.box(fd + Vector3(sx * 0.125, 0.0, -0.093), Vector3(0.17, 0.33, 0.01), 0xb4a47c, 0.35, 0, 0, 0.8)
	for yy in [0.2, -0.2]:
		mb.box(fd + Vector3(0, yy, -0.05), Vector3(0.9, 0.035, 0.07), 0x5a5248, 0.45, 0, 0, 0.6)
	var lk := func(a: Vector3, b: Vector3):
		mb.cyl(a, b, 0.02, BR, 0.35, 0.85, 6)
		for p in [a, b]:
			mb.cyl(p + Vector3(0, 0, 0.02), p + Vector3(0, 0, -0.03), 0.03, BR, 0.35, 0.85, 10)
			nut.call(p + Vector3(0, 0, -0.035), Vector3(0, 0, 1), 0.014, 0.02, ST)
	lk.call(fd + Vector3(0.1, 0.24, -0.12), fd + Vector3(0.16, -0.26, -0.12))
	lk.call(fd + Vector3(-0.09, 0.05, -0.12), fd + Vector3(-0.17, -0.28, -0.12))
	mb.cyl(fd + Vector3(0.16, -0.26, -0.11), fd + Vector3(-0.17, -0.28, -0.11), 0.014, ST, 0.35, 0.8, 8)
	mb.box(fd + Vector3(0.0, -0.32, -0.13), Vector3(0.34, 0.02, 0.2), 0xaa9a74, 0.4, 0, 0, 0.8, Basis(Vector3(1, 0, 0), -0.7))
	mb.box(fd + Vector3(0, 0.29, -0.1), Vector3(0.84, 0.025, 0.2), BK, 0.4, 0, 0, 0.3)
	mb.box(fd + Vector3(0, 0.31, -0.2), Vector3(0.84, 0.06, 0.015), BK, 0.4, 0, 0, 0.3)
	var oc := fd + Vector3(-0.12, 0.3, -0.1)
	mb.cyl(oc, oc + Vector3(0, 0.13, 0), 0.045, 0xb4b8bc, 0.25, 0.85, 16)
	mb.cyl(oc + Vector3(0, 0.13, 0), oc + Vector3(0, 0.15, 0), 0.045, 0xb4b8bc, 0.25, 0.85, 16, 0.0, 0.034)
	mb.cyl(oc + Vector3(0, 0.15, 0), oc + Vector3(0, 0.2, 0), 0.036, 0xb4b8bc, 0.25, 0.85, 16)
	# the driver's side: the raised black footboard, the screw reverser on its stand with its scale and long handle
	mb.box(Vector3(1.02, fl + 0.13, zf - 0.45), Vector3(0.5, 0.26, 0.86), BK, 0.45, 6, 0, 0.2)
	var rs := Vector3(1.06, fl + 0.26, zf - 0.42)
	for sx in [-1, 1]:
		mb.box(rs + Vector3(sx * 0.09, 0.3, 0), Vector3(0.025, 0.6, 0.34), BK, 0.4, 0, 0, 0.4)
	mb.box(rs + Vector3(0, 0.62, 0.02), Vector3(0.24, 0.1, 0.44), BK, 0.4, 0, 0, 0.4)
	mb.box(rs + Vector3(0, 0.675, 0.02), Vector3(0.09, 0.015, 0.4), BR, 0.35, 0, 0, 0.8)
	mb.quad(rs + Vector3(-0.125, 0.62, 0.02), Vector3(0, 0, 0.13), Vector3(0, 0.035, 0), A_PLATE, 0.0, 0.3)
	var sc := rs + Vector3(0, 0.62, -0.2)
	mb.cyl(sc, sc + Vector3(0, 0, -0.03), 0.1, 0x5c6064, 0.35, 0.8, 20)
	for k in 12:
		var a := k / 12.0 * TAU
		mb.box(sc + Vector3(cos(a) * 0.1, sin(a) * 0.1, -0.015), Vector3(0.022, 0.022, 0.03), 0x5c6064, 0.35, 0, 0, 0.8, Basis(Vector3(0, 0, 1), a))
	mb.cyl(sc, sc + Vector3(0, 0, -0.12), 0.035, ST, 0.25, 0.9, 12)
	mb.cyl(sc + Vector3(0, 0, -0.1), sc + Vector3(-0.13, 0.05, -0.12), 0.016, ST, 0.25, 0.9, 8)
	mb.cyl(sc + Vector3(-0.13, 0.05, -0.11), sc + Vector3(-0.13, 0.05, -0.27), 0.018, ST, 0.2, 0.9, 10)
	mb.box(Vector3(0.86, fl + 0.3, zf - 0.86), Vector3(0.13, 0.1, 0.1), BR, 0.45, 0, 0, 0.7)
	mb.cyl(Vector3(0.86, fl, zf - 0.86), Vector3(0.86, fl + 0.26, zf - 0.86), 0.014, CU, 0.35, 0.8, 6)
	# the vacuum brake and the vacuum gauge up on the driver's side, so he can see both
	var vb: Vector3 = on.call(0.5, 1.12, 0.12)
	mb.cyl(vb + Vector3(0, 0, 0.12), vb, 0.05, BZ, 0.4, 0.8, 14)
	mb.lever(vb + Vector3(0, 0, -0.01), Vector3(0.45, 0.9, -0.15), 0.2, ST, BLACK, 0.013)
	var vg: Vector3 = on.call(0.85, 1.02, 0.14)
	var vn := Vector3(0.1, 0.35, -1).normalized()
	mb.cyl(vg - vn * 0.13, vg - vn * 0.005, 0.082, BR, 0.3, 0.85, 20)
	mb.gauge(vg, vn, 0.078, A_VAC, 0.3, BR)
	# folding seats either side on their brackets; the brass hand grip by the door, on the driver's side
	for sx in [1, -1]:
		var sp := Vector3(sx * (W - 0.24), fl + 0.72, zb + 0.42)
		mb.box(sp, Vector3(0.38, 0.04, 0.32), 0x3c3a3a, 0.55)
		mb.box(sp + Vector3(-sx * 0.02, 0.02, 0), Vector3(0.3, 0.03, 0.26), 0x4a4545, 0.7)
		mb.cyl(sp + Vector3(-sx * 0.15, -0.03, 0.12), Vector3(sx * (W - 0.03), fl + 0.42, sp.z + 0.12), 0.014, ST, 0.4, 0.8, 6)
		mb.cyl(sp + Vector3(sx * 0.18, 0.02, -0.18), sp + Vector3(sx * 0.18, 0.02, 0.2), 0.014, ST, 0.4, 0.8, 6)
		pipe.call([Vector3(sx * (W - 0.1), fl, zb + 0.12), Vector3(sx * (W - 0.1), fl + 0.62, zb + 0.12), Vector3(sx * (W - 0.02), fl + 0.62, zb + 0.12)], 0.016, BR)
		mb.ball(Vector3(sx * (W - 0.1), fl + 0.62, zb + 0.12), 0.024, BR, 0.3, 0.85)
	# the fireman's side: the black step, the injector water handles, a bucket
	mb.box(Vector3(-1.05, fl + 0.13, zf - 0.4), Vector3(0.46, 0.26, 0.76), BK, 0.45, 6, 0, 0.2)
	for k in 2:
		mb.lever(Vector3(-0.8 - k * 0.12, fl + 0.24, zf - 0.72), Vector3(0, 1, -0.2), 0.34, ST, BLACK, 0.012)
	mb.cyl(on.call(-0.3, 0.0, 0.2), on.call(-0.3, 0.16, 0.2), 0.045, BK, 0.4, 0.3, 12)
	nut.call(on.call(-0.3, 0.17, 0.2), Vector3(0, 1, 0), 0.03, 0.04, BR)
	if fine:   # stay heads over the backhead, small pipes, the nuts on the manifold's flanges, the plates
		for j in 5:
			for i in 9:
				var x := -0.64 + i * 0.16
				var y := 0.94 + j * 0.13
				mb.cyl(on.call(x, y, 0.0), on.call(x, y, 0.008), 0.011, BK, 0.4, 0.3, 5)
		for k in 3:
			pipe.call([on.call(-0.56 - k * 0.03, 1.66, 0.1), on.call(-0.74 - k * 0.02, 1.4, 0.06), on.call(-0.76 - k * 0.02, 0.8, 0.05), on.call(-0.68 - k * 0.02, 0.05, 0.08)], 0.007, CU)
		for x in [0.49, 0.18, -0.13, -0.53]:
			var c: Vector3 = on.call(x, 1.74, 0.13)
			for q in 6:
				var a := q / 6.0 * TAU
				mb.cyl(c + Vector3(-0.022, cos(a) * 0.06, sin(a) * 0.06), c + Vector3(0.022, cos(a) * 0.06, sin(a) * 0.06), 0.009, BR, 0.35, 0.85, 6)
		mb.quad(on.call(0.0, 1.04, 0.012), Vector3(-0.08, 0, 0), Vector3(0, 0.024, 0), A_PLATE, 0.0, 0.3)
		for sx in [-1, 1]:   # the coil spring on the door
			for q in 9:
				var p := Vector3(sx * (W - 0.05), fl + 0.6 + q * 0.018, zb - 0.06 - q * 0.02)
				mb.cyl(p + Vector3(-0.02, 0, 0), p + Vector3(0.02, 0.009, -0.01), 0.005, ST, 0.4, 0.8, 5)
	# the tender's front: black, the shovelling plate and its opening, a locker either side, the coal and the shovel
	var tz := zb - 0.62
	mb.box(Vector3(0, fl + 0.45, tz - 0.1), Vector3(2.4, 0.95, 0.06), BK, 0.45, 6, 0, 0.2)
	mb.box(Vector3(0, fl + 0.95, tz + 0.05), Vector3(0.8, 0.03, 0.4), 0x5a5e62, 0.4, 3, 0, 0.6)
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 0.82, fl + 1.2, tz - 0.12), Vector3(0.78, 0.95, 0.1), BK, 0.45, 6, 0, 0.2)
		mb.box(Vector3(sx * 0.86, fl + 0.7, tz + 0.06), Vector3(0.5, 0.45, 0.22), BK, 0.45, 6, 0, 0.2)
		mb.box(Vector3(sx * 0.86, fl + 0.72, tz + 0.18), Vector3(0.06, 0.03, 0.02), BR, 0.35, 0, 0, 0.8)
	mb.wheel(Vector3(-0.62, fl + 1.12, tz + 0.12), Vector3(0, 0.4, 1), 0.1, 0x3a3c3e, 4, 0.014)
	var R := RandomNumberGenerator.new()
	R.seed = 5
	mb.box(Vector3(0, fl + 1.1, tz - 0.5), Vector3(0.9, 0.6, 0.7), 0x121214, 0.6)
	for k in 70:
		var c := Vector3(R.randf_range(-0.46, 0.46), fl + 0.98 + R.randf() * 0.6, tz - 0.1 - R.randf() * 0.5)
		var s := 0.05 + R.randf() * 0.08
		mb.box(c, Vector3(s, s * 0.8, s * 1.1), 0x1c1c20 if k % 2 else 0x323238, 0.6 + R.randf() * 0.2, 0, 0, 0.2, Basis.from_euler(Vector3(R.randf() * 3, R.randf() * 3, R.randf() * 3)))
	mb.cyl(Vector3(-0.5, fl + 0.05, tz + 0.2), Vector3(-0.38, fl + 0.98, tz + 0.12), 0.016, WOOD, 0.6, 0.0, 6)
	mb.box(Vector3(-0.51, fl + 0.14, tz + 0.22), Vector3(0.26, 0.3, 0.02), 0x54585c, 0.35, 0, 0, 0.8)

## Union Pacific 4014: a big all-weather cab. The backhead fills the front, with the brass water glass high in the
## middle and the tri-cocks beside it; the engineer sits on the right under an overhead throttle, with the power
## reverse and the brake stand at hand, a modern speedometer and train-control box in the corner; the fireman
## works the oil-firing valve on the left. Padded seat boxes under the side windows, ribbed steel floor, a skylight.
static func _bigboy(mb: MB, e: Vector3) -> void:
	# Union Pacific 4014's cab as it is today: green walls and roof, a glossy black backhead crowded with valves, every
	# handwheel and T-handle painted red; the butterfly fire doors low in the middle with the heel plate under them,
	# the stoker controls and injector levers at the fireman's side, the turret and its pipes up under the roof, a red
	# valve wheel hanging from the roof; grey ribbed vinyl seats on the seat boxes, chequer plate down the middle of the
	# floor and timber boards along the sides; the engineer's throttle, brake stand and power reverse at the right.
	var fl := 2.06               # the outside's cab floor
	var ro := 3.92               # under the roof
	var zf := -5.16              # front wall, around the backhead
	var zb := -7.9
	var W := 1.48
	var sd := signf(e.x)         # the engineer's side (the right, -x)
	var wc := 0x3b7552           # cab walls and roof: UP's cab green
	var gb := 0x1e2124           # gloss black
	var RD := 0x84372f           # valve red, a little worn and faded
	var zc := (zf + zb) / 2
	var fine := LR.quality >= 1
	# the floor: chequer plate down the middle, timber boards along each side
	mb.box(Vector3(0, fl - 0.03, zc), Vector3(2 * W, 0.06, zf - zb), 0x2a2520, 0.9, 2)
	mb.box(Vector3(0, fl + 0.005, zc), Vector3(1.5, 0.02, zf - zb), 0x1f2021, 0.45, 3, 0, 0.55)
	for k in 9:
		mb.box(Vector3(0, fl + 0.018, zb + 0.15 + k * 0.3), Vector3(1.48, 0.006, 0.02), 0x343638, 0.5, 0, 0, 0.6)
	for sx in [-1, 1]:
		for k in 4:
			mb.box(Vector3(sx * (0.78 + k * 0.17), fl + 0.003, zc), Vector3(0.006, 0.01, zf - zb), 0x1a1510, 0.9)
	# the roof: arched, green, with the skylight hatch and pipes along it
	for k in 8:
		var a0 := -0.55 + k * 0.1375
		var a1 := a0 + 0.1375
		var y0 := ro - 0.1 + cos(a0 * 1.6) * 0.16
		var y1 := ro - 0.1 + cos(a1 * 1.6) * 0.16
		var x0 := sin(a0) * W * 1.6
		var x1 := sin(a1) * W * 1.6
		mb.box(Vector3((x0 + x1) / 2, (y0 + y1) / 2, zc), Vector3(Vector2(x1 - x0, y1 - y0).length() + 0.01, 0.05, zf - zb), wc, 0.7, 6, 0, 0, Basis(Vector3(0, 0, 1), atan2(y1 - y0, x1 - x0)))
	mb.box(Vector3(0, ro + 0.04, zc + 0.35), Vector3(0.7, 0.02, 0.6), 0xeef4f8, 0.2, 0, 1.4)   # skylight
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 0.37, ro + 0.0, zc + 0.35), Vector3(0.05, 0.1, 0.66), gb, 0.4)
		mb.cyl(Vector3(sx * 0.62, ro - 0.02, zf - 0.4), Vector3(sx * 0.66, ro - 0.04, zb + 0.3), 0.025, gb, 0.25, 0.4, 8)
	for zz in [zc + 0.03, zc + 0.67]:
		mb.box(Vector3(0, ro + 0.0, zz), Vector3(0.78, 0.1, 0.05), gb, 0.4)
	# sides: two windows each (matching the outside), arm rests, the seat boxes with grey ribbed vinyl seats
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zf, fl, ro, [[-6.16, -5.54, 3.03, 3.73], [-7.485, -6.865, 3.03, 3.73]], wc, 0.6, 6, 0.06, 0x6d726f)
		mb.box(Vector3(sx * (W - 0.07), 3.0, -6.5), Vector3(0.12, 0.06, 2.4), 0x6e6a60, 0.4, 0, 0, 0.6)
		rivets(mb, Vector3(sx * (W - 0.035), fl + 0.12, zb + 0.1), Vector3(sx * (W - 0.035), fl + 0.12, zf - 0.1), 18, Vector3(-sx, 0, 0), wc)
		var sb := Vector3(sx * 1.08, fl, -6.7)
		mb.box(sb + Vector3(0, 0.42, 0), Vector3(0.68, 0.84, 1.1), wc, 0.6, 6)
		mb.box(sb + Vector3(0, 0.89, 0.05), Vector3(0.62, 0.11, 0.64), 0x70767a, 0.35, 0, 0, 0.15)
		for k in 7:
			mb.box(sb + Vector3(-0.27 + k * 0.09, 0.95, 0.05), Vector3(0.012, 0.012, 0.62), 0x5e6366, 0.5)
		mb.box(sb + Vector3(sx * 0.3, 1.27, 0.05), Vector3(0.09, 0.62, 0.58), 0x70767a, 0.35, 0, 0, 0.15)
		mb.cyl(Vector3(sx * (W - 0.1), fl + 0.4, zb + 0.06), Vector3(sx * (W - 0.1), fl + 1.8, zb + 0.06), 0.016, STEEL, 0.3, 0.8, 8)
	# the front wall: small square windows either side of the boiler
	wall(mb, "z", zf, -W, W, fl, ro, [[0.86, 1.38, 3.45, 4.05], [-1.38, -0.86, 3.45, 4.05]], wc, 0.6, 6, 0.06, gb)
	# the backhead: the firebox end, gloss black, filling the front of the cab up to the roof
	var bz := zf - 0.32
	var bf := bz - 0.305
	mb.box(Vector3(0, (fl + ro) / 2, bz), Vector3(1.7, ro - fl, 0.6), gb, 0.2, 6, 0, 0.15)
	for sx in [-1, 1]:   # the rounded shoulders where it meets the side sheets
		mb.cyl(Vector3(sx * 0.82, fl, bz), Vector3(sx * 0.82, ro, bz), 0.3, gb, 0.2, 0.15, 14)
	for k in 5:          # the plates it is built of, and their bolt heads
		mb.box(Vector3(-0.85 + k * 0.42, (fl + ro) / 2, bf - 0.006), Vector3(0.012, ro - fl, 0.012), 0x070808, 0.3)
	for k in 16:
		for j in 3:
			mb.cyl(Vector3(-0.78 + k * 0.104, fl + 0.18 + j * 0.62, bf), Vector3(-0.78 + k * 0.104, fl + 0.18 + j * 0.62, bf - 0.025), 0.017, gb, 0.25, 0.4, 6)
	# the butterfly fire doors: two cast leaves with their lettering in relief, the fire showing between them, the
	# heel plate sloping under them and the operating cylinder above
	var fd := Vector3(sd * 0.12, fl + 0.72, bf - 0.03)
	mb.cyl(fd + Vector3(0, 0, 0.01), fd + Vector3(0, 0, -0.05), 0.32, 0x141516, 0.5, 0.3, 24)
	for sx in [-1, 1]:
		mb.box(fd + Vector3(sx * 0.13, 0, -0.06), Vector3(0.25, 0.52, 0.05), 0x1c1d1e, 0.55, 0, 0, 0.3)
		for k in 4:
			mb.box(fd + Vector3(sx * 0.13, 0.17 - k * 0.1, -0.09), Vector3(0.16 - (k % 2) * 0.04, 0.018, 0.012), 0x2c2d2e, 0.5)
		mb.cyl(fd + Vector3(sx * 0.24, 0.2, -0.07), fd + Vector3(sx * 0.24, -0.2, -0.07), 0.03, 0x1c1d1e, 0.5, 0.3, 8)   # hinge
	mb.box(fd + Vector3(0, 0.02, -0.09), Vector3(0.016, 0.4, 0.012), 0xff7a20, 0.5, 0, 4.0)
	mb.box(fd + Vector3(0, -0.36, -0.2), Vector3(0.5, 0.03, 0.34), 0x2a2b2c, 0.4, 0, 0, 0.6, Basis(Vector3(1, 0, 0), 0.45))
	mb.cyl(fd + Vector3(-0.3, 0.42, -0.06), fd + Vector3(0.3, 0.42, -0.06), 0.045, gb, 0.25, 0.4, 10)
	# a red handwheel on a black valve body standing out from the backhead
	var valve := func(c: Vector3, r: float, stem: float) -> void:
		mb.box(c + Vector3(0, 0, -0.03), Vector3(r * 0.9, r * 0.9, 0.06), gb, 0.25, 0, 0, 0.4)
		mb.cyl(c + Vector3(0, 0, -0.03), c + Vector3(0, 0, -stem), 0.012, gb, 0.3, 0.4, 6)
		mb.wheel(c + Vector3(0, 0, -stem - 0.01), Vector3(0, 0, -1), r, RD, 3 if r < 0.07 else 4, 0.008 + r * 0.06)
	# the fireman's side (+x when the engineer is on the right): the stoker valves and their plates, the injector levers
	var fs := -sd
	for v in [[0.55, 1.12, 0.09], [0.38, 0.98, 0.055], [0.32, 0.82, 0.05], [0.45, 0.78, 0.05], [0.4, 0.62, 0.045], [0.58, 0.62, 0.045], [0.7, 0.88, 0.05], [0.78, 1.25, 0.05], [0.72, 1.4, 0.055]]:
		valve.call(Vector3(fs * v[0], fl + v[1], bf), v[2], 0.08)
	for k in 2:
		mb.box(Vector3(fs * (0.5 + k * 0.12), fl + 1.27 - k * 0.2, bf - 0.012), Vector3(0.12, 0.035, 0.006), 0xc8ccd0, 0.3, 0, 0, 0.8)   # STOKER plates
	for k in 4:   # red T-handles on the sloping plate below the stoker valves
		var th := Vector3(fs * (0.18 + k * 0.1), fl + 0.42 - k * 0.07, bf - 0.03)
		mb.cyl(th, th + Vector3(0, 0, -0.07), 0.012, gb, 0.3, 0.4, 6)
		mb.box(th + Vector3(0, 0, -0.075), Vector3(0.16, 0.025, 0.02), RD, 0.45, 0, 0, 0, Basis(Vector3(0, 0, 1), fs * 0.25))
	mb.box(Vector3(fs * 0.32, fl + 0.36, bf - 0.015), Vector3(0.36, 0.2, 0.02), 0x141516, 0.3, 0, 0, 0.4, Basis(Vector3(0, 0, 1), fs * 0.45))
	var il := Vector3(fs * 0.84, fl + 0.55, bf - 0.08)   # the injector's long red lever, and its body
	mb.cyl(il + Vector3(0, 0, 0.06), il + Vector3(0, 0, -0.02), 0.07, 0x3a3c3e, 0.35, 0.6, 12)
	mb.box(il + Vector3(-fs * 0.05, -0.08, -0.05), Vector3(0.05, 0.55, 0.035), RD, 0.45, 0, 0, 0, Basis(Vector3(0, 0, 1), fs * 0.6))
	# the middle and the top: the water glass and gauge cocks, the gauges, valves across the turret
	for wx in [-0.2, 0.2]:
		var wg := Vector3(wx, fl + 1.38, bf - 0.04)
		mb.box(wg, Vector3(0.09, 0.42, 0.06), gb, 0.25, 0, 0, 0.4)
		mb.box(wg + Vector3(0, 0, -0.032), Vector3(0.035, 0.34, 0.012), 0xd8e8f0, 0.05, 0, 0.15)
		mb.box(wg + Vector3(0, -0.06, -0.036), Vector3(0.025, 0.2, 0.01), 0x6a8a9a, 0.05, 0, 0.1)
	for k in 3:
		valve.call(Vector3(sd * 0.36, fl + 1.12 + k * 0.14, bf), 0.035, 0.06)
	mb.gauge(Vector3(0, fl + 1.72, bf - 0.04), Vector3(0, -0.15, -1), 0.13, A_PRESS, 1.4, gb)
	mb.gauge(Vector3(sd * 0.42, fl + 1.66, bf - 0.04), Vector3(-sd * 0.2, -0.2, -1), 0.09, A_AIR, 0.9, gb)
	mb.gauge(Vector3(-sd * 0.42, fl + 1.66, bf - 0.04), Vector3(sd * 0.2, -0.2, -1), 0.075, A_PRESS, 0.2, gb)
	var ty := ro - 0.22   # the turret: a black manifold across the top, its valves, pipes down the backhead
	mb.cyl(Vector3(-0.7, ty, bf - 0.1), Vector3(0.7, ty, bf - 0.1), 0.06, gb, 0.25, 0.4, 12)
	for k in 7:
		var x := -0.6 + k * 0.2
		valve.call(Vector3(x, ty - 0.02, bf - 0.12), 0.055 if k % 3 else 0.075, 0.06)
	for v in [[-0.62, 0.95], [-0.48, 1.05], [0.62, 1.0], [0.5, 0.9], [-0.05, 1.05], [0.1, 0.95]]:
		mb.cyl(Vector3(v[0], ty - 0.06, bf - 0.08), Vector3(v[0] + 0.03, fl + v[1], bf - 0.04), 0.018, gb, 0.25, 0.4, 6)
	if fine:   # more small valves and their pipework on Medium and High
		for v in [[-0.15, 1.15, 0.04], [0.15, 1.15, 0.04], [-0.62, 1.35, 0.045], [0.62, 1.45, 0.045], [-0.05, 0.38, 0.05], [0.12, 1.55, 0.035], [-0.3, 1.55, 0.04]]:
			valve.call(Vector3(v[0] * -sd, fl + v[1], bf), v[2], 0.05)
		for k in 6:
			var x0 := -0.7 + k * 0.28
			mb.cyl(Vector3(x0, fl + 1.95, bf - 0.03), Vector3(x0 + 0.1, ty - 0.08, bf - 0.08), 0.012, gb, 0.25, 0.4, 6)
		for sx in [-1, 1]:   # lubricator sight-feed glasses
			mb.box(Vector3(sx * 0.65, fl + 1.12, bf - 0.05), Vector3(0.16, 0.1, 0.06), gb, 0.3, 0, 0, 0.4)
			for k in 3:
				mb.box(Vector3(sx * 0.65 - 0.05 + k * 0.05, fl + 1.12, bf - 0.082), Vector3(0.018, 0.06, 0.006), 0xe8d68a, 0.1, 0, 0.3)
	# a red valve wheel hanging from the roof on its pipe, over the middle of the cab
	var rw := Vector3(-sd * 0.15, ro - 0.35, zf - 0.75)
	mb.cyl(rw + Vector3(0, 0.35, 0), rw, 0.025, gb, 0.25, 0.4, 8)
	mb.wheel(rw - Vector3(0, 0.03, 0), Vector3(0, -1, 0.35), 0.11, RD, 4, 0.012)
	# the engineer's throttle: a black lever from the top of the backhead back over his head, a red grip
	var tp := Vector3(sd * 0.5, ty - 0.1, bf - 0.1)
	var tt := Vector3(e.x - sd * 0.1, ro - 0.42, e.z + 0.2)
	mb.cyl(tp, tp + Vector3(0, 0, 0.08), 0.05, gb, 0.25, 0.4, 12)
	mb.cyl(tp, tt, 0.022, gb, 0.25, 0.5, 8)
	mb.cyl(tt, tt + Vector3(0, -0.2, 0.02), 0.018, gb, 0.25, 0.5, 8)
	mb.cyl(tt + Vector3(0, -0.2, 0.02), tt + Vector3(0, -0.3, 0.02), 0.03, RD, 0.45, 0.0, 10)
	mb.box(Vector3(sd * 0.75, ty - 0.25, bf - 0.25), Vector3(0.05, 0.05, 0.5), 0x2a2c2e, 0.4, 0, 0, 0.6, Basis(Vector3(1, 0, 0), 0.3))
	mb.cyl(Vector3(sd * 0.05, fl + 1.05, bf - 0.08), Vector3(sd * 0.65, fl + 1.05, bf - 0.08), 0.014, RD, 0.45, 0.0, 8)   # the red rod across the backhead
	# the whistle cord across the cab from the roof, with a wooden pull at the engineer
	var wx2: float = e.x + sd * 0.3
	mb.cyl(Vector3(-W + 0.15, ro + 0.02, e.z + 0.5), Vector3(W - 0.15, ro + 0.02, e.z + 0.5), 0.007, 0x9a8c70, 0.9, 0.0, 4)
	mb.cyl(Vector3(wx2, ro + 0.02, e.z + 0.5), Vector3(wx2, ro - 0.3, e.z + 0.5), 0.007, 0x9a8c70, 0.9, 0.0, 4)
	mb.cyl(Vector3(wx2, ro - 0.3, e.z + 0.5), Vector3(wx2, ro - 0.4, e.z + 0.5), 0.02, WOOD, 0.6, 0.0, 8)
	# the power reverse at the engineer's knee: a black cylinder, the toothed quadrant, a red handle
	var rv := Vector3(sd * 1.25, fl + 0.85, e.z + 0.55)
	mb.cyl(rv + Vector3(0, -0.6, 0), rv + Vector3(0, 0.25, 0), 0.09, gb, 0.25, 0.4, 12)
	mb.box(rv + Vector3(-sd * 0.13, 0.3, 0), Vector3(0.03, 0.34, 0.5), gb, 0.3, 0, 0, 0.4)
	for k in 9:
		mb.box(rv + Vector3(-sd * 0.13, 0.48, -0.22 + k * 0.055), Vector3(0.035, 0.04, 0.02), 0x2a2c2e, 0.35, 0, 0, 0.6)
	mb.lever(rv + Vector3(-sd * 0.15, 0.1, 0), Vector3(-sd * 0.1, 1, -0.25), 0.42, gb, RD, 0.016)
	# the brake stand under the front window: automatic and independent brake valves, red handles
	var bs := Vector3(e.x - sd * 0.42, fl + 0.6, zf - 0.8)
	mb.cyl(bs - Vector3(0, 0.6, 0), bs + Vector3(0, 0.35, 0), 0.06, gb, 0.3, 0.4, 10)
	for k in 2:
		var bv := bs + Vector3(0, 0.35 + k * 0.17, 0)
		mb.cyl(bv, bv + Vector3(0, 0.11, 0), 0.1 - k * 0.018, 0x1e2021, 0.3, 0.5, 14)
		mb.lever(bv + Vector3(0, 0.11, 0), Vector3(sd * 0.3, 0.1, -1), 0.3 - k * 0.07, STEEL, RD, 0.012)
	# modern additions in the engineer's corner: speedometer, train-control box with its lights, the radio
	var mc := Vector3(sd * 1.2, 3.25, zf - 0.25)
	mb.box(mc, Vector3(0.3, 0.3, 0.2), gb, 0.4)
	mb.gauge(mc + Vector3(0, 0, -0.105), Vector3(-sd * 0.3, 0, -1), 0.11, A_SPEED, -0.4, 0x2a2a2a)
	mb.box(mc + Vector3(-sd * 0.05, -0.32, 0), Vector3(0.28, 0.26, 0.16), 0x26282a, 0.5)
	mb.quad(mc + Vector3(-sd * 0.05, -0.32, -0.082), Vector3(-0.11, 0, 0), Vector3(0, 0.05, 0), A_BUTTONS, 0.8)
	mb.box(Vector3(sd * 1.25, 2.95, zc - 0.6), Vector3(0.16, 0.24, 0.1), gb, 0.4)
	# the fireman's oil and atomiser valves on the side sheet, and the water-level lamp
	mb.cyl(Vector3(fs * 1.2, fl + 1.0, zf - 0.35), Vector3(fs * 1.2, fl + 1.0, zf - 0.55), 0.03, gb, 0.25, 0.4, 8)
	mb.wheel(Vector3(fs * 1.2, fl + 1.0, zf - 0.57), Vector3(0, 0, -1), 0.12, RD, 4, 0.012)
	mb.box(Vector3(fs * 1.3, fl + 1.5, zf - 0.25), Vector3(0.12, 0.16, 0.1), gb, 0.3)
	mb.box(Vector3(fs * 1.3, fl + 1.5, zf - 0.305), Vector3(0.06, 0.06, 0.01), 0xffd890, 0.3, 0, 1.2)

static func _qj(mb: MB, e: Vector3) -> void:
	var fl := 2.28               # the outside's cab floor
	var ro := 4.62               # under the roof
	var zf := -5.51              # front wall, around the backhead
	var zb := -7.95
	var W := 1.48
	var sd := signf(e.x)         # the driver's side (the left, +x)
	var wc := 0x8e2a22           # cab walls: red inside, as in the photo of a QJ's cab
	var rd := 0xa82a1e           # red handwheels and handles
	var blk := 0x161718
	var zc := (zf + zb) / 2
	# ribbed steel floor plate with the engine's number cast in the middle
	mb.box(Vector3(0, fl - 0.03, zc), Vector3(2 * W, 0.06, zf - zb), 0x4a4d50, 0.5, 3, 0, 0.6)
	for k in 22:
		mb.box(Vector3(0, fl + 0.006, zb + 0.15 + k * 0.12), Vector3(2 * W - 0.1, 0.012, 0.03), 0x55595c, 0.45, 0, 0, 0.6)
	mb.quad(Vector3(0, fl + 0.02, zc + 0.3), Vector3(0.2, 0, 0), Vector3(0, 0, -0.06), A_PLATE, 0.0, 0.3)
	# arched roof with a skylight hatch and a gauge lamp
	for k in 8:
		var a0 := -0.55 + k * 0.1375
		var a1 := a0 + 0.1375
		var y0 := ro - 0.1 + cos(a0 * 1.6) * 0.16
		var y1 := ro - 0.1 + cos(a1 * 1.6) * 0.16
		var x0 := sin(a0) * W * 1.6
		var x1 := sin(a1) * W * 1.6
		mb.box(Vector3((x0 + x1) / 2, (y0 + y1) / 2, zc), Vector3(Vector2(x1 - x0, y1 - y0).length() + 0.01, 0.05, zf - zb), 0x9b3a2e, 0.75, 0, 0, 0, Basis(Vector3(0, 0, 1), atan2(y1 - y0, x1 - x0)))
	mb.box(Vector3(0, ro + 0.04, zc + 0.35), Vector3(0.7, 0.02, 0.6), 0xeef4f8, 0.2, 0, 1.4)   # skylight
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 0.37, ro + 0.0, zc + 0.35), Vector3(0.05, 0.1, 0.66), blk, 0.5)
	for zz in [zc + 0.03, zc + 0.67]:
		mb.box(Vector3(0, ro + 0.0, zz), Vector3(0.78, 0.1, 0.05), blk, 0.5)
	# sides: two windows each (matching the outside), wooden arm rests, the padded seat boxes
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zf, fl, ro, [[-6.44, -5.82, 3.46, 4.2], [-7.35, -6.73, 3.46, 4.2]], wc, 0.6, 6, 0.06, blk)
		mb.box(Vector3(sx * (W - 0.07), 3.4, -6.6), Vector3(0.12, 0.06, 2.0), WOOD, 0.55, 2)
		rivets(mb, Vector3(sx * (W - 0.035), fl + 0.12, zb + 0.1), Vector3(sx * (W - 0.035), fl + 0.12, zf - 0.1), 18, Vector3(-sx, 0, 0), wc)
		var sb := Vector3(sx * 1.08, fl, -6.95)
		mb.box(sb + Vector3(0, 0.42, 0), Vector3(0.68, 0.84, 1.1), wc, 0.6, 6)          # seat box (tools inside)
		mb.box(sb + Vector3(0, 0.88, 0.05), Vector3(0.62, 0.1, 0.62), 0x3a2a1c, 0.9)    # cushion
		mb.box(sb + Vector3(sx * 0.3, 1.25, 0.05), Vector3(0.08, 0.6, 0.55), 0x3a2a1c, 0.9)   # back pad on the wall
		mb.cyl(Vector3(sx * (W - 0.1), fl + 0.4, zb + 0.06), Vector3(sx * (W - 0.1), fl + 1.8, zb + 0.06), 0.016, STEEL, 0.3, 0.8, 8)
	# front wall: small square windows either side of the boiler
	wall(mb, "z", zf, -W, W, fl, ro, [[0.87, 1.37, 3.66, 4.28], [-1.37, -0.87, 3.66, 4.28]], wc, 0.6, 6, 0.06, blk)
	# the backhead: wide firebox end with a round top, black, lagged
	var bz := zf - 0.32
	mb.box(Vector3(0, fl + 0.85, bz), Vector3(1.66, 1.7, 0.6), 0x202224, 0.55, 6, 0, 0.25)
	mb.cyl(Vector3(0, fl + 1.62, bz - 0.3), Vector3(0, fl + 1.62, bz + 0.3), 0.83, 0x202224, 0.55, 0.25, 28)
	var bf := bz - 0.305
	for k in 3:   # lagging bands
		mb.box(Vector3(0, fl + 0.55 + k * 0.55, bf - 0.005), Vector3(1.6 - k * 0.2, 0.03, 0.02), 0x8a8e90, 0.4, 0, 0, 0.6)
	# coal fire: the firehole with its butterfly doors swung open on the glow, a deflector plate over it
	mb.box(Vector3(0, fl + 0.75, bf - 0.01), Vector3(0.5, 0.36, 0.02), 0xff8a2a, 0.6, 0, 5.0)
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 0.36, fl + 0.75, bf - 0.06), Vector3(0.22, 0.4, 0.04), 0x2a2c2e, 0.45, 0, 0, 0.6, Basis(Vector3(0, 1, 0), sx * 0.9))
	mb.box(Vector3(0, fl + 0.98, bf - 0.08), Vector3(0.62, 0.06, 0.1), 0x2a2c2e, 0.45, 0, 0, 0.6)
	mb.cyl(Vector3(0.24, fl + 0.72, bf - 0.06), Vector3(0.24, fl + 0.72, bf - 0.12), 0.025, STEEL, 0.3, 0.8, 8)
	# the water glass on the fireman's side of the middle, three tri-cocks beside it
	var wg := Vector3(-sd * 0.5, fl + 1.72, bf - 0.05)
	mb.box(wg, Vector3(0.12, 0.62, 0.06), 0x3a3c3e, 0.3, 0, 0, 0.7)
	mb.box(wg + Vector3(0, 0, -0.035), Vector3(0.05, 0.52, 0.02), 0xd8e8f0, 0.05, 0, 0.12)
	mb.box(wg + Vector3(0, -0.08, -0.04), Vector3(0.04, 0.34, 0.015), 0x6a8a9a, 0.05, 0, 0.1)
	mb.cyl(wg + Vector3(0, 0.36, 0), wg + Vector3(0, 0.36, -0.12), 0.02, rd, 0.4, 0.2, 8)
	mb.cyl(wg + Vector3(0, -0.36, 0), wg + Vector3(0, -0.36, -0.12), 0.02, rd, 0.4, 0.2, 8)
	for k in 3:
		var tc := Vector3(-sd * 0.68, fl + 1.5 + k * 0.17, bf - 0.03)
		mb.cyl(tc, tc + Vector3(0, 0, -0.1), 0.02, BRASS, 0.3, 0.9, 8)
		mb.lever(tc + Vector3(0, 0, -0.1), Vector3(-sd, -0.3, 0), 0.08, STEEL, rd, 0.007)
	# the two big gauges side by side in the middle (air on the left, boiler pressure on the right), the boxed
	# gauge on its bracket above them, pipes down from each
	mb.gauge(Vector3(-0.19, fl + 1.86, bf - 0.06), Vector3(0, -0.15, -1), 0.15, A_AIR, 0.6, BRASS)
	mb.gauge(Vector3(0.19, fl + 1.86, bf - 0.06), Vector3(0, -0.15, -1), 0.15, A_PRESS, 1.4, BRASS)
	mb.box(Vector3(0, fl + 1.86, bf - 0.01), Vector3(0.74, 0.08, 0.04), 0x2a2c2e, 0.5)
	mb.box(Vector3(0.05, fl + 2.32, bf - 0.08), Vector3(0.34, 0.38, 0.16), 0xc9c2a8, 0.5)
	mb.gauge(Vector3(0.05, fl + 2.34, bf - 0.165), Vector3(0, 0, -1), 0.13, A_PRESS, 0.2, 0x8a8e90)
	mb.box(Vector3(0.05, fl + 2.17, bf - 0.17), Vector3(0.24, 0.04, 0.01), 0x222222, 0.5)
	for x in [-0.24, -0.14, 0.14, 0.24]:
		mb.cyl(Vector3(x, fl + 1.7, bf - 0.05), Vector3(x, fl + 0.4, bf - 0.04), 0.012, 0x2a2c2e, 0.5, 0.5, 6)
	mb.gauge(Vector3(sd * 0.56, fl + 2.12, bf - 0.03), Vector3(-sd * 0.2, -0.2, -1), 0.1, A_AIR, 0.9, BRASS)    # brake pipe / reservoir
	mb.gauge(Vector3(sd * 0.56, fl + 1.55, bf - 0.03), Vector3(-sd * 0.3, -0.1, -1), 0.08, A_PRESS, -0.5, BRASS)   # back pressure
	mb.gauge(Vector3(-sd * 0.22, fl + 1.42, bf - 0.03), Vector3(sd * 0.25, -0.2, -1), 0.08, A_PRESS, 0.2, BRASS)    # steam heat
	# the turret of valves along the top with silver-painted pipes running down
	var fy := fl + 2.45
	mb.cyl(Vector3(-0.55, fy, bf + 0.05), Vector3(0.55, fy, bf + 0.05), 0.06, 0x8a8e90, 0.35, 0.8, 12)
	for k in 6:
		var x := -0.5 + k * 0.2
		mb.cyl(Vector3(x, fy, bf + 0.05), Vector3(x, fy, bf - 0.1), 0.02, 0x8a8e90, 0.35, 0.8, 8)
		mb.wheel(Vector3(x, fy, bf - 0.12), Vector3(0, 0, -1), 0.05, rd, 4, 0.008)
	for sx in [-1, 1]:
		for k in 2:
			var px: float = sx * (0.5 + k * 0.12)
			mb.cyl(Vector3(px, fy - 0.1, bf), Vector3(px, fl + 0.15, bf), 0.018, 0x5e6264, 0.4, 0.7, 8)
	# the regulator: a long handle from the top of the backhead back to the driver, on its notched quadrant
	var tp := Vector3(sd * 0.5, fl + 2.3, bf - 0.08)
	var tt := Vector3(e.x - sd * 0.1, fl + 2.14, e.z + 0.2)
	mb.cyl(tp, tp + Vector3(0, 0, 0.08), 0.05, 0x3a3c3e, 0.3, 0.7, 12)
	mb.cyl(tp, tt, 0.03, rd, 0.4, 0.2, 8)
	mb.cyl(tt, tt + Vector3(0, -0.2, 0.02), 0.022, rd, 0.4, 0.2, 8)
	mb.cyl(tt + Vector3(-0.08, -0.2, 0.02), tt + Vector3(0.08, -0.2, 0.02), 0.03, rd, 0.4, 0.2, 10)
	mb.box(Vector3(sd * 0.75, fl + 2.05, bf - 0.25), Vector3(0.05, 0.05, 0.5), 0x5a5e60, 0.4, 0, 0, 0.6, Basis(Vector3(1, 0, 0), 0.3))
	# whistle cord across the cab from the roof, with a wooden pull at the engineer
	var wx: float = e.x + sd * 0.3
	mb.cyl(Vector3(-W + 0.15, ro + 0.02, e.z + 0.5), Vector3(W - 0.15, ro + 0.02, e.z + 0.5), 0.007, 0x9a8c70, 0.9, 0.0, 4)
	mb.cyl(Vector3(wx, ro + 0.02, e.z + 0.5), Vector3(wx, ro - 0.3, e.z + 0.5), 0.007, 0x9a8c70, 0.9, 0.0, 4)
	mb.cyl(Vector3(wx, ro - 0.3, e.z + 0.5), Vector3(wx, ro - 0.4, e.z + 0.5), 0.02, WOOD, 0.6, 0.0, 8)
	# screw reverser: a pedestal by the driver's knee with its handwheel and the cut-off scale
	var rv := Vector3(sd * 1.22, fl + 0.55, zf - 0.35)
	mb.box(rv, Vector3(0.2, 1.1, 0.25), 0x2a2c2e, 0.45, 0, 0, 0.6)
	mb.cyl(rv + Vector3(0, 0.58, 0), rv + Vector3(0, 0.58, -0.25), 0.03, STEEL, 0.3, 0.8, 8)
	mb.wheel(rv + Vector3(0, 0.58, -0.27), Vector3(0, 0, -1), 0.17, rd, 5, 0.014)
	mb.box(rv + Vector3(-sd * 0.11, 0.3, 0), Vector3(0.02, 0.4, 0.18), 0xd8d0b0, 0.6)
	# brake stand under the front window: automatic and independent brake valves
	var bs := Vector3(e.x + sd * 0.12, fl + 0.6, zf - 0.75)
	mb.cyl(bs - Vector3(0, 0.6, 0), bs + Vector3(0, 0.35, 0), 0.06, 0x2a2e30, 0.5, 0.5, 10)
	for k in 2:
		var bv := bs + Vector3(0, 0.35 + k * 0.17, 0)
		mb.cyl(bv, bv + Vector3(0, 0.11, 0), 0.1 - k * 0.018, 0x3a3e40, 0.45, 0.6, 14)
		mb.lever(bv + Vector3(0, 0.11, 0), Vector3(sd * 0.3, 0.1, -1), 0.3 - k * 0.07, STEEL, BLACK, 0.012)
	# the driver's corner: speedometer, a signal box with its lights, the radio
	var mc := Vector3(sd * 1.2, 3.25, zf - 0.25)
	mb.box(mc, Vector3(0.3, 0.3, 0.2), blk, 0.5)
	mb.gauge(mc + Vector3(0, 0, -0.105), Vector3(-sd * 0.3, 0, -1), 0.11, A_SPEED, -0.4, 0x2a2a2a)
	mb.box(mc + Vector3(-sd * 0.05, -0.32, 0), Vector3(0.28, 0.26, 0.16), 0x26282a, 0.5)
	mb.quad(mc + Vector3(-sd * 0.05, -0.32, -0.082), Vector3(-0.11, 0, 0), Vector3(0, 0.05, 0), A_BUTTONS, 0.8)
	mb.box(Vector3(sd * 1.25, 2.95, zc - 0.6), Vector3(0.16, 0.24, 0.1), blk, 0.5)
	# fireman's side: the injector and blower wheels, the feed pump throttle, a water-level lamp
	var fx := -sd * 0.6
	mb.cyl(Vector3(fx, fl + 0.9, bf), Vector3(fx, fl + 0.9, bf - 0.2), 0.03, 0x8a8e90, 0.35, 0.8, 8)
	mb.wheel(Vector3(fx, fl + 0.9, bf - 0.22), Vector3(0, 0, -1), 0.13, rd, 4, 0.012)
	mb.cyl(Vector3(fx - sd * 0.05, fl + 1.25, bf), Vector3(fx - sd * 0.05, fl + 1.25, bf - 0.15), 0.025, 0x8a8e90, 0.35, 0.8, 8)
	mb.wheel(Vector3(fx - sd * 0.05, fl + 1.25, bf - 0.17), Vector3(0, 0, -1), 0.08, rd, 4, 0.01)
	# more valves low on the backhead with red wheels and T-handles
	for k in 4:
		var vp := Vector3(-0.45 + k * 0.3, fl + 0.45 + (k % 2) * 0.12, bf - 0.08)
		mb.box(vp, Vector3(0.1, 0.12, 0.1), 0x2a2c2e, 0.45, 0, 0, 0.5)
		if k % 2 == 0:
			mb.wheel(vp + Vector3(0, 0, -0.07), Vector3(0, 0, -1), 0.06, rd, 4, 0.008)
		else:
			mb.cyl(vp + Vector3(-0.1, 0.08, -0.04), vp + Vector3(0.1, 0.08, -0.04), 0.016, rd, 0.4, 0.2, 6)
	# the thick whistle rope hanging from the roof on the fireman's side
	var rp0 := Vector3(-sd * 0.95, ro - 0.05, zf - 0.55)
	mb.cyl(rp0, rp0 + Vector3(0, -1.0, 0), 0.025, 0xb8a47a, 0.95, 0.0, 6)
	for k in 6:
		mb.cyl(rp0 + Vector3(0, -0.15 - k * 0.15, 0), rp0 + Vector3(0, -0.2 - k * 0.15, 0), 0.034, 0xa8946a, 0.95, 0.0, 6)
	mb.lever(Vector3(-sd * 1.2, fl + 1.5, zf - 0.2), Vector3(0, -0.4, -1), 0.25, STEEL, BLACK, 0.011)
	mb.cyl(Vector3(0, ro - 0.1, zf - 0.5), Vector3(0, ro - 0.2, zf - 0.5), 0.06, 0xfff0c8, 0.3, 0.0, 10, 1.4)
	# back: closed in against the northern winters, a doorway to the tender with canvas curtains
	wall(mb, "z", zb, -W, W, fl, ro, [[-0.5, 0.5, fl, fl + 1.95]], wc, 0.6, 6, 0.06, blk)
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 0.62, fl + 1.0, zb + 0.08), Vector3(0.28, 1.9, 0.04), 0x5a5440, 0.95)
		mb.cyl(Vector3(sx * (W - 0.12), fl + 1.6, zb + 0.06), Vector3(sx * (W - 0.12), fl + 1.6, zb + 0.16), 0.012, STEEL, 0.3, 0.8, 6)
	for k in 10:   # coal spilled on the deck and the shovel against the backhead
		mb.box(Vector3(-sd * 0.3 + (k % 5) * 0.12 - 0.24, fl + 0.04, zb + 0.35 + (k / 5) * 0.12), Vector3(0.1, 0.07, 0.1), 0x111113, 0.3, 0, 0, 0.2, Basis(Vector3(0, 1, 0), k * 0.7))
	mb.cyl(Vector3(-sd * 0.55, fl + 0.05, zf - 0.75), Vector3(-sd * 0.5, fl + 1.0, zf - 0.85), 0.016, WOOD, 0.6, 0.0, 6)
	mb.box(Vector3(-sd * 0.56, fl + 0.12, zf - 0.74), Vector3(0.26, 0.3, 0.03), 0x3a3c3e, 0.4, 0, 0, 0.7, Basis(Vector3(1, 0, 0), 0.08))

## New York Central J-3a "Dreyfuss Hudson": a roomy all-steel cab, grey-green inside, the engineer on the right. Stoker
## fired, so the firedoor stays shut and the stoker trough runs up the deck; a long throttle lever pulled back from the
## top of the backhead (with the booster latch on its quadrant), a power-reverse lever on its quadrant by the engineer's
## knee, the 6-ET brake stand under the front window, and the Valve Pilot speed recorder in the engineer's corner.
static func _hudson(mb: MB, e: Vector3) -> void:
	var fl := 2.23               # the outside's cab floor
	var ro := 4.48               # under the roof
	var zf := -6.41              # front wall, around the backhead
	var zb := -9.6
	var W := 1.46
	var sd := signf(e.x)         # the engineer's side (the right, -x)
	var wc := 0x6c726e           # cab walls: grey, a touch of green
	var blk := 0x1b1c1e
	var zc := (zf + zb) / 2
	# steel deck with a tread pattern, the stoker trough up the middle from the tender
	mb.box(Vector3(0, fl - 0.03, zc), Vector3(2 * W, 0.06, zf - zb), 0x4a4d50, 0.5, 3, 0, 0.6)
	for k in 26:
		mb.box(Vector3(0, fl + 0.006, zb + 0.15 + k * 0.12), Vector3(2 * W - 0.1, 0.012, 0.03), 0x55595c, 0.45, 0, 0, 0.6)
	mb.box(Vector3(0, fl + 0.12, zc - 0.2), Vector3(0.5, 0.24, zf - zb - 1.0), 0x2a2c2e, 0.5, 0, 0, 0.5)
	mb.box(Vector3(0, fl + 0.25, zc - 0.2), Vector3(0.44, 0.02, zf - zb - 1.05), 0x3a3c3e, 0.45, 3, 0, 0.6)
	# arched roof, a ventilator hatch and the gauge lamp
	for k in 8:
		var a0 := -0.55 + k * 0.1375
		var a1 := a0 + 0.1375
		var y0 := ro - 0.1 + cos(a0 * 1.6) * 0.14
		var y1 := ro - 0.1 + cos(a1 * 1.6) * 0.14
		var x0 := sin(a0) * W * 1.6
		var x1 := sin(a1) * W * 1.6
		mb.box(Vector3((x0 + x1) / 2, (y0 + y1) / 2, zc), Vector3(Vector2(x1 - x0, y1 - y0).length() + 0.01, 0.05, zf - zb), 0x8a948e, 0.75, 0, 0, 0, Basis(Vector3(0, 0, 1), atan2(y1 - y0, x1 - x0)))
	mb.box(Vector3(0, ro + 0.03, zc - 0.3), Vector3(0.7, 0.02, 0.7), 0xeef4f8, 0.2, 0, 1.2)
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 0.37, ro, zc - 0.3), Vector3(0.05, 0.1, 0.76), blk, 0.5)
	# sides: two windows each (matching the outside), arm rests, padded seat boxes
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zf, fl, ro, [[-7.475, -6.725, 3.32, 4.28], [-8.925, -8.175, 3.32, 4.28]], wc, 0.6, 6, 0.06, blk)
		mb.box(Vector3(sx * (W - 0.07), 3.3, -7.6), Vector3(0.12, 0.06, 2.2), WOOD, 0.55, 2)
		rivets(mb, Vector3(sx * (W - 0.035), fl + 0.12, zb + 0.1), Vector3(sx * (W - 0.035), fl + 0.12, zf - 0.1), 22, Vector3(-sx, 0, 0), wc)
		var sb := Vector3(sx * 1.08, fl, -7.75)
		mb.box(sb + Vector3(0, 0.42, 0), Vector3(0.68, 0.84, 1.1), wc, 0.6, 6)
		mb.box(sb + Vector3(0, 0.88, 0.05), Vector3(0.62, 0.1, 0.62), 0x141516, 0.35)
		mb.box(sb + Vector3(sx * 0.3, 1.25, 0.05), Vector3(0.08, 0.6, 0.55), 0x141516, 0.35)
		mb.cyl(Vector3(sx * (W - 0.1), fl + 0.4, zb + 0.06), Vector3(sx * (W - 0.1), fl + 1.8, zb + 0.06), 0.016, STEEL, 0.3, 0.8, 8)
	# front wall: windows over the shroud shoulders
	wall(mb, "z", zf, -W, W, fl, ro, [[0.74, 1.38, 3.62, 4.36], [-1.38, -0.74, 3.62, 4.36]], wc, 0.6, 6, 0.06, blk)
	# the backhead: round-topped, black and lagged, polished pipework
	var bz := zf - 0.32
	mb.box(Vector3(0, fl + 0.75, bz), Vector3(1.5, 1.5, 0.6), 0x7a7f7b, 0.55, 6, 0, 0.15)
	mb.cyl(Vector3(0, fl + 1.45, bz - 0.3), Vector3(0, fl + 1.45, bz + 0.3), 0.75, 0x7a7f7b, 0.55, 0.15, 28)
	for k in 14:   # staybolt heads in rows down the sides of the backhead
		for sx in [-1, 1]:
			mb.cyl(Vector3(sx * (0.62 - (k % 2) * 0.07), fl + 0.2 + k * 0.1, bz - 0.3), Vector3(sx * (0.62 - (k % 2) * 0.07), fl + 0.2 + k * 0.1, bz - 0.325), 0.018, 0x8a8f8b, 0.5, 0.2, 6)
	var bf := bz - 0.305
	for k in 3:
		mb.box(Vector3(0, fl + 0.5 + k * 0.55, bf - 0.005), Vector3(1.44 - k * 0.2, 0.03, 0.02), 0xb8bcc0, 0.3, 0, 0, 0.8)
	# the Franklin firedoor: shut (stoker fired), the glow round its edges and through the peep slot; its air cylinder
	mb.box(Vector3(0, fl + 0.78, bf - 0.03), Vector3(0.72, 0.5, 0.05), 0x7a7f7b, 0.5, 6, 0, 0.15)
	for r in 3:
		for c2 in 6:
			var hp := Vector3(-0.3 + c2 * 0.12, fl + 0.62 + r * 0.14, bf - 0.055)
			mb.cyl(hp, hp - Vector3(0, 0, 0.012), 0.022, 0xff3a1a, 0.6, 0.0, 8, 2.2 if (r + c2) % 2 == 0 else 1.4)
	var sh := Vector3(0, fl + 0.24, bf - 0.5)   # the stoker's rounded hood rising to the door, its inspection slot
	mb.box(sh, Vector3(0.34, 0.42, 0.75), 0x7a7f7b, 0.5, 6, 0, 0.15, Basis(Vector3(1, 0, 0), -0.45))
	mb.cyl(sh + Vector3(0, 0.2, -0.05), sh + Vector3(0, 0.12, -0.38), 0.17, 0x7a7f7b, 0.5, 0.15, 14)
	mb.box(sh + Vector3(0, 0.24, -0.1), Vector3(0.08, 0.02, 0.4), 0x2a2c2e, 0.6, 0, 0, 0, Basis(Vector3(1, 0, 0), -0.45))
	mb.cyl(Vector3(-0.45, fl + 1.02, bf - 0.08), Vector3(0.45, fl + 1.02, bf - 0.08), 0.05, 0x3a3c3e, 0.4, 0.6, 12)
	mb.box(Vector3(0, fl + 0.32, bf - 0.12), Vector3(0.5, 0.2, 0.25), 0x2a2c2e, 0.5, 0, 0, 0.5)   # the stoker's distributor
	# water glasses on both sides, the big steam gauge in the middle, the duplex air gauge to the engineer
	for sx in [-1, 1]:
		var gx: float = sx * 0.5
		mb.box(Vector3(gx, fl + 1.7, bf - 0.05), Vector3(0.11, 0.6, 0.06), 0xb8bcc0, 0.3, 0, 0, 0.9)
		mb.box(Vector3(gx, fl + 1.7, bf - 0.085), Vector3(0.05, 0.5, 0.02), 0xd8e8f0, 0.05, 0, 0.12)
		mb.box(Vector3(gx, fl + 1.62, bf - 0.09), Vector3(0.04, 0.32, 0.015), 0x6a8a9a, 0.05, 0, 0.1)
	var gh := Vector3(-sd * 0.32, fl + 1.78, bf - 0.08)   # the gauge cluster in its grey housing, the steam gauge in the middle
	mb.box(gh, Vector3(0.62, 0.5, 0.1), 0x7a7f7b, 0.5, 6, 0, 0.15)
	mb.gauge(gh + Vector3(0, 0, -0.06), Vector3(0, -0.15, -1), 0.13, A_PRESS, 1.35, 0x8a8f8b)
	for q in [[-0.21, 0.13], [0.21, 0.13], [-0.21, -0.13], [0.21, -0.13]]:
		mb.gauge(gh + Vector3(q[0], q[1], -0.06), Vector3(0, -0.15, -1), 0.075, A_PRESS, 0.5 + q[0], 0x8a8f8b)
	mb.gauge(Vector3(sd * 0.95, 3.3, zf - 0.12), Vector3(-sd * 0.3, -0.15, -1), 0.12, A_AIR, 0.9, 0xb8bcc0)
	mb.gauge(Vector3(-sd * 0.28, fl + 1.7, bf - 0.03), Vector3(sd * 0.25, -0.2, -1), 0.08, A_PRESS, 0.3, 0xb8bcc0)   # stoker jets
	mb.gauge(Vector3(sd * 0.28, fl + 1.7, bf - 0.03), Vector3(-sd * 0.25, -0.2, -1), 0.08, A_PRESS, -0.4, 0xb8bcc0)  # booster
	# the turret along the top with its valve wheels, pipes down the sides
	var fy := fl + 2.22
	mb.cyl(Vector3(-0.6, fy, bf + 0.05), Vector3(0.6, fy, bf + 0.05), 0.065, 0x8a8e90, 0.35, 0.8, 12)
	for k in 7:
		var x := -0.54 + k * 0.18
		mb.cyl(Vector3(x, fy, bf + 0.05), Vector3(x, fy, bf - 0.1), 0.02, 0x8a8e90, 0.35, 0.8, 8)
		mb.wheel(Vector3(x, fy + (0.04 if k % 2 == 0 else 0.0), bf - 0.12), Vector3(0, -0.2, -1).normalized(), 0.13 if k == 3 else (0.075 if k % 2 == 0 else 0.055), 0xe8e6e0 if k == 3 else 0xc0201a, 5, 0.012)
	for k in 6:   # more red wheels down the turret's shoulders
		var a := -1.2 + k * 0.48
		mb.wheel(Vector3(sin(a) * 0.78, fy - 0.25 + cos(a) * 0.12, bf - 0.1), Vector3(0, -0.3, -1).normalized(), 0.06, 0xc0201a, 5, 0.01)
	for sx in [-1, 1]:
		for k in 2:
			var px: float = sx * (0.62 + k * 0.1)
			mb.cyl(Vector3(px, fy - 0.1, bf), Vector3(px, fl + 0.15, bf), 0.02, 0x6e7274, 0.4, 0.7, 8)
	# the throttle: a long lever pivoted at the top of the backhead, pulled back toward the engineer; its quadrant,
	# with the booster latch on it
	var tp := Vector3(sd * 0.42, fl + 2.1, bf - 0.08)
	var tt := Vector3(e.x - sd * 0.05, fl + 1.95, e.z + 0.35)
	mb.cyl(tp, tp + Vector3(0, 0, 0.08), 0.06, 0x3a3c3e, 0.3, 0.7, 12)
	mb.cyl(tp, tt, 0.024, 0xb8bcc0, 0.25, 0.85, 8)
	mb.cyl(tt, tt + Vector3(0, -0.22, 0.03), 0.02, 0xb8bcc0, 0.25, 0.85, 8)
	mb.cyl(tt + Vector3(0, -0.22, 0.03), tt + Vector3(0, -0.34, 0.03), 0.032, BLACK, 0.5, 0.0, 10)
	mb.box(Vector3(sd * 0.5, fl + 1.98, bf - 0.1), Vector3(0.05, 0.05, 0.2), 0x5a5e60, 0.4, 0, 0, 0.6, Basis(Vector3(1, 0, 0), 0.25))
	mb.box(Vector3(sd * 0.5, fl + 1.96, bf - 0.17), Vector3(0.035, 0.05, 0.035), 0xb3231c, 0.4)
	# power reverse: the lever on its notched quadrant by the engineer's knee, the reverse cylinder's pipes
	var rv := Vector3(sd * 1.18, fl + 0.7, zf - 0.45)
	mb.box(rv, Vector3(0.12, 1.2, 0.5), 0x2a2c2e, 0.45, 0, 0, 0.6)
	for k in 9:
		var a := -0.55 + k * 0.1375
		mb.box(rv + Vector3(-sd * 0.07, 0.6 + cos(a) * 0.05, sin(a) * 0.45), Vector3(0.02, 0.04, 0.025), 0xb8bcc0, 0.3, 0, 0, 0.8)
	mb.lever(rv + Vector3(-sd * 0.09, 0.3, 0), Vector3(0, 1, -0.35), 0.75, 0xb8bcc0, BLACK, 0.016)
	mb.cyl(rv + Vector3(0, -0.6, 0.2), rv + Vector3(0, -0.6, 0.9), 0.025, 0x5e6264, 0.4, 0.7, 8)
	# the reverse valve's column by the engineer, its ring handle on top
	var rc := Vector3(sd * 0.72, fl, zf - 0.55)
	mb.box(rc + Vector3(0, 0.55, 0), Vector3(0.22, 1.1, 0.2), 0x6a6f6b, 0.5, 6, 0, 0.2)
	mb.cyl(rc + Vector3(0, 1.1, 0), rc + Vector3(0, 1.9, 0), 0.03, 0x8a8f8b, 0.4, 0.4, 8)
	mb.cyl(rc + Vector3(0, 1.55, 0), rc + Vector3(-sd * 0.12, 1.55, 0), 0.025, 0x8a8f8b, 0.4, 0.4, 8)
	for k in 16:
		var a0 := k * TAU / 16
		var a1 := (k + 1) * TAU / 16
		mb.cyl(rc + Vector3(0, 2.02 + sin(a0) * 0.12, cos(a0) * 0.12), rc + Vector3(0, 2.02 + sin(a1) * 0.12, cos(a1) * 0.12), 0.014, 0x8a8f8b, 0.4, 0.4, 6)
	# the 6-ET brake stand under the engineer's front window: automatic and independent valves
	var bs := Vector3(e.x + sd * 0.1, fl + 0.62, zf - 0.7)
	mb.cyl(bs - Vector3(0, 0.6, 0), bs + Vector3(0, 0.35, 0), 0.06, 0x2a2e30, 0.5, 0.5, 10)
	for k in 2:
		var bv := bs + Vector3(0, 0.35 + k * 0.17, 0)
		mb.cyl(bv, bv + Vector3(0, 0.11, 0), 0.1 - k * 0.018, 0x3a3e40, 0.45, 0.6, 14)
		mb.lever(bv + Vector3(0, 0.11, 0), Vector3(sd * 0.3, 0.1, -1), 0.3 - k * 0.07, STEEL, BLACK, 0.012)
	# the Valve Pilot speed recorder in the engineer's corner, the cab signal box beside it
	var mc := Vector3(sd * 1.2, 3.18, zf - 0.22)
	mb.box(mc, Vector3(0.34, 0.34, 0.2), blk, 0.5)
	mb.gauge(mc + Vector3(0, 0, -0.105), Vector3(-sd * 0.3, 0, -1), 0.13, A_SPEED, -0.4, 0xb8bcc0)
	mb.box(mc + Vector3(-sd * 0.05, -0.36, 0), Vector3(0.28, 0.26, 0.16), 0x26282a, 0.5)
	mb.quad(mc + Vector3(-sd * 0.05, -0.36, -0.082), Vector3(-0.11, 0, 0), Vector3(0, 0.05, 0), A_BUTTONS, 0.8)
	# whistle cord across the cab, the pull at the engineer
	var wx: float = e.x + sd * 0.3
	mb.cyl(Vector3(-W + 0.15, ro + 0.02, e.z + 0.5), Vector3(W - 0.15, ro + 0.02, e.z + 0.5), 0.007, 0x9a8c70, 0.9, 0.0, 4)
	mb.cyl(Vector3(wx, ro + 0.02, e.z + 0.5), Vector3(wx, ro - 0.3, e.z + 0.5), 0.007, 0x9a8c70, 0.9, 0.0, 4)
	mb.cyl(Vector3(wx, ro - 0.3, e.z + 0.5), Vector3(wx, ro - 0.4, e.z + 0.5), 0.02, WOOD, 0.6, 0.0, 8)
	# fireman's side: the stoker engine throttle and jet valves, the injector wheels, the water pump lever
	var fx := -sd * 0.65
	for k in 3:
		mb.cyl(Vector3(fx + sd * k * 0.12, fl + 1.1, bf), Vector3(fx + sd * k * 0.12, fl + 1.1, bf - 0.16), 0.025, 0xb8bcc0, 0.3, 0.8, 8)
		mb.wheel(Vector3(fx + sd * k * 0.12, fl + 1.1, bf - 0.18), Vector3(0, 0, -1), 0.06, 0x8a2a1a if k == 0 else 0x2a2a2a, 4, 0.009)
	mb.cyl(Vector3(fx, fl + 0.6, bf), Vector3(fx, fl + 0.6, bf - 0.2), 0.03, 0xb8bcc0, 0.3, 0.8, 8)
	mb.wheel(Vector3(fx, fl + 0.6, bf - 0.22), Vector3(0, 0, -1), 0.13, 0x8a2a1a, 4, 0.012)
	mb.lever(Vector3(-sd * 1.2, fl + 1.5, zf - 0.2), Vector3(0, -0.4, -1), 0.25, STEEL, BLACK, 0.011)
	mb.cyl(Vector3(0, ro - 0.1, zf - 0.5), Vector3(0, ro - 0.2, zf - 0.5), 0.06, 0xfff0c8, 0.3, 0.0, 10, 1.4)
	# back: a doorway to the tender with canvas curtains
	wall(mb, "z", zb, -W, W, fl, ro, [[-0.5, 0.5, fl, fl + 1.95]], wc, 0.6, 6, 0.06, blk)
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 0.62, fl + 1.0, zb + 0.08), Vector3(0.28, 1.9, 0.04), 0x5a5440, 0.95)
		mb.cyl(Vector3(sx * (W - 0.12), fl + 1.6, zb + 0.06), Vector3(sx * (W - 0.12), fl + 1.6, zb + 0.16), 0.012, STEEL, 0.3, 0.8, 6)

## SBB Re 460 (Lok 2000), from a photo of an Re 460's cab with ETCS: the driver sits in the middle under the windscreen.
## A grey-blue desk in three parts round him, its fascia leaning back from the bottom of the glass under a light grey
## top edge: in the middle the ETCS screen (speed dial), two round gauges and lit buttons beside it, the fold-down table
## under it; on the left wing the GSM-R radio screen, and at the far left the handset and a column of lamp-buttons,
## the timetable tablet on its post above; on the right wing the two bar gauges and the lamp-buttons, the wiper
## switch, and the keypad lower down. The traction and brake controller on the console at the driver's left; a dark
## grey cloth seat; light grey walls, the side windows wrapping back over the cab doors. The geometry follows the
## outside's (R4_TOP in engines.js).
const R4_TOP := [[0.0, 1.3], [0.03, 1.75], [0.12, 2.1], [0.25, 2.42], [0.78, 3.2], [0.9, 3.33], [1.4, 3.86], [2.0, 4.24], [2.3, 4.33], [2.45, 4.33]]
## a monotone cubic through points (engines.js pchip)
static func _pchip(P: Array, t: float) -> float:
	var n := P.size()
	if t <= float(P[0][0]):
		return float(P[0][1])
	if t >= float(P[n - 1][0]):
		return float(P[n - 1][1])
	var H: Array[float] = []
	var S: Array[float] = []
	for i in n - 1:
		H.append(float(P[i + 1][0]) - float(P[i][0]))
		S.append((float(P[i + 1][1]) - float(P[i][1])) / H[i])
	var M: Array[float] = []
	M.resize(n)
	M[0] = S[0]
	M[n - 1] = S[n - 2]
	for i in range(1, n - 1):
		if S[i - 1] * S[i] <= 0:
			M[i] = 0.0
		else:
			var a := 2 * H[i] + H[i - 1]
			var b := H[i] + 2 * H[i - 1]
			M[i] = (a + b) / (a / S[i - 1] + b / S[i])
	var i := 0
	while t > float(P[i + 1][0]):
		i += 1
	var s := (t - float(P[i][0])) / H[i]
	var s2 := s * s
	var s3 := s2 * s
	return (2 * s3 - 3 * s2 + 1) * float(P[i][1]) + (s3 - 2 * s2 + s) * H[i] * M[i] + (-2 * s3 + 3 * s2) * float(P[i + 1][1]) + (s3 - s2) * H[i] * M[i + 1]

static func _re460(mb: MB, e: Vector3) -> void:
	var zt := e.z + 1.2              # the front of the nose (the outside's zt)
	var zd := func(d: float) -> float: return zt - d
	var top := func(d: float) -> float: return _pchip(R4_TOP, d)
	var fl := e.y - 1.3              # floor
	var W := 1.4                     # inside of the side walls
	var dB := 2.45                   # the bulkhead to the machine room
	var dG0 := 0.24                  # windscreen: bottom and top of the glass
	var dG1 := 0.79
	var wall_c := 0x8a9196
	var ceil := 0x9ba1a5
	var desk := 0x5a636b
	var pnl := 0x3a4148
	var trim := 0x8f969c
	var blk := 0x141516
	var tilt := func(a: Vector3, b: Vector3) -> Basis:
		return Basis(Vector3(1, 0, 0), -atan2(b.y - a.y, b.z - a.z))
	var slab := func(a: Vector3, b: Vector3, wdt: float, th: float, col: int, rough: float, xc: float) -> void:
		var c := (a + b) / 2
		mb.box(Vector3(xc, c.y, c.z), Vector3(wdt, th, Vector2(b.z - a.z, b.y - a.y).length() + 0.004), col, rough, 6, 0, 0, tilt.call(a, b))
	# floor: dark, the red-brown rubber mat in front of the seat; the ceiling following the roof down to the windscreen
	mb.box(Vector3(0, fl - 0.04, zd.call((0.3 + dB) / 2)), Vector3(2 * W, 0.08, dB - 0.3), 0x2a2c2e, 0.9)
	mb.box(Vector3(0, fl + 0.004, zd.call(1.1)), Vector3(0.9, 0.01, 0.9), 0x4a2e26, 0.95)
	for k in 9:
		var da := dG1 + (dB - dG1) * k / 9.0
		var db := dG1 + (dB - dG1) * (k + 1) / 9.0
		slab.call(Vector3(0, minf(top.call(da), 4.33) - 0.14, zd.call(da)), Vector3(0, minf(top.call(db), 4.33) - 0.14, zd.call(db)), 2 * W - 0.3, 0.05, ceil, 0.7, 0.0)
	mb.box(Vector3(0, 4.17, zd.call(1.9)), Vector3(0.7, 0.02, 0.3), 0xfffcf0, 0.3, 0, 1.0)
	for sx in [-1, 1]:   # the upper sides sloping in under the roof
		mb.box(Vector3(sx * (W - 0.17), 3.72, zd.call((dG1 + dB) / 2 + 0.1)), Vector3(0.06, 0.82, dB - dG1 - 0.2), wall_c, 0.7, 6, 0, 0, Basis(Vector3(0, 0, 1), sx * 0.35))
	# the windscreen: black rubber round it, grey pillars at the corners, a sun blind roller over it
	var g0 := Vector3(0, top.call(dG0), zd.call(dG0))
	var g1 := Vector3(0, top.call(dG1), zd.call(dG1))
	var gv := (g1 - g0).normalized()
	var gn := Vector3(1, 0, 0).cross(gv)
	for sx in [-1, 1]:
		slab.call(g0 + gn * 0.04, g1 + gn * 0.04, 0.2, 0.08, wall_c, 0.6, sx * 1.24)
		slab.call(g0 + gn * 0.01, g1 + gn * 0.01, 0.05, 0.05, blk, 0.6, sx * 1.13)
	mb.box(g1 + gn * 0.03, Vector3(2.4, 0.06, 0.06), blk, 0.6, 0, 0, 0, tilt.call(g0, g1))
	mb.box(g1 + gn * 0.1 - gv * 0.04, Vector3(2.2, 0.08, 0.08), 0x4a4e52, 0.5, 0, 0, 0, tilt.call(g0, g1))
	for sx in [-1, 1]:   # two wipers pivoting under the glass, parked leaning outward
		var gl := (g1 - g0).length()
		_wiper(g0 + Vector3(sx * 0.32, 0, 0) + gv * 0.05 + gn * 0.03, Vector3(1, 0, 0), gv, gl * 0.9, sx * 0.95, -sx * 0.55)
		_pane((g0 + g1) / 2 + Vector3(sx * 0.56, 0, 0) - gn * 0.02, 1.12, gl)
	# side walls round the side windows (the pillar between the panes), the cab doors under their rear part
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zd.call(dB), zd.call(0.35), fl, 3.33, [[zd.call(2.26), zd.call(1.47), 2.42, 3.09], [zd.call(1.42), zd.call(0.5), 2.42, 3.09]], wall_c, 0.7, 6, 0.06, 0x24272a)
		mb.box(Vector3(sx * (W - 0.035), (fl + 2.4) / 2, zd.call(1.88)), Vector3(0.02, 2.4 - fl, 0.82), 0x7a8186, 0.7)   # the door
		mb.box(Vector3(sx * (W - 0.06), 2.0, zd.call(1.6)), Vector3(0.04, 0.05, 0.14), STEEL, 0.3, 0, 0, 0.8)
		mb.box(Vector3(sx * (W - 0.05), 2.4, zd.call(1.88)), Vector3(0.05, 0.04, 0.82), pnl, 0.6)   # the window sill
	# the bulkhead behind, with the door to the machine room
	wall(mb, "z", zd.call(dB), -W, W, fl, 4.2, [[-0.4, 0.4, fl, fl + 1.95]], wall_c, 0.7, 6)
	mb.box(Vector3(0, fl + 0.97, zd.call(dB) + 0.03), Vector3(0.8, 1.95, 0.04), 0x6f767b, 0.6, 6)
	mb.box(Vector3(0.3, fl + 1.0, zd.call(dB) + 0.07), Vector3(0.04, 0.16, 0.05), STEEL, 0.3, 0, 0, 0.8)
	mb.cyl(Vector3(-0.95, fl + 0.12, zd.call(dB) + 0.15), Vector3(-0.95, fl + 0.65, zd.call(dB) + 0.15), 0.08, 0xc0201a, 0.35, 0.1, 12)
	# the desk: a dash shelf under the glass, then the fascia leaning back toward the driver in three parts, the wings
	# turned in toward him
	var f0 := Vector3(0, g0.y - 0.04, zd.call(0.42))       # the fascia's top edge (middle part)
	var f1 := Vector3(0, fl + 0.36, zd.call(0.8))          # its bottom edge
	mb.box(Vector3(0, g0.y - 0.06, (g0.z + f0.z) / 2), Vector3(2 * W - 0.1, 0.04, absf(g0.z - f0.z) + 0.04), blk, 0.7)
	var fv := (f0 - f1).normalized()
	var flen := (f0 - f1).length()
	var mid := (f0 + f1) / 2
	var secs := [[0.0, 0.0, 0.42], [0.42, 0.45, 0.42], [-0.42, -0.45, 0.42]]   # [inner edge x, yaw, half width]
	var frames: Array = []   # per part: [centre, u (across, the driver's right), v (up the fascia), n (toward him)]
	for sc in secs:
		var x0: float = sc[0]
		var yaw: float = sc[1]
		var hw: float = sc[2]
		var R := Basis(Vector3.UP, yaw)
		var cx := x0 + signf(x0) * hw * cos(yaw) if x0 != 0.0 else 0.0
		var cz := mid.z - (absf(sin(yaw)) * hw if x0 != 0.0 else 0.0)
		var c := Vector3(cx, mid.y, cz)
		var u := R * Vector3(-1, 0, 0)
		var v := R * fv
		var n := u.cross(v)
		frames.append([c, u, v, n])
		mb.box(c, Vector3(2 * hw, 0.05, flen), desk, 0.6, 6, 0, 0, R * tilt.call(f1, f0))
		mb.box(c + v * (flen / 2) + n * 0.02, Vector3(2 * hw, 0.05, 0.06), trim, 0.5, 0, 0, 0, R * tilt.call(f1, f0))   # the light grey top edge
		mb.box(Vector3(cx, (fl + f1.y) / 2, cz + (f1.z - mid.z)), Vector3(2 * hw + 0.02, f1.y - fl, 0.06), desk, 0.7, 0, 0, 0, R)   # the casing below
	var on := func(k: int, a: float, b: float) -> Vector3:   # a point on part k: a across (toward the driver's right), b up the fascia
		var fr: Array = frames[k]
		return (fr[0] as Vector3) + (fr[1] as Vector3) * a + (fr[2] as Vector3) * b + (fr[3] as Vector3) * 0.03
	var quadk := func(k: int, a: float, b: float, hw: float, hh: float, rect: Rect2, em: float, bezel: bool) -> void:
		var fr: Array = frames[k]
		var c: Vector3 = on.call(k, a, b)
		var u: Vector3 = fr[1]
		var v: Vector3 = fr[2]
		var n: Vector3 = fr[3]
		if bezel:
			var bb := Basis(u, n, v)
			mb.box(c - n * 0.012, Vector3(hw * 2 + 0.04, 0.025, hh * 2 + 0.04), pnl, 0.5, 0, 0, 0, bb)
		mb.quad(c + n * 0.003, u * hw, v * hh, rect, em)
	var lamp := func(k: int, a: float, b: float, col: int, lit: float) -> void:   # a square lamp-button
		var fr: Array = frames[k]
		var c: Vector3 = on.call(k, a, b)
		var bb := Basis(fr[1] as Vector3, fr[3] as Vector3, fr[2] as Vector3)
		mb.box(c, Vector3(0.045, 0.02, 0.04), 0x101112, 0.5, 0, 0, 0, bb)
		mb.box(c + (fr[3] as Vector3) * 0.012, Vector3(0.034, 0.008, 0.03), col, 0.4, 0, lit, 0, bb)
	# the middle: the ETCS screen, two round gauges at its left with lamp-buttons under them
	quadk.call(0, 0.0, 0.02, 0.17, 0.15, A_RDMI, 1.0, true)
	for k in 2:
		var gp: Vector3 = on.call(0, -0.3, 0.09 - k * 0.12)
		mb.gauge(gp, (frames[0][3] as Vector3), 0.045, A_PRESS, 0.4 + k * 0.6, 0x2a2c2e)
	for k in 3:
		lamp.call(0, -0.33 + (k % 2) * 0.06, -0.12 - (k / 2) * 0.05, [0xd02a1a, 0xe87a1a, 0x2a9a3a][k], 0.8)
	quadk.call(0, 0.3, 0.02, 0.1, 0.12, A_RPANEL, 0.6, false)
	# the left wing: the GSM-R radio screen, the handset and a column of lamp-buttons at the far left; the tablet's post
	quadk.call(1, 0.0, 0.02, 0.17, 0.15, A_RGSM, 1.0, true)
	for k in 6:
		lamp.call(1, -0.33, 0.13 - k * 0.055, [0x2a9a3a, 0x2a9a3a, 0x2a9a3a, 0xd02a1a, 0xe8a21a, 0xd02a1a][k], 0.7)
	var hs: Vector3 = on.call(1, -0.4, 0.0) + (frames[1][3] as Vector3) * 0.04
	mb.box(hs, Vector3(0.07, 0.24, 0.06), 0x111111, 0.5, 0, 0, 0, Basis(Vector3.UP, 0.45))
	var post: Vector3 = on.call(1, -0.2, 0.2)
	mb.cyl(post, post + Vector3(0, 0.4, 0.0), 0.02, 0xa9aeb2, 0.3, 0.7, 8)
	var tb := post + Vector3(0.0, 0.5, 0.0)
	var tu := Basis(Vector3.UP, 0.45) * Vector3(-0.11, 0, 0)
	var tv := Vector3(0, 0.082, 0.0)
	mb.box(tb, Vector3(0.24, 0.18, 0.02), 0x161718, 0.5, 0, 0, 0, Basis(Vector3.UP, 0.45))
	mb.quad(tb + Basis(Vector3.UP, 0.45) * Vector3(0, 0, -0.012), tu, tv, A_TABLET, 0.9)
	# the right wing: the bar gauges' panel, lamp-buttons, the wiper switch; the keypad on the console below it
	for k in 8:
		lamp.call(2, 0.2 + (k % 2) * 0.07, 0.12 - (k / 2) * 0.065, [0xe8a21a, 0xd02a1a, 0xe87a1a, 0xe8a21a, 0xd02a1a, 0xe87a1a, 0x2a9a3a, 0xd02a1a][k], 0.8)
	quadk.call(2, -0.08, 0.02, 0.1, 0.13, A_RBARS, 0.6, false)
	var dc: Vector3 = on.call(2, 0.34, -0.12)
	var dn: Vector3 = frames[2][3]
	mb.disc(dc + dn * 0.002, (frames[2][1] as Vector3) * 0.06, (frames[2][2] as Vector3) * 0.06, A_RDIAL, 0.3)
	mb.cyl(dc, dc + dn * 0.05, 0.025, 0x101010, 0.5, 0.0, 12)
	mb.box(dc + dn * 0.05, Vector3(0.012, 0.012, 0.05), 0x101010, 0.5, 0, 0, 0, Basis(frames[2][1] as Vector3, frames[2][2] as Vector3, dn))
	var kc := Vector3(-0.98, fl + 0.72, zd.call(1.1))
	mb.box(kc + Vector3(0, -0.36, 0), Vector3(0.6, 0.72, 0.6), desk, 0.7)
	mb.box(kc, Vector3(0.62, 0.04, 0.62), trim, 0.5, 0, 0, 0, Basis(Vector3(1, 0, 0), 0.12))
	mb.quad(kc + Vector3(0, 0.03, 0.02), Vector3(-0.24, 0, 0), Vector3(0, 0.02, 0.18), A_RKEYS, 0.6)
	# the fold-down table under the ETCS screen
	mb.box(Vector3(0, f1.y + 0.03, f1.z - 0.18), Vector3(0.62, 0.03, 0.38), 0xb8bdc0, 0.5)
	mb.box(Vector3(0, f1.y + 0.05, f1.z - 0.36), Vector3(0.62, 0.02, 0.03), 0x7a8086, 0.5)
	# the traction and brake controller on the console at the driver's left: a black handle over a curved quadrant
	var cc := Vector3(0.6, fl + 0.32, zd.call(1.12))
	mb.box(cc, Vector3(0.34, 0.64, 0.75), desk, 0.7)
	mb.box(cc + Vector3(0, 0.33, 0), Vector3(0.36, 0.03, 0.77), pnl, 0.6)
	var qc := cc + Vector3(0, 0.36, 0.0)
	mb.cyl(qc + Vector3(-0.07, 0, 0), qc + Vector3(0.07, 0, 0), 0.16, 0x1d1f21, 0.5, 0.2, 16)
	mb.box(qc + Vector3(0, -0.08, 0), Vector3(0.15, 0.16, 0.34), 0x1d1f21, 0.5)
	mb.box(qc + Vector3(0, 0.17, 0), Vector3(0.03, 0.02, 0.3), 0x5a5e62, 0.4, 0, 0, 0.6)
	var hb := qc + Vector3(0, 0.17, 0.06)
	mb.cyl(hb, hb + Vector3(0, 0.12, 0.03), 0.018, 0x2a2a2a, 0.4, 0.3, 8)
	mb.box(hb + Vector3(0, 0.15, 0.04), Vector3(0.14, 0.07, 0.1), 0x151515, 0.45)
	for k in 4:
		var lp := cc + Vector3(-0.1 + (k % 2) * 0.07, 0.36, 0.3 - (k / 2) * 0.06)
		mb.box(lp, Vector3(0.05, 0.02, 0.045), 0x101112, 0.5)
		mb.box(lp + Vector3(0, 0.012, 0), Vector3(0.036, 0.008, 0.032), [0xd02a1a, 0xe87a1a, 0xe8a21a, 0xd02a1a][k], 0.4, 0, 0.8)
	# the seat: dark grey cloth, a high back with a headrest, on a column
	var sp := Vector3(0, fl, zd.call(1.45))
	mb.cyl(sp, sp + Vector3(0, 0.4, 0), 0.06, 0x2a2a2a, 0.5, 0.6, 10)
	mb.box(sp + Vector3(0, 0.46, 0), Vector3(0.54, 0.12, 0.52), 0x585d63, 0.95)
	mb.box(sp + Vector3(0, 0.92, -0.27), Vector3(0.52, 0.8, 0.12), 0x585d63, 0.95, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.12))
	mb.box(sp + Vector3(0, 1.4, -0.33), Vector3(0.32, 0.18, 0.1), 0x585d63, 0.95)
	mb.box(sp + Vector3(-0.3, 0.7, -0.04), Vector3(0.06, 0.05, 0.36), 0x2a2a2a, 0.6)
	mb.box(Vector3(0, fl + 0.06, zd.call(0.95)), Vector3(0.32, 0.05, 0.24), 0x2a2a2a, 0.7, 0, 0, 0.0, Basis(Vector3(1, 0, 0), -0.3))

## InterCity 125 (Class 43), from photos of the cabs of W43002 and 43059: the cab sits up in the wedge nose under the big
## raked windscreen. Light grey walls and ceiling, a green floor; the desk runs the full width, its casing teal blue,
## its top light grey: the power controller at the driver's left hand and the brake controller at his right, each a
## chrome handle with a black ball in a notched quadrant; the radio keypad at the far left, the vigilance button and the
## horn lever by the brake. Above them the grey fascia leans back toward the driver: on the left panel the brake gauges
## and two rows of coloured lamp-buttons, in the middle a recess with the timetable clip and the loudspeaker, on the right
## panel the speedometer, the AWS sunflower and a small display over more buttons, and at the far right the cab phone
## and the key switch. A grey cloth seat with a black arm rest on a pedestal, the secondman's seat across the cab, the
## side window raked like the windscreen, the door behind it, the bulkhead and the engine-room door at the back.
static func _hst(mb: MB, e: Vector3) -> void:
	var zt := e.z + 2.35             # the crease at the front of the nose (the outside's zt)
	var zd := func(d: float) -> float: return zt - d
	var top := func(d: float) -> float:   # the outside's roof line, by distance back from the crease (C43.top)
		if d >= 2.45:
			return 3.88
		if d >= 1.62:
			var u := (d - 1.62) / 0.83
			return (2 * u * u * u - 3 * u * u + 1) * 3.56 + (u * u * u - 2 * u * u + u) * 0.943 + (-2 * u * u * u + 3 * u * u) * 3.88
		return 1.72 + 1.136 * d
	var fl := e.y - 1.25             # floor
	var W := 1.26                    # inside of the side walls
	var dB := 3.25                   # the bulkhead at the back of the cab
	var dG0 := 0.675                 # windscreen: bottom and top edges (the outside's)
	var dG1 := 1.565
	var grey := 0x868984             # walls
	var ceil := 0x93958f
	var teal := 0x2a6f88             # desk casings
	var dtop := 0x6f7371             # desk top
	var fas := 0x80847f              # instrument panels
	var blk := 0x1b1c1d
	var frame := 0x2c2d2e
	var sd := signf(e.x)             # the driver's side
	var tilt := func(a: Vector3, b: Vector3) -> Basis:   # a box's local z along a to b (in the y-z plane)
		return Basis(Vector3(1, 0, 0), -atan2(b.y - a.y, b.z - a.z))
	var slab := func(a: Vector3, b: Vector3, wdt: float, th: float, col: int, rough: float, xc: float) -> void:   # a flat board from a to b
		var c := (a + b) / 2
		mb.box(Vector3(xc, c.y, c.z), Vector3(wdt, th, Vector2(b.z - a.z, b.y - a.y).length() + 0.004), col, rough, 6, 0, 0, tilt.call(a, b))
	# floor: green rubber, ribbed in front of the seat
	mb.box(Vector3(0, fl - 0.04, zd.call((1.0 + dB) / 2)), Vector3(2 * W, 0.08, dB - 1.0), 0x3f735f, 0.9)
	for k in 9:
		mb.box(Vector3(e.x, fl + 0.004, zd.call(2.1 + k * 0.12)), Vector3(0.62, 0.01, 0.04), 0x36614f, 0.9)
	# ceiling: flat behind, then following the roof down to the top of the windscreen; a light over the driver
	mb.box(Vector3(0, 3.76, zd.call((2.3 + dB) / 2)), Vector3(2 * W, 0.06, dB - 2.3), ceil, 0.7)
	mb.box(Vector3(e.x * 0.5, 3.725, zd.call(2.8)), Vector3(0.8, 0.02, 0.3), 0xfffbec, 0.3, 0, 1.0)
	var nc := 8
	for k in nc:
		var da := dG1 + (2.3 - dG1) * k / nc
		var db := dG1 + (2.3 - dG1) * (k + 1) / nc
		var pa := Vector3(0, minf(top.call(da) - 0.12, 3.79), zd.call(da))
		var pb := Vector3(0, minf(top.call(db) - 0.12, 3.79), zd.call(db))
		slab.call(pa, pb, 2 * W, 0.05, ceil, 0.7, 0.0)
	# the windscreen: black rubber round it, the pillars following the rake, a roller blind box over it
	var g0 := Vector3(0, top.call(dG0) - 0.05, zd.call(dG0))
	var g1 := Vector3(0, top.call(dG1) - 0.05, zd.call(dG1))
	var gv := (g1 - g0).normalized()          # up the glass
	var gn := Vector3(1, 0, 0).cross(gv)      # into the cab (away from the glass)
	var gx := 1.2
	for sx in [-1, 1]:
		slab.call(g0 + Vector3(0, 0.02, 0), g1 + Vector3(0, 0.02, 0), 0.06, 0.08, blk, 0.6, sx * gx)
		slab.call(g0 + gn * 0.05, g1 + gn * 0.05, 0.12, 0.05, frame, 0.6, sx * (gx + 0.07))
		mb.box(Vector3(sx * (gx + 0.06), (g0.y + 2.5) / 2 + 0.1, g0.z - 0.25), Vector3(0.14, 0.5, 0.6), frame, 0.6)   # the corner below the pillar
	mb.box(g1 + gn * 0.02, Vector3(2 * gx + 0.1, 0.06, 0.07), blk, 0.6, 0, 0, 0, tilt.call(g0, g1))
	mb.box(g1 + gn * 0.1 - gv * 0.06, Vector3(2 * gx - 0.2, 0.08, 0.08), 0x6a6e70, 0.5, 0, 0, 0, tilt.call(g0, g1))
	mb.box(g1 + gn * 0.1 - gv * 0.06 + Vector3(0, -0.03, 0), Vector3(0.14, 0.09, 0.1), 0x2a2c2e, 0.5)   # the cab camera/mirror at the top
	for sx in [-1, 1]:   # wipers pivoting at the bottom of the glass
		_wiper(g0 + Vector3(sx * 0.55, 0, 0) + gv * 0.08 + gn * 0.03, Vector3(1, 0, 0), gv, (g1 - g0).length() * 0.82, -1.3 if sx > 0 else -1.3, 0.45)
		_pane((g0 + g1) / 2 + Vector3(sx * gx * 0.5, 0, 0) - gn * 0.02, gx, (g1 - g0).length())
	# side walls: light grey strips from the floor up under the roof's edge, cut round the raked side window and the
	# door's drop light; black rubber round both
	var win_top := func(d: float) -> float:   # the side window's top at d (its front edge rakes back like the windscreen)
		if d < 1.245 or d > 1.84:
			return -1.0
		return minf(3.37, 2.45 + (d - 1.245) * 0.92 / 0.455)
	var d := 0.9
	var k := 0
	while d < dB - 0.001:
		var d1 := minf(d + (0.012 if d > 1.2 and d < 1.75 else 0.055), dB)   # fine strips along the raked window edge
		var dm := (d + d1) / 2
		var yt: float = minf(3.6, top.call(dm) - 0.28) if dm > dG1 else top.call(dm) - 0.1
		for sx in [-1, 1]:
			var x: float = sx * W
			var holes := []
			var wt: float = win_top.call(dm)
			if wt > 2.46:
				holes.append([2.45, wt])
			if dm > 2.44 and dm < 2.96:
				holes.append([2.78, 3.46])
			var y0 := fl if dm > 1.95 else 2.2
			for hseg in holes:
				if hseg[0] > y0:
					mb.box(Vector3(x, (y0 + hseg[0]) / 2, zd.call(dm)), Vector3(0.06, hseg[0] - y0, d1 - d + 0.002), grey, 0.7, 6)
				y0 = hseg[1]
			if yt > y0:
				mb.box(Vector3(x, (y0 + yt) / 2, zd.call(dm)), Vector3(0.06, yt - y0, d1 - d + 0.002), grey, 0.7, 6)
			# the cant: from the wall's top in to the ceiling
			var ct := minf(top.call(dm) - 0.12, 3.79)
			if dm > dG1 - 0.03 and ct > yt + 0.02:
				var a := Vector3(x, yt, zd.call(dm))
				var b := Vector3(sx * (W - 0.3), ct, zd.call(dm))
				var c := (a + b) / 2
				mb.box(c, Vector3((b - a).length() + 0.03, 0.05, d1 - d + 0.02), ceil, 0.7, 6, 0, 0, Basis(Vector3(0, 0, 1), atan2(b.y - a.y, b.x - a.x)))
		d = d1
		k += 1
	for sx in [-1, 1]:   # a trim along the top of the wall under the windscreen's pillar, over the strips' steps
		var ta := Vector3(sx * (W - 0.03), top.call(0.9) - 0.12, zd.call(0.9))
		var tb := Vector3(sx * (W - 0.03), top.call(dG1) - 0.12, zd.call(dG1))
		mb.box((ta + tb) / 2, Vector3(0.08, 0.12, (tb - ta).length() + 0.02), frame, 0.6, 0, 0, 0, tilt.call(ta, tb))
	for sx in [-1, 1]:   # the side window's and door light's rubber
		var x: float = sx * (W - 0.035)
		mb.box(Vector3(x, 2.45, zd.call(1.54)), Vector3(0.05, 0.045, 0.62), blk, 0.6)
		mb.box(Vector3(x, 3.37, zd.call(1.77)), Vector3(0.05, 0.045, 0.16), blk, 0.6)
		mb.box(Vector3(x, 2.91, zd.call(1.84)), Vector3(0.05, 0.94, 0.045), blk, 0.6)
		var fa := Vector3(x, 2.45, zd.call(1.245))
		var fb := Vector3(x, 3.37, zd.call(1.70))
		mb.box((fa + fb) / 2, Vector3(0.05, 0.06, (fb - fa).length()), blk, 0.6, 0, 0, 0, tilt.call(fa, fb))
		for yy in [2.78, 3.46]:
			mb.box(Vector3(x, yy, zd.call(2.7)), Vector3(0.05, 0.04, 0.56), blk, 0.6)
		for dd in [2.44, 2.96]:
			mb.box(Vector3(x, 3.12, zd.call(dd)), Vector3(0.05, 0.72, 0.04), blk, 0.6)
		# the door: a slightly darker leaf, its edges, the inside handle and the lock
		mb.box(Vector3(sx * (W - 0.04), (fl + 3.54) / 2, zd.call(2.7)), Vector3(0.015, 3.54 - fl, 0.72), 0x7a7d78, 0.6, 6)
		for dd in [2.34, 3.06]:
			mb.box(Vector3(sx * (W - 0.045), (fl + 3.54) / 2, zd.call(dd)), Vector3(0.02, 3.54 - fl, 0.025), 0x8c8f8c, 0.6)
		mb.box(Vector3(sx * (W - 0.07), 2.55, zd.call(2.45)), Vector3(0.04, 0.03, 0.16), STEEL, 0.3, 0, 0, 0.8)
		mb.box(Vector3(sx * (W - 0.06), 2.3, zd.call(2.43)), Vector3(0.03, 0.08, 0.05), 0x5a5c5e, 0.5)
	# the sill under the windscreen, running down to the glass from the top of the fascia
	var fa0 := Vector3(0, 2.5, zd.call(1.42))    # foot and top of the fascia
	var fa1 := Vector3(0, 2.8, zd.call(1.24))
	slab.call(fa1 + Vector3(0, 0.0, 0), Vector3(0, top.call(0.72) - 0.08, zd.call(0.72)), 2 * W - 0.04, 0.04, 0x4a4d50, 0.8, 0.0)
	mb.box(fa1 + Vector3(0, 0.012, -0.02), Vector3(2 * W - 0.04, 0.03, 0.06), blk, 0.5)   # padded top edge
	# the desk: teal casing, light grey top with a black padded front edge, a knee well in front of the driver
	var dt := 2.5
	var dF := 1.95
	mb.box(Vector3(0, dt - 0.015, zd.call((1.42 + dF) / 2)), Vector3(2 * W - 0.02, 0.03, dF - 1.42), dtop, 0.6, 6)
	mb.box(Vector3(0, dt - 0.01, zd.call(dF) - 0.02), Vector3(2 * W - 0.02, 0.045, 0.06), blk, 0.5)
	for seg in [[-W, e.x - 0.3], [e.x + 0.3, W]]:
		var x0: float = minf(seg[0], seg[1])
		var x1: float = maxf(seg[0], seg[1])
		if x1 - x0 > 0.01:
			mb.box(Vector3((x0 + x1) / 2, (fl + dt - 0.04) / 2, zd.call(dF) + 0.02), Vector3(x1 - x0, dt - 0.04 - fl, 0.04), teal, 0.6, 6)
			for kk in 5:   # vents low down
				mb.box(Vector3((x0 + x1) / 2, fl + 0.12 + kk * 0.035, zd.call(dF) - 0.005), Vector3((x1 - x0) * 0.6, 0.012, 0.01), 0x1d4a5a, 0.7)
	mb.box(Vector3(e.x, dt - 0.12, zd.call(dF) + 0.02), Vector3(0.6, 0.2, 0.04), teal, 0.6, 6)
	mb.box(Vector3(e.x, (fl + dt - 0.2) / 2, zd.call(dF + 0.0) + 0.3), Vector3(0.6, dt - 0.2 - fl, 0.04), 0x245f73, 0.7)   # back of the knee well
	for sx in [-1, 1]:
		mb.box(Vector3(e.x + sx * 0.3, (fl + dt - 0.04) / 2, zd.call(dF) + 0.16), Vector3(0.03, dt - 0.04 - fl, 0.32), teal, 0.6, 6)
	mb.box(Vector3(e.x, fl + 0.08, zd.call(dF) + 0.12), Vector3(0.5, 0.05, 0.22), 0x2a2b2c, 0.7, 0, 0, 0, Basis(Vector3(1, 0, 0), -0.35))   # the driver's safety device pedal
	# the fascia: grey panels leaning back toward the driver, seams between them
	var fu := Vector3(1, 0, 0)
	var fv := (fa1 - fa0).normalized()
	var fn := fu.cross(fv)                     # toward the driver
	if fn.z > 0:
		fn = -fn
	var fz: Basis = tilt.call(fa0, fa1)
	slab.call(fa0, fa1, 2 * W - 0.04, 0.04, fas, 0.5, 0.0)
	var on_f := func(x: float, along: float) -> Vector3:   # a point on the fascia: across x, along 0 (foot) to 1 (top)
		return Vector3(x, fa0.y, fa0.z).lerp(Vector3(x, fa1.y, fa1.z), along) + fn * 0.022
	for x in [e.x + 0.62, e.x + 0.08, e.x - 0.1, e.x - 0.62, e.x - 1.1]:
		if absf(x) < W:
			mb.box(on_f.call(x, 0.5), Vector3(0.012, 0.012, (fa1 - fa0).length() + 0.01), 0x7b7e7c, 0.6, 0, 0, 0, fz)
	# left panel: three brake gauges along the top, two rows of lamp-buttons; a small lever and an amber lamp at the left
	var GA := [[e.x + 0.48, 0.045, A_AIR, 0.4], [e.x + 0.36, 0.045, A_AIR, -0.3], [e.x + 0.21, 0.065, A_PRESS, 0.9]]
	for gg in GA:
		mb.gauge(on_f.call(gg[0], 0.72), fn, gg[1], gg[2], gg[3], 0x8e9190)
	var BC := [0xc8201a, 0xe8b020, 0xdcdcdc, 0x2050c0, 0x9a9a9a, 0xc8201a, 0xe8b020, 0xd85010, 0xc8201a, 0xdcdcdc, 0x1a1a1a, 0xc8201a]
	for row in 2:
		for kk in 6:
			var p: Vector3 = on_f.call(e.x + 0.54 - kk * 0.075, 0.38 - row * 0.2)
			mb.cyl(p - fn * 0.01, p + fn * 0.012, 0.017, 0x2a2b2c, 0.5, 0.2, 10)
			mb.cyl(p, p + fn * 0.02, 0.013, BC[row * 6 + kk], 0.3, 0.0, 10, 0.35 if row == 0 and kk in [0, 1, 5] else 0.0)
	var lp: Vector3 = on_f.call(e.x + 0.62 - 0.05, 0.5)
	mb.lever(lp, fn + fv * 0.6, 0.09, 0x2a2b2c, BLACK, 0.008)
	mb.cyl(on_f.call(e.x + 0.58, 0.85), on_f.call(e.x + 0.58, 0.85) + fn * 0.02, 0.02, 0xe08a10, 0.3, 0.0, 10, 0.5)
	# the middle recess: the timetable on its clip, the loudspeaker
	var mc: Vector3 = on_f.call(e.x - 0.01, 0.55) - fn * 0.02
	mb.box(mc, Vector3(0.16, 0.012, 0.2), 0xf2f2ec, 0.8, 0, 0.15, 0, fz)
	mb.box(mc + fn * 0.01 + fv * 0.085, Vector3(0.08, 0.02, 0.02), STEEL, 0.3, 0, 0, 0.8, fz)
	mb.cyl(on_f.call(e.x - 0.01, 0.15), on_f.call(e.x - 0.01, 0.15) + fn * 0.01, 0.035, 0x3a3b3c, 0.8, 0.0, 12)
	# right panel: speedometer, the AWS sunflower, a small display, buttons and a switch
	mb.gauge(on_f.call(e.x - 0.24, 0.66), fn, 0.075, A_AIR, 0.7, 0x8e9190)
	mb.disc(on_f.call(e.x - 0.4, 0.68) + fn * 0.006, fu * 0.045, fv * 0.045, A_AWS, 0.1)
	mb.cyl(on_f.call(e.x - 0.4, 0.68) - fn * 0.01, on_f.call(e.x - 0.4, 0.68) + fn * 0.004, 0.052, 0x8e9190, 0.4, 0.5, 14)
	mb.quad(on_f.call(e.x - 0.53, 0.7) + fn * 0.006, fu * 0.04, fv * 0.03, A_LCD, 0.5)
	for row in 2:
		for kk in 5:
			var p: Vector3 = on_f.call(e.x - 0.16 - kk * 0.075, 0.3 - row * 0.17)
			mb.cyl(p - fn * 0.01, p + fn * 0.012, 0.016, 0x2a2b2c, 0.5, 0.2, 10)
			mb.cyl(p, p + fn * 0.02, 0.012, BC[(row * 5 + kk + 3) % 12], 0.3, 0.0, 10)
	mb.lever(on_f.call(e.x - 0.55, 0.3), fn + fv * 0.3, 0.05, STEEL, BLACK, 0.006)
	# far right: the cab phone on its hook, the number plate, the key switch and a red lamp
	var ph: Vector3 = on_f.call(e.x - 0.8, 0.55) + fn * 0.03
	mb.box(ph, Vector3(0.06, 0.05, 0.2), 0x151617, 0.5, 0, 0, 0, fz)
	mb.box(ph - fv * 0.12 + fn * 0.0, Vector3(0.07, 0.03, 0.05), 0x151617, 0.5, 0, 0, 0, fz)
	for kk in 5:
		mb.cyl(ph - fv * (0.12 + kk * 0.04) + Vector3(0.01 * (kk % 2), 0, 0), ph - fv * (0.16 + kk * 0.04) + Vector3(0.01 * ((kk + 1) % 2), 0, 0), 0.006, 0x151617, 0.6, 0.0, 6)
	mb.box(on_f.call(e.x - 0.98, 0.85), Vector3(0.12, 0.006, 0.05), 0xeeeeea, 0.6, 0, 0, 0, fz)
	mb.cyl(on_f.call(e.x - 0.98, 0.6), on_f.call(e.x - 0.98, 0.6) + fn * 0.03, 0.018, STEEL, 0.3, 0.8, 10)
	mb.cyl(on_f.call(e.x - 0.98, 0.35), on_f.call(e.x - 0.98, 0.35) + fn * 0.015, 0.02, 0xc8201a, 0.3, 0.0, 10, 0.6)
	# the controllers on the desk: notched quadrants with chrome handles and black balls; the radio keypad at the far left
	var on_d := func(x: float, dd: float) -> Vector3: return Vector3(x, dt, zd.call(dd))
	for c in [[e.x + 0.3, 0.35], [e.x - 0.3, -0.25]]:
		var q: Vector3 = on_d.call(c[0], 1.66)
		mb.box(q + Vector3(0, 0.02, 0), Vector3(0.12, 0.04, 0.3), 0x8e9290, 0.4, 0, 0, 0.5)
		mb.box(q + Vector3(0, 0.041, 0), Vector3(0.025, 0.005, 0.25), 0x1a1a1a, 0.6)
		var pv := q + Vector3(0, 0.04, -0.04 * signf(c[1]))
		var dir := Vector3(0, 1, c[1]).normalized()
		mb.lever(pv, dir, 0.13, 0xc9ccce, BLACK, 0.011)
		mb.ball(pv + dir * 0.16, 0.035, 0x121314, 0.35)
	var kp: Vector3 = on_d.call(e.x + 0.56, 1.6)
	mb.box(kp + Vector3(0, 0.025, 0), Vector3(0.16, 0.05, 0.12), 0x1e1f20, 0.5)
	mb.quad(kp + Vector3(0, 0.052, 0), Vector3(0.06, 0, 0), Vector3(0, 0, -0.045), A_LEDPANEL, 0.4)
	var vb: Vector3 = on_d.call(e.x - 0.47, 1.62)   # the vigilance button: a white drum with a dome
	mb.cyl(vb, vb + Vector3(0, 0.06, 0), 0.04, 0xe6e6e2, 0.4, 0.0, 14)
	mb.ball(vb + Vector3(0, 0.065, 0), 0.032, 0xf2f2ee, 0.3)
	mb.lever(on_d.call(e.x - 0.58, 1.72), Vector3(0.2, 1, -0.2), 0.08, STEEL, 0xb8201a, 0.007)   # horn
	mb.box(on_d.call(e.x - 0.62, 1.55) + Vector3(0, 0.02, 0), Vector3(0.08, 0.04, 0.06), 0x1a1a1a, 0.5)
	# along the left wall under the side window: a teal console with a grey top, the radio handset on it
	var sw: float = sd * (W - 0.13)
	mb.box(Vector3(sw, (fl + 2.3) / 2, zd.call(2.12)), Vector3(0.24, 2.3 - fl, 0.34), teal, 0.6, 6)
	mb.box(Vector3(sw, 2.31, zd.call(2.12)), Vector3(0.26, 0.03, 0.36), dtop, 0.6)
	mb.box(Vector3(sw, 2.36, zd.call(2.08)), Vector3(0.08, 0.06, 0.18), 0x151617, 0.5)
	# the driver's seat: grey cloth on a pedestal, a black arm rest on the inside; the secondman's tip-up seat opposite
	var sp := Vector3(e.x, fl, zd.call(2.5))
	mb.cyl(sp, sp + Vector3(0, 0.42, 0), 0.05, 0x2a2a2a, 0.5, 0.6, 10)
	mb.box(sp + Vector3(0, 0.03, 0), Vector3(0.4, 0.06, 0.4), 0x2a2a2a, 0.6)
	mb.box(sp + Vector3(0, 0.49, 0.02), Vector3(0.5, 0.13, 0.48), 0x6b6e76, 0.95)
	mb.box(sp + Vector3(0, 0.98, -0.25), Vector3(0.48, 0.82, 0.12), 0x6b6e76, 0.95, 0, 0, 0, Basis(Vector3(1, 0, 0), 0.12))
	mb.box(sp + Vector3(0, 1.36, -0.3), Vector3(0.34, 0.16, 0.1), 0x63666e, 0.95, 0, 0, 0, Basis(Vector3(1, 0, 0), 0.12))
	mb.box(sp + Vector3(-sd * 0.29, 0.72, 0.0), Vector3(0.07, 0.06, 0.36), 0x161718, 0.6)
	mb.box(sp + Vector3(-sd * 0.29, 0.62, -0.17), Vector3(0.05, 0.2, 0.05), 0x161718, 0.6)
	var s2 := Vector3(-e.x * 0.95, fl, zd.call(2.35))
	mb.cyl(s2, s2 + Vector3(0, 0.42, 0), 0.04, 0x2a2a2a, 0.5, 0.6, 8)
	mb.box(s2 + Vector3(0, 0.48, 0), Vector3(0.42, 0.1, 0.4), 0x6b6e76, 0.95)
	mb.box(s2 + Vector3(0, 0.88, -0.21), Vector3(0.4, 0.62, 0.1), 0x6b6e76, 0.95, 0, 0, 0, Basis(Vector3(1, 0, 0), 0.12))
	# the bulkhead: the engine-room door with its small window, a fire extinguisher, the cab heater and a coat hook
	mb.box(Vector3(0, (fl + 3.79) / 2, zd.call(dB)), Vector3(2 * W, 3.79 - fl, 0.06), grey, 0.7, 6)
	mb.box(Vector3(0, fl + 0.95, zd.call(dB) + 0.035), Vector3(0.68, 1.9, 0.02), 0x7a7d78, 0.6, 6)
	mb.box(Vector3(0, fl + 1.5, zd.call(dB) + 0.05), Vector3(0.26, 0.3, 0.02), 0x15191c, 0.05, 0, 0.05)
	mb.box(Vector3(0.24, fl + 1.0, zd.call(dB) + 0.06), Vector3(0.03, 0.03, 0.1), STEEL, 0.3, 0, 0, 0.8)
	mb.cyl(Vector3(-sd * 0.8, fl + 0.02, zd.call(dB) + 0.15), Vector3(-sd * 0.8, fl + 0.55, zd.call(dB) + 0.15), 0.07, 0xb01a12, 0.35, 0.1, 12)
	mb.box(Vector3(sd * 0.75, fl + 0.25, zd.call(dB) + 0.1), Vector3(0.5, 0.35, 0.12), teal, 0.6, 6)
	for kk in 6:
		mb.box(Vector3(sd * 0.75, fl + 0.13 + kk * 0.04, zd.call(dB) + 0.165), Vector3(0.42, 0.012, 0.01), 0x1d4a5a, 0.7)
	mb.cyl(Vector3(sd * 0.85, fl + 1.65, zd.call(dB) + 0.04), Vector3(sd * 0.85, fl + 1.65, zd.call(dB) + 0.12), 0.012, STEEL, 0.3, 0.8, 6)

## Shinkansen 500 series, from a photo of a 500's cab: a narrow cockpit under the long fighter-jet canopy, the driver in
## the middle looking out over the 15 m beak. Blue-grey all round: the desk with its rounded pod (two round gauges and
## a monitor screen on the left, the ATC screen and a pressure gauge on the right), the master controller and brake
## handles standing on the desk in front of it, a small joystick; the side consoles with knobs, switches and buttons;
## the canopy's frame arching over the front pane with the signal panel hanging from it, the pillar in the front
## pane; pleated blinds at the sides; a purple-blue seat. The geometry follows the outside's (SHK in engines.js).
const SHK_END := -1.5      # where the 500 series' 15 m nose starts on its 27 m end car (the outside's zEnd)
const SHK_NOSE := 15.0
const SHK_SILL := 2.55   # the bottom of the canopy's glass down the sides (the outside's side windows)
const SHK_P := [[0.0, 3.69], [0.15, 3.65], [0.3, 3.56], [0.42, 3.43], [0.55, 3.1], [0.67, 2.52], [0.78, 1.92], [0.88, 1.42], [0.95, 1.15], [1.0, 1.02]]
static func _shk_tip(t: float) -> float:
	return sqrt(maxf(0.0025, 1.0 - pow((t - 0.95) / 0.05, 2))) if t > 0.95 else 1.0
static func _shk_top(t: float) -> float:
	return 0.9 + (_pchip(SHK_P, t) - 0.9) * _shk_tip(t)
static func _shk_bot(t: float) -> float:
	return 0.9 - (0.9 - (0.55 + 0.2 * pow(maxf(0.0, (t - 0.75) / 0.25), 1.5))) * _shk_tip(t)
static func _shk_half(t: float) -> float:
	return 3.38 / 2 * (1.0 - 0.55 * pow(t, 2.5)) * _shk_tip(t)
static func _shk_cw(t: float) -> float:   # the canopy's half width
	var u := (t - 0.41) / 0.25
	return 0.0 if absf(u) >= 1.0 else 1.22 * sqrt(1.0 - u * u)

## the outside of the Shinkansen's nose at z: [top of the roof, half width]
## the beak ahead of the canopy, as seen from the cab: the blue shield over its top and front, silver cheeks either side.
## A continuous skin (not slabs): from the cab the nose falls away almost along the line of sight, and any seam showed
## the track.
static func _shinkansen_nose(mb: MB) -> void:
	var t0 := 0.6
	var n := 40
	var m := 20
	var rings := []
	for k in n + 1:
		var t := t0 + (0.9995 - t0) * pow(float(k) / n, 1.1)
		var top := _shk_top(t)
		var h := top - _shk_bot(t)
		var w := _shk_half(t)
		var pts := []
		for j in m + 1:   # the rounded top, side to side
			var f := -PI / 2 + PI * float(j) / m
			pts.append(Vector3(w * sin(f), top - 0.55 * h * (1.0 - cos(f)), SHK_END + t * SHK_NOSE))
		rings.append([t, pts])
	var blue := mb._vc(0x7c8ad2, 0.3)
	var silver := mb._vc(0xb2b8c0, 0.3)
	var lower := mb._vc(0x969ca5, 0.35)
	var uv := Vector2(0.26, 0)
	var quad := func(a: Vector3, b: Vector3, c: Vector3, d: Vector3, vc: Color) -> void:
		var nn := (b - a).cross(d - a).normalized()
		if nn.y < 0:
			nn = -nn
		# both windings: it's seen only from the cab, and this way no face can be culled
		mb.tri(a, c, b, nn, vc, uv)
		mb.tri(a, d, c, nn, vc, uv)
		mb.tri(a, b, c, nn, vc, uv)
		mb.tri(a, c, d, nn, vc, uv)
	for k in n:
		var ta: float = rings[k][0]
		var A: Array = rings[k][1]
		var B: Array = rings[k + 1][1]
		var yb := 99.0 if ta < 0.62 else 2.35 - (2.35 - 0.82) * pow((ta - 0.62) / 0.36, 0.9)
		var bw := 0.75 + maxf(0.0, ta - 0.45) * 1.6
		for j in m:
			var a: Vector3 = A[j]
			var a2: Vector3 = A[j + 1]
			var xm := absf(a.x + a2.x) / 2
			var ym := (a.y + a2.y) / 2
			quad.call(a, B[j], B[j + 1], a2, blue if (xm < bw or ym > yb) else silver)
		var fl := Vector3(0, -0.15, 0)
		quad.call(A[0], B[0], B[0] + fl, A[0] + fl, lower)
		quad.call(A[m], B[m], B[m] + fl, A[m] + fl, lower)
		quad.call(A[0] + fl, B[0] + fl, B[m] + fl, A[m] + fl, lower)
	# its back end, closed under the foot of the canopy: looking down past the dash, the eye goes in here
	var R0: Array = rings[0][1]
	var c0 := Vector3(0, R0[m / 2].y - 0.5, R0[0].z)
	for j in m:
		quad.call(R0[j], R0[j + 1], c0, c0, blue)

static func _shinkansen(mb: MB, e: Vector3) -> void:
	var zOf := func(t: float) -> float: return SHK_END + t * SHK_NOSE
	var fl := e.y - 1.3
	var tB := 0.13          # the back wall
	var tF := 0.6           # the front: the foot of the canopy, under its dark band
	var bg := 0x6f7a8c      # blue-grey
	var bgl := 0x8a929e
	var desk := 0x667082
	var blk := 0x15171a
	var ceil := 0x8a9099
	var tilt := func(a: Vector3, b: Vector3) -> Basis:
		return Basis(Vector3(1, 0, 0), -atan2(b.y - a.y, b.z - a.z))
	# floor; the back wall with the door to the train
	mb.box(Vector3(0, fl - 0.04, (zOf.call(tB) + zOf.call(tF)) / 2), Vector3(3.0, 0.08, (tF - tB) * SHK_NOSE), 0x3a3e48, 0.9)
	var zb: float = zOf.call(tB)
	var hb: float = _shk_half(tB) - 0.1
	wall(mb, "z", zb, -hb, hb, fl, _shk_top(tB) - 0.1, [[-0.4, 0.4, fl, fl + 1.95]], bgl, 0.7, 6)
	mb.box(Vector3(0, fl + 0.97, zb - 0.02), Vector3(0.8, 1.95, 0.04), 0x6f7a8a, 0.6)
	# the shell in slices along the nose: the side walls, the roof either side of the canopy, black rubber round the
	# glass; behind the canopy the roof closes over
	var n := 24
	for k in n:
		var ta := tB + (tF - tB) * k / n
		var tz := tB + (tF - tB) * (k + 1) / n
		var tm := (ta + tz) / 2
		var za: float = zOf.call(ta)
		var zz: float = zOf.call(tz)
		var zm := (za + zz) / 2
		var ya := _shk_top(ta) - 0.1
		var yb := _shk_top(tz) - 0.1
		var hw := _shk_half(tm) - 0.1
		var cw := _shk_cw(tm)
		var ln := Vector2(zz - za, yb - ya).length() + 0.01
		var tl := Basis(Vector3(1, 0, 0), -atan2(yb - ya, zz - za))
		var ys := SHK_SILL
		for sx in [-1, 1]:   # the side wall up to the sill (glass above it, up to the strip over the top), its black rubber
			mb.box(Vector3(sx * hw, (fl + ys) / 2, zm), Vector3(0.06, ys - fl, zz - za + 0.005), bgl, 0.7, 6)
			mb.box(Vector3(sx * (hw - 0.02), ys + 0.02, zm), Vector3(0.1, 0.05, zz - za + 0.005), blk, 0.6)
		if cw < 0.01 or tm < 0.16:
			for sx in [-1, 1]:   # behind the glass the roof closes over
				var xa := Vector3(sx * hw, ys, zm)
				var xb := Vector3(0, (ya + yb) / 2, zm)
				var mid := (xa + xb) / 2
				mb.box(mid, Vector3(Vector2(xb.x - xa.x, xb.y - xa.y).length() + 0.05, 0.05, ln + 0.03), ceil, 0.7, 0, 0, 0, tl * Basis(Vector3(0, 0, 1), sx * -atan2(xb.y - xa.y, absf(xb.x - xa.x))))
		elif tm < 0.47:   # the solid strip over the top behind the front pane; the glass is either side of it
			mb.box(Vector3(0, (ya + yb) / 2 - 0.01, zm), Vector3(0.62, 0.06, ln), ceil, 0.7, 0, 0, 0, tl)
			for sx2 in [-1, 1]:
				mb.box(Vector3(sx2 * 0.32, (ya + yb) / 2 - 0.03, zm), Vector3(0.05, 0.06, ln), blk, 0.6, 0, 0, 0, tl)
	# the canopy's frames down the sides: from the strip over the top down to the sill
	for tf in [0.2, 0.33]:
		var zf2: float = zOf.call(tf)
		var tp := _shk_top(tf) - 0.08
		var hwf := _shk_half(tf) - 0.1
		var pts: Array[Vector3] = []
		for k in 9:
			var u := float(k) / 8
			var x := lerpf(0.32, hwf, u)
			pts.append(Vector3(x, lerpf(tp, SHK_SILL, pow(u, 1.8)), zf2))
		for sx in [-1, 1]:
			for k in 8:
				var p0 := Vector3(sx * pts[k].x, pts[k].y, zf2)
				var p1 := Vector3(sx * pts[k + 1].x, pts[k + 1].y, zf2)
				mb.box((p0 + p1) / 2, Vector3((p1 - p0).length() + 0.02, 0.07, 0.1), bg, 0.5, 0, 0, 0, Basis(Vector3(0, 0, 1), atan2(p1.y - p0.y, p1.x - p0.x)))
	mb.box(Vector3(0, _shk_top(0.36) - 0.15, zOf.call(0.36)), Vector3(0.4, 0.03, 0.22), 0xfffbec, 0.3, 0, 1.0)   # the light in the strip over the top
	# the canopy's frame: an arch across behind the front pane, the pillar down the middle of the pane, the dark band at
	# its foot; the signal panel hanging from the arch
	var ta2 := 0.47
	var ya2 := _shk_top(ta2) - 0.06
	var cw2 := _shk_cw(ta2)
	for k in 12:
		var f0 := -PI / 2 + PI * k / 12.0
		var f1 := -PI / 2 + PI * (k + 1) / 12.0
		var p0 := Vector3(cw2 * sin(f0), ya2 - 0.18 * (1.0 - cos(f0)), zOf.call(ta2))
		var p1 := Vector3(cw2 * sin(f1), ya2 - 0.18 * (1.0 - cos(f1)), zOf.call(ta2))
		mb.box((p0 + p1) / 2, Vector3((p1 - p0).length() + 0.02, 0.08, 0.14), bg, 0.5, 0, 0, 0, Basis(Vector3(0, 0, 1), atan2(p1.y - p0.y, p1.x - p0.x)))
	var g0 := Vector3(0, _shk_top(tF) - 0.06, zOf.call(tF))
	var g1 := Vector3(0, ya2, zOf.call(ta2))
	mb.box((g0 + g1) / 2, Vector3(0.06, 0.06, (g1 - g0).length()), bg, 0.5, 0, 0, 0, tilt.call(g0, g1))
	mb.box(g1 + Vector3(0, -0.2, -0.05), Vector3(0.36, 0.12, 0.1), 0x2a3340, 0.5)
	mb.quad(g1 + Vector3(0, -0.2, -0.105), Vector3(-0.15, 0, 0), Vector3(0, 0.04, 0), A_BUTTONS, 0.9)
	mb.cyl(g1 + Vector3(0, -0.14, -0.05), g1, 0.015, bg, 0.5, 0.2, 6)
	# one wiper on the front pane
	var gv := (g1 - g0).normalized()
	var gn := Vector3(1, 0, 0).cross(gv)
	var pl := (g1 - g0).length()
	var pw := 2.0 * _shk_cw(0.53)
	_wiper(g0 + gv * 0.05 + gn * 0.05, Vector3(1, 0, 0), gv, pl * 0.95, -1.2, 1.2)
	_pane((g0 + g1) / 2 - gn * 0.03, pw, pl)
	# the front under the foot of the canopy, and the desk
	var zf: float = zOf.call(tF)
	var hf := _shk_half(tF) - 0.1
	wall(mb, "z", zf, -hf, hf, fl, g0.y - 0.04, [], desk, 0.6, 6)
	var dz0: float = zOf.call(0.36)                  # the desk's back edge
	var yd0 := fl + 0.78
	var yd1 := g0.y - 0.1
	var d0 := Vector3(0, yd0, dz0)
	var d1 := Vector3(0, yd1, zf)
	mb.box((d0 + d1) / 2, Vector3(2 * (_shk_half(0.45) - 0.15), 0.06, (d1 - d0).length()), desk, 0.55, 6, 0, 0, tilt.call(d0, d1))
	mb.box(Vector3(0, (fl + yd0) / 2, dz0), Vector3(2 * (_shk_half(0.36) - 0.12), yd0 - fl, 0.06), bg, 0.7, 6)
	mb.cyl(Vector3(-1.2, yd0 + 0.02, dz0), Vector3(1.2, yd0 + 0.02, dz0), 0.04, 0x46527a, 0.5, 0.1, 10)   # the padded blue edge
	mb.box(Vector3(0, fl + 0.35, dz0 + 0.12), Vector3(0.6, 0.7, 0.1), 0x5a6272, 0.8)   # knee well
	# the pod on the desk: a rounded block, its face leaning back toward the driver
	var pc := Vector3(0, yd0 + 0.2, dz0 + 0.55)
	var pf := Basis(Vector3(1, 0, 0), 0.5)   # the face's tilt
	mb.box(pc, Vector3(1.6, 0.42, 0.4), bg, 0.5, 6, 0, 0, pf)
	for sx in [-1, 1]:
		mb.cyl(pc + Vector3(sx * 0.8, 0, 0) + pf * Vector3(0, 0.0, -0.0), pc + Vector3(sx * 0.8, 0, 0.001), 0.2, bg, 0.5, 0.0, 12)
	var fz := pf * Vector3(0, 0, -1)     # out of the face, toward the driver
	var fu := pf * Vector3(0, 1, 0)      # up the face
	var face := pc + fz * 0.205
	mb.box(face + fz * -0.005, Vector3(1.5, 0.34, 0.01), 0x2a3340, 0.5, 0, 0, 0, pf)
	for k in 2:
		mb.gauge(face + Vector3(-0.58, 0.08 - k * 0.17, 0) + fz * 0.01, fz, 0.06, A_PRESS, 0.4 + k * 0.4, 0x1a1d22)
	mb.quad(face + Vector3(-0.22, 0, 0) + fz * 0.01, Vector3(-0.19, 0, 0), fu * 0.13, A_SCREEN1, 1.0)
	for k in 6:   # the red LED column beside it
		mb.box(face + Vector3(-0.0, -0.1 + k * 0.035, 0) + fz * 0.01, Vector3(0.02, 0.022, 0.006), 0xe02818, 0.4, 0, 0.9, 0, pf)
	mb.quad(face + Vector3(0.27, 0, 0) + fz * 0.01, Vector3(-0.2, 0, 0), fu * 0.14, A_SCREEN2, 1.0)
	mb.gauge(face + Vector3(0.6, 0.06, 0) + fz * 0.01, fz, 0.06, A_ATC, 0.5, 0x1a1d22)
	_btn(mb, face + Vector3(0.6, -0.11, 0) + fz * 0.01, fz, 0.02, 0xd02a1a, 0.6)
	# the handles on the desk in front of the pod: the master controller at the left hand, the brake at the right; a
	# small joystick
	var on_desk := func(x: float, t: float) -> Vector3:
		return d0.lerp(d1, t) + Vector3(x, 0.035, 0)
	for sx in [-1, 1]:
		var hp: Vector3 = on_desk.call(sx * 0.28, 0.045)
		mb.box(hp, Vector3(0.1, 0.03, 0.22), 0x2a2f38, 0.5)
		mb.cyl(hp, hp + Vector3(0, 0.2, -0.06), 0.014, STEEL, 0.3, 0.8, 8)
		mb.cyl(hp + Vector3(-0.06, 0.2, -0.06), hp + Vector3(0.06, 0.2, -0.06), 0.018, 0x1a1a1a, 0.5, 0.2, 8)
	var js: Vector3 = on_desk.call(0.52, 0.04)
	mb.cyl(js, js + Vector3(0, 0.1, 0), 0.01, 0x1a1a1a, 0.5, 0.3, 6)
	mb.ball(js + Vector3(0, 0.11, 0), 0.02, 0x1a1a1a, 0.5)
	# the side consoles: knobs and switches on the left, buttons, a display and keys on the right
	for sx in [-1, 1]:
		var cc := Vector3(sx * 1.25, fl + 0.4, zOf.call(0.33))
		mb.box(cc, Vector3(0.36, 0.8, 0.9), bg, 0.6, 6)
		mb.box(cc + Vector3(0, 0.42, 0), Vector3(0.38, 0.04, 0.92), desk, 0.5)
		var top := cc + Vector3(-sx * 0.02, 0.45, 0)
		if sx < 0:
			for k in 4:
				mb.cyl(top + Vector3(-0.08 + (k % 2) * 0.12, 0, -0.25 + (k / 2) * 0.2), top + Vector3(-0.08 + (k % 2) * 0.12, 0.04, -0.25 + (k / 2) * 0.2), 0.03, 0x2a2a2a, 0.5, 0.2, 10)
			mb.quad(top + Vector3(0, 0.003, 0.25), Vector3(0, 0, -0.16), Vector3(0.12, 0, 0), A_LEDPANEL, 0.6)
			for k in 3:
				_toggle(mb, top + Vector3(0.1, 0.0, 0.0 + k * 0.08), Vector3.UP, Vector3(0, 0, 1))
		else:
			mb.quad(top + Vector3(0, 0.003, -0.15), Vector3(0, 0, 0.2), Vector3(-0.1, 0, 0), A_BUTTONS, 0.7)
			mb.quad(top + Vector3(0, 0.003, 0.2), Vector3(0, 0, 0.18), Vector3(-0.12, 0, 0), A_RKEYS, 0.5)
	# pleated blinds rolled up at the sides of the canopy
	for sx in [-1, 1]:
		for k in 10:
			var t := 0.3 + k * 0.006
			var p := Vector3(sx * (_shk_half(t) - 0.2), e.y - 0.05, zOf.call(t))
			mb.box(p, Vector3(0.05, 0.45, 0.07), 0xc9c3b4 if k % 2 == 0 else 0xb1ab9c, 0.9, 0, 0, 0, Basis(Vector3.UP, sx * (0.35 if k % 2 == 0 else -0.35)))
	# the seat: purple-blue cloth, a high back with a headrest, arm rests, on a column
	var sp := Vector3(0, fl, e.z - 0.15)
	mb.cyl(sp, sp + Vector3(0, 0.4, 0), 0.06, 0x2a2a2a, 0.5, 0.6, 10)
	mb.box(sp + Vector3(0, 0.46, 0), Vector3(0.54, 0.12, 0.52), 0x67667e, 0.95)
	mb.box(sp + Vector3(0, 0.92, -0.27), Vector3(0.52, 0.8, 0.12), 0x67667e, 0.95, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.12))
	mb.box(sp + Vector3(0, 1.4, -0.33), Vector3(0.32, 0.18, 0.1), 0x67667e, 0.95)
	for sx in [-1, 1]:
		mb.box(sp + Vector3(sx * 0.3, 0.7, -0.04), Vector3(0.07, 0.07, 0.36), 0x55556a, 0.6)

## EMD FT: a high cab behind the nose, two-pane windscreen, control stand on the left of the engineer
## EMD FT 103's cab, from a photo of it: pale grey-green walls and a light ceiling, a red-brown floor, two big
## windscreens with grey sun visors, orange-red leather swivel seats on grey pedestals with chrome arms, the tall
## white brake stand beside the engineer (right), the grey-green control stand and gauge panel under his windscreen,
## pull cords with wooden handles, and on the fireman's side the water cooler with its glass jug on a grey-green
## cabinet in front of the louvred heater.
static func _diesel(mb: MB, e: Vector3) -> void:
	var fl := e.y - 1.55
	var ro := e.y + 0.75
	var zf := e.z + 1.0
	var zb := e.z - 1.65
	var W := 1.48
	var sd := signf(e.x)    # the engineer's side (negative x: the right)
	var wall_c := 0x8c9888
	var low_c := 0x7a8676
	var trim := 0x66715f
	var red := 0x8c3824
	var white := 0xbfc2ba
	var zc := (zf + zb) / 2
	var fine := LR.quality >= 1
	# floor: red-brown painted boards; a raised black step under the fireman's seat
	for k in 8:
		var x := -W + (k + 0.5) * (2 * W / 8.0)
		mb.box(Vector3(x, fl - 0.04, zc), Vector3(2 * W / 8.0 - 0.01, 0.08, zf - zb), 0x6b3428 if k % 2 else 0x733a2c, 0.85, 2)
	mb.box(Vector3(-sd * 1.0, fl + 0.07, e.z - 0.35), Vector3(0.95, 0.14, 1.0), 0x2a1e18, 0.7)
	# ceiling: light, curving down at the sides; a dome light
	mb.box(Vector3(0, ro + 0.04, zc), Vector3(2 * W, 0.08, zf - zb), 0xb4b8ae, 0.8)
	for sx in [-1, 1]:
		mb.box(Vector3(sx * (W - 0.16), ro - 0.06, zc), Vector3(0.36, 0.06, zf - zb), 0xaeb2a8, 0.8, 0, 0, 0, Basis(Vector3(0, 0, 1), sx * 0.5))
	mb.cyl(Vector3(0, ro, zc - 0.2), Vector3(0, ro - 0.07, zc - 0.2), 0.13, 0xfff6e0, 0.3, 0.0, 14, 1.4)
	# side walls with the sliding windows, an arm rest under each
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zf, fl, ro, [[zb + 0.55, zf - 0.2, fl + 1.12, ro - 0.22]], wall_c, 0.7, 6, 0.06, 0x5c6458)
		mb.box(Vector3(sx * (W - 0.04), fl + 0.5, zc), Vector3(0.03, 1.0, zf - zb), low_c, 0.75, 6)
		mb.box(Vector3(sx * (W - 0.07), fl + 1.1, zc + 0.3), Vector3(0.1, 0.05, 1.7), trim, 0.6, 6)
		mb.box(Vector3(sx * (W - 0.03), fl + 1.12 + 0.02, zc + 0.2), Vector3(0.02, 0.04, 1.9), 0x2a2c2a, 0.6)   # window runner
	# the front: two big windscreens with rounded corners in black rubber, grey sun visors over them
	var wins := [[0.1, W - 0.12], [-W + 0.12, -0.1]]
	wall(mb, "z", zf, -W, W, fl, ro, [[0.1, W - 0.12, fl + 1.22, ro - 0.1], [-W + 0.12, -0.1, fl + 1.22, ro - 0.1]], wall_c, 0.7, 6, 0.07, 0x1a1a1a)
	for xr in wins:
		var xc: float = (xr[0] + xr[1]) / 2
		var y0 := fl + 1.22
		var y1 := ro - 0.1
		for cx in [xr[0], xr[1]]:   # the rounded corners
			for cy in [y0, y1]:
				var dx: float = 0.07 if cx == xr[0] else -0.07
				var dy: float = 0.07 if cy == y0 else -0.07
				mb.box(Vector3(cx + dx * 0.45, cy + dy * 0.45, zf - 0.04), Vector3(0.1, 0.1, 0.03), wall_c, 0.7, 6, 0, 0, Basis(Vector3(0, 0, 1), 0.785))
		_wiper(Vector3(xc, y1 - 0.05, zf + 0.07), Vector3(1, 0, 0), Vector3(0, -1, 0), (y1 - y0) * 0.8, -1.05, 1.05)
		_pane(Vector3(xc, (y0 + y1) / 2, zf - 0.04), xr[1] - xr[0], y1 - y0)
		mb.box(Vector3(xc, ro - 0.1, zf - 0.17), Vector3(xr[1] - xr[0] - 0.1, 0.02, 0.3), 0x8a8e88, 0.6, 0, 0, 0, Basis(Vector3(1, 0, 0), 0.3))   # sun visor
		mb.cyl(Vector3(xr[0] + 0.12, ro - 0.06, zf - 0.04), Vector3(xr[1] - 0.12, ro - 0.06, zf - 0.04), 0.012, 0x5c6458, 0.5, 0.4, 6)
	mb.box(Vector3(0, (fl + 1.22 + ro - 0.1) / 2, zf - 0.05), Vector3(0.2, ro - fl - 1.32, 0.06), wall_c, 0.7, 6)   # centre post
	# the back wall and the door into the engine room
	wall(mb, "z", zb, -W, W, fl, ro, [[-0.4, 0.4, fl, fl + 2.0]], wall_c, 0.7, 6)
	mb.box(Vector3(0, fl + 1.0, zb + 0.03), Vector3(0.82, 2.02, 0.04), low_c, 0.6, 6)
	mb.box(Vector3(0, fl + 1.55, zb + 0.06), Vector3(0.4, 0.45, 0.02), 0x15191c, 0.05, 0, 0.05)
	mb.cyl(Vector3(-0.3, fl + 1.0, zb + 0.06), Vector3(-0.3, fl + 1.0, zb + 0.14), 0.025, STEEL, 0.3, 0.9)
	# the nose wall under the windscreens; on the fireman's side the louvred heater (a mesh of bars)
	mb.box(Vector3(0, fl + 0.6, zf - 0.09), Vector3(2 * W, 1.2, 0.12), low_c, 0.75, 6)
	mb.box(Vector3(0, fl + 1.18, zf - 0.26), Vector3(2 * W, 0.08, 0.4), wall_c, 0.7, 6)
	var hx := -sd * 0.72
	mb.box(Vector3(hx, fl + 0.55, zf - 0.2), Vector3(0.95, 0.95, 0.12), trim, 0.7, 6)
	for k in 10:
		mb.box(Vector3(hx, fl + 0.14 + k * 0.088, zf - 0.27), Vector3(0.88, 0.02, 0.02), 0x5c6658, 0.6, 0, 0, 0.3)
	if fine:
		for k in 12:
			mb.box(Vector3(hx - 0.42 + k * 0.076, fl + 0.55, zf - 0.265), Vector3(0.012, 0.88, 0.012), 0x5c6658, 0.6, 0, 0, 0.3)
	# the water cooler: a grey-green cabinet with a dark front panel, the glass jug upside down on top
	var wc := Vector3(-sd * 0.55, fl, e.z - 0.15)
	mb.box(wc + Vector3(0, 0.5, 0), Vector3(0.36, 1.0, 0.34), 0x7d8a80, 0.55, 6, 0, 0.15)
	mb.box(wc + Vector3(0, 0.62, 0.175), Vector3(0.24, 0.36, 0.02), 0x2a2e2c, 0.3, 0, 0, 0.2)
	mb.box(wc + Vector3(0, 0.25, 0.175), Vector3(0.26, 0.24, 0.015), 0x6c786e, 0.6, 0, 0, 0.1)
	mb.box(wc + Vector3(0, 1.02, 0), Vector3(0.38, 0.04, 0.36), 0x6c786e, 0.5, 0, 0, 0.2)
	mb.cyl(wc + Vector3(0, 1.04, 0), wc + Vector3(0, 1.3, 0), 0.12, 0x8fa2aa, 0.08, 0.3, 16)
	mb.cyl(wc + Vector3(0, 1.3, 0), wc + Vector3(0, 1.36, 0), 0.08, 0x8fa2aa, 0.08, 0.3, 14, 0.0, 0.05)
	mb.cyl(wc + Vector3(0, 1.08, 0), wc + Vector3(0, 1.18, 0), 0.115, 0x9fb6c2, 0.1, 0.2, 16)   # the water in it
	mb.cyl(wc + Vector3(0.13, 1.0, 0.1), wc + Vector3(0.13, 1.12, 0.1), 0.03, 0xf2f2ee, 0.7, 0.0, 8)   # paper cups
	# the engineer's control stand and gauge panel under his windscreen
	var gp := Vector3(e.x + sd * 0.05, fl + 1.33, zf - 0.22)
	var tilt := Basis(Vector3(1, 0, 0), -0.55)
	mb.box(gp, Vector3(0.9, 0.26, 0.06), wall_c, 0.6, 6, 0, 0.1, tilt)
	var gn := Vector3(0, 0.62, -1)
	mb.gauge(gp + Vector3(sd * 0.32, 0.0, -0.05), gn, 0.09, A_WHITE, 0.3, 0x3a3e3a)   # speedometer
	for k in 4:
		mb.gauge(gp + Vector3(sd * 0.15 - k * sd * 0.13, -0.01, -0.05), gn, 0.05, A_PRESS, 0.4 + k * 0.5, 0x3a3e3a)
	mb.gauge(gp + Vector3(-sd * 0.4, 0.0, -0.05), gn, 0.06, A_PRESS, -0.4, 0x3a3e3a)   # ammeter
	var cs := Vector3(e.x + sd * 0.42, fl + 0.5, e.z + 0.2)
	mb.box(cs, Vector3(0.36, 1.0, 0.6), wall_c, 0.6, 6, 0, 0.1)
	mb.box(cs + Vector3(0, 0.51, 0), Vector3(0.38, 0.04, 0.62), 0x3a3e3a, 0.5)
	mb.box(cs + Vector3(-sd * 0.06, 0.55, 0), Vector3(0.05, 0.05, 0.4), 0x8a8a84, 0.4, 0, 0, 0.6)   # notched throttle quadrant
	mb.lever(cs + Vector3(-sd * 0.06, 0.55, 0.08), Vector3(-sd * 0.3, 1, -0.45), 0.22, STEEL, BLACK, 0.012)   # throttle
	mb.lever(cs + Vector3(sd * 0.08, 0.55, -0.12), Vector3(-sd * 0.2, 1, -0.3), 0.14, STEEL, 0x7a1a12, 0.012)   # reverser
	if fine:
		for k in 5:   # the switches and their labels down the stand's face
			mb.box(cs + Vector3(-sd * 0.19, 0.3 - k * 0.12, 0.1), Vector3(0.02, 0.04, 0.06), 0x222222, 0.4)
	# the brake stand: the tall white column beside the engineer, the valves on top with their handles
	var bs := Vector3(e.x * 0.28, fl, e.z + 0.3)
	mb.cyl(bs, bs + Vector3(0, 1.05, 0), 0.16, white, 0.45, 0.1, 20)
	for y in [0.12, 0.5, 0.88]:   # the bands and seams on it
		mb.cyl(bs + Vector3(0, y, 0), bs + Vector3(0, y + 0.03, 0), 0.165, 0xc8cbc4, 0.5, 0.1, 20)
	mb.cyl(bs + Vector3(0, 1.05, 0), bs + Vector3(0, 1.12, 0), 0.2, white, 0.45, 0.1, 20)
	mb.box(bs + Vector3(0, 1.2, 0), Vector3(0.24, 0.16, 0.22), white, 0.45, 0, 0, 0.1)
	mb.cyl(bs + Vector3(0, 1.28, 0), bs + Vector3(0, 1.42, 0), 0.1, white, 0.45, 0.1, 16)
	mb.cyl(bs + Vector3(0, 1.42, 0), bs + Vector3(0, 1.46, 0), 0.06, white, 0.45, 0.1, 14)
	mb.lever(bs + Vector3(0, 1.4, 0), Vector3(sd * 0.7, 0.05, 0.7), 0.3, STEEL, BLACK, 0.012)       # automatic brake
	mb.lever(bs + Vector3(0, 1.22, 0.1), Vector3(sd * 0.9, 0.05, 0.3), 0.22, STEEL, BLACK, 0.011)    # independent brake
	# pull cords for the horn and bell, wooden handles
	for k in 2:
		var px := e.x * (0.35 + k * 0.2)
		mb.cyl(Vector3(px, ro, zf - 0.3 - k * 0.1), Vector3(px, ro - 0.42, zf - 0.3 - k * 0.1), 0.004, 0xd8d0b8, 0.9, 0.0, 4)
		mb.cyl(Vector3(px, ro - 0.42, zf - 0.3 - k * 0.1), Vector3(px, ro - 0.52, zf - 0.3 - k * 0.1), 0.018, 0xb0782e, 0.5, 0.0, 8)
	# the seats: orange-red leather cushions and rounded backs on grey pedestals, chrome arm frames
	for sx in [-1, 1]:
		var sp := Vector3(sx * absf(e.x), fl + (0.14 if sx == -sd else 0.0), e.z - 0.35)
		mb.cyl(sp, sp + Vector3(0, 0.03, 0), 0.22, 0xc8ccc4, 0.5, 0.2, 16)
		mb.cyl(sp, sp + Vector3(0, 0.5, 0), 0.07, 0xc8ccc4, 0.45, 0.2, 12, 0.0, 0.05)
		mb.box(sp + Vector3(0, 0.56, 0.02), Vector3(0.52, 0.12, 0.5), red, 0.45)
		mb.box(sp + Vector3(0, 0.63, 0.02), Vector3(0.48, 0.04, 0.46), 0x983e28, 0.45)
		mb.box(sp + Vector3(0, 0.95, -0.25), Vector3(0.5, 0.56, 0.12), red, 0.45, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.12))
		mb.box(sp + Vector3(0, 1.2, -0.27), Vector3(0.44, 0.08, 0.1), 0x983e28, 0.45, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.12))
		for ax in [-1, 1]:   # chrome arms
			mb.cyl(sp + Vector3(ax * 0.28, 0.6, -0.24), sp + Vector3(ax * 0.28, 0.82, -0.24), 0.014, 0xd0d4d6, 0.2, 0.9, 6)
			mb.cyl(sp + Vector3(ax * 0.28, 0.82, -0.24), sp + Vector3(ax * 0.28, 0.82, 0.12), 0.014, 0xd0d4d6, 0.2, 0.9, 6)
			mb.cyl(sp + Vector3(ax * 0.28, 0.82, 0.12), sp + Vector3(ax * 0.28, 0.62, 0.18), 0.014, 0xd0d4d6, 0.2, 0.9, 6)
			mb.box(sp + Vector3(ax * 0.28, 0.84, -0.04), Vector3(0.07, 0.04, 0.3), red, 0.45)
	# the fire extinguisher by the door
	mb.cyl(Vector3(sd * 1.25, fl + 0.02, zb + 0.3), Vector3(sd * 1.25, fl + 0.55, zb + 0.3), 0.07, 0xb01a12, 0.35, 0.1, 12)

## Shinkansen 0 series (1964): the cab sits behind a raked two-pane windscreen over the round nose. The driver on the
## left at a grey-green JNR desk: the master controller (a notching handle on a drum) at the left hand, the brake
## valve handle at the right, and in front the speedometer with the ATC cab-signal speed lamps round it (the 0 series
## had no lineside signals: the permitted speed lit up in the cab), the brake-pipe and main-reservoir gauges, the
## pantograph and line voltmeter; a fold-down seat for the assistant on the right.
const ZR_END := 6.375     # where the nose starts (engines.js zeroCar: h - NOSE)
const ZR_NOSE := 6.2
static func _zr_top(t: float) -> float:
	return 4.0 - 0.85 * pow(t / 0.3, 1.25) if t < 0.3 else 3.15 - 1.2 * pow((t - 0.3) / 0.7, 2.6)
static func _zr_w(t: float) -> float:
	var u := maxf(0.0, (t - 0.3) / 0.7)
	return 3.38 * maxf(0.3, sqrt(maxf(0.0, 1.0 - pow(u, 3.5))))

static func _zero_nose(mb: MB) -> void:
	var n := 30
	var m := 16
	var rings := []
	for k in n + 1:
		var t := 0.28 + 0.72 * pow(float(k) / n, 0.9)
		var top := _zr_top(t)
		var w := _zr_w(t) / 2
		var z := ZR_END + t * ZR_NOSE
		var pts := []
		for j in m + 1:
			var f := -PI / 2 + PI * float(j) / m
			pts.append(Vector3(w * sin(f), top - minf(0.62 * w, maxf(0.3, top - 1.6)) * (1.0 - cos(f)), z))
		rings.append(pts)
	var ivory := mb._vc(0xf0ead6, 0.08)
	var blue := mb._vc(0x1f3f8f, 0.1)
	var uv := Vector2(0.36, 0)
	var quad := func(a: Vector3, b: Vector3, c: Vector3, d: Vector3, vc: Color) -> void:
		var nn := (b - a).cross(d - a).normalized()
		if nn.y < 0:
			nn = -nn
		mb.tri(a, c, b, nn, vc, uv)
		mb.tri(a, d, c, nn, vc, uv)
		mb.tri(a, b, c, nn, vc, uv)
		mb.tri(a, c, d, nn, vc, uv)
	for k in n:
		var A: Array = rings[k]
		var B: Array = rings[k + 1]
		for j in m:
			quad.call(A[j], B[j], B[j + 1], A[j + 1], ivory)
		for side in [0, m]:   # the sides down to the blue skirt
			var a: Vector3 = A[side]
			var b: Vector3 = B[side]
			var lo_a := Vector3(a.x, 1.6, a.z)
			var lo_b := Vector3(b.x, 1.6, b.z)
			if a.y > 1.6:
				quad.call(a, b, lo_b, lo_a, ivory)
			quad.call(lo_a, lo_b, lo_b - Vector3(0, 0.7, 0), lo_a - Vector3(0, 0.7, 0), blue)
		quad.call(Vector3(A[0].x, 0.9, A[0].z), Vector3(B[0].x, 0.9, B[0].z), Vector3(B[m].x, 0.9, B[m].z), Vector3(A[m].x, 0.9, A[m].z), blue)
	var R0: Array = rings[0]
	var c0 := Vector3(0, 1.2, R0[0].z)
	for j in m:
		quad.call(R0[j], R0[j + 1], c0, c0, ivory)
	# the nose cap at the tip
	var tip: Array = rings[n]
	var tz: float = tip[0].z
	mb.cyl(Vector3(0, 1.66, tz - 0.25), Vector3(0, 1.66, tz + 0.1), 0.5, 0xfbf6e6, 0.15, 0.0, 20, 0.3, 0.3)

static func _zero(mb: MB, e: Vector3) -> void:
	var fl := e.y - 1.25
	var ro := 3.88
	var W := 1.5
	var zb := e.z - 1.3              # back wall
	var sd := signf(e.x)            # the driver's side (left, +x)
	var green := 0x7d9188           # JNR cab grey-green
	var desk := 0x5e6e67
	var blk := 0x1a1c1f
	var chrome := 0x9aa0a6
	# the raked windscreen, as on the outside (two panes, a centre pillar)
	var tA := 0.06
	var tB := 0.27
	var zA := ZR_END + tA * ZR_NOSE
	var zB := ZR_END + tB * ZR_NOSE
	var yA := _zr_top(tA) - 0.06
	var yB := _zr_top(tB) - 0.06
	var rk := Basis(Vector3(1, 0, 0), atan2(yA - yB, zB - zA))
	var L := Vector2(zB - zA, yA - yB).length()
	var gc := Vector3(0, (yA + yB) / 2, (zA + zB) / 2)
	var zc := (zb + zB) / 2
	# floor and ceiling, a ceiling lamp
	mb.box(Vector3(0, fl - 0.04, zc), Vector3(2 * W, 0.08, zB - zb + 0.2), 0x3a3d3a, 0.9)
	mb.box(Vector3(0, ro + 0.04, (zb + zA) / 2), Vector3(2 * W, 0.08, zA - zb + 0.05), 0xc9ccc4, 0.8)
	mb.box(Vector3(0, ro - 0.005, (zb + zA) / 2), Vector3(0.5, 0.02, 0.22), 0xfff6e0, 0.3, 0, 1.1)
	# side walls with a small side window each, following the rake forward
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zA, fl, ro, [[e.z - 0.55, e.z + 0.25, 3.2, 3.72]], green, 0.6, 6, 0.06, blk)
		var nk := 6
		for k in nk:
			var za := zA + (zB - zA) * k / float(nk)
			var zz := zA + (zB - zA) * (k + 1) / float(nk)
			var yt := lerpf(yA, yB, (k + 0.5) / nk)
			mb.box(Vector3(sx * W, (fl + yt) / 2, (za + zz) / 2), Vector3(0.06, yt - fl, zz - za + 0.005), green, 0.6, 6)
	# the windscreen frame: a centre pillar, the outer frames, the header; air wipers on each pane
	mb.box(gc, Vector3(0.12, 0.07, L), blk, 0.4, 0, 0, 0.3, rk)
	for sx in [-1, 1]:
		mb.box(gc + Vector3(sx * 1.3, 0, 0), Vector3(0.4, 0.07, L), green, 0.6, 6, 0, 0, rk)
		var pc := gc + Vector3(sx * 0.62, 0, 0)
		var down := rk * Vector3(0, 0, 1)
		_wiper(pc - down * (L / 2 - 0.05) + rk * Vector3(0, 0.05, 0), Vector3(1, 0, 0), down, L * 0.8, -sx * 1.0, sx * 1.0)
		_pane(pc + rk * Vector3(0, 0.035, 0), 1.0, L - 0.08)
	mb.box(Vector3(0, (ro + yA) / 2 + 0.03, zA - 0.06), Vector3(2 * W, ro - yA + 0.1, 0.06), 0xc9ccc4, 0.8)
	# the desk: low and long under the glass; a slanted black instrument board in front of the driver
	var dz0 := e.z + 0.3
	mb.box(Vector3(0, fl + 0.38, (dz0 + zB) / 2 + 0.1), Vector3(2 * W, 0.76, zB - dz0 + 0.2), desk, 0.6, 6)
	mb.box(Vector3(0, fl + 0.775, (dz0 + zB) / 2 + 0.1), Vector3(2 * W, 0.03, zB - dz0 + 0.2), 0x4a5852, 0.5)
	var pa := 0.75                           # the board leans back from upright
	var pb := Basis(Vector3(1, 0, 0), pa)
	var pc := Vector3(e.x - sd * 0.05, fl + 0.98, e.z + 0.95)
	mb.box(pc, Vector3(1.2, 0.42, 0.05), blk, 0.4, 0, 0, 0.2, pb)
	mb.box(pc + Vector3(0, -0.24, -0.05), Vector3(1.2, 0.08, 0.3), desk, 0.55, 6)
	var gn := Vector3(0, sin(pa), -cos(pa))
	var face := pc + gn * 0.03
	var up := Vector3(0, cos(pa), sin(pa))
	# the speedometer with the ATC cab-signal lamps round it: the permitted speed lights up (210 now)
	mb.gauge(face, gn, 0.12, A_ATC, -0.6, chrome)
	var spd := [0, 30, 70, 110, 160, 210]
	for k in spd.size():
		var a := PI * 0.95 - k * PI * 0.9 / (spd.size() - 1)
		var p := face + Vector3(cos(a) * 0.17, 0, 0) + up * (sin(a) * 0.17)
		var lit: bool = spd[k] == 210
		mb.cyl(p, p + gn * 0.012, 0.016, 0x2aff6a if lit else (0xff3a2a if k == 0 else 0x24382c), 0.3, 0.0, 8, 1.4 if lit else 0.0)
	mb.gauge(face + Vector3(sd * 0.36, 0, 0) + up * 0.06, gn, 0.07, A_AIR, -0.4, chrome)    # brake pipe / brake cylinder
	mb.gauge(face + Vector3(sd * 0.36, 0, 0) - up * 0.11, gn, 0.055, A_PRESS, 0.4, chrome)  # main reservoir
	mb.gauge(face - Vector3(sd * 0.34, 0, 0) + up * 0.06, gn, 0.07, A_PRESS, 0.9, chrome)   # line voltmeter
	mb.gauge(face - Vector3(sd * 0.34, 0, 0) - up * 0.11, gn, 0.055, A_PRESS, -0.2, chrome) # traction ammeter
	for k in 6:   # indicator lamps along the bottom of the board
		var p := face + Vector3(-0.25 + k * 0.1, 0, 0) - up * 0.17
		mb.cyl(p, p + gn * 0.01, 0.014, [0xd8301a, 0xe8c02a, 0x2aa83a, 0xffffff, 0xd8301a, 0x2a6aa8][k], 0.3, 0.0, 8, 0.6)
	# the master controller at the left hand: a drum with the notching handle across the top, the reverser key
	var mc := Vector3(e.x + sd * 0.4, fl + 0.82, e.z + 0.5)
	mb.cyl(mc - Vector3(0, 0.06, 0), mc, 0.11, blk, 0.4, 0.4, 16)
	mb.lever(mc + Vector3(0, 0.01, 0), Vector3(-sd * 0.5, 0.05, 0.85), 0.2, chrome, blk, 0.013)
	mb.lever(mc + Vector3(sd * 0.06, 0.0, -0.08), Vector3(0, 0.5, 1), 0.06, chrome, 0x8a1a12, 0.01)   # reverser key
	# the brake valve at the right hand: the handle swings round over its quadrant
	var bv := Vector3(e.x - sd * 0.42, fl + 0.82, e.z + 0.5)
	mb.cyl(bv - Vector3(0, 0.06, 0), bv, 0.1, 0x3a3e40, 0.45, 0.6, 14)
	mb.lever(bv + Vector3(0, 0.01, 0), Vector3(sd * 0.45, 0.05, 0.85), 0.22, chrome, blk, 0.013)
	# the horn pedal, the driver's seat, the assistant's fold-down seat
	mb.box(Vector3(e.x, fl + 0.05, e.z + 0.75), Vector3(0.14, 0.05, 0.22), blk, 0.5, 0, 0, 0.3, Basis(Vector3(1, 0, 0), 0.3))
	var sp := Vector3(e.x, fl, e.z - 0.45)
	mb.cyl(sp, sp + Vector3(0, 0.48, 0), 0.04, 0x2a2a2a, 0.5, 0.6, 8)
	mb.box(sp + Vector3(0, 0.53, 0), Vector3(0.5, 0.1, 0.48), 0x3c4a58, 0.85)
	mb.box(sp + Vector3(0, 0.95, -0.24), Vector3(0.48, 0.66, 0.1), 0x3c4a58, 0.85, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.12))
	var fs := Vector3(-e.x, fl, e.z - 0.2)
	mb.box(fs + Vector3(0, 0.5, 0), Vector3(0.42, 0.08, 0.38), 0x3c4a58, 0.85)
	mb.box(fs + Vector3(0, 0.25, -0.15), Vector3(0.05, 0.5, 0.05), 0x2a2a2a, 0.5, 0, 0, 0.5)
	# back wall: the door into the passenger saloon with a small window, the train radio, a fire extinguisher
	wall(mb, "z", zb, -W, W, fl, ro, [[-0.4, 0.4, fl, fl + 1.95]], green, 0.6, 6)
	mb.box(Vector3(0, fl + 0.975, zb + 0.03), Vector3(0.8, 1.95, 0.04), 0x6e8078, 0.6, 6)
	mb.box(Vector3(0, fl + 1.5, zb + 0.06), Vector3(0.36, 0.4, 0.02), 0x15191c, 0.05, 0, 0.05)
	mb.box(Vector3(sd * 1.1, fl + 1.45, zb + 0.1), Vector3(0.4, 0.3, 0.16), 0x2a2c2e, 0.5)
	mb.box(Vector3(sd * 1.1, fl + 1.45, zb + 0.19), Vector3(0.18, 0.08, 0.01), 0x2a8a3a, 0.2, 0, 0.6)
	mb.cyl(Vector3(-sd * 1.2, fl + 0.02, zb + 0.25), Vector3(-sd * 1.2, fl + 0.55, zb + 0.25), 0.07, 0xb01a12, 0.35, 0.1, 12)

## EMC EA (B&O 51), from a photo of 51's cab: the elevated cab of the first streamlined diesel, painted light grey
## all over. The two windshield panes in black rubber with big rounded corners, a padded strip along the top of the
## dash, a wiper hanging from the top of each pane. At the engineer's left the control stand, a big rounded cabinet,
## its chrome throttle reaching out toward him and the reverser lower down, the Aerotron radio and the cab-signal
## test set on top, the tall brake-pipe gauge on its post and the horn cord hanging beside it, the lamp panel up by
## the centre post; on the dash in front of him two blue-faced gauges and the speed indicator's arc; at his right
## front the blue-grey brake stand (automatic brake handle on top, independent below), a black padded arm rest along
## the side window, the fireman's seat across the cab and the door back into the engine room.
const EA_BL := 0x22367e
const EA_GY := 0xc4d0c2
## the outside's roof line (engines.js EA.top) and plan width (EA.w), by z
static func _ea_top(z: float) -> float:
	if z <= 6.0:
		return 4.22
	if z <= 6.2:
		var s := (z - 6.0) / 0.2
		return 4.22 - 0.1 * s * s
	if z <= 6.95:
		return 4.12 - 0.5 * (z - 6.2) / 0.75
	if z <= 8.6:
		return 3.62 - 0.14 * (z - 6.95) / 1.65
	if z <= 9.08:
		var s := (z - 8.6) / 0.48
		return 3.48 - 0.16 * s * s
	var d := minf(0.67, 9.75 - z)
	var a := 0.0
	var b := 1.0
	for k in 30:
		var m := (a + b) / 2
		if 0.42 * m + 0.25 * m * m * m * m < d:
			a = m
		else:
			b = m
	return 1.58 + 1.74 * (a + b) / 2
static func _ea_w(z: float) -> float:
	if z <= 8.55:
		return 3.18
	return 3.18 - 2.0 * (1.2 - sqrt(maxf(0.0, 1.44 - (z - 8.55) * (z - 8.55))))

## the nose as seen through the windshield (the outside body is hidden in the cab view): the pale grey cap over its
## top, the blue falling away at the sides and the front, the headlight at the front edge
static func _ea_nose(mb: MB) -> void:
	var n := 26
	for k in n:
		var z0 := 6.9 + (9.4 - 6.9) * k / n
		var z1 := 6.9 + (9.4 - 6.9) * (k + 1) / n
		var zm := (z0 + z1) / 2
		var y0 := _ea_top(z0)
		var y1 := _ea_top(z1)
		var w := _ea_w(zm)
		var rot := Basis(Vector3(1, 0, 0), atan2(y0 - y1, z1 - z0))
		var c := Vector3(0, (y0 + y1) / 2 - 0.05, zm)
		var L := Vector2(z1 - z0, y1 - y0).length() + 0.01
		var cw := w - 0.55 if zm < 8.9 else maxf(0.2, (w - 0.55) * (1.0 - (zm - 8.9) / 0.5))
		mb.box(c, Vector3(cw, 0.1, L), EA_GY, 0.36, 0, 0, 0.1, rot)
		for sx in [-1, 1]:   # the rounded shoulders: grey, then blue down the sides
			mb.box(c + Vector3(sx * (cw / 2 + 0.12), -0.06, 0), Vector3(0.3, 0.1, L), EA_GY, 0.36, 0, 0, 0.1, rot * Basis(Vector3(0, 0, 1), -sx * 0.5))
			mb.box(Vector3(sx * (w / 2 - 0.05), (y0 + y1) / 2 - 0.55, zm), Vector3(0.1, 0.8, L), EA_BL, 0.32, 0, 0, 0.12)
		if zm > 8.9:
			mb.box(c + Vector3(0, -0.25, 0.05), Vector3(w - 0.4, 0.4, L), EA_BL, 0.32, 0, 0, 0.12, rot)
	var zL := 9.13
	mb.cyl(Vector3(0, 3.2, zL - 0.16), Vector3(0, 3.2, zL + 0.16), 0.2, EA_GY, 0.36, 0.1, 20)
	mb.cyl(Vector3(0, 3.2, zL + 0.15), Vector3(0, 3.2, zL + 0.19), 0.23, 0xc5cbd1, 0.2, 0.9, 20)
	mb.box(Vector3(0, _ea_top(8.46) + 0.012, 8.46), Vector3(0.44, 0.012, 0.3), 0x16191c, 0.5, 0, 0, 0, Basis(Vector3(1, 0, 0), 0.09))

static func _ea(mb: MB, e: Vector3) -> void:
	var fl := e.y - 1.2            # cab floor
	var ro := 4.1                  # ceiling
	var zb := 3.2                  # bulkhead
	var W := 1.47
	var sd := signf(e.x)           # the engineer's side (negative x: the right)
	var gy := 0x8d928d             # the light grey paint
	var gy2 := 0x7e837e
	var blk := 0x18191a
	var chrome := 0xb9bec2
	var zA := 6.24                 # the windshield: top and bottom edges, as on the outside
	var zB := 6.92
	var yA := _ea_top(zA) - 0.06
	var yB := _ea_top(zB) - 0.06
	var rk := Basis(Vector3(1, 0, 0), atan2(yA - yB, zB - zA))
	var L := Vector2(zB - zA, yA - yB).length()
	var gc := Vector3(0, (yA + yB) / 2, (zA + zB) / 2)
	var down := rk * Vector3(0, 0, 1)            # down the glass, toward its bottom edge
	var gn := rk * Vector3(0, 1, 0)              # out of the glass (up and back into the cab)
	# floor, ceiling with a light and a conduit along it
	mb.box(Vector3(0, fl - 0.04, (zb + zB) / 2), Vector3(2 * W, 0.08, zB - zb + 0.1), 0x3a3c3b, 0.95)
	mb.box(Vector3(0, ro + 0.04, (zb + zA) / 2), Vector3(2 * W, 0.08, zA - zb + 0.06), gy, 0.75, 6)
	mb.cyl(Vector3(0, ro, 4.4), Vector3(0, ro - 0.05, 4.4), 0.12, 0xfff2d8, 0.3, 0.0, 14, 1.2)
	mb.cyl(Vector3(0.9, ro - 0.04, zb), Vector3(0.9, ro - 0.04, zA), 0.02, gy2, 0.5, 0.3, 6)
	mb.cyl(Vector3(-0.9, ro - 0.04, zb), Vector3(-0.9, ro - 0.04, zA), 0.02, gy2, 0.5, 0.3, 6)
	# the side walls: the front window (black rubber, rounded corners), the door with its window, the D window
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zB, fl, ro, [[5.29, 6.01, 3.22, 3.76], [4.36, 4.88, 3.26, 3.72], [3.33, 4.11, 3.22, 3.76]], gy, 0.7, 6, 0.06, blk)
		mb.box(Vector3(sx * (W - 0.035), (fl + 3.8) / 2, 4.62), Vector3(0.02, 3.8 - fl, 0.68), gy2, 0.6, 6)   # the door leaf
		mb.cyl(Vector3(sx * (W - 0.05), 3.0, 4.35), Vector3(sx * (W - 0.13), 3.0, 4.35), 0.022, chrome, 0.25, 0.9)
		mb.box(Vector3(sx * (W - 0.03), 3.76, 4.62), Vector3(0.03, 0.03, 0.7), blk, 0.6)
		# the wall below the windshield, following the rake, up to the glass
		for k in 6:
			var za := zA + (zB - zA) * k / 6.0
			var zz := zA + (zB - zA) * (k + 1) / 6.0
			var yt := _ea_top((za + zz) / 2) - 0.1
			mb.box(Vector3(sx * W, (fl + yt) / 2, (za + zz) / 2), Vector3(0.06, yt - fl, zz - za + 0.005), gy, 0.7, 6)
		# the window's sill and a black padded arm rest along it
		mb.box(Vector3(sx * (W - 0.1), 3.17, 5.6), Vector3(0.16, 0.08, 1.1), blk, 0.75)
		mb.box(Vector3(sx * (W - 0.05), 3.0, 5.6), Vector3(0.08, 0.26, 1.0), gy2, 0.6, 6)
	# the windshield: two panes in black rubber, a grey centre post, the visor over them; wipers hanging from the top
	mb.box(gc + gn * 0.02, Vector3(0.12, 0.08, L + 0.06), gy, 0.6, 6, 0, 0, rk)
	for sx in [-1, 1]:
		var pc := gc + Vector3(sx * 0.63, 0, 0)
		for edge in [[-1, 0], [1, 0]]:   # the side frames
			mb.box(pc + Vector3(sx * edge[0] * 0.58, 0, 0) + gn * 0.015, Vector3(0.06, 0.05, L), blk, 0.6, 0, 0, 0, rk)
		mb.box(pc - down * (L / 2) + gn * 0.015, Vector3(1.2, 0.05, 0.06), blk, 0.6, 0, 0, 0, rk)
		mb.box(pc + down * (L / 2) + gn * 0.015, Vector3(1.2, 0.05, 0.06), blk, 0.6, 0, 0, 0, rk)
		for cz in [-1, 1]:   # big rounded corners: a fillet of rubber across each one
			for cxs in [-1, 1]:
				mb.box(pc + Vector3(cxs * 0.53, 0, 0) + down * (cz * (L / 2 - 0.06)) + gn * 0.02, Vector3(0.12, 0.05, 0.05), blk, 0.6, 0, 0, 0, rk * Basis(Vector3(0, 1, 0), cxs * cz * 0.78))
		mb.box(pc + Vector3(sx * 0.62, 0, 0), Vector3(0.12, 0.08, L), gy, 0.7, 6, 0, 0, rk)   # out to the wall
		_wiper(pc - down * (L / 2 - 0.05) + gn * 0.05, Vector3(1, 0, 0), down, L * 0.85, -0.9, 0.9)
		_pane(pc + gn * 0.035, 1.1, L - 0.06)
	mb.box(Vector3(0, yA + 0.06, zA - 0.03), Vector3(2 * W, 0.12, 0.12), gy, 0.7, 6)
	mb.box(Vector3(0, (ro + yA) / 2 + 0.05, zA - 0.08), Vector3(2 * W, ro - yA + 0.1, 0.06), gy, 0.7, 6)
	# the dash: a grey wall under the glass, the padded strip along its top edge
	mb.box(Vector3(0, (fl + yB) / 2, zB + 0.02), Vector3(2 * W, yB - fl, 0.06), gy, 0.7, 6)
	var pd := Vector3(0, yB - 0.03, zB - 0.06)
	mb.box(pd, Vector3(2 * W - 0.1, 0.06, 0.12), 0xc9c8c0, 0.85)
	for k in 30:
		mb.cyl(pd + Vector3(-1.35 + k * 0.093, 0.03, -0.02), pd + Vector3(-1.35 + k * 0.093, 0.034, -0.02), 0.014, 0x9a9990, 0.8, 0.0, 6)
	# the instrument panel in front of the engineer: two blue-faced gauges stacked, the speed indicator's arc on a
	# raised panel beside them, small switches, lamps and plates
	var ip := Vector3(e.x - sd * 0.12, yB - 0.42, zB - 0.06)
	var dn := Vector3(0, 0.12, -1).normalized()
	mb.box(ip, Vector3(0.62, 0.6, 0.05), gy, 0.6, 6, 0, 0, Basis(Vector3(1, 0, 0), -0.12))
	mb.box(ip + Vector3(-sd * 0.12, 0.05, -0.04), Vector3(0.26, 0.38, 0.05), gy2, 0.6, 6, 0, 0, Basis(Vector3(1, 0, 0), -0.12))
	mb.gauge(ip + Vector3(sd * 0.17, 0.14, -0.05), dn, 0.065, A_AIR, 0.3, 0x2a2c2e)
	mb.gauge(ip + Vector3(sd * 0.17, -0.1, -0.05), dn, 0.065, A_AIR, -0.4, 0x2a2c2e)
	mb.disc(ip + Vector3(-sd * 0.12, 0.13, -0.075), Vector3(0.09, 0, 0), Vector3(0, 0.09, 0.011), A_SPEED, 0.1)
	for k in 3:
		mb.cyl(ip + Vector3(-sd * (0.04 + k * 0.08), -0.08, -0.07), ip + Vector3(-sd * (0.04 + k * 0.08), -0.08, -0.1), 0.014, [0xe8e8e2, 0x1a1a1a, 0x1a1a1a][k], 0.4, 0.0, 8)
	mb.box(ip + Vector3(-sd * 0.12, 0.29, -0.075), Vector3(0.14, 0.03, 0.005), 0xe2e0d8, 0.7)
	mb.box(ip + Vector3(sd * 0.17, -0.22, -0.06), Vector3(0.05, 0.08, 0.01), 0x2a2c2e, 0.5)
	# the control stand at his left: a big rounded grey cabinet, the throttle reaching out toward him, the reverser
	var cx := e.x - sd * 0.48
	var cs := Vector3(cx, (fl + 3.4) / 2, 6.4)
	mb.box(cs, Vector3(0.42, 3.4 - fl, 0.7), gy, 0.6, 6)
	mb.cyl(Vector3(cx + sd * 0.02, fl, 6.05), Vector3(cx + sd * 0.02, 3.4, 6.05), 0.2, gy, 0.6, 0.15, 16)   # its rounded back toward the seat
	mb.box(Vector3(cx, 3.41, 6.15), Vector3(0.46, 0.03, 0.86), gy2, 0.6, 6)
	mb.box(Vector3(cx + sd * 0.21, 3.2, 6.15), Vector3(0.02, 0.06, 0.5), blk, 0.6)   # the throttle slot
	mb.lever(Vector3(cx + sd * 0.2, 3.2, 6.22), Vector3(sd * 1.0, 0.05, -0.15), 0.32, chrome, chrome, 0.016)
	mb.ball(Vector3(cx + sd * 0.53, 3.22, 6.17), 0.028, chrome, 0.25, 0.9)
	mb.lever(Vector3(cx + sd * 0.2, 2.9, 5.95), Vector3(sd * 0.8, -0.2, -0.6), 0.3, chrome, chrome, 0.016)   # reverser
	mb.box(Vector3(cx + sd * 0.215, 2.9, 5.98), Vector3(0.02, 0.12, 0.14), 0x6a6e70, 0.5, 0, 0, 0.6)
	for k in 3:   # toggles on its face
		mb.cyl(Vector3(cx + sd * 0.215, 3.05 - k * 0.05, 6.45), Vector3(cx + sd * 0.25, 3.05 - k * 0.05, 6.45), 0.008, chrome, 0.25, 0.9, 6)
	# on top: the Aerotron radio, the cab-signal test set, the brake-pipe gauge on its post, the lamp panel, horn cord
	mb.box(Vector3(cx + sd * 0.05, 3.49, 6.25), Vector3(0.44, 0.13, 0.22), 0x141516, 0.45)
	for k in 8:
		mb.box(Vector3(cx + sd * (0.05 - 0.14 + k * 0.02), 3.49, 6.135), Vector3(0.008, 0.09, 0.004), 0x3a3c3e, 0.6)
	mb.quad(Vector3(cx + sd * 0.15, 3.5, 6.138), Vector3(-sd * 0.06, 0, 0), Vector3(0, 0.025, 0), A_LCD, 0.4)
	mb.box(Vector3(cx - sd * 0.18, 3.58, 6.5), Vector3(0.18, 0.3, 0.26), 0x9fa49f, 0.55, 6)
	mb.box(Vector3(cx - sd * 0.18, 3.6, 6.369), Vector3(0.14, 0.12, 0.004), 0xd8d8d0, 0.7)
	for k in 2:
		mb.cyl(Vector3(cx - sd * (0.14 + k * 0.08), 3.5, 6.37), Vector3(cx - sd * (0.14 + k * 0.08), 3.5, 6.35), 0.012, [0x1a1a1a, 0xc8201a][k], 0.4, 0.0, 8)
	var gp := Vector3(cx - sd * 0.1, 3.86, 6.62)
	mb.cyl(Vector3(gp.x, 3.42, gp.z + 0.05), Vector3(gp.x, gp.y - 0.08, gp.z + 0.05), 0.018, gy2, 0.5, 0.4, 6)
	mb.box(gp + Vector3(0, 0, 0.04), Vector3(0.26, 0.3, 0.06), 0x9fa49f, 0.55, 6)
	mb.gauge(gp, Vector3(0, 0.0, -1), 0.085, A_PRESS, 0.4, 0x2a2c2e)
	var lp := Vector3(sd * -0.12, 3.95, 6.38)
	mb.box(lp, Vector3(0.16, 0.42, 0.1), 0x9fa49f, 0.55, 6)
	for r in 5:
		for c2 in 2:
			mb.cyl(lp + Vector3((c2 - 0.5) * 0.065, 0.16 - r * 0.08, -0.05), lp + Vector3((c2 - 0.5) * 0.065, 0.16 - r * 0.08, -0.07), 0.022, 0x2a2c2e, 0.5, 0.0, 10)
	var cp := Vector3(cx - sd * 0.05, ro, 6.3)
	mb.cyl(cp, cp - Vector3(0, 0.45, 0), 0.004, 0x8a7a5a, 0.9, 0.0, 5)
	mb.cyl(cp - Vector3(0, 0.45, 0), cp - Vector3(0, 0.6, 0), 0.018, blk, 0.4, 0.0, 8)
	# the brake stand at his right front: a blue-grey drum, the automatic brake handle on top, the independent below
	var bs := Vector3(e.x + sd * 0.46, fl, 6.62)
	mb.cyl(bs, bs + Vector3(0, 0.45, 0), 0.06, 0x3a3e42, 0.5, 0.5, 10)
	mb.cyl(bs + Vector3(0, 0.45, 0), bs + Vector3(0, 0.7, 0), 0.1, 0x5f7c8e, 0.5, 0.3, 16)
	mb.cyl(bs + Vector3(0, 0.7, 0), bs + Vector3(0, 0.75, 0), 0.065, 0x4b5a64, 0.5, 0.4, 14)
	mb.lever(bs + Vector3(0, 0.76, 0), Vector3(-sd * 1.0, 0.1, -0.3), 0.24, 0x6b3a22, 0x6b3a22, 0.013)
	mb.cyl(bs + Vector3(0, 0.76, 0), bs + Vector3(0, 0.81, 0), 0.035, 0x6b3a22, 0.6, 0.5, 10)
	mb.box(bs + Vector3(-sd * 0.12, 0.58, 0), Vector3(0.11, 0.09, 0.09), 0x5f7c8e, 0.5, 0, 0, 0.3)
	mb.lever(bs + Vector3(-sd * 0.15, 0.58, 0), Vector3(-sd * 1.0, 0.0, -0.3), 0.18, chrome, chrome, 0.011)
	mb.cyl(bs + Vector3(-sd * 0.1, 0.5, 0.05), bs + Vector3(-sd * 0.28, 0.5, 0.05), 0.022, 0x8a8e90, 0.4, 0.6, 8)
	mb.cyl(bs + Vector3(-sd * 0.28, 0.5, 0.05), bs + Vector3(-sd * 0.28, 0.1, 0.05), 0.022, 0x8a8e90, 0.4, 0.6, 8)
	mb.box(bs + Vector3(-sd * 0.28, 0.32, 0.05), Vector3(0.07, 0.1, 0.07), 0xc8201a, 0.4)
	# the fireman's side: a shelf under his window, his own gauge
	mb.box(Vector3(-sd * 0.95, 3.05, 6.4), Vector3(0.9, 0.06, 0.6), gy2, 0.6, 6)
	mb.gauge(Vector3(-sd * 0.9, yB - 0.3, zB - 0.06), Vector3(0, 0.1, -1).normalized(), 0.07, A_AIR, 0.2, 0x2a2c2e)
	# seats: grey vinyl on pedestals
	for sx in [-1, 1]:
		var sp := Vector3(sx * absf(e.x), fl, e.z - 0.45)
		mb.cyl(sp, sp + Vector3(0, 0.5, 0), 0.045, 0x2a2a2a, 0.5, 0.6, 8)
		mb.box(sp + Vector3(0, 0.55, 0), Vector3(0.5, 0.1, 0.48), 0x5a5e62, 0.8)
		mb.box(sp + Vector3(0, 0.95, -0.24), Vector3(0.48, 0.62, 0.1), 0x5a5e62, 0.8, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.12))
	# back wall: the door into the engine room with its round window, a fire extinguisher
	wall(mb, "z", zb, -W, W, fl, ro, [[-0.4, 0.4, fl, fl + 1.95]], gy, 0.7, 6)
	mb.box(Vector3(0, fl + 0.975, zb + 0.03), Vector3(0.8, 1.95, 0.04), gy2, 0.6, 6)
	mb.cyl(Vector3(0, fl + 1.5, zb + 0.05), Vector3(0, fl + 1.5, zb + 0.07), 0.15, chrome, 0.25, 0.9, 16)
	mb.cyl(Vector3(0, fl + 1.5, zb + 0.06), Vector3(0, fl + 1.5, zb + 0.08), 0.12, 0x15191c, 0.05, 0.05, 16)
	mb.cyl(Vector3(0.3, fl + 1.0, zb + 0.06), Vector3(0.3, fl + 1.0, zb + 0.13), 0.025, chrome, 0.25, 0.9)
	mb.cyl(Vector3(-sd * 1.2, fl + 0.02, zb + 0.25), Vector3(-sd * 1.2, fl + 0.55, zb + 0.25), 0.07, 0xb01a12, 0.35, 0.1, 12)

const DD_YL := 0xf6c12e
# ---------- the GP9's cab faces, in the right half of the atlas ----------
const A_GPG1 := Rect2(0.5, 0, 0.125, 0.125)          # GP9: the load meter, white with a red zone
const A_GPG2 := Rect2(0.625, 0, 0.125, 0.125)        # GP9: an air gauge, cream
const A_GPG3 := Rect2(0.75, 0, 0.125, 0.125)         # GP9: an air gauge, black
const A_GPG4 := Rect2(0.875, 0, 0.125, 0.125)        # GP9: white with a red arc
const A_GPREC := Rect2(0.5, 0.125, 0.125, 0.125)     # GP9: the speed recorder's face
const A_GPSTAND := Rect2(0.625, 0.125, 0.25, 0.375)  # GP9: the control stand's face
const A_GPRADIO := Rect2(0.875, 0.125, 0.125, 0.15625)   # GP9: the Motorola radio's front
const A_GPSTEN := Rect2(0.5, 0.25, 0.125, 0.0625)    # GP9: "128" stencilled on the nose door
const A_GPLABEL := Rect2(0.5, 0.3125, 0.125, 0.046875)   # GP9: a white label

## five-by-seven letters for the stencils
const GP_FONT := {
	"W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
	"F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
	"G": ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
	"B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
	"L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
	"V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
	"Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
	"6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
	"8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
	"9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
	".": ["00000", "00000", "00000", "00000", "00000", "00000", "00100"],
	"-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],"7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"], "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
	"5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"], "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
	"1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"], "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"], "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"], "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"], "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"], "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"], "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"], "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"], "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"], "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"], "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"], "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"], "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"], "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"], "X": ["10001", "01010", "00100", "00100", "00100", "01010", "10001"], "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"], ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"], "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"], 
	"R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"], "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"], "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"], "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"], " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"]}
static func _gp_text(im: Image, at: Vector2i, txt: String, px: int, col: Color) -> void:
	var x := at.x
	for ch in txt:
		var g: Array = GP_FONT.get(ch, GP_FONT[" "])
		for r in 7:
			for c in 5:
				if g[r][c] == "1":
					im.fill_rect(Rect2i(x + c * px, at.y + r * px, px - 1 if px > 3 else px, px), col)
		x += 6 * px

## worn paint: a speckle of lighter and darker flecks over a rectangle
static func _gp_wear(im: Image, r: Rect2i, seed: int, k: float) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed
	for i in r.size.x * r.size.y / 40:
		var p := Vector2i(r.position.x + rng.randi_range(0, r.size.x - 3), r.position.y + rng.randi_range(0, r.size.y - 3))
		var c := im.get_pixel(p.x, p.y)
		var d := rng.randf_range(-k, k)
		var sz := rng.randi_range(1, 3)
		im.fill_rect(Rect2i(p, Vector2i(sz, sz)), Color(clampf(c.r + d, 0, 1), clampf(c.g + d, 0, 1), clampf(c.b + d, 0, 1)))

static func _gp_paint(im: Image) -> void:
	var X := 512
	_dial(im, Rect2i(X, 0, 128, 128), Color(0.94, 0.93, 0.88), Color(0.06, 0.06, 0.06), Color(0.8, 0.08, 0.06), 0.8)
	_dial(im, Rect2i(X + 128, 0, 128, 128), Color(0.9, 0.85, 0.72), Color(0.1, 0.08, 0.06), Color(0.75, 0.1, 0.08), 0.88)
	_dial(im, Rect2i(X + 256, 0, 128, 128), Color(0.07, 0.07, 0.08), Color(0.9, 0.9, 0.86), Color(0.92, 0.35, 0.1), 0.82)
	_dial(im, Rect2i(X + 384, 0, 128, 128), Color(0.95, 0.94, 0.9), Color(0.08, 0.08, 0.08), Color(0.82, 0.08, 0.06), 0.35, true)
	_dial(im, Rect2i(X, 128, 128, 128), Color(0.95, 0.95, 0.92), Color(0.05, 0.05, 0.05), Color(0.8, 0.1, 0.08), 0.92)
	# the control stand's face (256 by 384): slate blue-grey, worn; the push buttons, a knob and the bank of rocker
	# switches along the top; the dynamic brake's box, the maker's plate and the signal light switch; the throttle's
	# long slot and the reverser's; small plates down the right
	var S := Vector2i(X + 128, 128)
	var base := Color(0.1, 0.13, 0.16)
	im.fill_rect(Rect2i(S, Vector2i(256, 384)), base)
	_gp_wear(im, Rect2i(S, Vector2i(256, 384)), 41, 0.07)
	for e in [Rect2i(S.x, S.y, 256, 5), Rect2i(S.x, S.y, 5, 384), Rect2i(S.x + 251, S.y, 5, 384), Rect2i(S.x, S.y + 379, 256, 5)]:
		im.fill_rect(e, Color(0.1, 0.12, 0.14))
	im.fill_rect(Rect2i(S.x + 78, S.y + 8, 166, 40), Color(0.12, 0.13, 0.14))
	for k in 8:
		var bx := S.x + 86 + k * 19
		im.fill_rect(Rect2i(bx, S.y + 14, 13, 28), Color(0.03, 0.03, 0.03))
		im.fill_rect(Rect2i(bx + 2, S.y + 16, 9, 6), Color(0.3, 0.3, 0.3))
		im.fill_rect(Rect2i(bx + 2, S.y + 44, 9, 3), Color(0.8, 0.8, 0.75))
	for p in [Vector2i(18, 16), Vector2i(40, 16), Vector2i(18, 38), Vector2i(40, 38)]:
		_dot(im, S + p, 8, Color(0.04, 0.04, 0.04))
		_dot(im, S + p, 5, Color(0.9, 0.9, 0.86))
	_dot(im, S + Vector2i(64, 27), 9, Color(0.05, 0.05, 0.05))
	im.fill_rect(Rect2i(S.x + 12, S.y + 62, 76, 66), Color(0.1, 0.11, 0.12))   # the dynamic brake's box
	im.fill_rect(Rect2i(S.x + 18, S.y + 68, 64, 54), Color(0.36, 0.22, 0.17))
	im.fill_rect(Rect2i(S.x + 46, S.y + 76, 8, 38), Color(0.04, 0.04, 0.04))
	_gp_text(im, S + Vector2i(24, 72), "C", 2, Color(0.85, 0.8, 0.7))
	im.fill_rect(Rect2i(S.x + 98, S.y + 72, 82, 26), Color(0.42, 0.43, 0.42))   # the maker's plate
	for i in 3:
		im.fill_rect(Rect2i(S.x + 103, S.y + 77 + i * 7, 72 - i * 14, 3), Color(0.15, 0.15, 0.15))
	_dot(im, S + Vector2i(218, 90), 28, Color(0.4, 0.41, 0.4))   # the signal light switch's dial plate
	for k in 5:
		var a := -2.4 + k * 0.6
		im.fill_rect(Rect2i(S.x + 218 + int(cos(a) * 22) - 1, S.y + 90 + int(sin(a) * 22) - 1, 3, 3), Color(0.1, 0.1, 0.1))
	im.fill_rect(Rect2i(S.x + 112, S.y + 130, 56, 46), Color(0.11, 0.12, 0.13))   # the small box under the plate
	im.fill_rect(Rect2i(S.x + 122, S.y + 146, 36, 10), Color(0.02, 0.02, 0.02))
	for r in [Rect2i(S.x + 22, S.y + 196, 158, 54), Rect2i(S.x + 78, S.y + 286, 108, 46)]:   # throttle, reverser
		im.fill_rect(r, Color(0.26, 0.27, 0.27))
		im.fill_rect(Rect2i(r.position.x + 6, r.position.y + 6, r.size.x - 12, r.size.y - 12), Color(0.17, 0.18, 0.18))
		im.fill_rect(Rect2i(r.position.x + 10, r.position.y + r.size.y / 2 - 5, r.size.x - 20, 10), Color(0.02, 0.02, 0.02))
	for k in 9:
		im.fill_rect(Rect2i(S.x + 34 + k * 16, S.y + 204, 2, 8), Color(0.85, 0.85, 0.8))
	for r in [Rect2i(S.x + 196, S.y + 196, 46, 60), Rect2i(S.x + 196, S.y + 270, 46, 40)]:
		im.fill_rect(r, Color(0.36, 0.37, 0.36))
		im.fill_rect(Rect2i(r.position.x + 6, r.position.y + 6, 34, 4), Color(0.12, 0.12, 0.12))
	# the radio: off-white, the speaker grille, the black control strip with two knobs, the maker's label
	var R := Vector2i(X + 384, 128)
	im.fill_rect(Rect2i(R, Vector2i(128, 160)), Color(0.6, 0.59, 0.55))
	im.fill_rect(Rect2i(R.x + 10, R.y + 12, 70, 104), Color(0.58, 0.58, 0.56))
	for y in range(R.y + 16, R.y + 114, 5):
		for x in range(R.x + 13, R.x + 78, 5):
			im.fill_rect(Rect2i(x, y, 2, 2), Color(0.32, 0.32, 0.31))
	im.fill_rect(Rect2i(R.x + 88, R.y + 8, 32, 140), Color(0.07, 0.07, 0.08))
	for p in [Vector2i(104, 92), Vector2i(104, 116)]:
		_dot(im, R + p, 6, Color(0.88, 0.88, 0.85))
	for k in 3:
		im.fill_rect(Rect2i(R.x + 96, R.y + 20 + k * 14, 16, 6), Color(0.25, 0.25, 0.27))
	im.fill_rect(Rect2i(R.x + 10, R.y + 124, 70, 26), Color(0.95, 0.95, 0.92))
	im.fill_rect(Rect2i(R.x + 14, R.y + 128, 50, 6), Color(0.1, 0.1, 0.1))
	im.fill_rect(Rect2i(R.x + 14, R.y + 139, 62, 3), Color(0.3, 0.3, 0.3))
	_gp_wear(im, Rect2i(R, Vector2i(128, 160)), 13, 0.04)
	# "128" stencilled on the nose door; a white label
	im.fill_rect(Rect2i(X, 256, 128, 64), Color(0.33, 0.31, 0.27))
	_gp_text(im, Vector2i(X + 24, 271), "128", 5, Color(0.06, 0.06, 0.06))
	_gp_wear(im, Rect2i(X, 256, 128, 64), 17, 0.05)
	im.fill_rect(Rect2i(X, 320, 128, 48), Color(0.66, 0.65, 0.62))
	for i in 4:
		im.fill_rect(Rect2i(X + 10, 328 + i * 9, 108 - (i % 2) * 30, 4), Color(0.12, 0.12, 0.12))

## SRY 128's hoods seen from its cab, lit like the scenery: the low short hood under the front windows, blue, its top
## rounding down at the front, the headlight housing and the grab iron; the walkways and their black railings, the
## white grab rails at the corners; the black long hood behind the cab (GP9 in engines.js)
const GP_RD := 0x24305a   # lit as if indoors (below): darker than the outside
const GP_BK := 0x283566
static func _gp9_nose(mb: MB) -> void:
	var DY := 1.55
	var NT := 3.0
	var rail := 0x161718
	var wh := 0xe2e2da
	mb.box(Vector3(0, (DY + NT) / 2, 6.48), Vector3(1.9, NT - DY, 1.56), GP_RD, 0.75, 0, 0, 0.0)
	for k in 5:   # the rounded front edge
		var a := (k + 0.5) / 5.0 * PI / 2
		var y := NT - 0.27 + 0.27 * cos(a)
		var z := 7.26 + 0.44 * sin(a)
		mb.box(Vector3(0, (DY + y) / 2, z), Vector3(1.9, y - DY, 0.1), GP_RD, 0.75, 0, 0, 0.0)
	mb.box(Vector3(0, 2.5, 7.74), Vector3(0.34, 0.56, 0.1), 0x151617, 0.5, 0, 0, 0.3)
	for x in [-0.25, 0.25]:
		mb.cyl(Vector3(x, NT - 0.06, 7.38), Vector3(x, NT + 0.04, 7.38), 0.014, wh, 0.35, 0.2, 5)
	mb.cyl(Vector3(-0.25, NT + 0.04, 7.38), Vector3(0.25, NT + 0.04, 7.38), 0.014, wh, 0.35, 0.2, 5)
	mb.box(Vector3(-0.45, NT + 0.02, 6.4), Vector3(0.36, 0.05, 0.3), GP_RD, 0.75, 0, 0, 0.0)
	mb.cyl(Vector3(0.42, NT, 6.3), Vector3(0.42, NT + 0.14, 6.3), 0.09, 0x9a7a32, 0.3, 0.8, 12)
	mb.box(Vector3(0, (DY + 3.95) / 2, -2.2), Vector3(2.0, 3.95 - DY, 11.1), GP_BK, 0.45, 0, 0, 0.2)   # the long hood
	mb.box(Vector3(0, DY - 0.01, 0), Vector3(3.08, 0.04, 16.9), 0x2a2b2d, 0.9)   # the walkways
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 1.532, DY - 0.1, 0), Vector3(0.03, 0.15, 16.8), 0xe8e8e2, 0.38)
		var x: float = sx * 1.48
		for y in [2.56, 2.12]:
			mb.cyl(Vector3(x, y, 5.76), Vector3(x, y, 7.66), 0.02, rail, 0.45, 0.35, 6)
			mb.cyl(Vector3(x, y, 8.4), Vector3(sx * 0.55, y, 8.4), 0.02, rail, 0.45, 0.35, 6)
			mb.cyl(Vector3(x, y, -7.63), Vector3(x, y, 3.39), 0.02, rail, 0.45, 0.35, 6)
		for z in [6.6, 3.39, 1.71, 0.03]:
			mb.cyl(Vector3(x, DY, z), Vector3(x, 2.58, z), 0.022, rail, 0.45, 0.35, 6)
		mb.cyl(Vector3(sx * 0.55, DY, 8.4), Vector3(sx * 0.55, 2.58, 8.4), 0.022, rail, 0.45, 0.35, 6)
		for pts in [[Vector3(x, 2.56, 7.41), Vector3(x, 2.6, 7.71), Vector3(sx * 1.52, 2.25, 7.79), Vector3(sx * 1.53, 0.5, 7.81)],
				[Vector3(sx * 1.42, 2.56, 8.4), Vector3(sx * 1.5, 2.4, 8.4), Vector3(sx * 1.53, 0.5, 8.4)]]:
			for k in pts.size() - 1:
				mb.cyl(pts[k], pts[k + 1], 0.021, wh, 0.35, 0.2, 6)

## SRY 128's cab, from a photo of a GP9's (SP 3769's), in a GP9RM's shell: tan walls and ceiling, a steel floor; the
## engineer on the right. Ahead of him the two front windows over the short hood, in black rubber with round corners,
## a wiper motor over each; under his window the heater. The control stand to his front left with its face toward
## him: slate blue-grey and worn, the push buttons and rocker switches along the top, the dynamic brake handle in its
## box, the maker's plate and the signal light switch, the throttle with its wooden grip reaching out of its long
## slot, the reverser below, a chrome valve knob; on top the tan gauge box with four gauges. Beyond it, on the panel
## between the windows, the speed recorder; to its left the Motorola radio on its white post over the white brake
## valve. The door into the nose with the number stencilled on it, a fire extinguisher and a red box on the fireman's
## side; on each side the tall door window and the sliding window in aluminium frames, padded arm rests; brown
## leather seats with rolled backs; the engine-room door at the back between the rear windows.
static func _gp9(mb: MB, e: Vector3) -> void:
	var fl := 1.85         # the cab floor, a step up from the walkway
	var W := 1.44
	var z0 := 3.5          # the back wall
	var z1 := 5.66         # the front wall
	var wt := 4.0          # where the walls meet the ceiling's arch
	var top := 4.48
	var tan := 0x8f8a7e
	var ceil := 0x9c978b
	var dark := 0x625d52
	var rub := 0x141414
	var alu := 0x7d8083
	var slate := 0x4e5c67
	var cream := 0x9a917a
	mb.box(Vector3(0, fl - 0.04, (z0 + z1) / 2), Vector3(2 * W, 0.08, z1 - z0), 0x6a645a, 0.9, 6)
	for k in 10:   # the ceiling's arch, and the end walls filled up under it
		var a0 := -PI / 2 + PI * k / 10.0
		var a1 := -PI / 2 + PI * (k + 1) / 10.0
		var p0 := Vector2(W * sin(a0), wt + (top - wt) * cos(a0))
		var p1 := Vector2(W * sin(a1), wt + (top - wt) * cos(a1))
		var c := (p0 + p1) / 2
		mb.box(Vector3(c.x, c.y, (z0 + z1) / 2), Vector3((p1 - p0).length() + 0.04, 0.05, z1 - z0), ceil, 0.75, 6, 0, 0, Basis(Vector3(0, 0, 1), atan2(p1.y - p0.y, p1.x - p0.x)))
		for zz in [z0, z1]:
			mb.box(Vector3(c.x, (wt + c.y) / 2, zz), Vector3(absf(p1.x - p0.x) + 0.01, c.y - wt + 0.02, 0.05), tan, 0.75, 6)
	mb.box(Vector3(0, top - 0.05, 4.4), Vector3(0.3, 0.04, 0.3), 0xf6f0dc, 0.3, 0, 0.9)   # the dome light
	mb.cyl(Vector3(0, top - 0.03, 4.4), Vector3(0, top - 0.09, 4.4), 0.17, 0xe8e4d4, 0.3, 0.0, 16, 0.6)
	# walls and windows
	var side_holes := [[4.91, 5.33, 3.11, 3.97], [3.72, 4.48, 3.32, 3.94]]
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, z0, z1, fl, wt, side_holes, tan, 0.75, 6, 0.05, alu)
		mb.box(Vector3(sx * (W - 0.005), 3.63, 4.1), Vector3(0.06, 0.62, 0.03), alu, 0.3, 0, 0, 0.7)   # the sliding sash's frame
		mb.box(Vector3(sx * (W - 0.04), 3.63, 4.16), Vector3(0.05, 0.14, 0.03), rub, 0.5)               # its latch
		mb.box(Vector3(sx * (W - 0.08), 3.02, 4.35), Vector3(0.08, 0.05, 1.0), 0x4a3a2e, 0.8)           # the padded arm rest
		mb.box(Vector3(sx * (W - 0.03), 3.0, 4.35), Vector3(0.04, 0.16, 1.12), dark, 0.6)
		for z in [4.9, 5.34]:   # the door's hinges and the grab inside it
			mb.box(Vector3(sx * (W - 0.03), 2.4, z), Vector3(0.03, 0.06, 0.04), dark, 0.5, 0, 0, 0.4)
		mb.box(Vector3(sx * (W - 0.04), 2.75, 5.28), Vector3(0.05, 0.03, 0.12), alu, 0.3, 0, 0, 0.7)
		mb.box(Vector3(sx * (W - 0.008), (fl + 4.0) / 2, 4.88), Vector3(0.02, 4.0 - fl - 0.1, 0.02), dark, 0.7)   # the door's outline
		mb.box(Vector3(sx * (W - 0.008), (fl + 4.0) / 2, 5.37), Vector3(0.02, 4.0 - fl - 0.1, 0.02), dark, 0.7)
	wall(mb, "z", z1, -W, W, fl, wt, [[-1.3, -0.34, 3.1, 3.98], [0.34, 1.3, 3.1, 3.98]], tan, 0.75, 6, 0.05, rub)
	wall(mb, "z", z0, -W, W, fl, wt, [[-1.41, -1.03, 3.34, 3.9], [1.03, 1.41, 3.34, 3.9]], tan, 0.75, 6, 0.05, rub)
	for sx in [-1, 1]:
		var wx: float = sx * 0.82
		for cx in [0.34, 1.3]:   # round the windows' corners
			for cy in [3.1, 3.98]:
				var ix: float = sx * cx + (0.04 if sx * cx < wx else -0.04)
				mb.box(Vector3(ix, cy + (0.04 if cy < 3.5 else -0.04), z1 - 0.01), Vector3(0.1, 0.1, 0.055), tan, 0.75, 6, 0, 0, Basis(Vector3(0, 0, 1), PI / 4))
		mb.box(Vector3(wx, 4.08, z1 - 0.07), Vector3(0.38, 0.07, 0.08), 0x8d8a80, 0.4, 0, 0, 0.5)   # the wiper motor
		mb.cyl(Vector3(wx, 4.08, z1 - 0.12), Vector3(wx, 4.08, z1 - 0.03), 0.045, 0x77746c, 0.4, 0.5, 10)
		mb.cyl(Vector3(wx + 0.19, 4.08, z1 - 0.07), Vector3(wx + 0.19, 4.2, z1 - 0.07), 0.01, 0x5a5650, 0.5, 0.4, 5)
		_wiper(Vector3(wx, 4.03, z1 + 0.05), Vector3(1, 0, 0), Vector3(0, -1, 0), 0.72, sx * 0.15, -sx * 0.6)
		_pane(Vector3(wx, 3.54, z1 + 0.03), 0.96, 0.88)
	# seams and bolt heads in the walls' panels
	for sx in [-1, 1]:
		mb.box(Vector3(sx * (W - 0.03), (fl + 3.05) / 2, 4.62), Vector3(0.012, 3.05 - fl, 0.015), dark, 0.7)
		mb.box(Vector3(sx * (W - 0.03), 3.05, (z0 + 4.88) / 2), Vector3(0.012, 0.015, 4.88 - z0), dark, 0.7)
		for k in 6:
			mb.box(Vector3(sx * (W - 0.03), 3.05 - 0.04, z0 + 0.15 + k * 0.23), Vector3(0.015, 0.018, 0.018), dark, 0.5)
	for x in [-1.38, -0.28, 0.28, 1.38]:
		mb.box(Vector3(x, (fl + 3.08) / 2, z1 - 0.03), Vector3(0.012, 3.08 - fl, 0.015), dark, 0.7)
	for k in 9:
		mb.box(Vector3(-1.3 + k * 0.32, 3.04, z1 - 0.035), Vector3(0.018, 0.018, 0.015), dark, 0.5)
		mb.box(Vector3(-1.3 + k * 0.32, 4.0, z1 - 0.035), Vector3(0.018, 0.018, 0.015), dark, 0.5)
	# the heater under the engineer's window
	mb.box(Vector3(-1.1, fl + 0.36, 5.44), Vector3(0.62, 0.72, 0.42), 0xa79e88, 0.95, 3)
	mb.box(Vector3(-1.1, fl + 0.73, 5.44), Vector3(0.64, 0.03, 0.44), 0x8c846f, 0.9, 3)
	# the control stand
	var sx0 := -0.22
	var sx1 := -0.8
	var sw := sx0 - sx1
	var scx := (sx0 + sx1) / 2
	var fz := 5.12
	var ht := fl + 1.03
	mb.box(Vector3(scx, (fl + ht) / 2, (fz + 5.6) / 2), Vector3(sw, ht - fl, 5.6 - fz), slate, 0.6, 6)
	mb.box(Vector3(scx, ht + 0.012, (fz + 5.6) / 2), Vector3(sw + 0.02, 0.024, 5.6 - fz + 0.02), 0x2b343c, 0.6)
	mb.quad(Vector3(scx, fl + 0.6, fz - 0.003), Vector3(-sw / 2, 0, 0), Vector3(0, 0.43, 0), A_GPSTAND, 0.0, 0.6)
	mb.box(Vector3(scx, fl + 0.07, fz - 0.01), Vector3(sw - 0.04, 0.12, 0.02), 0x1b1f23, 0.8)   # the kick plate
	var su := func(u: float) -> float: return sx0 - u * sw            # across the face's picture, left to right
	var sv := func(v: float) -> float: return fl + 1.03 - v * 0.86    # down it
	# the throttle: a shank out of its slot, the wooden grip reaching toward the engineer's right
	var tx: float = su.call(0.42)
	var ty: float = sv.call(0.58)
	mb.box(Vector3(tx, ty, fz - 0.05), Vector3(0.035, 0.035, 0.1), 0x2a2a2a, 0.4, 0, 0, 0.6)
	mb.cyl(Vector3(tx + 0.01, ty, fz - 0.1), Vector3(tx - 0.16, ty, fz - 0.12), 0.024, 0x5c3420, 0.55, 0.0, 10)
	mb.ball(Vector3(tx - 0.165, ty, fz - 0.12), 0.03, 0x4e2c1a, 0.5)
	# the reverser and the dynamic brake handle, the signal light knob, the valve knob, the push buttons and switches
	var rx: float = su.call(0.5)
	var ry: float = sv.call(0.805)
	mb.box(Vector3(rx, ry, fz - 0.04), Vector3(0.03, 0.03, 0.08), 0x2a2a2a, 0.4, 0, 0, 0.6)
	mb.box(Vector3(rx - 0.06, ry, fz - 0.085), Vector3(0.16, 0.035, 0.03), 0xb8babb, 0.3, 0, 0, 0.8)
	var bx: float = su.call(0.195)
	var by: float = sv.call(0.24)
	mb.box(Vector3(bx, by, fz - 0.045), Vector3(0.03, 0.12, 0.09), 0x101010, 0.5, 0, 0, 0.3)
	mb.box(Vector3(bx, by + 0.07, fz - 0.095), Vector3(0.05, 0.035, 0.05), 0x101010, 0.5, 0, 0, 0.3)
	var kx: float = su.call(0.85)
	var ky: float = sv.call(0.235)
	mb.cyl(Vector3(kx, ky, fz - 0.002), Vector3(kx, ky, fz - 0.05), 0.025, 0x111111, 0.5, 0.0, 10)
	mb.box(Vector3(kx, ky, fz - 0.055), Vector3(0.012, 0.04, 0.015), 0x111111, 0.5)
	var vx: float = su.call(0.92)
	var vy: float = sv.call(0.9)
	mb.cyl(Vector3(vx, vy, fz - 0.002), Vector3(vx, vy, fz - 0.06), 0.012, 0xc8cacb, 0.25, 0.9, 8)
	mb.ball(Vector3(vx, vy, fz - 0.075), 0.026, 0xd8dadb, 0.2, 0.9)
	for k in 4:
		mb.cyl(Vector3(su.call(0.07 + (k % 2) * 0.086), sv.call(0.042 + (k / 2) * 0.057), fz), Vector3(su.call(0.07 + (k % 2) * 0.086), sv.call(0.042 + (k / 2) * 0.057), fz - 0.018), 0.011, 0xe4e4de, 0.4, 0.0, 8)
	for k in 8:
		mb.box(Vector3(su.call(0.36 + k * 0.074), sv.call(0.073), fz - 0.008), Vector3(0.025, 0.045, 0.016), 0x070707, 0.5, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.25))
	# the gauge box on top: tan, its face leaning back toward the engineer, four gauges in a row
	var gb := Basis(Vector3(1, 0, 0), -0.38)
	var gc := Vector3(scx, ht + 0.08, 5.36)
	mb.box(gc, Vector3(sw + 0.02, 0.15, 0.24), cream, 0.7, 6, 0, 0, gb)
	var gn := gb * Vector3(0, 0, -1)
	var faces := [A_GPG1, A_GPG2, A_GPG3, A_GPG4]
	for k in 4:
		var gp := gc + gb * Vector3(sx0 - scx - 0.075 - k * 0.143, 0, -0.123)
		mb.gauge(gp, gn, 0.054, faces[k], [0.9, -0.6, 0.3, 1.4][k], 0x2c2a26)
	# the speed recorder on the panel between the windows: a tan housing, the dial, a box under it and its pipes
	var rc := Vector3(-0.1, 3.62, z1 - 0.07)
	mb.box(rc + Vector3(0, -0.12, 0.02), Vector3(0.3, 0.6, 0.08), cream, 0.7, 6)
	mb.box(rc + Vector3(0, 0.19, -0.02), Vector3(0.2, 0.07, 0.06), cream, 0.7, 6)
	mb.gauge(rc + Vector3(0, 0.02, -0.04), Vector3(0, 0, -1), 0.11, A_GPREC, 0.5, 0x8a8170)
	mb.box(rc + Vector3(0, -0.24, -0.04), Vector3(0.16, 0.12, 0.06), cream, 0.7, 6)
	mb.cyl(rc + Vector3(0, -0.24, -0.075), rc + Vector3(0, -0.24, -0.09), 0.025, 0x1a1a1a, 0.5, 0.0, 10)
	mb.cyl(rc + Vector3(0.02, -0.42, -0.03), Vector3(-0.08, fl + 1.12, 5.5), 0.014, 0x8a8276, 0.5, 0.3, 6)
	mb.cyl(rc + Vector3(-0.08, -0.42, -0.03), rc + Vector3(-0.08, -0.56, -0.05), 0.018, 0x9a8a62, 0.4, 0.6, 8)
	mb.quad(Vector3(0.18, 3.85, z1 - 0.03), Vector3(-0.07, 0, 0), Vector3(0, 0.026, 0), A_GPLABEL, 0.0, 0.5)
	# the radio on its white post, turned toward the engineer; the white brake valve under it
	var rb := Basis(Vector3(0, 1, 0), -0.35)
	var ro := Vector3(0.06, fl + 0.9, 5.32)
	mb.box(ro, Vector3(0.34, 0.42, 0.16), 0xa9a79f, 0.6, 0, 0, 0, rb)
	mb.quad(ro + rb * Vector3(0, 0, -0.082), rb * Vector3(-0.16, 0, 0), Vector3(0, 0.2, 0), A_GPRADIO, 0.0, 0.5)
	mb.cyl(ro + Vector3(0, -0.21, 0), Vector3(0.06, fl, 5.4), 0.035, 0xd8d6cc, 0.4, 0.1, 10)
	var bv := Vector3(0.0, fl + 0.36, 5.3)
	mb.box(bv, Vector3(0.2, 0.22, 0.22), 0xd8d6cc, 0.5)
	mb.cyl(bv + Vector3(0, 0.11, 0), bv + Vector3(0, 0.19, 0), 0.08, 0xd8d6cc, 0.5, 0.1, 12)
	mb.cyl(bv + Vector3(0, 0.19, 0), bv + Vector3(0, 0.23, 0), 0.03, 0x9a9c9e, 0.3, 0.7, 8)
	mb.cyl(bv + Vector3(0, 0.22, 0), bv + Vector3(-0.12, 0.25, -0.17), 0.016, 0xd8d6cc, 0.4, 0.1, 8)
	mb.ball(bv + Vector3(-0.125, 0.25, -0.18), 0.03, 0x1a1a1a, 0.5)
	mb.box(bv + Vector3(0.0, -0.2, 0.02), Vector3(0.16, 0.18, 0.18), 0xd8d6cc, 0.5)
	mb.cyl(bv + Vector3(0, -0.12, -0.08), bv + Vector3(-0.1, -0.1, -0.2), 0.014, 0xd8d6cc, 0.4, 0.1, 8)
	mb.cyl(bv + Vector3(0.08, -0.29, 0.05), Vector3(0.08, fl, 5.4), 0.025, 0xb4b2a8, 0.4, 0.3, 8)
	# the door into the nose, the number on it; a fire extinguisher and a red box on the fireman's side
	mb.box(Vector3(0.62, (fl + 3.08) / 2, z1 - 0.03), Vector3(0.5, 3.08 - fl, 0.02), dark, 0.7)
	mb.box(Vector3(0.62, (fl + 3.08) / 2, z1 - 0.035), Vector3(0.46, 3.08 - fl - 0.04, 0.02), tan, 0.75, 6)
	mb.quad(Vector3(0.62, 2.82, z1 - 0.05), Vector3(-0.17, 0, 0), Vector3(0, 0.085, 0), A_GPSTEN, 0.0, 0.7)
	mb.box(Vector3(0.43, 2.4, z1 - 0.07), Vector3(0.04, 0.16, 0.05), alu, 0.3, 0, 0, 0.7)
	mb.cyl(Vector3(1.22, fl, 5.42), Vector3(1.22, fl + 0.55, 5.42), 0.085, 0xdedcd4, 0.4, 0.1, 14)
	mb.cyl(Vector3(1.22, fl + 0.55, 5.42), Vector3(1.22, fl + 0.64, 5.42), 0.03, 0x2a2a2a, 0.5, 0.3, 8)
	mb.box(Vector3(1.0, fl + 0.22, 5.5), Vector3(0.24, 0.44, 0.24), 0x8e1a14, 0.6)
	# the engine-room door at the back
	mb.box(Vector3(0, (fl + 3.95) / 2, z0 + 0.03), Vector3(0.74, 3.95 - fl, 0.02), dark, 0.7)
	mb.box(Vector3(0, (fl + 3.95) / 2, z0 + 0.035), Vector3(0.7, 3.95 - fl - 0.04, 0.02), tan, 0.75, 6)
	mb.box(Vector3(0.28, 2.9, z0 + 0.07), Vector3(0.04, 0.16, 0.05), alu, 0.3, 0, 0, 0.7)
	# the seats: brown leather on a pedestal, the back rolled over at the top
	for sx in [-1, 1]:
		var sp := Vector3(sx * 0.95, fl, 3.98)
		mb.cyl(sp, sp + Vector3(0, 0.45, 0), 0.05, 0x2a2a2a, 0.4, 0.6, 10)
		mb.box(sp + Vector3(0, 0.53, 0), Vector3(0.5, 0.13, 0.48), 0x6b4630, 0.7)
		mb.box(sp + Vector3(0, 0.88, -0.26), Vector3(0.5, 0.6, 0.1), 0x6b4630, 0.7, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.12))
		mb.cyl(sp + Vector3(-0.25, 1.17, -0.3), sp + Vector3(0.25, 1.17, -0.3), 0.07, 0x704a33, 0.6, 0.0, 12)
		mb.box(sp + Vector3(0, 0.84, -0.33), Vector3(0.2, 0.3, 0.04), 0x3a3a3a, 0.6, 0, 0, 0.4)

# ---------- the GP40-3's cab: its faces are on an atlas of their own (the shared one is full) ----------
static var own_atlas := ""       # the engine whose cab is being built (MB.mesh picks its atlas)
static var _g40_tex: ImageTexture
const A_40G1 := Rect2(0, 0, 0.21875, 0.21875)              # main reservoir, green
const A_40G2 := Rect2(0.21875, 0, 0.21875, 0.21875)        # brake cylinder, green
const A_40G3 := Rect2(0.4375, 0, 0.21875, 0.21875)         # the air flow indicator
const A_40G4 := Rect2(0.65625, 0, 0.21875, 0.21875)        # the load meter: BRAKE and POWER
const A_40CTL := Rect2(0, 0.21875, 0.5625, 0.4375)         # the control face: lamps, switches, plates
const A_40RAD := Rect2(0.5625, 0.21875, 0.4375, 0.1640625) # the radio
const A_40EVT := Rect2(0.5625, 0.3828125, 0.4375, 0.1640625)   # the event recorder
const A_40SPD := Rect2(0.5625, 0.546875, 0.21875, 0.21875) # the speed indicator, white
const A_40STEP := Rect2(0.78125, 0.546875, 0.078125, 0.1875)   # the STEP arrow
const A_40SAND := Rect2(0.859375, 0.546875, 0.140625, 0.09375) # SAND, LEAD TRUCK
const A_40P1 := Rect2(0, 0.65625, 0.28125, 0.0546875)      # the plates under the gauges
const A_40P2 := Rect2(0.28125, 0.65625, 0.28125, 0.0546875)
static func _gp40_atlas() -> ImageTexture:
	if _g40_tex:
		return _g40_tex
	var im := Image.create(512, 512, false, Image.FORMAT_RGBA8)
	im.fill(Color(0.17, 0.18, 0.2))
	var ink := Color(0.9, 0.93, 0.9)
	var face := func(o: Vector2i, bg: Color, n: int, step: int):   # a round face: ticks round 270 degrees, figures inside
		for y in 112:
			for x in 112:
				if Vector2(x - 56, y - 56).length() < 56.0:
					im.set_pixel(o.x + x, o.y + y, bg)
		for k in n * 5 + 1:
			var a := PI * 0.75 + PI * 1.5 * k / (n * 5.0)
			for r in range(43 if k % 5 == 0 else 47, 52):
				_dot(im, o + Vector2i(56 + int(cos(a) * r), 56 + int(sin(a) * r)), 1 if k % 5 == 0 else 0, ink if bg.v < 0.7 else Color(0.05, 0.05, 0.05))
		for k in n + 1:
			var a := PI * 0.75 + PI * 1.5 * k / float(n)
			var t := str(k * step)
			_gp_text(im, o + Vector2i(56 + int(cos(a) * 33) - t.length() * 3, 56 + int(sin(a) * 33) - 3), t, 1, ink if bg.v < 0.7 else Color(0.05, 0.05, 0.05))
	var gr := Color(0.12, 0.23, 0.2)
	face.call(Vector2i(0, 0), gr, 8, 20)
	face.call(Vector2i(112, 0), gr, 8, 20)
	for y in 112:   # the air flow indicator: a pale dial over a green half
		for x in 112:
			if Vector2(x - 56, y - 56).length() < 56.0:
				im.set_pixel(224 + x, y, Color(0.2, 0.31, 0.28) if y < 56 else gr)
	for k in 13:
		var a := PI + PI * k / 12.0
		_dot(im, Vector2i(280 + int(cos(a) * 47), 56 + int(sin(a) * 47)), 1, ink)
	_gp_text(im, Vector2i(268, 28), "CFM", 1, ink)
	_gp_text(im, Vector2i(241, 66), "AFM INDICATOR", 1, ink)
	for y in 112:   # the load meter: black, amber for the brake, green for power, red at the end
		for x in 112:
			var d := Vector2(x - 56, y - 56)
			if d.length() < 56.0:
				var c := Color(0.035, 0.04, 0.045)
				if d.length() > 36 and d.length() < 41:
					var a := fposmod(atan2(d.y, d.x) - PI * 0.9, TAU) / (PI * 1.4)
					if a < 0.36:
						c = Color(0.85, 0.5, 0.12)
					elif a < 0.8:
						c = Color(0.15, 0.6, 0.25)
					elif a < 1.0:
						c = Color(0.8, 0.14, 0.1)
				im.set_pixel(336 + x, y, c)
	for k in 29:
		var a := PI * 0.9 + PI * 1.4 * k / 28.0
		_dot(im, Vector2i(392 + int(cos(a) * 48), 56 + int(sin(a) * 48)), 1 if k % 4 == 0 else 0, ink)
	_gp_text(im, Vector2i(364, 40), "BRAKE", 1, ink)
	_gp_text(im, Vector2i(394, 48), "POWER", 1, ink)
	_gp_text(im, Vector2i(371, 78), "AMPS DC", 1, Color(0.7, 0.72, 0.7))
	# the control face, 288 by 224: six lamps, the switches under them, the operating plate, the yellow caution, the
	# handles' plates and their slots, another bank of switches down the right
	var C := Vector2i(0, 112)
	im.fill_rect(Rect2i(C, Vector2i(288, 224)), Color(0.17, 0.18, 0.2))
	_gp_wear(im, Rect2i(C, Vector2i(288, 224)), 77, 0.02)
	im.fill_rect(Rect2i(C.x + 8, C.y + 14, 84, 58), Color(0.05, 0.052, 0.058))
	var lc := [Color(0.72, 0.76, 0.74), Color(0.75, 0.13, 0.1), Color(0.75, 0.13, 0.1), Color(0.62, 0.68, 0.66), Color(0.72, 0.76, 0.74), Color(0.62, 0.68, 0.66)]
	for k in 6:
		im.fill_rect(Rect2i(C.x + 13 + (k % 3) * 26, C.y + 19 + (k / 3) * 26, 21, 20), lc[k])
	_gp_text(im, C + Vector2i(15, 22), "WHL", 1, Color(0.1, 0.1, 0.1))
	_gp_text(im, C + Vector2i(15, 30), "SLP", 1, Color(0.1, 0.1, 0.1))
	_gp_text(im, C + Vector2i(41, 22), "PCS", 1, Color(0.9, 0.85, 0.8))
	_gp_text(im, C + Vector2i(41, 30), "OPN", 1, Color(0.9, 0.85, 0.8))
	_gp_text(im, C + Vector2i(67, 22), "BRK", 1, Color(0.9, 0.85, 0.8))
	_gp_text(im, C + Vector2i(38, 52), "SAND", 1, Color(0.1, 0.1, 0.1))
	for k in 3:
		im.fill_rect(Rect2i(C.x + 18 + k * 27, C.y + 86, 14, 26), Color(0.03, 0.03, 0.03))
		im.fill_rect(Rect2i(C.x + 20 + k * 27, C.y + 88, 10, 12), Color(0.6, 0.6, 0.56))
		im.fill_rect(Rect2i(C.x + 14 + k * 27, C.y + 116, 22, 6), Color(0.6, 0.6, 0.58))
	im.fill_rect(Rect2i(C.x + 100, C.y + 10, 138, 34), Color(0.2, 0.15, 0.1))
	_gp_text(im, C + Vector2i(108, 13), "CONTROLLER OPERATION", 1, Color(0.8, 0.74, 0.62))
	for i in 3:
		for j in 3:
			im.fill_rect(Rect2i(C.x + 105 + i * 45, C.y + 24 + j * 6, 38 - j * 6, 2), Color(0.66, 0.6, 0.48))
	im.fill_rect(Rect2i(C.x + 184, C.y + 48, 62, 34), Color(0.74, 0.66, 0.2))
	_gp_text(im, C + Vector2i(194, 51), "CAUTION", 1, Color(0.08, 0.08, 0.05))
	for j in 3:
		im.fill_rect(Rect2i(C.x + 188, C.y + 62 + j * 6, 52 - j * 8, 2), Color(0.15, 0.13, 0.05))
	im.fill_rect(Rect2i(C.x + 118, C.y + 56, 56, 20), Color(0.72, 0.6, 0.55))
	_gp_text(im, C + Vector2i(125, 58), "DYNAMIC", 1, Color(0.1, 0.1, 0.1))
	_gp_text(im, C + Vector2i(131, 67), "BRAKE", 1, Color(0.1, 0.1, 0.1))
	im.fill_rect(Rect2i(C.x + 178, C.y + 108, 58, 20), Color(0.55, 0.7, 0.66))
	_gp_text(im, C + Vector2i(192, 110), "POWER", 1, Color(0.1, 0.1, 0.1))
	_gp_text(im, C + Vector2i(184, 119), "THROTTLE", 1, Color(0.1, 0.1, 0.1))
	for r in [Rect2i(100, 82, 82, 14), Rect2i(146, 136, 94, 14), Rect2i(160, 172, 74, 12)]:
		im.fill_rect(Rect2i(C + r.position, r.size), Color(0.018, 0.018, 0.02))
	for k in 6:
		im.fill_rect(Rect2i(C.x + 252, C.y + 14 + k * 34, 12, 22), Color(0.03, 0.03, 0.03))
		im.fill_rect(Rect2i(C.x + 254, C.y + 16 + k * 34, 8, 10), Color(0.6, 0.6, 0.56))
		im.fill_rect(Rect2i(C.x + 268, C.y + 20 + k * 34, 15, 5), Color(0.6, 0.6, 0.58))
	_gp_text(im, C + Vector2i(14, 172), "8021", 3, Color(0.86, 0.87, 0.84))
	for p in [Vector2i(5, 5), Vector2i(282, 5), Vector2i(5, 218), Vector2i(282, 218), Vector2i(96, 5), Vector2i(96, 218), Vector2i(244, 218)]:
		_dot(im, C + p, 3, Color(0.22, 0.2, 0.18))
	# the radio: the speaker's slots, the green keys, the display, the yellow buttons
	var R := Vector2i(288, 112)
	im.fill_rect(Rect2i(R, Vector2i(224, 84)), Color(0.13, 0.135, 0.145))
	for k in 12:
		im.fill_rect(Rect2i(R.x + 6, R.y + 8 + k * 6, 26, 2), Color(0.015, 0.015, 0.015))
	for k in 16:
		im.fill_rect(Rect2i(R.x + 40 + (k % 4) * 17, R.y + 10 + (k / 4) * 17, 14, 13), Color(0.08, 0.3, 0.24))
		_dot(im, R + Vector2i(47 + (k % 4) * 17, 16 + (k / 4) * 17), 1, Color(0.6, 0.85, 0.75))
	im.fill_rect(Rect2i(R.x + 114, R.y + 6, 104, 44), Color(0.02, 0.03, 0.035))
	_gp_text(im, R + Vector2i(138, 18), "16", 2, Color(0.25, 0.85, 0.6))
	_gp_text(im, R + Vector2i(174, 18), "16", 2, Color(0.25, 0.85, 0.6))
	im.fill_rect(Rect2i(R.x + 186, R.y + 40, 20, 4), Color(0.85, 0.4, 0.1))
	for k in 5:
		im.fill_rect(Rect2i(R.x + 116 + k * 21, R.y + 56, 16, 20), Color(0.72, 0.62, 0.2) if k in [2, 4] else Color(0.1, 0.1, 0.11))
	# the event recorder: its display, a paper label, thumbwheels, red buttons
	var E := Vector2i(288, 196)
	im.fill_rect(Rect2i(E, Vector2i(224, 84)), Color(0.15, 0.155, 0.165))
	im.fill_rect(Rect2i(E.x + 8, E.y + 22, 48, 50), Color(0.09, 0.09, 0.1))
	im.fill_rect(Rect2i(E.x + 70, E.y + 4, 74, 24), Color(0.68, 0.68, 0.64))
	for j in 3:
		im.fill_rect(Rect2i(E.x + 75, E.y + 8 + j * 6, 60 - j * 10, 2), Color(0.2, 0.2, 0.2))
	for r in [Rect2i(66, 36, 46, 14), Rect2i(120, 36, 30, 14), Rect2i(66, 58, 60, 14)]:
		im.fill_rect(Rect2i(E + r.position, r.size), Color(0.015, 0.016, 0.02))
	im.fill_rect(Rect2i(E.x + 158, E.y + 12, 46, 14), Color(0.02, 0.02, 0.02))
	_gp_text(im, E + Vector2i(164, 16), "386400", 1, Color(0.8, 0.8, 0.76))
	for p in [Vector2i(30, 60), Vector2i(140, 64), Vector2i(166, 42), Vector2i(166, 62)]:
		_dot(im, E + p, 6, Color(0.4, 0.4, 0.4))
		_dot(im, E + p, 4, Color(0.6, 0.12, 0.1))
	im.fill_rect(Rect2i(E.x + 186, E.y + 34, 14, 36), Color(0.7, 0.14, 0.08))
	# the speed indicator, the STEP arrow, the sander's plate, the plates under the gauges
	face.call(Vector2i(288, 280), Color(0.86, 0.87, 0.84), 6, 20)
	_gp_text(im, Vector2i(335, 364), "KMH", 1, Color(0.05, 0.05, 0.05))
	im.fill_rect(Rect2i(400, 280, 40, 96), Color(0.13, 0.14, 0.15))
	im.fill_rect(Rect2i(411, 284, 18, 62), Color(0.88, 0.74, 0.16))
	for k in 16:
		im.fill_rect(Rect2i(404 + k, 346 + k, 32 - 2 * k, 2), Color(0.88, 0.74, 0.16))
	for k in 4:
		_gp_text(im, Vector2i(416, 288 + k * 14), "STEP"[k], 2, Color(0.75, 0.15, 0.1))
	im.fill_rect(Rect2i(440, 280, 72, 48), Color(0.36, 0.14, 0.13))
	_gp_text(im, Vector2i(456, 285), "SANDING", 1, Color(0.8, 0.72, 0.68))
	_gp_text(im, Vector2i(446, 316), "LEAD TRUCK", 1, Color(0.8, 0.72, 0.68))
	for q in [[0, "RED-MAIN RESERVOIR", "WHITE-EQLG RES"], [144, "RED-BRAKE CYLINDER", "WHITE-BRAKE PIPE"]]:
		im.fill_rect(Rect2i(q[0], 336, 144, 28), Color(0.03, 0.03, 0.033))
		im.fill_rect(Rect2i(q[0] + 2, 338, 140, 24), Color(0.6, 0.61, 0.6))
		im.fill_rect(Rect2i(q[0] + 4, 340, 136, 20), Color(0.05, 0.05, 0.055))
		_gp_text(im, Vector2i(q[0] + 18, 342), q[1], 1, ink)
		_gp_text(im, Vector2i(q[0] + 30, 351), q[2], 1, ink)
	im.generate_mipmaps()
	_g40_tex = ImageTexture.create_from_image(im)
	return _g40_tex

## what the GP40-3's windows look out on, lit like the cab: the tall navy nose, the boxes beside it, the gold railings
## and the back of the shield; the walkways and the long hood behind (RM in models/gp40.js)
static func _gp40_nose(mb: MB) -> void:
	var nv := 0x2a3658
	var gd := 0x947c54
	mb.box(Vector3(0, 2.44, 6.95), Vector3(1.9, 1.68, 1.72), nv, 0.8)
	mb.box(Vector3(0, 2.44, 7.9), Vector3(1.5, 1.68, 0.2), nv, 0.8)
	mb.cyl(Vector3(0.55, 3.28, 6.6), Vector3(0.55, 3.44, 6.6), 0.1, 0x8a7c58, 0.4, 0.5, 12)
	for x in [-0.3, 0.3]:
		mb.cyl(Vector3(x, 3.26, 7.7), Vector3(x, 3.33, 7.7), 0.012, 0xb8babc, 0.4, 0.1, 5)
	mb.cyl(Vector3(-0.3, 3.33, 7.7), Vector3(0.3, 3.33, 7.7), 0.012, 0xb8babc, 0.4, 0.1, 5)
	mb.box(Vector3(0, 1.59, 0), Vector3(3.04, 0.04, 17.7), 0x44464a, 0.9)
	mb.box(Vector3(0, 2.88, -2.4), Vector3(1.9, 2.55, 11.7), nv, 0.8)
	mb.box(Vector3(0, 3.95, -2.4), Vector3(1.92, 0.52, 11.7), 0x94733a, 0.8)
	mb.box(Vector3(0, 3.95, 2.38), Vector3(2.04, 0.9, 2.05), 0x202225, 0.8)
	for sx in [-1, 1]:
		var x: float = sx * 1.47
		mb.box(Vector3(sx * 1.25, 2.01, 6.8), Vector3(0.5, 0.82, 1.5), nv, 0.8)
		for q in [[Vector3(x, 1.6, 7.57), Vector3(x, 3.12, 7.57)], [Vector3(x, 3.14, 7.55), Vector3(x, 3.16, 6.1)],
				[Vector3(sx * 1.49, 0.62, 7.72), Vector3(sx * 1.49, 2.2, 7.72)], [Vector3(sx * 1.49, 2.2, 7.72), Vector3(sx * 1.42, 2.95, 7.66)], [Vector3(sx * 1.42, 2.95, 7.66), Vector3(sx * 1.2, 3.0, 7.66)],
				[Vector3(sx * 1.47, 0.62, 8.86), Vector3(sx * 1.47, 1.7, 8.86)], [Vector3(sx * 1.47, 1.7, 8.86), Vector3(sx * 1.2, 2.6, 8.78)], [Vector3(sx * 1.2, 2.6, 8.78), Vector3(0, 2.62, 8.78)],
				[Vector3(x, 2.64, -8.25), Vector3(x, 2.64, 2.3)], [Vector3(x, 2.64, 2.3), Vector3(x, 3.15, 3.25)]]:
			mb.cyl(q[0], q[1], 0.022, gd, 0.6, 0.1, 8)
		for k in 5:
			mb.cyl(Vector3(x, 1.6, 2.3 - k * 1.32), Vector3(x, 2.64, 2.3 - k * 1.32), 0.022, gd, 0.6, 0.1, 6)
	mb.box(Vector3(0, 2.4, 8.8), Vector3(0.9, 1.0, 0.03), 0x5a5d62, 0.6)

## the GP40-3's cab, from two photos of the same family of cab: tan steel walls streaked with wear and a sloping
## ceiling, black rubber round the windows. The engineer sits on the right behind the tall window in his door; at his
## left the black control stand turned toward him: four gauges in a row (three green, the load meter black) on the
## leaning panel, the control face under it with its lamps, plates and switches, the dynamic brake, throttle and
## reverser handles standing out of their slots. Beyond it the brake column: the radio, the cream-handled automatic
## brake, the grey independent brake valve with its red handle. The speed indicator in its box on a shelf between the
## windows, the event recorder on the stand, the grey heater under his window, sun visors, wiper motors, black seats.
static func _gp40(mb: MB, e: Vector3) -> void:
	var fl := 1.85
	var W := 1.44
	var z0 := 3.56
	var z1 := 5.98
	var ev := 3.95
	var top := 4.52
	var rx := 0.86
	var tan := 0x847e74
	var tan2 := 0x6e685e
	var bk := 0x5e6269
	var rub := 0x1a1b1d
	var alu := 0x84888c
	var st := 0xa6aaad
	var fine := LR.quality >= 1
	mb.box(Vector3(0, fl - 0.04, (z0 + z1) / 2), Vector3(2 * W, 0.08, z1 - z0), 0x4a4a4b, 0.9, 3)
	# the ceiling: flat in the middle, sloping down to the walls, with the seams' strips
	mb.box(Vector3(0, top, (z0 + z1) / 2), Vector3(2 * rx + 0.04, 0.04, z1 - z0), tan, 0.75, 6)
	for sx in [-1, 1]:
		var c := Vector3(sx * (W + rx) / 2, (ev + top) / 2, (z0 + z1) / 2)
		var b := Basis(Vector3(0, 0, 1), -sx * atan2(top - ev, W - rx))
		mb.box(c, Vector3(Vector2(W - rx, top - ev).length() + 0.04, 0.04, z1 - z0), tan, 0.75, 6, 0, 0, b)
		for z in [z0 + 0.1, z0 + 0.95, z1 - 0.08]:
			mb.box(c + b * Vector3(0, -0.03, z - c.z), Vector3(Vector2(W - rx, top - ev).length(), 0.02, 0.05), tan2, 0.7, 0, 0, 0, b)
		mb.box(Vector3(sx * (W - 0.03), ev, (z0 + z1) / 2), Vector3(0.05, 0.06, z1 - z0), tan2, 0.7)
		mb.box(c + b * Vector3(0, -0.035, -0.35), Vector3(0.3, 0.03, 0.46), tan2, 0.7, 0, 0, 0, b)        # the ceiling lamp
		mb.box(c + b * Vector3(0, -0.052, -0.3), Vector3(0.18, 0.02, 0.24), 0xe8e4d4, 0.4, 0, 0.5, 0, b)
	# walls: the sliding side windows in aluminium, the front's two middle windows and the door windows in black rubber
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, z0, z1, fl, ev, [[4.0, 5.12, 3.1, 3.8]], tan, 0.75, 6, 0.05, alu)
		mb.box(Vector3(sx * (W - 0.01), 3.45, 4.56), Vector3(0.05, 0.7, 0.04), alu, 0.35, 0, 0, 0.5)
		mb.box(Vector3(sx * (W - 0.04), 3.14, 4.62), Vector3(0.03, 0.03, 0.06), rub, 0.5)
		mb.box(Vector3(sx * (W - 0.08), 3.03, 4.5), Vector3(0.1, 0.06, 1.0), 0x2c2d30, 0.8)
		mb.box(Vector3(sx * (W - 0.03), 2.95, (z0 + z1) / 2), Vector3(0.015, 0.02, z1 - z0), tan2, 0.7)
		for z in [3.95, 5.22]:
			mb.box(Vector3(sx * (W - 0.03), 2.4, z), Vector3(0.015, 1.1, 0.02), tan2, 0.7)
		if fine:
			rivets(mb, Vector3(sx * (W - 0.03), 2.9, z0 + 0.1), Vector3(sx * (W - 0.03), 2.9, z1 - 0.1), 16, Vector3(-sx, 0, 0), tan2)
		# the folded sun visors over the side windows
		for z in [4.28, 4.86]:
			mb.box(Vector3(sx * (W - 0.09), 3.88, z), Vector3(0.03, 0.13, 0.46), 0x4c4e53, 0.6, 0, 0, 0, Basis(Vector3(0, 0, 1), sx * 0.5))
			mb.cyl(Vector3(sx * (W - 0.06), 3.93, z - 0.24), Vector3(sx * (W - 0.06), 3.93, z + 0.2), 0.009, st, 0.35, 0.6, 6)
	wall(mb, "z", z1, -W, W, fl, ev, [[-0.85, -0.07, 3.42, 3.88], [0.07, 0.85, 3.42, 3.88], [-1.4, -1.0, 2.96, 3.86], [1.0, 1.4, 2.96, 3.86]], tan, 0.75, 6, 0.05, rub)
	wall(mb, "z", z0, -W, W, fl, ev, [[-1.4, -1.04, 3.16, 3.84], [1.04, 1.4, 3.16, 3.84]], tan, 0.75, 6, 0.05, rub)
	for z in [z0, z1]:   # the end walls under the ceiling's slope
		mb.box(Vector3(0, (ev + top) / 2, z), Vector3(2 * rx, top - ev, 0.05), tan, 0.75, 6)
		for sx in [-1, 1]:
			for k in 6:
				var x0 := rx + (W - rx) * k / 6.0
				var hh: float = (top - ev) * (1.0 - (k + 0.5) / 6.0)
				mb.box(Vector3(sx * (x0 + (W - rx) / 12.0), ev + hh / 2, z), Vector3((W - rx) / 6.0 + 0.002, hh, 0.05), tan, 0.75, 6)
	for q in [[-0.85, -0.07, 3.42, 3.88], [0.07, 0.85, 3.42, 3.88], [-1.4, -1.0, 2.96, 3.86], [1.0, 1.4, 2.96, 3.86]]:   # the windows' round corners
		for cx in [q[0], q[1]]:
			for cy in [q[2], q[3]]:
				mb.box(Vector3(cx + (0.018 if cx == q[0] else -0.018), cy + (0.018 if cy == q[2] else -0.018), z1 - 0.012), Vector3(0.05, 0.05, 0.05), rub, 0.6, 0, 0, 0, Basis(Vector3(0, 0, 1), PI / 4))
	for q in [[-0.46, 0.78, 0.46, 3.65, 0.5], [0.46, 0.78, 0.46, 3.65, 0.5], [-1.2, 0.4, 0.9, 3.41, 0.62], [1.2, 0.4, 0.9, 3.41, 0.62]]:
		var p := Vector3(q[0], q[3] + q[2] / 2 + 0.03, z1 + 0.05)
		_wiper(p, Vector3(1, 0, 0), Vector3(0, -1, 0), q[4], 0.2 * signf(q[0]), -0.55 * signf(q[0]))
		_pane(Vector3(q[0], q[3], z1 + 0.03), q[1], q[2])
		mb.box(Vector3(q[0], q[3] + q[2] / 2 + 0.1, z1 - 0.07), Vector3(0.2 if q[1] < 0.5 else 0.34, 0.09, 0.09), 0x4c4e53, 0.6)   # the wiper motor
		mb.cyl(Vector3(q[0] + 0.05, q[3] + q[2] / 2 + 0.14, z1 - 0.06), Vector3(q[0] + 0.05, 4.2, z1 - 0.04), 0.01, 0x55524a, 0.5, 0.3, 5)
	for q in [[-0.5, -0.1], [0.42, 0.25]]:   # two visors on their arms over the middle windows
		mb.box(Vector3(q[0], 3.93, z1 - 0.2), Vector3(0.5, 0.02, 0.16), 0x4a4c50, 0.6, 0, 0, 0, Basis(Vector3(1, 0, 0), 0.5) * Basis(Vector3(0, 0, 1), q[1]))
		mb.cyl(Vector3(q[0] - 0.2, 3.99, z1 - 0.04), Vector3(q[0] + 0.1, 3.95, z1 - 0.16), 0.011, st, 0.3, 0.7, 6)
		mb.cyl(Vector3(q[0] + 0.1, 3.95, z1 - 0.16), Vector3(q[0] + 0.12, 3.9, z1 - 0.2), 0.018, st, 0.3, 0.7, 8)
	# the step's sign by the middle window, the door into the nose under it
	mb.quad(Vector3(0.93, 3.52, z1 - 0.03), Vector3(-0.045, 0, 0), Vector3(0, 0.11, 0), A_40STEP, 0.0, 0.6)
	mb.box(Vector3(0.62, 2.55, z1 - 0.03), Vector3(0.56, 1.36, 0.02), tan2, 0.7)
	mb.box(Vector3(0.62, 2.55, z1 - 0.036), Vector3(0.52, 1.32, 0.02), tan, 0.75, 6)
	mb.box(Vector3(0.42, 2.5, z1 - 0.07), Vector3(0.04, 0.16, 0.05), st, 0.35, 0, 0, 0.5)
	# the control stand, turned toward the engineer: work in its own frame (x to his left, y up, z away from him)
	var B := Basis(Vector3(0, 1, 0), 0.36)
	var O := Vector3(-0.38, 0, 5.36)
	var P := func(x: float, y: float, z: float) -> Vector3: return O + B * Vector3(x, y, z)
	mb.box(P.call(0, (fl + 2.98) / 2, 0.2), Vector3(0.8, 2.98 - fl, 0.38), bk, 0.55, 0, 0, 0.15, B)
	mb.box(P.call(0, 2.99, 0.16), Vector3(0.84, 0.03, 0.44), 0x72767e, 0.45, 0, 0, 0.2, B)
	var LB := B * Basis(Vector3(1, 0, 0), 0.2)      # the control face leans back a little
	var cf: Vector3 = P.call(0, 2.68, 0.0)
	mb.box(cf + LB * Vector3(0, 0, 0.05), Vector3(0.8, 0.62, 0.1), bk, 0.55, 0, 0, 0.15, LB)
	mb.quad(cf + LB * Vector3(0, 0, -0.003), LB * Vector3(-0.4, 0, 0), LB * Vector3(0, 0.31, 0), A_40CTL, 0.0, 0.5)
	var on := func(u: float, v: float, d: float) -> Vector3: return cf + LB * Vector3(0.4 - u * 0.8, 0.31 - v * 0.62, -d)   # across and down the face's picture
	# the handles: a curved shelf round each slot, a shank, a fat black grip slanting down toward him
	for q in [[0.35, 0.60, 0.47, 0.36, 0.33, 0.62], [0.52, 0.83, 0.64, 0.64, 0.55, 0.88]]:
		mb.box(on.call((q[0] + q[1]) / 2, q[2] - 0.05 if q[2] < 0.5 else q[2] - 0.03, 0.02), Vector3((q[1] - q[0]) * 0.8 + 0.05, 0.016, 0.06), 0x767a82, 0.4, 0, 0, 0.3, LB)
		mb.box(on.call((q[0] + q[1]) / 2, q[2] + 0.02, 0.02), Vector3((q[1] - q[0]) * 0.8 + 0.05, 0.016, 0.06), 0x767a82, 0.4, 0, 0, 0.3, LB)
		var a: Vector3 = on.call(q[3], q[2] - 0.02, 0.03)
		var b2: Vector3 = on.call(q[4], q[5], 0.17)
		mb.cyl(a, b2, 0.013, 0x55595f, 0.4, 0.4, 8)
		mb.cyl(a.lerp(b2, 0.3), b2, 0.024, 0x4a4d53, 0.45, 0.0, 12)
		mb.ball(b2, 0.025, 0x54575d, 0.4)
	mb.cyl(on.call(0.74, 0.79, 0.0), on.call(0.86, 0.85, 0.09), 0.013, 0x54575d, 0.4, 0.2, 8)   # the reverser
	mb.box(on.call(0.87, 0.855, 0.1), Vector3(0.09, 0.024, 0.03), 0x54575d, 0.4, 0, 0, 0.0, LB)
	# the gauge panel above, leaning back, its face black with brass-coloured screws
	var GB := B * Basis(Vector3(1, 0, 0), 0.42)
	var gc: Vector3 = P.call(0, 3.14, 0.1)
	mb.box(gc + GB * Vector3(0, 0, 0.05), Vector3(0.84, 0.3, 0.1), bk, 0.5, 0, 0, 0.15, GB)
	mb.box(P.call(0, 3.09, 0.24), Vector3(0.84, 0.3, 0.18), bk, 0.5, 0, 0, 0.15, B)
	var gn := GB * Vector3(0, 0, -1)
	var gs := [[0.305, A_40G1, 0.092, -0.9], [0.09, A_40G2, 0.092, 0.7], [-0.12, A_40G3, 0.084, -0.6], [-0.31, A_40G4, 0.074, 0.1]]
	for q in gs:
		var p := gc + GB * Vector3(q[0], 0.022, -0.004)
		mb.gauge(p, gn, q[2], q[1], q[3], 0x9a8c62)
		if q[3] in [-0.9, 0.7]:   # the second, red hand
			var u := gn.cross(Vector3.UP).normalized() * -1.0
			var v := u.cross(gn) * -1.0
			mb.cyl(p + gn * 0.013, p + gn * 0.013 + (u * sin(q[3] + 1.9) + v * cos(q[3] + 1.9)) * q[2] * 0.75, 0.0045, 0xb02a1c, 0.5, 0.0, 4)
	mb.quad(gc + GB * Vector3(0.305, -0.116, -0.004), GB * Vector3(-0.085, 0, 0), GB * Vector3(0, 0.0165, 0), A_40P1, 0.0, 0.4)
	mb.quad(gc + GB * Vector3(0.09, -0.116, -0.004), GB * Vector3(-0.085, 0, 0), GB * Vector3(0, 0.0165, 0), A_40P2, 0.0, 0.4)
	for x in [0.4, 0.2, -0.015, -0.215, -0.4]:
		for y in [0.13, -0.135]:
			mb.cyl(gc + GB * Vector3(x, y, 0), gc + GB * Vector3(x, y, -0.008), 0.009, 0x8a6a50, 0.4, 0.5, 6)
	# the event recorder on top of the stand
	var ec: Vector3 = P.call(0.1, 3.36, 0.26)
	mb.box(ec, Vector3(0.42, 0.13, 0.2), 0x5a5d64, 0.55, 0, 0, 0.1, B)
	mb.quad(ec + B * Vector3(0, 0, -0.102), B * Vector3(-0.205, 0, 0), Vector3(0, 0.06, 0), A_40EVT, 0.0, 0.5)
	# the speed indicator: a dark box on a bracket between the windows, its white dial turned toward him
	var SB := Basis(Vector3(0, 1, 0), 0.1)
	var sc := Vector3(-0.9, 3.36, z1 - 0.2)
	mb.box(sc, Vector3(0.2, 0.21, 0.16), 0x666b75, 0.5, 0, 0, 0.2, SB)
	mb.box(sc + SB * Vector3(0, 0, -0.085), Vector3(0.18, 0.19, 0.01), 0x555a63, 0.5, 0, 0, 0.2, SB)
	mb.gauge(sc + SB * Vector3(0, 0, -0.092), SB * Vector3(0, 0, -1), 0.072, A_40SPD, -2.0, 0x565b64)
	mb.box(sc + Vector3(0, -0.115, 0.03), Vector3(0.28, 0.015, 0.26), 0x7a7e82, 0.45, 0, 0, 0.4)
	mb.cyl(sc + SB * Vector3(0.1, 0, 0), sc + SB * Vector3(0.13, 0, 0), 0.022, rub, 0.5, 0.0, 10)
	mb.cyl(sc + Vector3(0, 0.1, 0.05), Vector3(-0.92, 3.98, z1 - 0.04), 0.012, 0x3a3b3d, 0.6, 0.0, 6)
	for x in [-0.06, 0.06]:
		mb.cyl(sc + Vector3(x, -0.12, 0.05), sc + Vector3(x, -0.4, 0.12), 0.01, 0x7a7e82, 0.5, 0.3, 6)
	# the brake column beyond the stand: the radio, the automatic brake's cream handle, the sander's switch, and the
	# independent brake valve in grey iron with its long red handle
	var CB := Basis(Vector3(0, 1, 0), 0.62)
	var co := Vector3(0.24, 0, 5.2)
	var Q := func(x: float, y: float, z: float) -> Vector3: return co + CB * Vector3(x, y, z)
	mb.box(Q.call(0, (fl + 3.36) / 2, 0.17), Vector3(0.44, 3.36 - fl, 0.34), bk, 0.55, 0, 0, 0.15, CB)
	mb.box(Q.call(0, 3.37, 0.16), Vector3(0.46, 0.03, 0.36), 0x72767e, 0.45, 0, 0, 0.2, CB)
	mb.quad(Q.call(0, 3.23, -0.004), CB * Vector3(-0.21, 0, 0), Vector3(0, 0.08, 0), A_40RAD, 0.12, 0.4)
	mb.quad(Q.call(0.11, 2.86, -0.004), CB * Vector3(-0.07, 0, 0), Vector3(0, 0.047, 0), A_40SAND, 0.0, 0.5)
	mb.cyl(Q.call(0.11, 2.86, 0), Q.call(0.11, 2.84, -0.05), 0.008, st, 0.3, 0.7, 6)
	var ab: Vector3 = Q.call(-0.14, 2.83, 0.0)
	mb.cyl(ab, ab + CB * Vector3(0, 0, -0.03), 0.065, 0x6a4c34, 0.5, 0.3, 16)
	mb.box(ab + CB * Vector3(0, 0.02, -0.06), Vector3(0.05, 0.09, 0.05), st, 0.35, 0, 0, 0.5, CB)
	mb.cyl(ab + CB * Vector3(0, 0.05, -0.07), ab + CB * Vector3(0, 0.13, -0.1), 0.02, st, 0.35, 0.5, 10)
	mb.cyl(ab + CB * Vector3(0, 0.12, -0.1), ab + CB * Vector3(0, 0.31, -0.13), 0.024, 0xc4bda4, 0.4, 0.0, 14, 0.0, 0.03)
	mb.ball(ab + CB * Vector3(0, 0.31, -0.13), 0.03, 0xc4bda4, 0.4)
	mb.box(Q.call(0.03, 2.5, -0.012), Vector3(0.36, 0.5, 0.024), 0x7c8084, 0.5, 6, 0, 0.35, CB)
	var iv: Vector3 = Q.call(0.05, 2.42, -0.12)
	mb.cyl(iv - Vector3(0, 0.17, 0), iv + Vector3(0, 0.1, 0), 0.075, 0x8c9094, 0.5, 0.35, 16)
	mb.cyl(iv + Vector3(0, 0.06, 0), iv + Vector3(0, 0.1, 0), 0.09, 0x9a9ea2, 0.45, 0.35, 16)
	mb.cyl(iv + Vector3(0, 0.1, 0), iv + Vector3(0, 0.15, 0), 0.03, 0x4a4d50, 0.4, 0.5, 10)
	mb.cyl(iv + Vector3(0, 0.15, 0), iv + Vector3(0, 0.2, 0), 0.05, 0x9a9ea2, 0.45, 0.35, 6)
	var i2 := iv + CB * Vector3(-0.12, 0.14, -0.1)
	mb.cyl(iv + Vector3(0, 0.16, 0), i2, 0.02, 0x3a3c40, 0.45, 0.4, 10)
	mb.cyl(i2, i2 + CB * Vector3(-0.2, -0.05, -0.1), 0.022, 0xb0342a, 0.4, 0.0, 12)
	mb.ball(i2 + CB * Vector3(-0.2, -0.05, -0.1), 0.023, 0xb0342a, 0.4)
	for q in [[-0.13, 0.7], [0.19, 0.7], [-0.13, 0.28], [0.19, 0.28]]:
		mb.cyl(Q.call(q[0], 2.0 + q[1], -0.024), Q.call(q[0], 2.0 + q[1], -0.036), 0.016, st, 0.4, 0.5, 6)
	# the heater under his window: a grey box with a sloping lid, its bolts and switch; the hose into the wall
	var hb := Vector3(-1.2, 0, 5.72)
	mb.box(hb + Vector3(0, 2.2, 0.0), Vector3(0.42, 0.7, 0.42), 0x6e706e, 0.6, 6, 0, 0.1)
	mb.box(hb + Vector3(0, 2.6, 0.02), Vector3(0.44, 0.02, 0.48), 0x787a78, 0.5, 6, 0, 0.1, Basis(Vector3(1, 0, 0), -0.32))
	for x in [-0.18, 0.18]:
		for z in [-0.17, 0.17]:
			mb.cyl(hb + Vector3(x, 2.6 + z * 0.33, z), hb + Vector3(x, 2.63 + z * 0.33, z), 0.014, st, 0.4, 0.5, 6)
	mb.cyl(hb + Vector3(-0.08, 2.4, -0.21), hb + Vector3(-0.08, 2.4, -0.225), 0.05, 0x3a3c3e, 0.5, 0.2, 14)
	mb.box(hb + Vector3(-0.08, 2.4, -0.235), Vector3(0.015, 0.05, 0.02), st, 0.4, 0, 0, 0.4)
	mb.cyl(hb + Vector3(0.2, 2.3, 0.05), hb + Vector3(0.34, 2.3, 0.1), 0.05, 0x2c2d2f, 0.7, 0.0, 12)
	mb.box(hb + Vector3(0, 1.91, 0), Vector3(0.44, 0.1, 0.44), 0x55564f, 0.8)
	# seats: black, high-backed, with arm rests, on a post; the heating pipes along the fireman's wall
	for sx in [-1, 1]:
		var sp := Vector3(sx * 1.02, fl, 4.02)
		mb.cyl(sp, sp + Vector3(0, 0.46, 0), 0.05, 0x55585c, 0.45, 0.4, 10)
		mb.box(sp + Vector3(0, 0.54, 0.02), Vector3(0.5, 0.14, 0.5), 0x4a4d53, 0.75)
		mb.box(sp + Vector3(0, 0.98, -0.25), Vector3(0.48, 0.76, 0.12), 0x4a4d53, 0.75, 0, 0, 0, Basis(Vector3(1, 0, 0), 0.1))
		mb.cyl(sp + Vector3(-0.2, 1.36, -0.29), sp + Vector3(0.2, 1.36, -0.29), 0.06, 0x50535a, 0.75, 0.0, 12)
		for ax in [-0.28, 0.28]:
			mb.box(sp + Vector3(ax, 0.8, 0.02), Vector3(0.07, 0.06, 0.38), 0x50535a, 0.7)
	for y in [2.2, 2.3]:
		mb.cyl(Vector3(W - 0.08, y, z0 + 0.1), Vector3(W - 0.08, y, z1 - 0.1), 0.02, 0xa6aaad, 0.4, 0.4, 8)
	# the engine-room door and the electrical cabinet at the back, a fire extinguisher
	mb.box(Vector3(0, 2.9, z0 + 0.03), Vector3(1.7, 2.0, 0.03), tan2, 0.7)
	for x in [-0.42, 0.42]:
		mb.box(Vector3(x, 2.9, z0 + 0.04), Vector3(0.8, 1.92, 0.03), tan, 0.75, 6)
		mb.box(Vector3(x - signf(x) * 0.32, 2.9, z0 + 0.075), Vector3(0.03, 0.2, 0.04), st, 0.4, 0, 0, 0.4)
	mb.cyl(Vector3(1.3, fl, z1 - 0.2), Vector3(1.3, fl + 0.5, z1 - 0.2), 0.08, 0xa8281c, 0.4, 0.1, 14)
	mb.cyl(Vector3(1.3, fl + 0.5, z1 - 0.2), Vector3(1.3, fl + 0.6, z1 - 0.2), 0.03, 0x2a2a2a, 0.5, 0.2, 8)

# ---------- the F7's cab faces, in the right half of the atlas below the GP9's ----------
const A_F7DASH := Rect2(0.5, 0.4375, 0.5, 0.25)        # F7: the engineer's dash panel
const A_F7REC := Rect2(0.5, 0.6875, 0.125, 0.125)      # F7: the Barco speed recorder's face, 0-120
const A_F7PLATE := Rect2(0.625, 0.6875, 0.125, 0.046875)   # F7: the recorder's maker's plate

## the engineer's dash (512 by 256, over 1.2 m by .6 m): pale grey-green steel with screws round its edge, the load
## meter's black arc with its green, yellow and red scale, a plain plate under it, the "GAUGE LIGHTS" plate; the gauges,
## lamps and knobs are put on it as parts
static func _f7_paint(im: Image) -> void:
	var O := Vector2i(512, 448)
	var bg := Color(0.31, 0.31, 0.31)
	im.fill_rect(Rect2i(O, Vector2i(512, 256)), bg)
	_gp_wear(im, Rect2i(O, Vector2i(512, 256)), 53, 0.03)
	for e in [Rect2i(O.x, O.y, 512, 4), Rect2i(O.x, O.y + 252, 512, 4), Rect2i(O.x, O.y, 4, 256), Rect2i(O.x + 508, O.y, 4, 256)]:
		im.fill_rect(e, Color(0.2, 0.2, 0.2))
	for k in 9:
		_dot(im, O + Vector2i(18 + k * 59, 12), 3, Color(0.16, 0.16, 0.16))
		_dot(im, O + Vector2i(18 + k * 59, 244), 3, Color(0.16, 0.16, 0.16))
	# the load meter: a black half-disc, its scale in an arc
	var c := O + Vector2i(96, 92)
	for y in range(-62, 1):
		for x in range(-62, 63):
			var d := sqrt(float(x * x + y * y))
			if d <= 62.0:
				var col := Color(0.06, 0.06, 0.06)
				if d > 40.0 and d < 50.0:
					var a := atan2(-float(y), float(x))   # 0 at the right, PI at the left
					col = Color(0.75, 0.15, 0.1) if a < 0.5 else (Color(0.85, 0.75, 0.2) if a < 1.2 else Color(0.25, 0.6, 0.3))
				im.set_pixel(c.x + x, c.y + y, col)
	im.fill_rect(Rect2i(c.x - 64, c.y, 128, 6), Color(0.06, 0.06, 0.06))
	for k in 9:
		var a := PI * k / 8.0
		im.fill_rect(Rect2i(c.x + int(cos(a) * 36) - 1, c.y - int(sin(a) * 36) - 1, 3, 3), Color(0.85, 0.85, 0.8))
	im.fill_rect(Rect2i(c.x - 1, c.y - 34, 3, 34), Color(0.9, 0.9, 0.86))
	im.fill_rect(Rect2i(O.x + 64, O.y + 116, 64, 30), Color(0.43, 0.43, 0.43))   # the plain plate
	im.fill_rect(Rect2i(O.x + 186, O.y + 52, 66, 18), Color(0.6, 0.6, 0.58))  # GAUGE LIGHTS
	im.fill_rect(Rect2i(O.x + 192, O.y + 57, 54, 4), Color(0.1, 0.1, 0.1))
	im.fill_rect(Rect2i(O.x + 198, O.y + 64, 40, 2), Color(0.3, 0.3, 0.3))
	_dot(im, O + Vector2i(200, 94), 8, Color(0.08, 0.08, 0.08))
	im.fill_rect(Rect2i(O.x + 236, O.y + 206, 40, 26), Color(0.55, 0.42, 0.2))   # the brass bracket
	# the speed recorder's face and its maker's plate
	_dial(im, Rect2i(512, 704, 128, 128), Color(0.95, 0.95, 0.92), Color(0.06, 0.06, 0.06), Color(0.82, 0.1, 0.08), 0.92)
	im.fill_rect(Rect2i(640, 704, 128, 48), Color(0.82, 0.82, 0.8))
	im.fill_rect(Rect2i(644, 708, 120, 40), Color(0.7, 0.7, 0.68))
	for i in 3:
		im.fill_rect(Rect2i(652, 714 + i * 10, 104 - i * 24, 4), Color(0.12, 0.12, 0.12))

## the F7's nose seen through the windshield, lit like the scenery (set `indoor` where it's built so the nose top
## reads red, not the sky): the red nose top falling away and rolling over at the front, the yellow stripe down its
## middle, the upper headlight's housing on it (F7 in engines.js)
const F7_RD := 0x7c1a18
const F7_YL := 0x9c7a10
static func _f7_top(z: float) -> float:
	if z <= 6.5:
		return 3.62 - 0.24 * (z - 5.0) / 1.5
	var s := minf(1.0, (z - 6.5) / 1.0)
	return 1.4 + 1.98 * sqrt(maxf(0.0, 1.0 - s * s * s))
static func _f7_w(z: float) -> float:
	return 3.2 if z <= 6.2 else 3.2 - 2.0 * (1.7 - sqrt(maxf(0.0, 2.89 - (z - 6.2) * (z - 6.2))))
static func _f7_nose(mb: MB) -> void:
	var n := 30
	for k in n:
		var za := 5.0 + 2.45 * k / float(n)
		var zb := 5.0 + 2.45 * (k + 1) / float(n)
		var ya := _f7_top(za)
		var yb := _f7_top(zb)
		var c := Vector3(0, (ya + yb) / 2 - 0.03, (za + zb) / 2)
		var b := Basis(Vector3(1, 0, 0), -atan2(yb - ya, zb - za))
		var wd := _f7_w(c.z) * (0.9 - 0.25 * clampf((c.z - 5.6) / 1.8, 0, 1))
		var ln := Vector2(zb - za, yb - ya).length() + 0.02
		mb.box(c, Vector3(wd, 0.06, ln), F7_RD, 0.8, 0, 0, 0.0, b)
		mb.box(c + b * Vector3(0, 0.032, 0), Vector3(0.62, 0.01, ln), F7_YL, 0.8, 0, 0, 0.0, b)
		mb.box(c + b * Vector3(-0.1, 0.038, 0), Vector3(0.025, 0.01, ln), 0x111111, 0.8, 0, 0, 0.0, b)
		mb.box(c + b * Vector3(0.1, 0.038, 0), Vector3(0.025, 0.01, ln), 0x111111, 0.8, 0, 0, 0.0, b)
	var yU := _f7_top(5.32) + 0.08
	mb.cyl(Vector3(0, yU, 5.15), Vector3(0, yU, 5.49), 0.17, F7_RD, 0.8, 0.0, 20)
	mb.cyl(Vector3(0, yU, 5.49), Vector3(0, yU, 5.53), 0.19, 0x8a8e92, 0.3, 0.7, 20)
	mb.box(Vector3(0, yU - 0.2, 5.32), Vector3(0.66, 0.05, 0.4), F7_YL, 0.8)

## the F7's cab (from a photo of an F unit's cab): pale grey steel all round, the engineer on the right. The two
## windshield panes lean back over the dash in black rubber with round corners, the wipers hanging from their tops,
## the ribbed rubber along their foot. The dash in front of him: the load meter's black arc, a plate, the gauge
## lights plate, two black signal lamps, four gauges in a row (the brake gauge white with a red hand), a row of pink
## lamps, a chrome knob, a brass bracket; the red-handled independent brake reaching across from its valve on the
## right. At his left the control stand: the domed controller with the chrome throttle lever reaching toward him and,
## on it, the Barco speed recorder in its black case; the horn and bell cords with wooden handles hanging in front of
## it; the radio handset on its side. The side window and the door's window on each side, maroon leather seats, the
## engine-room door at the back.
static func _f7(mb: MB, e: Vector3) -> void:
	var fl := 2.62
	var W := 1.48
	var z0 := 2.9
	var wt := 3.95
	var top := 4.42
	var gg := 0x80817f
	var gl := 0x8b8c8a
	var dk := 0x595a58
	var rub := 0x121212
	mb.box(Vector3(0, fl - 0.04, 3.95), Vector3(2 * W, 0.08, 2.2), 0x3e3e3c, 0.9, 6)
	# the ceiling's arch back from the windshield's top, the side walls with their windows, the back wall
	for k in 10:
		var a0 := -PI / 2 + PI * k / 10.0
		var a1 := -PI / 2 + PI * (k + 1) / 10.0
		var p0 := Vector2(W * sin(a0), wt + (top - wt) * cos(a0))
		var p1 := Vector2(W * sin(a1), wt + (top - wt) * cos(a1))
		var cc := (p0 + p1) / 2
		mb.box(Vector3(cc.x, cc.y, (z0 + 4.48) / 2), Vector3((p1 - p0).length() + 0.04, 0.05, 4.48 - z0), gl, 0.75, 6, 0, 0, Basis(Vector3(0, 0, 1), atan2(p1.y - p0.y, p1.x - p0.x)))
		mb.box(Vector3(cc.x, (wt + cc.y) / 2, z0), Vector3(absf(p1.x - p0.x) + 0.01, cc.y - wt + 0.02, 0.05), gg, 0.75, 6)
	mb.box(Vector3(0, top - 0.04, 3.7), Vector3(0.3, 0.04, 0.3), 0xf6f0dc, 0.3, 0, 0.9)
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, z0, 4.98, fl, wt, [[3.93, 4.51, 3.57, 4.1], [3.02, 3.38, 3.36, 3.94]], gg, 0.75, 6, 0.05, rub)
		mb.box(Vector3(sx * (W - 0.005), 3.83, 4.22), Vector3(0.05, 0.54, 0.03), 0xb4b9bc, 0.3, 0, 0, 0.7)   # the sliding sash's bar
		mb.box(Vector3(sx * (W - 0.06), 3.5, 4.2), Vector3(0.1, 0.05, 0.75), 0x2a2a2a, 0.8)                # the arm rest
		for z in [2.98, 3.42]:
			mb.box(Vector3(sx * (W - 0.008), (fl + 4.0) / 2, z), Vector3(0.02, 4.0 - fl - 0.1, 0.02), dk, 0.7)
	wall(mb, "z", z0, -W, W, fl, wt, [], gg, 0.75, 6, 0.05, rub)
	mb.box(Vector3(0.1, (fl + 3.9) / 2, z0 + 0.03), Vector3(0.66, 3.9 - fl, 0.02), dk, 0.7)
	mb.box(Vector3(0.1, (fl + 3.9) / 2, z0 + 0.035), Vector3(0.62, 3.9 - fl - 0.04, 0.02), gg, 0.75, 6)
	mb.box(Vector3(0.36, 3.2, z0 + 0.07), Vector3(0.04, 0.14, 0.05), 0xb4b9bc, 0.3, 0, 0, 0.7)
	# the windshield: a sloping wall from its foot (z 5.0, y 3.62) up to the ceiling, two panes in it
	var tn := Vector3(0, 0.7, -0.55).normalized()   # up the slope
	var nn := Vector3(0, 0.55, 0.7).normalized()    # out of it, forward and up
	var B := Basis(Vector3(1, 0, 0), tn, nn)
	var o := Vector3(0, 3.62, 5.0)
	var L := 0.89
	var t0 := 0.073
	var t1 := 0.855
	var wp := func(x: float, t: float) -> Vector3: return o + Vector3(x, 0, 0) + tn * t
	for piece in [[-W, W, 0.0, t0], [-W, W, t1, L], [-0.107, 0.107, t0, t1], [-W, -1.213, t0, t1], [1.213, W, t0, t1]]:
		var c: Vector3 = wp.call((piece[0] + piece[1]) / 2, (piece[2] + piece[3]) / 2) - nn * 0.03
		mb.box(c, Vector3(piece[1] - piece[0], piece[3] - piece[2], 0.05), gl, 0.75, 6, 0, 0, B)
	for sx in [-1, 1]:
		var xa: float = sx * 0.107
		var xb: float = sx * 1.213
		var xm := (xa + xb) / 2
		for t in [t0, t1]:
			mb.box(wp.call(xm, t) - nn * 0.01, Vector3(absf(xb - xa), 0.03, 0.04), rub, 0.6, 0, 0, 0, B)
		for x in [xa, xb]:
			mb.box(wp.call(x, (t0 + t1) / 2) - nn * 0.01, Vector3(0.03, t1 - t0, 0.04), rub, 0.6, 0, 0, 0, B)
		for x in [xa, xb]:   # round the panes' corners
			for t in [t0, t1]:
				var ix: float = x + (0.05 if x == min(xa, xb) else -0.05)
				var it: float = t + (0.05 if t == t0 else -0.05)
				mb.box(wp.call(ix, it) - nn * 0.01, Vector3(0.09, 0.09, 0.045), rub, 0.6, 0, 0, 0, B * Basis(Vector3(0, 0, 1), PI / 4))
		_wiper(wp.call(xm - sx * 0.15, t1 - 0.02) + nn * 0.05, Vector3(1, 0, 0), -tn, 0.62, sx * 0.1, -sx * 0.7)
		_pane(wp.call(xm, (t0 + t1) / 2) + nn * 0.03, absf(xb - xa), t1 - t0)
	# the windshield's foot: a ledge of ribbed rubber over the dash
	mb.box(Vector3(0, 3.6, 4.96), Vector3(2 * W, 0.05, 0.1), rub, 0.7)
	for k in 40:
		mb.box(Vector3(-1.4 + k * 0.071, 3.628, 4.93), Vector3(0.03, 0.012, 0.03), 0x2a2a2a, 0.7)
	# the dash: the engineer's panel with its gauges, the fireman's plain
	var dz := 4.93
	mb.box(Vector3(0, 3.27, dz + 0.04), Vector3(2 * W, 0.66, 0.06), gg, 0.7, 6)
	mb.quad(Vector3(-0.82, 3.27, dz), Vector3(-0.6, 0, 0), Vector3(0, 0.3, 0), A_F7DASH, 0.0, 0.5)
	var dp := func(u: float, v: float) -> Vector3: return Vector3(-0.22 - u * 1.2, 3.57 - v * 0.6, dz)
	var faces := [A_GPG3, A_GPG3, A_GPG4, A_GPG3]
	for k in 4:
		mb.gauge(dp.call(0.47 + k * 0.105, 0.6), Vector3(0, 0, -1), 0.05, faces[k], [0.3, 1.1, -0.4, 0.6][k], 0x2a2c2a)
	for k in 2:
		mb.cyl(dp.call(0.71 + k * 0.1, 0.35), dp.call(0.71 + k * 0.1, 0.35) + Vector3(0, 0, -0.03), 0.04, 0x0e0e0e, 0.2, 0.2, 14)
	for k in 7:
		_btn(mb, dp.call(0.45 + k * 0.06 + (0.03 if k > 3 else 0.0), 0.86), Vector3(0, 0, -1), 0.016, 0xe05a8a, 0.35)
	var kn: Vector3 = dp.call(0.12, 0.84)
	mb.cyl(kn, kn + Vector3(0, 0, -0.02), 0.05, 0xc8cacc, 0.25, 0.9, 16)
	mb.cyl(kn + Vector3(0, 0, -0.02), kn + Vector3(0, 0, -0.05), 0.025, 0xeeeeea, 0.4, 0.1, 12)
	mb.box(Vector3(-1.0, 3.14, dz - 0.05), Vector3(0.12, 0.1, 0.1), 0x151515, 0.5, 0, 0, 0.3)   # the independent brake
	mb.cyl(Vector3(-1.0, 3.14, dz - 0.1), Vector3(-0.72, 3.13, dz - 0.16), 0.022, 0x151515, 0.5, 0.3, 8)
	mb.cyl(Vector3(-0.85, 3.13, dz - 0.13), Vector3(-0.66, 3.13, dz - 0.17), 0.03, 0xb0141a, 0.4, 0.1, 10)
	mb.box(Vector3(-1.32, 3.0, 4.78), Vector3(0.24, 0.6, 0.3), 0x2a2a2a, 0.6)   # its valve body
	# the control stand at his left: the domed controller, the throttle lever, the speed recorder in its black case
	var sc := Vector3(0.0, fl, 4.68)
	mb.box(sc + Vector3(0, 0.3, 0), Vector3(0.46, 0.6, 0.42), gg, 0.6, 6)
	mb.cyl(sc + Vector3(0, 0.6, 0), sc + Vector3(0, 0.78, 0), 0.24, gl, 0.5, 0.15, 24)
	mb.cyl(sc + Vector3(0, 0.78, 0), sc + Vector3(0, 0.84, 0), 0.2, gl, 0.5, 0.15, 24)
	mb.box(sc + Vector3(0, 0.845, -0.02), Vector3(0.3, 0.01, 0.06), 0x1a1a1a, 0.6)
	mb.cyl(sc + Vector3(-0.05, 0.74, -0.12), sc + Vector3(-0.36, 0.75, -0.2), 0.022, 0xc8cacc, 0.2, 0.9, 10)
	mb.ball(sc + Vector3(-0.37, 0.75, -0.2), 0.03, 0xdedede, 0.3, 0.5)
	var rc := sc + Vector3(-0.02, 1.08, 0.12)
	mb.box(rc, Vector3(0.32, 0.46, 0.14), 0x151617, 0.4, 0, 0, 0.2)
	mb.gauge(rc + Vector3(0.02, -0.04, -0.075), Vector3(0, 0, -1), 0.11, A_F7REC, -0.5, 0xcfd2d4)
	mb.quad(rc + Vector3(0, 0.18, -0.072), Vector3(-0.13, 0, 0), Vector3(0, 0.045, 0), A_F7PLATE, 0.0, 0.4)
	mb.cyl(rc + Vector3(0.09, -0.19, -0.07), rc + Vector3(0.09, -0.19, -0.1), 0.03, 0x111111, 0.5, 0.0, 12)
	mb.box(sc + Vector3(0.26, 0.95, -0.05), Vector3(0.06, 0.24, 0.1), 0x111111, 0.5)   # the radio handset
	# the horn and bell cords from the ceiling, wooden handles on them
	for k in 2:
		var cx := -0.2 - k * 0.14
		var cz := 4.55
		var hy := 3.42 - k * 0.12
		mb.cyl(Vector3(cx, top - 0.05, cz), Vector3(cx, hy + 0.15, cz), 0.004, 0xb8b4a8, 0.8, 0.0, 5)
		mb.cyl(Vector3(cx, hy + 0.15, cz), Vector3(cx, hy - 0.12, cz), 0.025, 0x6a3a1e, 0.5, 0.0, 10)
		mb.cyl(Vector3(cx, hy - 0.12, cz), Vector3(cx, hy - 0.32, cz), 0.004, 0xb8b4a8, 0.8, 0.0, 5)
	# the seats: maroon leather on pedestals
	for sx in [-1, 1]:
		var sp := Vector3(sx * 0.68, fl, 3.75)
		mb.cyl(sp, sp + Vector3(0, 0.45, 0), 0.05, 0x2a2a2a, 0.4, 0.6, 10)
		mb.box(sp + Vector3(0, 0.53, 0), Vector3(0.5, 0.13, 0.48), 0x7a2228, 0.55)
		mb.box(sp + Vector3(0, 0.9, -0.26), Vector3(0.5, 0.62, 0.12), 0x7a2228, 0.55, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.12))

# ---------- the TGV's cab faces ----------
const A_71DMI := Rect2(0.625, 0.8125, 0.125, 0.0859375)      # Class 710: the driver's screen, a speed dial and the line ahead
const A_71TMS := Rect2(0.75, 0.8125, 0.125, 0.0859375)       # Class 710: the train management screen, four cars and their doors
const A_71CCTV := Rect2(0.875, 0.8125, 0.125, 0.0859375)     # Class 710: the platform cameras' screen
const A_71LINT := Rect2(0.625, 0.8984375, 0.25, 0.046875)    # Class 710: the number and top speed over the windscreen
const A_71SW := Rect2(0.875, 0.8984375, 0.125, 0.1015625)    # Class 710: the panel of rotary switches at the left
const A_71POD := Rect2(0.625, 0.9453125, 0.125, 0.0546875)   # Class 710: the radio's display and keys on the right-hand pod
const A_71BTN := Rect2(0.75, 0.9453125, 0.125, 0.0546875)    # Class 710: a panel of coloured push buttons

static func _c71_paint(im: Image) -> void:
	var ink := Color(0.86, 0.9, 0.94)
	var bg := Color(0.05, 0.08, 0.13)
	for k in 3:
		im.fill_rect(Rect2i(640 + k * 128, 832, 128, 88), Color(0.03, 0.03, 0.04))
		im.fill_rect(Rect2i(644 + k * 128, 836, 120, 80), bg)
	# the driver's screen: the speed dial with its figure in the middle, a planning strip of the line ahead
	var c := Vector2(686, 876)
	for y in range(838, 915):
		for x in range(646, 726):
			var d := Vector2(x, y).distance_to(c)
			var a := fposmod(atan2(x - c.x, -(y - c.y)) + PI, TAU) / TAU
			if a < 0.12 or a > 0.88:
				continue
			var t := (a - 0.12) / 0.76
			if d > 34 and d < 37:
				im.set_pixel(x, y, Color(0.3, 0.8, 0.4) if t < 0.7 else Color(0.35, 0.4, 0.46))
			elif d > 26 and d < 33 and absf(fmod(t * 12.0 + 0.5, 1.0) - 0.5) < 0.08:
				im.set_pixel(x, y, ink)
	_dot(im, Vector2i(c), 9, ink)
	im.fill_rect(Rect2i(684, 872, 5, 9), bg)
	for k in 5:
		im.fill_rect(Rect2i(732, 842 + k * 14, 26 - (k * 7) % 15, 4), Color(0.2, 0.42, 0.72) if k % 2 == 0 else ink)
	# the train management screen: a title, the four cars with their doors green, two lines of text, soft keys
	im.fill_rect(Rect2i(772, 836, 120, 11), Color(0.12, 0.26, 0.5))
	im.fill_rect(Rect2i(776, 840, 44, 3), ink)
	for k in 4:
		im.fill_rect(Rect2i(776 + k * 28, 854, 25, 14), Color(0.66, 0.7, 0.74))
		for q in 2:
			im.fill_rect(Rect2i(780 + k * 28 + q * 11, 856, 6, 10), Color(0.15, 0.7, 0.3))
	for k in 3:
		im.fill_rect(Rect2i(776, 876 + k * 8, 86 - k * 22, 3), ink * 0.8)
	for k in 5:
		im.fill_rect(Rect2i(775 + k * 23, 904, 19, 9), Color(0.2, 0.32, 0.5))
	# the platform cameras: four grey pictures, the platform edge a yellow line across each
	for k in 4:
		var x0 := 902 + (k % 2) * 59
		var y0 := 839 + (k / 2) * 38
		im.fill_rect(Rect2i(x0, y0, 56, 35), Color(0.16, 0.18, 0.2))
		im.fill_rect(Rect2i(x0, y0, 56, 11), Color(0.34, 0.38, 0.42))
		for q in 28:
			im.fill_rect(Rect2i(x0 + q * 2, y0 + 30 - q / 2, 2, 2), Color(0.85, 0.72, 0.2))
	# over the windscreen: the unit and car numbers, the top speed
	im.fill_rect(Rect2i(640, 920, 256, 48), Color(0.3, 0.31, 0.31))
	var dk := Color(0.1, 0.11, 0.12)
	_gp_text(im, Vector2i(650, 926), "710 122", 2, dk)
	_gp_text(im, Vector2i(650, 946), "432122", 2, dk)
	_gp_text(im, Vector2i(740, 926), "MAX SPEED", 2, dk)
	_gp_text(im, Vector2i(740, 946), "120KM/H", 2, dk)
	# the panel of rotary switches: grey knobs with a white pointer, a ring of ticks, a label over each
	im.fill_rect(Rect2i(896, 920, 128, 104), Color(0.15, 0.19, 0.22))
	for row in 3:
		for col in 3:
			var p := Vector2i(918 + col * 42, 940 + row * 34)
			_dot(im, p, 12, Color(0.62, 0.66, 0.68))
			_dot(im, p, 10, Color(0.15, 0.19, 0.22))
			_dot(im, p, 7, Color(0.05, 0.05, 0.06))
			im.fill_rect(Rect2i(p.x - 1, p.y - 7, 2, 7), ink)
			im.fill_rect(Rect2i(p.x - 10, p.y - 18, 20, 3), ink)
	# the radio: a bright blue display over two rows of keys
	im.fill_rect(Rect2i(640, 968, 128, 56), Color(0.12, 0.14, 0.16))
	im.fill_rect(Rect2i(648, 973, 74, 27), Color(0.2, 0.42, 0.72))
	for k in 3:
		im.fill_rect(Rect2i(653, 977 + k * 7, 52 - k * 13, 3), Color(0.05, 0.12, 0.25))
	for k in 9:
		im.fill_rect(Rect2i(646 + k * 13, 1006, 10, 11), Color(0.55, 0.6, 0.63) if k % 4 else Color(0.2, 0.75, 0.35))
	for k in 6:
		im.fill_rect(Rect2i(730 + (k % 3) * 12, 975 + (k / 3) * 13, 9, 9), Color(0.55, 0.6, 0.63))
	# coloured push buttons in black bezels with a white label over each
	im.fill_rect(Rect2i(768, 968, 128, 56), Color(0.13, 0.16, 0.18))
	var bc := [Color(0.95, 0.75, 0.1), Color(0.95, 0.5, 0.1), Color(0.85, 0.12, 0.1), Color(0.25, 0.5, 0.95), Color(0.2, 0.7, 0.35), Color(0.9, 0.9, 0.88)]
	for row in 2:
		for col in 5:
			var p := Vector2i(782 + col * 25, 984 + row * 27)
			_dot(im, p, 9, Color(0.03, 0.03, 0.03))
			_dot(im, p, 7, bc[(row * 5 + col * 2) % 6])
			im.fill_rect(Rect2i(p.x - 8, p.y - 14, 16, 2), ink)

## London Overground Class 710, from two photos of 710 261's cab: the driver left of the middle under a big raked
## windscreen with a navy blind across its top; the slate desk wrapped round him: at his left a panel of rotary
## switches and two screens turned toward him over a sloping panel, and below them the arm-rest console with the
## power/brake controller; two screens in front with a row of buttons under them; at the right a raised pod with the
## handset on its curly lead, the radio and its keys; beyond it the second side's console with two cup holders over
## grey cupboards, the red fire extinguisher under it; pale grey walls and thick pillars, the quarter lights raked like
## the outside's, white ceiling with loudspeakers and the number and top speed on the lintel; the navy seat on its bellows.
const C71_P := [[0, 1.5], [0.04, 1.7], [0.1, 1.88], [0.45, 2.5], [0.8, 2.99], [1.15, 3.37], [1.55, 3.63], [2.1, 3.8]]   # the outside's roof line

static func _class710(mb: MB, e: Vector3) -> void:
	var zt := e.z + 1.75             # the front of the nose (the outside's zt)
	var P := func(x: float, y: float, d: float) -> Vector3: return Vector3(x, y, zt - d)
	var top := func(d: float) -> float: return 3.8 if d >= 2.1 else _pchip(C71_P, d)
	var fl := e.y - 1.3
	var W := 1.3
	var dB := 2.75
	var wall_c := 0x7c8182
	var pale := 0x8b9091
	var white := 0xa2a5a4
	var slate := 0x55595d
	var edge := 0x656a6e
	var blk := 0x1c1f22
	var grey := 0x747b7d
	var navy := 0x454960
	# a board of width w from a to b (in the y-z plane, or skewed), its thickness across
	var strip := func(a: Vector3, b: Vector3, w: float, th: float, col: int, rough: float) -> void:
		var f := (b - a).normalized()
		var r := Vector3.UP.cross(f).normalized()
		mb.box((a + b) / 2, Vector3(w, th, a.distance_to(b) + 0.01), col, rough, 0, 0, 0, Basis(r, f.cross(r), f))
	# a panel turned by yaw toward the driver and leaning back by lean: a slate case with a painted face
	var panel := func(c: Vector3, yaw: float, lean: float, w: float, h: float, rect, em: float, depth: float, col: int) -> Basis:
		var B := Basis(Vector3.UP, yaw) * Basis(Vector3.RIGHT, lean)
		mb.box(c - B * Vector3(0, 0, -depth / 2), Vector3(w + 0.03, h + 0.03, depth), col, 0.55, 0, 0, 0, B)
		if rect != null:
			mb.quad(c + B * Vector3(0, 0, -0.004), B * Vector3(-w / 2, 0, 0), B * Vector3(0, h / 2, 0), rect, em)
		return B
	# ---- the shell ----
	mb.box(P.call(0, fl - 0.04, (0.2 + dB) / 2), Vector3(2 * W, 0.08, dB - 0.2), 0x4a4e50, 0.9)
	mb.box(P.call(0, 3.62, (1.62 + dB) / 2), Vector3(2 * W, 0.05, dB - 1.62), white, 0.7)
	for x in [-0.43, 0.43]:   # the ceiling's panel seams
		mb.box(P.call(x, 3.592, 2.2), Vector3(0.012, 0.006, 1.0), 0x8d9090, 0.8)
	mb.box(P.call(0, 3.59, 2.45), Vector3(0.8, 0.02, 0.22), 0xfffcf2, 0.3, 0, 1.0)
	for k in 4:   # the loudspeakers' perforated discs
		var sc: Vector3 = P.call(0.45 - k * 0.24, 3.592, 1.78)
		mb.cyl(sc, sc - Vector3(0, 0.008, 0), 0.085, 0x8f9292, 0.8, 0.0, 20)
		for q in 12:
			var a := q * TAU / 12
			mb.box(sc + Vector3(cos(a) * 0.055, -0.01, sin(a) * 0.055), Vector3(0.012, 0.004, 0.012), 0x3a3c3e, 0.9)
	# the lintel over the glass, leaning with the windscreen, lettered
	var l0: Vector3 = P.call(0, top.call(1.02) - 0.08, 1.02)
	var l1: Vector3 = P.call(0, 3.62, 1.64)
	strip.call(l0, l1, 2 * W, 0.05, white, 0.7)
	var ln := (l1 - l0).normalized()
	var lnn := Vector3(0, ln.z, -ln.y).normalized()
	if lnn.y > 0:
		lnn = -lnn
	mb.quad(l0.lerp(l1, 0.36) + lnn * 0.03, Vector3(-0.56, 0, 0), ln * 0.105, A_71LINT, 0.12)
	# the windscreen: thick pale pillars following the rake, black rubber, the navy blind drawn down over its top
	var g0: Vector3 = P.call(0, top.call(0.14), 0.14)
	var g1: Vector3 = P.call(0, top.call(1.05), 1.05)
	var prev := 0.12
	for k in 7:
		var d := 0.12 + (1.16 - 0.12) * (k + 1) / 7.0
		for sx in [-1, 1]:
			var xa := 1.02 + 0.12 * minf(prev, 1.0)
			var xb := 1.02 + 0.12 * minf(d, 1.0)
			strip.call(P.call(sx * (xa + 0.05), top.call(prev) - 0.1, prev + 0.02), P.call(sx * (xb + 0.05), top.call(d) - 0.1, d + 0.02), 0.2, 0.14, pale, 0.7)
			strip.call(P.call(sx * (xa - 0.06), top.call(prev) - 0.05, prev), P.call(sx * (xb - 0.06), top.call(d) - 0.05, d), 0.04, 0.05, blk, 0.6)
		prev = d
	mb.box(g0 + Vector3(0, -0.04, 0), Vector3(2.1, 0.06, 0.1), blk, 0.7)
	var bl0: Vector3 = P.call(0, top.call(0.74) - 0.09, 0.74)
	var bl1: Vector3 = P.call(0, top.call(1.06) - 0.09, 1.06)
	strip.call(bl0, bl1, 2.08, 0.012, 0x363a4e, 0.95)
	mb.cyl(bl0 + Vector3(-1.04, 0, 0), bl0 + Vector3(1.04, 0, 0), 0.014, 0x15181f, 0.5, 0.2, 8)
	mb.cyl(bl1 + Vector3(-1.05, -0.02, 0), bl1 + Vector3(1.05, -0.02, 0), 0.04, 0x15181f, 0.6, 0.0, 12)
	var gv := (g1 - g0).normalized()
	var gn := Vector3(1, 0, 0).cross(gv)
	_wiper(g0 + Vector3(-0.3, 0.02, 0) - gn * 0.02, Vector3(1, 0, 0), gv, 0.9, -0.55, 1.05)
	_pane((g0 + g1) / 2 - gn * 0.02, 2.0, (g1 - g0).length())
	# side walls with the quarter lights, their front edge the raked pillar; the corners beside the desk; the doors behind
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zt - dB, zt - 0.62, fl, 3.66, [[zt - 1.72, zt - 0.8, 2.12, 3.14]], wall_c, 0.7, 0, 0.06, 0x2a2d30)
		strip.call(P.call(sx * (W - 0.05), 1.98, 0.5), P.call(sx * (W - 0.05), 3.3, 1.42), 0.1, 0.34, pale, 0.7)   # the wide pillar round the quarter light
		mb.box(P.call(sx * 1.2, 1.5, 0.42), Vector3(0.05, 1.3, 0.62), wall_c, 0.7, 0, 0, 0, Basis(Vector3.UP, -sx * 0.32))
		mb.box(P.call(sx * (W - 0.03), 1.62, 0.6), Vector3(0.1, 1.3, 0.8), wall_c, 0.7)      # behind the foot of the pillar
		strip.call(P.call(sx * (W - 0.01), 1.9, 0.36), P.call(sx * (W - 0.01), 3.2, 1.12), 0.05, 0.42, pale, 0.7)
		mb.box(P.call(sx * (W - 0.05), 3.5, 1.9), Vector3(0.2, 0.05, 1.7), white, 0.7, 0, 0, 0, Basis(Vector3(0, 0, 1), sx * 0.8))
		mb.box(P.call(sx * (W - 0.045), 1.85, 1.95), Vector3(0.03, 0.3, 0.1), blk, 0.6)      # the door release in its black plate
		_btn(mb, P.call(sx * (W - 0.06), 1.9, 1.95), Vector3(-sx, 0, 0), 0.02, 0xc8ccd0, 0.1)
		mb.box(P.call(sx * (W - 0.045), 2.3, 1.95), Vector3(0.025, 0.12, 0.12), 0xb4b6b4, 0.5)   # a socket
		for d in [1.84, 2.62]:
			mb.box(P.call(sx * (W - 0.035), (fl + 3.3) / 2, d), Vector3(0.012, 3.3 - fl, 0.014), 0x4a4e50, 0.8)
	var pb: Vector3 = P.call(-(W - 0.05), 2.62, 1.95)   # the red plunger on the right-hand wall
	mb.box(pb, Vector3(0.03, 0.16, 0.12), blk, 0.6)
	mb.cyl(pb, pb + Vector3(0.07, 0, 0), 0.03, 0xd01c14, 0.4, 0.0, 14)
	wall(mb, "z", zt - dB, -W, W, fl, 3.62, [[-0.4, 0.4, fl, fl + 2.0]], wall_c, 0.7)
	mb.box(P.call(0, fl + 1.0, dB - 0.02), Vector3(0.79, 2.0, 0.04), 0x6e7475, 0.6)
	mb.box(P.call(0, fl + 1.5, dB - 0.05), Vector3(0.34, 0.6, 0.02), 0x1a2228, 0.1, 0, 0, 0.3)
	mb.box(P.call(0.3, fl + 1.0, dB - 0.07), Vector3(0.04, 0.16, 0.05), STEEL, 0.3, 0, 0, 0.8)
	# ---- the desk ----
	mb.box(P.call(0, 1.9, 0.36), Vector3(2.0, 0.05, 0.46), slate, 0.75)                              # the top, under the glass
	mb.box(P.call(-0.1, 1.42, 0.62), Vector3(2.3, 0.86, 0.06), slate, 0.8)                            # the desk front, down to the foot well
	mb.box(P.call(-0.1, 1.05, 0.6), Vector3(2.3, 0.5, 0.05), 0x404447, 0.85)
	mb.box(P.call(0.98, 1.66, 0.86), Vector3(0.6, 0.62, 0.3), slate, 0.8, 0, 0, 0, Basis(Vector3.UP, 0.7))   # the desk carried round the corner
	# in front of him: two screens in one long fascia, switches at its left, buttons along its foot
	var fc: Vector3 = P.call(0.3, 1.86, 0.72)
	var FB: Basis = panel.call(fc, 0.0, 0.5, 0.86, 0.34, null, 0.0, 0.12, slate)
	var on := func(c: Vector3, B: Basis, x: float, y: float) -> Vector3: return c + B * Vector3(-x, y, -0.006)   # x to his right
	var fn := FB * Vector3(0, 0, -1)
	for k in 2:
		var q: Vector3 = on.call(fc, FB, -0.12 + k * 0.3, 0.035)
		mb.box(q, Vector3(0.25, 0.2, 0.012), blk, 0.4, 0, 0, 0, FB)
		mb.quad(q + fn * 0.009, FB * Vector3(-0.112, 0, 0), FB * Vector3(0, 0.086, 0), A_71DMI if k == 0 else A_71TMS, 0.6)
	mb.quad(on.call(fc, FB, -0.355, 0.03), FB * Vector3(-0.06, 0, 0), FB * Vector3(0, 0.1, 0), A_71BTN, 0.35)
	for k in 7:
		_btn(mb, on.call(fc, FB, -0.2 + k * 0.075, -0.125), fn, 0.02 if k == 5 else 0.013, [0xf0a020, 0xe87818, 0x2a2c2e, 0xf0a020, 0xe87818, 0xf4c81c, 0x2a2c2e][k], 0.25)
	var em: Vector3 = on.call(fc, FB, 0.375, 0.1)                                                    # the red isolating switch
	mb.cyl(em, em + fn * 0.03, 0.034, 0xc8201a, 0.4, 0.0, 14)
	mb.box(em + fn * 0.036, Vector3(0.012, 0.06, 0.012), 0xe03a30, 0.4, 0, 0, 0, FB)
	mb.cyl(on.call(fc, FB, 0.375, 0.0), on.call(fc, FB, 0.375, 0.0) + fn * 0.025, 0.018, 0x1a1c1e, 0.5, 0.0, 12)
	# at his left: rotary switches and two screens turned in over a sloping panel; the arm-rest console and controller
	panel.call(P.call(1.06, 2.16, 1.22), 1.2, 0.12, 0.26, 0.32, A_71SW, 0.2, 0.12, edge)
	panel.call(P.call(0.98, 2.17, 0.95), 0.95, 0.12, 0.25, 0.3, A_71CCTV, 0.4, 0.12, slate)
	panel.call(P.call(0.8, 2.15, 0.76), 0.55, 0.12, 0.24, 0.28, A_71TMS, 0.45, 0.12, slate)
	var lb: Basis = panel.call(P.call(0.96, 1.86, 1.12), 1.1, 0.75, 0.42, 0.24, null, 0.0, 0.06, edge)
	mb.quad(P.call(0.96, 1.86, 1.12) + lb * Vector3(0.1, 0.0, -0.005), lb * Vector3(-0.09, 0, 0), lb * Vector3(0, 0.05, 0), A_71BTN, 0.35)
	mb.quad(P.call(0.96, 1.86, 1.12) + lb * Vector3(-0.1, 0.0, -0.005), lb * Vector3(-0.085, 0, 0), lb * Vector3(0, 0.085, 0), A_71POD, 0.5)
	mb.box(P.call(1.06, 1.66, 1.35), Vector3(0.46, 0.1, 0.9), grey, 0.7)                              # the console, its rounded nose, the leg below
	mb.box(P.call(1.06, 1.715, 1.35), Vector3(0.42, 0.02, 0.86), 0x4d565b, 0.6)
	mb.box(P.call(1.14, 1.36, 1.3), Vector3(0.3, 0.52, 0.8), grey, 0.75)
	var cc: Vector3 = P.call(0.95, 1.73, 1.3)
	mb.box(cc, Vector3(0.1, 0.014, 0.3), blk, 0.6)
	mb.cyl(cc + Vector3(0, 0, 0.03), cc + Vector3(0, 0.12, 0.06), 0.014, 0x9aa0a4, 0.3, 0.8, 8)
	mb.cyl(cc + Vector3(-0.055, 0.13, 0.062), cc + Vector3(0.055, 0.13, 0.062), 0.024, 0x101214, 0.5, 0.0, 12)
	mb.box(P.call(0.98, 1.755, 1.6), Vector3(0.13, 0.05, 0.3), 0x16181a, 0.8)                         # the arm rest
	# at his right: the raised pod turned in, the black handset on its curly lead, the radio and its keys
	var pc: Vector3 = P.call(-0.3, 1.92, 0.8)
	var PB: Basis = panel.call(pc, -0.5, 0.55, 0.42, 0.42, null, 0.0, 0.16, slate)
	var pn := PB * Vector3(0, 0, -1)
	mb.quad(on.call(pc, PB, -0.12, 0.07), PB * Vector3(-0.075, 0, 0), PB * Vector3(0, 0.075, 0), A_71BTN, 0.35)
	mb.quad(on.call(pc, PB, 0.13, 0.05), PB * Vector3(-0.07, 0, 0), PB * Vector3(0, 0.11, 0), A_71POD, 0.8)
	mb.box(on.call(pc, PB, -0.13, -0.11), Vector3(0.07, 0.1, 0.012), blk, 0.5, 0, 0, 0, PB)
	_btn(mb, on.call(pc, PB, -0.05, -0.13), pn, 0.014, 0xd01c14, 0.3)
	var hs: Vector3 = on.call(pc, PB, 0.015, 0.0) + pn * 0.045
	mb.box(hs, Vector3(0.048, 0.24, 0.035), 0x101214, 0.3, 0, 0, 0, PB)
	for y in [-0.1, 0.1]:
		mb.box(hs + PB * Vector3(0, y, 0.012), Vector3(0.062, 0.065, 0.05), 0x101214, 0.3, 0, 0, 0, PB)
	var ca := hs + PB * Vector3(0, -0.13, 0)
	var cp := ca
	for k in 26:   # the curly lead, hanging in a loop and back up to the desk
		var u := (k + 1) / 26.0
		var q := ca + Vector3(-0.02 - 0.09 * u, -0.42 * sin(u * PI) + 0.04 * u, -0.05 * sin(u * PI)) + Vector3(cos(k * 2.1), 0, sin(k * 2.1)) * 0.008
		mb.cyl(cp, q, 0.005, 0x1a1c1e, 0.6, 0.0, 5)
		cp = q
	# the second side: the slate console with two cup holders and a tray, cupboards under it, the fire extinguisher
	mb.box(P.call(-0.92, 1.78, 0.95), Vector3(0.72, 0.09, 0.86), edge, 0.6)
	mb.box(P.call(-0.92, 1.74, 1.39), Vector3(0.72, 0.13, 0.05), slate, 0.6)
	mb.box(P.call(-1.0, 1.832, 0.74), Vector3(0.44, 0.02, 0.3), slate, 0.6)
	for k in 2:
		var cu: Vector3 = P.call(-0.74 - k * 0.2, 1.822, 1.24)
		mb.cyl(cu, cu + Vector3(0, 0.012, 0), 0.066, 0x4d575e, 0.5, 0.0, 20)
		mb.cyl(cu + Vector3(0, 0.012, 0), cu + Vector3(0, 0.014, 0), 0.054, 0x0c0e10, 0.8, 0.0, 20)
	mb.box(P.call(-1.04, 1.42, 0.98), Vector3(0.5, 0.64, 0.72), grey, 0.75)
	mb.box(P.call(-1.06, 1.46, 1.35), Vector3(0.36, 0.44, 0.02), 0x878d8e, 0.7)
	for k in 6:
		mb.box(P.call(-1.06, 1.3 + k * 0.022, 1.362), Vector3(0.2, 0.008, 0.006), 0x2e3234, 0.9)
	_btn(mb, P.call(-0.92, 1.6, 1.362), Vector3(0, 0, -1), 0.012, 0x3a3e40)
	var ex: Vector3 = P.call(-0.68, fl, 1.18)
	mb.cyl(ex, ex + Vector3(0, 0.4, 0), 0.075, 0xc4181a, 0.35, 0.1, 16)
	mb.cyl(ex + Vector3(0, 0.4, 0), ex + Vector3(0, 0.45, 0), 0.075, 0xc4181a, 0.35, 0.1, 16, 0.0, 0.03)
	mb.cyl(ex + Vector3(0, 0.45, 0), ex + Vector3(0, 0.53, 0), 0.022, 0x1a1a1a, 0.5, 0.2, 10)
	mb.box(ex + Vector3(0, 0.22, -0.074), Vector3(0.09, 0.16, 0.008), 0xf0ead8, 0.6)
	mb.cyl(ex + Vector3(0, 0.5, 0), ex + Vector3(0.09, 0.2, -0.02), 0.012, 0x141414, 0.7, 0.0, 6)
	# the foot rest: chequer plate on a black frame, the vigilance pedal on it
	mb.box(P.call(e.x, fl + 0.1, 0.92), Vector3(0.6, 0.03, 0.42), 0x4a4e50, 0.6, 0, 0, 0.4, Basis(Vector3.RIGHT, -0.32))
	for k in 5:
		for q in 7:
			mb.box(P.call(e.x - 0.24 + q * 0.08, fl + 0.066 + 0.029 * k, 1.08 - k * 0.08), Vector3(0.035, 0.006, 0.01), 0x8a8f92, 0.4, 0, 0, 0.6, Basis(Vector3.UP, 0.7 if (k + q) % 2 else -0.7))
	mb.box(P.call(e.x, fl + 0.19, 0.84), Vector3(0.2, 0.03, 0.16), 0x1a1c1e, 0.8, 0, 0, 0, Basis(Vector3.RIGHT, -0.45))
	# ---- the seat: navy cloth, a tall back with side wings, a separate headrest, arm rests; black bellows below ----
	var sp: Vector3 = P.call(e.x, fl, 2.02)
	for k in 5:
		mb.box(sp + Vector3(0, 0.06 + k * 0.06, 0), Vector3(0.44 - 0.02 * (k % 2), 0.05, 0.42 - 0.02 * (k % 2)), 0x141517, 0.9)
	mb.box(sp + Vector3(0, 0.38, 0), Vector3(0.46, 0.05, 0.46), 0x1a1c1e, 0.7)
	mb.box(sp + Vector3(0, 0.46, 0.02), Vector3(0.5, 0.12, 0.52), navy, 0.97)
	var sb := Basis(Vector3.RIGHT, -0.14)
	mb.box(sp + Vector3(0, 0.86, -0.27), Vector3(0.44, 0.72, 0.11), navy, 0.97, 0, 0, 0, sb)
	for sx in [-1, 1]:
		mb.box(sp + Vector3(sx * 0.225, 0.82, -0.235), Vector3(0.07, 0.6, 0.14), 0x50546c, 0.97, 0, 0, 0, sb)
		mb.box(sp + Vector3(sx * 0.31, 0.7, -0.06), Vector3(0.07, 0.07, 0.34), 0x3a3d4e, 0.95)
	mb.box(sp + Vector3(0, 1.33, -0.33), Vector3(0.3, 0.2, 0.1), navy, 0.97, 0, 0, 0, sb)

const A_NRFN := Rect2(0.5, 0.90625, 0.125, 0.09375)        # NR: the function screen, rows of green keys
const A_NRDR := Rect2(0.625, 0.734375, 0.125, 0.078125)    # NR: the driver's screen, bars and figures over soft keys
const A_NRKEY := Rect2(0, 0.953125, 0.0703125, 0.046875)   # NR: the radio's screen in a white surround of coloured keys
const A_NRSW := Rect2(0.0703125, 0.953125, 0.125, 0.046875)   # NR: the second side's panel, two rotary switches and a socket
const A_NRES := Rect2(0.1953125, 0.953125, 0.0625, 0.046875)  # NR: the "EMERGENCY STOP" label

static func _nr_paint(im: Image) -> void:
	# the function screen: a teal field, four columns of keys (green, some yellow, one red), a line of text, soft keys
	im.fill_rect(Rect2i(512, 928, 128, 96), Color(0.03, 0.03, 0.035))
	im.fill_rect(Rect2i(517, 932, 118, 68), Color(0.02, 0.17, 0.16))
	for r in 5:
		for c in 6:
			var col := Color(0.1, 0.42, 0.36)
			if (r * 7 + c * 3) % 9 == 0:
				col = Color(0.88, 0.8, 0.16)
			elif r == 2 and c == 4:
				col = Color(0.82, 0.12, 0.08)
			im.fill_rect(Rect2i(521 + c * 19, 935 + r * 10, 16, 8), col)
			im.fill_rect(Rect2i(523 + c * 19, 938 + r * 10, 11, 2), Color(0.8, 0.92, 0.88) if col.g < 0.6 else Color(0.1, 0.1, 0.05))
	im.fill_rect(Rect2i(521, 987, 100, 2), Color(0.7, 0.85, 0.82))
	for k in 8:
		im.fill_rect(Rect2i(518 + k * 15, 1006, 11, 9), Color(0.55, 0.57, 0.58))
	# the driver's screen: the engine's number, two bars, a strip of yellow and blue labels, soft keys
	im.fill_rect(Rect2i(640, 752, 128, 80), Color(0.03, 0.03, 0.035))
	im.fill_rect(Rect2i(645, 756, 118, 58), Color(0.03, 0.06, 0.08))
	_gp_text(im, Vector2i(649, 763), "NR27", 2, Color(0.5, 0.95, 0.6))
	for k in 2:
		im.fill_rect(Rect2i(712, 762 + k * 12, 46, 7), Color(0.12, 0.2, 0.24))
		im.fill_rect(Rect2i(712, 762 + k * 12, 30 - k * 12, 7), Color(0.25, 0.8, 0.4) if k == 0 else Color(0.95, 0.6, 0.15))
	im.fill_rect(Rect2i(648, 789, 112, 5), Color(0.85, 0.74, 0.2))
	for k in 7:
		im.fill_rect(Rect2i(648 + k * 16, 797, 14, 13), Color(0.2, 0.42, 0.78))
	for k in 8:
		im.fill_rect(Rect2i(647 + k * 15, 819, 10, 8), Color(0.8, 0.82, 0.82))
	# the radio: pale surround, a grey screen, columns of coloured keys either side
	im.fill_rect(Rect2i(0, 976, 72, 48), Color(0.72, 0.75, 0.77))
	im.fill_rect(Rect2i(12, 981, 36, 30), Color(0.2, 0.26, 0.28))
	im.fill_rect(Rect2i(15, 985, 24, 2), Color(0.7, 0.85, 0.8))
	im.fill_rect(Rect2i(15, 991, 16, 2), Color(0.7, 0.85, 0.8))
	var kc := [Color(0.12, 0.5, 0.75), Color(0.12, 0.45, 0.25), Color(0.75, 0.15, 0.12), Color(0.2, 0.22, 0.4)]
	for r in 5:
		im.fill_rect(Rect2i(3, 981 + r * 7, 6, 5), kc[r % 4])
		for c in 2:
			im.fill_rect(Rect2i(52 + c * 9, 981 + r * 7, 7, 5), kc[(r + c + 1) % 4])
	for k in 5:
		im.fill_rect(Rect2i(12 + k * 7, 1014, 5, 5), Color(0.14, 0.42, 0.72))
	# two rotary switches either side of a power socket on a black plate
	im.fill_rect(Rect2i(72, 976, 128, 48), Color(0.07, 0.075, 0.08))
	for x in [98, 174]:
		im.fill_rect(Rect2i(x - 15, 985, 30, 30), Color(0.2, 0.22, 0.24))
		_dot(im, Vector2i(x, 1000), 11, Color(0.03, 0.03, 0.03))
	_dot(im, Vector2i(136, 1000), 13, Color(0.82, 0.83, 0.82))
	for p in [Vector2i(131, 996), Vector2i(140, 996), Vector2i(135, 1003)]:
		im.fill_rect(Rect2i(p, Vector2i(2, 5)), Color(0.1, 0.1, 0.1))
	im.fill_rect(Rect2i(200, 976, 64, 48), Color(0.84, 0.85, 0.83))
	_gp_text(im, Vector2i(206, 984), "EMER", 2, Color(0.08, 0.08, 0.08))
	_gp_text(im, Vector2i(206, 1003), "STOP", 2, Color(0.08, 0.08, 0.08))

## the NR's cab, from two photos: the driver on the left behind one long moulded desk in bright blue that wraps round
## him and runs across to the second side, screens let into it in black frames, a kettle and a hotplate on the other
static func _nrclass(mb: MB, e: Vector3) -> void:
	var zt := e.z + 1.62
	var P := func(x: float, y: float, d: float) -> Vector3: return Vector3(x, y, zt - d)
	var fl := 1.75
	var W := 1.42
	var dB := 3.1
	var blue := 0x6a96bf   # paler than it looks: the cab's light deepens a strong blue
	var blue2 := 0x4f7ba4
	var coal := 0x5c626a
	var wall_c := 0x6a7075
	var pale := 0x8a9094
	var blk := 0x2d3034
	var alu := 0x767c80
	var strip := func(a: Vector3, b: Vector3, w: float, th: float, col: int, rough: float) -> void:
		var f := (b - a).normalized()
		var r := Vector3.UP.cross(f).normalized()
		mb.box((a + b) / 2, Vector3(w, th, a.distance_to(b) + 0.01), col, rough, 0, 0, 0, Basis(r, f.cross(r), f))
	# ---- the shell: floor, ceiling, the header leaning over the glass, side walls, the back wall with its door ----
	mb.box(P.call(0, fl - 0.04, 1.6), Vector3(2 * W, 0.08, 3.0), 0x474b4f, 0.95)
	mb.box(P.call(0, 4.02, 1.95), Vector3(2 * W, 0.05, 2.3), pale, 0.8)
	mb.box(P.call(0, 3.985, 1.9), Vector3(0.5, 0.02, 0.24), 0xfffcf2, 0.3, 0, 0.9)
	strip.call(P.call(0, 3.62, 0.46), P.call(0, 4.02, 0.9), 2 * W, 0.05, coal, 0.85)
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zt - dB, zt - 0.42, fl, 4.02, [[zt - 1.26, zt - 0.62, 2.76, 3.52], [zt - 2.64, zt - 1.34, 2.76, 3.52]], wall_c, 0.8, 0, 0.06, alu)
		mb.box(P.call(sx * (W - 0.02), 3.14, 1.98), Vector3(0.05, 0.76, 0.03), alu, 0.4, 0, 0, 0.5)     # the sliding window's bar
		mb.box(P.call(sx * (W - 0.02), 2.2, 0.24), Vector3(0.08, 1.1, 0.4), coal, 0.85)
		strip.call(P.call(sx * (W - 0.04), 2.7, 0.18), P.call(sx * (W - 0.04), 3.7, 0.46), 0.12, 0.13, blk, 0.7)     # the corner pillar
		mb.box(P.call(sx * (W - 0.06), 2.72, 1.98), Vector3(0.09, 0.05, 1.34), blk, 0.9)               # arm rest along the sill
	wall(mb, "z", zt - dB, -W, W, fl, 4.02, [[-0.36, 0.36, fl, fl + 1.98]], wall_c, 0.8)
	mb.box(P.call(0, fl + 0.99, dB - 0.02), Vector3(0.7, 1.96, 0.04), 0x5c6266, 0.7)
	mb.box(P.call(0, fl + 1.5, dB - 0.05), Vector3(0.36, 0.5, 0.02), 0x1a2228, 0.1, 0, 0, 0.3)
	mb.box(P.call(-0.27, fl + 1.0, dB - 0.07), Vector3(0.04, 0.16, 0.05), STEEL, 0.3, 0, 0, 0.8)
	# ---- the windscreen: two panes, the wide dark pillar with its notice, a wiper hanging in front of each ----
	var g0: Vector3 = P.call(0, 2.72, 0.17)
	var g1: Vector3 = P.call(0, 3.64, 0.43)
	var gv := (g1 - g0).normalized()
	strip.call(g0 + Vector3(0, 0, -0.03), g1 + Vector3(0, 0, -0.03), 0.17, 0.1, blk, 0.8)
	strip.call(g0.lerp(g1, 0.5) + Vector3(0, 0, -0.09), g0.lerp(g1, 0.76) + Vector3(0, 0, -0.09), 0.11, 0.006, 0x8b8d88, 0.9)
	mb.box(P.call(0, 3.6, 0.5), Vector3(0.16, 0.1, 0.08), 0x25282b, 0.6)                              # the camera over it
	mb.box(P.call(0, 2.7, 0.2), Vector3(2 * W, 0.08, 0.1), blk, 0.8)
	mb.box(P.call(0, 2.71, 0.07), Vector3(2.9, 0.02, 0.16), 0xb88a24, 0.5)                             # outside: the nose's ledge and its white rail
	mb.cyl(P.call(-1.45, 2.83, -0.04), P.call(1.45, 2.83, -0.04), 0.017, 0xb8b9b4, 0.4, 0.2, 8)
	for x in [-1.38, -0.94, -0.48, 0.0, 0.48, 0.94, 1.38]:
		mb.cyl(P.call(x, 2.72, 0.02), P.call(x, 2.83, -0.04), 0.012, 0xb8b9b4, 0.4, 0.2, 6)
	mb.box(P.call(0, 3.68, 0.46), Vector3(2 * W, 0.07, 0.1), blk, 0.8)
	for sx in [-1, 1]:
		_wiper(g1 + Vector3(sx * 0.72, -0.05, 0.02), Vector3(1, 0, 0), -gv, 0.74, -0.5 * sx, 0.62 * sx)
		_pane((g0 + g1) / 2 + Vector3(sx * 0.72, 0, 0.01), 1.2, 0.94)
	for sx in [-1, 1]:   # the sun blinds, rolled up under the header
		mb.cyl(P.call(sx * 0.72 - 0.56, 3.62, 0.5), P.call(sx * 0.72 + 0.56, 3.62, 0.5), 0.035, 0x23272c, 0.9, 0.0, 10)
	# ---- the desk: a run of straight pieces round a curve, from the left wall past the driver to the second side.
	# Each piece: a slate ledge under the glass, the blue fascia leaning back, a rounded blue lip, charcoal below ----
	var pts := [Vector2(1.22, 0.98), Vector2(1.08, 0.7), Vector2(0.82, 0.56), Vector2(0.36, 0.56), Vector2(0.1, 0.68), Vector2(-0.12, 0.92), Vector2(-0.42, 1.06), Vector2(-1.36, 1.1)]
	for k in pts.size() - 1:
		var a: Vector2 = pts[k]
		var b: Vector2 = pts[k + 1]
		var la: Vector3 = P.call(a.x, 0, a.y)
		var lb: Vector3 = P.call(b.x, 0, b.y)
		var along := (lb - la).normalized()
		var out := along.cross(Vector3.UP).normalized()     # toward the driver
		if out.z > 0:
			out = -out
		var B := Basis(along, Vector3.UP, along.cross(Vector3.UP))
		var mid := (la + lb) / 2
		var L := la.distance_to(lb) + 0.05
		mb.cyl(la + Vector3(0, 2.28, 0), lb + Vector3(0, 2.28, 0), 0.045, blue, 0.4, 0.0, 14)          # the lip
		mb.cyl(la + Vector3(0, 2.63, 0) - out * 0.17, lb + Vector3(0, 2.63, 0) - out * 0.17, 0.03, blue, 0.4, 0.0, 10)
		var tilt := B * Basis(Vector3.RIGHT, 0.44 if (B * Vector3(0, 0, 1)).dot(out) < 0 else -0.44)
		mb.box(mid + Vector3(0, 2.45, 0) - out * 0.085, Vector3(L, 0.4, 0.05), blue, 0.45, 0, 0, 0, tilt)   # the fascia
		if k < pts.size() - 2:   # the top behind the lip
			mb.box(mid + Vector3(0, 2.635, 0) - out * 0.28, Vector3(L, 0.03, 0.22), blue, 0.45, 0, 0, 0, B)
		mb.box(mid + Vector3(0, 2.02, 0) - out * 0.06, Vector3(L, 0.5, 0.05), coal, 0.85, 0, 0, 0, B)   # the panels below
		mb.box(mid + Vector3(0, 1.95 - 0.08, 0) - out * 0.1, Vector3(L, 0.32, 0.05), 0x44484e, 0.9, 0, 0, 0, B)
	mb.box(P.call(0, 2.655, 0.3), Vector3(2.66, 0.03, 0.5), 0x676e75, 0.8)                             # the slate ledge under the glass
	mb.box(P.call(-0.8, 2.64, 0.7), Vector3(1.14, 0.04, 0.56), blue, 0.45)                            # the second side's top, blue
	mb.box(P.call(0.12, 2.674, 0.42), Vector3(0.3, 0.008, 0.1), blue2, 0.5)                             # the pen tray
	# ---- the screens, in black frames with side handles: two ahead, the third turned to him on his right ----
	var scr := func(c: Vector3, yaw: float, w: float, h: float, rect: Rect2, em: float) -> void:
		var B := Basis(Vector3.UP, yaw) * Basis(Vector3.RIGHT, 0.44)
		var n := B * Vector3(0, 0, -1)
		mb.box(c, Vector3(w + 0.05, h + 0.05, 0.05), blk, 0.45, 0, 0, 0, B)
		mb.quad(c + n * 0.027, B * Vector3(-w / 2, 0, 0), B * Vector3(0, h / 2, 0), rect, em)
		for s in [-1, 1]:
			var x: float = s * (w / 2 + 0.012)
			mb.cyl(c + B * Vector3(x, -h * 0.3, -0.05), c + B * Vector3(x, h * 0.3, -0.05), 0.007, 0x0c0d0e, 0.4, 0.2, 6)
			for y in [-0.3, 0.3]:
				mb.cyl(c + B * Vector3(x, h * y, -0.02), c + B * Vector3(x, h * y, -0.05), 0.007, 0x0c0d0e, 0.4, 0.2, 6)
	scr.call(P.call(0.86, 2.46, 0.57), 0.3, 0.3, 0.26, A_NRFN, 0.55)
	scr.call(P.call(0.5, 2.46, 0.5), 0.0, 0.29, 0.24, A_NRKEY, 0.4)
	scr.call(P.call(0.04, 2.47, 0.69), -0.72, 0.32, 0.27, A_NRDR, 0.6)
	# lamps and the red isolating switches at the left end of the fascia
	for k in 2:
		_btn(mb, P.call(1.1, 2.5 - k * 0.1, 0.76), Vector3(-0.8, 0.2, -0.5).normalized(), 0.018, 0xd01c14, 0.2)
	# ---- the brake stand on the left wall: a black case, the crank with its red grip, the engine brake under it ----
	var bs: Vector3 = P.call(1.27, 2.42, 1.22)
	mb.box(bs, Vector3(0.26, 0.42, 0.42), 0x43474c, 0.7)
	mb.box(bs + Vector3(-0.134, 0.13, 0), Vector3(0.008, 0.035, 0.3), 0x5a748e, 0.6)
	mb.box(bs + Vector3(-0.134, -0.12, 0), Vector3(0.008, 0.035, 0.3), 0x5a748e, 0.6)
	var bh := bs + Vector3(-0.14, 0.05, -0.08)
	mb.cyl(bs + Vector3(-0.1, 0.05, -0.08), bh + Vector3(-0.05, 0, 0), 0.03, 0x111214, 0.5, 0.3, 12)
	mb.cyl(bh + Vector3(-0.04, 0, 0), bh + Vector3(-0.07, 0.12, 0.05), 0.013, 0x111214, 0.4, 0.5, 8)
	mb.cyl(bh + Vector3(-0.07, 0.12, 0.05), bh + Vector3(-0.21, 0.15, 0.03), 0.026, 0xb8301c, 0.45, 0.0, 12)
	mb.ball(bh + Vector3(-0.21, 0.15, 0.03), 0.027, 0xb8301c, 0.45)
	var bi := bs + Vector3(-0.14, -0.06, -0.1)
	mb.cyl(bi, bi + Vector3(-0.05, 0, 0), 0.024, 0x111214, 0.5, 0.3, 12)
	mb.cyl(bi + Vector3(-0.04, 0, 0), bi + Vector3(-0.06, -0.05, -0.12), 0.012, 0x8d9397, 0.3, 0.8, 8)
	mb.cyl(bi + Vector3(-0.06, -0.05, -0.12), bi + Vector3(-0.17, -0.04, -0.13), 0.022, 0x111214, 0.5, 0.0, 12)
	mb.quad(P.call(0.93, 2.13, 0.66), Vector3(-0.07, 0, 0.02), Vector3(0, 0.05, 0), A_NRES, 0.1)       # "EMERGENCY STOP", its valve below
	mb.cyl(P.call(0.93, 2.02, 0.66), P.call(0.93, 2.02, 0.73), 0.028, 0xc8201a, 0.4, 0.0, 14)
	mb.box(P.call(0.5, 2.1, 0.64), Vector3(0.4, 0.2, 0.05), 0x1c1e21, 0.8)                             # the loudspeaker's grille
	for r in 4:
		for c in 9:
			mb.box(P.call(0.62 - c * 0.03, 2.15 - r * 0.03, 0.668), Vector3(0.012, 0.012, 0.004), 0x050505, 1.0)
	# ---- the second side: the kettle in its recess, the hotplate in a steel tray, switches and a socket, the phone ----
	var kt: Vector3 = P.call(-0.36, 2.6, 0.8)
	mb.cyl(kt + Vector3(0, 0.055, 0), kt + Vector3(0, 0.068, 0), 0.105, blue2, 0.5, 0.0, 24)
	mb.cyl(kt, kt + Vector3(0, 0.26, 0), 0.085, 0x9fa5a6, 0.35, 0.0, 22, 0.0, 0.072)
	mb.cyl(kt + Vector3(0, 0.26, 0), kt + Vector3(0, 0.28, 0), 0.07, 0x9aa0a2, 0.4, 0.0, 22, 0.0, 0.03)
	mb.box(kt + Vector3(0.1, 0.17, -0.05), Vector3(0.03, 0.18, 0.035), 0x4a4f52, 0.5)
	for y in [0.09, 0.25]:
		mb.box(kt + Vector3(0.075, y, -0.04), Vector3(0.06, 0.025, 0.03), 0x4a4f52, 0.5)
	var hp: Vector3 = P.call(-0.86, 2.665, 0.74)
	mb.box(hp, Vector3(0.56, 0.02, 0.42), 0x7b8083, 0.35, 0, 0, 0.6)
	mb.box(hp + Vector3(0, 0.012, 0), Vector3(0.5, 0.006, 0.36), 0x24272a, 0.6)
	for k in 5:
		mb.cyl(hp + Vector3(0.0, 0.02, 0), hp + Vector3(0.0, 0.022, 0), 0.15 - k * 0.028, 0x3c3e40 if k % 2 else 0x111213, 0.6, 0.3, 26)
	for k in 13:
		mb.cyl(hp + Vector3(-0.24 + k * 0.04, 0.045, -0.17), hp + Vector3(-0.24 + k * 0.04, 0.045, 0.17), 0.0035, 0x868b8e, 0.35, 0.7, 5)
	for k in 9:
		mb.cyl(hp + Vector3(-0.24, 0.045, -0.16 + k * 0.04), hp + Vector3(0.24, 0.045, -0.16 + k * 0.04), 0.0035, 0x868b8e, 0.35, 0.7, 5)
	for s in [-1, 1]:
		mb.box(hp + Vector3(s * 0.27, 0.03, 0), Vector3(0.012, 0.06, 0.4), 0x868b8e, 0.35, 0, 0, 0.6)
		mb.box(hp + Vector3(0, 0.03, s * 0.2), Vector3(0.54, 0.06, 0.012), 0x868b8e, 0.35, 0, 0, 0.6)
	var sB := Basis(Vector3.RIGHT, 0.44)
	mb.quad(P.call(-0.82, 2.45, 1.04), sB * Vector3(-0.2, 0, 0), sB * Vector3(0, 0.075, 0), A_NRSW, 0.1)
	for x in [-0.7, -0.94]:
		mb.box(P.call(x, 2.445, 1.065), Vector3(0.016, 0.06, 0.03), 0x0c0d0e, 0.4, 0, 0, 0, sB * Basis(Vector3(0, 0, 1), 0.5))
	mb.box(P.call(-0.12, 2.74, 0.3), Vector3(0.2, 0.15, 0.14), 0x141618, 0.5)                          # the black box on the ledge
	mb.box(P.call(0.22, 2.69, 0.24), Vector3(0.1, 0.05, 0.07), 0x141618, 0.5)
	var ph: Vector3 = P.call(-0.16, 2.12, 0.99)                                                       # the handset hanging on its curly lead
	mb.box(ph, Vector3(0.05, 0.2, 0.05), 0x101214, 0.4)
	var cp := ph + Vector3(0, -0.1, 0)
	for k in 22:
		var u := (k + 1) / 22.0
		var q := ph + Vector3(-0.12 * u, -0.1 - 0.22 * sin(u * PI), -0.02) + Vector3(cos(k * 2.1), 0, sin(k * 2.1)) * 0.008
		mb.cyl(cp, q, 0.005, 0x1a1c1e, 0.6, 0.0, 5)
		cp = q
	for x in [-0.6, -1.08]:                                                                           # cupboard doors
		mb.box(P.call(x, 2.0, 1.07), Vector3(0.44, 0.4, 0.012), 0x666c74, 0.8)
		mb.box(P.call(x + 0.16, 2.1, 1.08), Vector3(0.05, 0.02, 0.012), 0x9aa0a4, 0.4, 0, 0, 0.6)
	# ---- the console at his right hand: a rounded blue cover, the throttle and reverser in a black slot, the orange
	# button, a joystick, the padded arm rest behind ----
	var cs: Vector3 = P.call(0.16, 2.24, 1.42)
	mb.box(cs + Vector3(0, -0.24, -0.04), Vector3(0.26, 0.5, 0.5), coal, 0.85)
	mb.box(cs, Vector3(0.3, 0.09, 0.46), blue, 0.45)
	mb.cyl(cs + Vector3(0, -0.045, 0.23), cs + Vector3(0, 0.045, 0.23), 0.15, blue, 0.45, 0.0, 24)
	mb.box(cs + Vector3(0, 0.07, -0.2), Vector3(0.28, 0.08, 0.24), blue, 0.45, 0, 0, 0, Basis(Vector3.RIGHT, 0.18))
	mb.box(cs + Vector3(0.04, 0.05, 0.04), Vector3(0.13, 0.012, 0.22), blk, 0.6)
	mb.cyl(cs + Vector3(0.04, 0.05, 0.05), cs + Vector3(0.05, 0.16, 0.1), 0.015, 0x111214, 0.4, 0.2, 10)
	mb.cyl(cs + Vector3(0.0, 0.17, 0.1), cs + Vector3(0.1, 0.17, 0.1), 0.028, 0x111214, 0.5, 0.0, 14)
	mb.cyl(cs + Vector3(0.075, 0.05, -0.03), cs + Vector3(0.075, 0.1, -0.02), 0.012, 0x9aa0a4, 0.3, 0.8, 8)
	mb.ball(cs + Vector3(0.075, 0.115, -0.018), 0.024, 0x111214, 0.4)
	_btn(mb, cs + Vector3(0.07, 0.045, 0.27), Vector3.UP, 0.026, 0xe8641c, 0.25)
	mb.cyl(cs + Vector3(-0.06, 0.045, 0.27), cs + Vector3(-0.06, 0.06, 0.27), 0.026, 0x14171a, 0.5, 0.2, 14)
	mb.cyl(cs + Vector3(-0.06, 0.06, 0.27), cs + Vector3(-0.055, 0.12, 0.275), 0.008, 0x9aa0a4, 0.3, 0.8, 8)
	mb.ball(cs + Vector3(-0.055, 0.125, 0.275), 0.013, 0x111214, 0.4)
	mb.box(cs + Vector3(0, 0.1, -0.42), Vector3(0.13, 0.07, 0.3), 0x1d2024, 0.9)
	# ---- the driver's seat, black, and the second man's; the foot rest ----
	for s in [e.x, -0.75]:
		var sp: Vector3 = P.call(s, fl, 2.0 if s > 0 else 2.15)
		mb.cyl(sp, sp + Vector3(0, 0.42, 0), 0.09, 0x3a3e43, 0.6, 0.3, 14)
		mb.cyl(sp, sp + Vector3(0, 0.04, 0), 0.24, 0x3a3e43, 0.6, 0.3, 20)
		mb.box(sp + Vector3(0, 0.5, 0), Vector3(0.52, 0.13, 0.52), 0x414751, 0.95)
		var sb := Basis(Vector3.RIGHT, -0.13)
		mb.box(sp + Vector3(0, 0.9, -0.27), Vector3(0.48, 0.68, 0.12), 0x414751, 0.95, 0, 0, 0, sb)
		mb.box(sp + Vector3(0, 1.32, -0.33), Vector3(0.28, 0.18, 0.1), 0x414751, 0.95, 0, 0, 0, sb)
		mb.box(sp + Vector3(0.3, 0.74, -0.06), Vector3(0.07, 0.07, 0.34), 0x34383c, 0.9)
	mb.box(P.call(e.x, fl + 0.12, 0.84), Vector3(0.6, 0.03, 0.36), 0x4a4e50, 0.6, 0, 0, 0.4, Basis(Vector3.RIGHT, -0.35))
	mb.box(P.call(e.x + 0.12, fl + 0.19, 0.8), Vector3(0.16, 0.03, 0.14), 0x17191b, 0.8, 0, 0, 0, Basis(Vector3.RIGHT, -0.5))

const A_TGVPLATE := Rect2(0.75, 0.6875, 0.125, 0.0625)      # TGV: "TGV 23031 / VITESSE LIMITE / 270 km/h"
const A_TGVSPEED := Rect2(0.875, 0.6875, 0.125, 0.125)      # TGV: the speedometer, black
const A_TGVBARS := Rect2(0.75, 0.75, 0.125, 0.0625)         # TGV: the row of upright meters
const A_TGVKEYS := Rect2(0.5, 0.8125, 0.125, 0.09375)       # TGV: the switch box's face

static func _tgv_paint(im: Image) -> void:
	# the plate: white, black lettering in three lines, a thin border
	var P := Vector2i(768, 704)
	im.fill_rect(Rect2i(P, Vector2i(128, 64)), Color(0.12, 0.1, 0.09))
	im.fill_rect(Rect2i(P.x + 4, P.y + 6, 120, 52), Color(0.86, 0.86, 0.84))
	im.fill_rect(Rect2i(P.x + 7, P.y + 9, 114, 46), Color(0.94, 0.94, 0.92))
	for r in [[12, 13, 86, 7], [27, 22, 70, 5], [40, 34, 50, 6]]:
		im.fill_rect(Rect2i(P.x + r[1], P.y + r[0], r[2], r[3]), Color(0.08, 0.08, 0.08))
	# the speedometer: black, white figures, an orange band near the top of its range
	_dial(im, Rect2i(896, 704, 128, 128), Color(0.06, 0.06, 0.07), Color(0.9, 0.9, 0.86), Color(0.95, 0.5, 0.1), 0.9)
	# four upright meters: black housings, pale windows with a scale and a red pointer
	var B := Vector2i(768, 768)
	im.fill_rect(Rect2i(B, Vector2i(128, 64)), Color(0.05, 0.05, 0.05))
	for k in 4:
		var x := B.x + 6 + k * 31
		im.fill_rect(Rect2i(x, B.y + 6, 26, 52), Color(0.16, 0.16, 0.17))
		im.fill_rect(Rect2i(x + 4, B.y + 10, 18, 44), Color(0.75, 0.74, 0.7))
		for t in 6:
			im.fill_rect(Rect2i(x + 5, B.y + 13 + t * 7, 7, 1), Color(0.1, 0.1, 0.1))
		im.fill_rect(Rect2i(x + 4, B.y + 20 + k * 6, 18, 2), Color(0.85, 0.1, 0.05))
	# the switch box: dark brown, rows of small black toggles with pale tips, a strip of labels
	var K := Vector2i(512, 832)
	im.fill_rect(Rect2i(K, Vector2i(128, 96)), Color(0.24, 0.17, 0.13))
	for r in 3:
		im.fill_rect(Rect2i(K.x + 6, K.y + 8 + r * 29, 116, 5), Color(0.55, 0.52, 0.48))
		for c in 9:
			var x := K.x + 9 + c * 12
			im.fill_rect(Rect2i(x, K.y + 16 + r * 29, 8, 12), Color(0.02, 0.02, 0.02))
			im.fill_rect(Rect2i(x + 2, K.y + 17 + r * 29 + (0 if (r + c) % 3 else 6), 4, 4), Color(0.8, 0.8, 0.78))

## the TGV's nose seen through the windscreen, lit like the scenery (set `indoor` where it's built): the orange nose
## falling away from the windscreen to the brow, the headlights' black housings on it (TGV in engines.js)
const TGV_OR := 0xa35a1c
const TGV_ZT := 11.055
const TGV_P := [[0.0, 1.42], [0.2, 1.62], [0.4, 1.8], [1.0, 2.05], [2.0, 2.35], [3.0, 2.6], [3.9, 2.82]]
const TGV_W := [[0.0, 2.52], [0.15, 2.66], [0.5, 2.75], [1.2, 2.79], [2.5, 2.81], [3.9, 2.81]]
static func _tgv_lerp(t: Array, d: float) -> float:
	for k in t.size() - 1:
		if d <= t[k + 1][0]:
			return lerpf(t[k][1], t[k + 1][1], (d - t[k][0]) / (t[k + 1][0] - t[k][0]))
	return t[t.size() - 1][1]
static func _tgv_nose(mb: MB) -> void:
	var n := 26
	for k in n:
		var da := 3.95 * k / float(n)
		var db := 3.95 * (k + 1) / float(n)
		var ya := _tgv_lerp(TGV_P, da) - 0.02
		var yb := _tgv_lerp(TGV_P, db) - 0.02
		var za := TGV_ZT - da
		var zb := TGV_ZT - db
		var c := Vector3(0, (ya + yb) / 2 - 0.03, (za + zb) / 2)
		var b := Basis(Vector3(1, 0, 0), atan2(ya - yb, za - zb) * -1.0)
		var wd := _tgv_lerp(TGV_W, (da + db) / 2) * 0.9
		mb.box(c, Vector3(wd, 0.06, Vector2(za - zb, ya - yb).length() + 0.02), TGV_OR, 0.8, 0, 0, 0.0, b)
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 0.6, _tgv_lerp(TGV_P, 0.33) + 0.01, TGV_ZT - 0.33), Vector3(0.7, 0.05, 0.3), 0x1c1f22, 0.4, 0, 0, 0.0, Basis(Vector3(1, 0, 0), -0.6))

## the TGV Sud-Est's cab (from photos of the cabs of 23031, 23088 and 23002): the driver in the middle under the wide
## raked windscreen. A broad chocolate-brown desk; on it in front of him the big controller wheel lying flat, its ring
## bound in brown leather, the brown cover on its hub; to his left the switch box angled toward him, a small lever and
## the red emergency button; to his right a black plate and yellow and red buttons. The fascia rising to the glass:
## the white plate "TGV 23031 · VITESSE LIMITE · 270 km/h" on the left, two white gauges and a digital display in the
## middle, the black speedometer and a speaker grille on the right, the row of upright meters at the far right. Dark
## grey walls round the side windows, a dark ceiling with the roller blind over the glass, an orange cloth seat.
static func _tgv(mb: MB, e: Vector3) -> void:
	var ZT := TGV_ZT
	var fl := 1.78
	var W := 1.33
	var z0 := ZT - 7.0
	var top := 3.78
	var wall_c := 0x6a6d70
	var ceil := 0x5a5d60
	var brown := 0x6e5c50
	var dbrown := 0x574940
	var rub := 0x0e0f10
	mb.box(Vector3(0, fl - 0.04, ZT - 5.2), Vector3(2 * W, 0.08, 3.8), 0x5a5c5e, 0.9, 6)
	mb.box(Vector3(0, top, (z0 + ZT - 4.95) / 2), Vector3(2 * W, 0.05, ZT - 4.95 - z0), ceil, 0.8)
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, z0, ZT - 3.9, fl, top, [[ZT - 5.4, ZT - 4.6, 2.98, 3.36], [ZT - 6.13, ZT - 5.64, 2.98, 3.4]], wall_c, 0.75, 6, 0.05, rub)
	wall(mb, "z", z0, -W, W, fl, top, [], wall_c, 0.75, 6, 0.05, rub)
	mb.box(Vector3(0.0, (fl + 3.6) / 2, z0 + 0.03), Vector3(0.66, 3.6 - fl, 0.02), 0x45484b, 0.7)
	mb.box(Vector3(0.26, 2.75, z0 + 0.06), Vector3(0.04, 0.14, 0.05), 0x9aa1a8, 0.3, 0, 0, 0.7)
	# the windscreen: a sloping wall from its foot (d 3.95) to the ceiling (d 4.95), the wide opening in it
	var o := Vector3(0, 2.83, ZT - 3.95)
	var tn := Vector3(0, 0.64, -1.0).normalized()
	var nn := Vector3(0, 1.0, 0.64).normalized()
	var B := Basis(Vector3(1, 0, 0), tn, nn)
	var L := Vector2(1.0, 0.95).length()
	var t0 := 0.07
	var t1 := L - 0.06
	var wp := func(x: float, t: float) -> Vector3: return o + Vector3(x, 0, 0) + tn * t
	for piece in [[-W, W, 0.0, t0, rub], [-W, W, t1, L, ceil], [-W, -1.08, t0, t1, wall_c], [1.08, W, t0, t1, wall_c], [-0.03, 0.03, t0, t1, rub]]:
		mb.box(wp.call((piece[0] + piece[1]) / 2, (piece[2] + piece[3]) / 2) - nn * 0.03, Vector3(piece[1] - piece[0], piece[3] - piece[2], 0.05), piece[4], 0.6, 0, 0, 0, B)
	for x in [-1.1, 1.1]:   # the rubber round the glass
		mb.box(wp.call(x, (t0 + t1) / 2) - nn * 0.01, Vector3(0.04, t1 - t0, 0.04), rub, 0.6, 0, 0, 0, B)
	mb.box(wp.call(0, t1) - nn * 0.01, Vector3(2.2, 0.04, 0.04), rub, 0.6, 0, 0, 0, B)
	for sx in [-1, 1]:
		var xm: float = sx * 0.55
		_wiper(wp.call(xm + sx * 0.4, t1 - 0.03) + nn * 0.05, Vector3(1, 0, 0), -tn, 0.8, -sx * 0.25, sx * 0.9)
		_pane(wp.call(xm, (t0 + t1) / 2) + nn * 0.03, 1.05, t1 - t0)
	mb.cyl(wp.call(-1.0, L - 0.02) - nn * 0.08, wp.call(1.0, L - 0.02) - nn * 0.08, 0.05, 0x1c1d1e, 0.6, 0.2, 12)   # the roller blind
	# the desk: its top, the front under it, the fascia rising to the glass
	var dy := 2.5
	var dz0 := ZT - 5.35
	var dz1 := ZT - 4.55
	mb.box(Vector3(0, dy - 0.03, (dz0 + dz1) / 2), Vector3(2 * W - 0.04, 0.06, dz1 - dz0), brown, 0.55, 6)
	mb.box(Vector3(0, (fl + dy) / 2, dz0 + 0.25), Vector3(2 * W - 0.04, dy - fl, 0.04), dbrown, 0.7, 6)
	mb.box(Vector3(0, dy - 0.02, dz0 - 0.02), Vector3(2 * W - 0.04, 0.05, 0.06), 0x4a382c, 0.5)
	var fo := Vector3(0, dy, dz1)
	var ft := Vector3(0, 0.34, 0.55).normalized()
	var fn := Vector3(0, 0.55, -0.34).normalized()
	var FB := Basis(Vector3(1, 0, 0), ft, -fn)
	var FL := Vector2(0.55, 0.34).length()
	mb.box(fo + ft * FL / 2 + fn * -0.03, Vector3(2 * W - 0.04, FL, 0.05), brown, 0.55, 6, 0, 0, FB)
	var fp := func(x: float, t: float) -> Vector3: return fo + Vector3(x, 0, 0) + ft * t * FL + fn * 0.003
	# on the fascia, left to right as the driver sees it (left is +x)
	mb.quad(fp.call(0.7, 0.55), Vector3(-0.15, 0, 0), ft * 0.075, A_TGVPLATE, 0.0, 0.4)
	mb.box(fp.call(0.7, 0.33), Vector3(0.18, 0.012, 0.05), 0xe8c020, 0.5, 0, 0, 0.0, FB)
	mb.gauge(fp.call(0.42, 0.7), fn, 0.045, A_GPG2, 0.4, 0x1a1a1a)
	for k in 2:
		mb.gauge(fp.call(0.16 - k * 0.13, 0.72), fn, 0.055, A_GPG1, [0.6, -0.3][k], 0x1a1a1a)
	mb.box(fp.call(0.04, 0.95) + fn * 0.01, Vector3(0.16, 0.012, 0.04), 0x2ea84a, 0.5, 0, 0.4, 0.0, FB)
	mb.box(fp.call(-0.16, 0.45) + fn * 0.01, Vector3(0.12, 0.012, 0.05), 0x120808, 0.4, 0, 0.0, 0.0, FB)
	mb.box(fp.call(-0.13, 0.45) + fn * 0.015, Vector3(0.03, 0.012, 0.035), 0xff3010, 0.4, 0, 1.2, 0.0, FB)
	for k in 7:
		mb.box(fp.call(0.31, 0.25 + k * 0.08) + fn * 0.005, Vector3(0.16, 0.012, 0.015), 0x0a0a0a, 0.6, 0, 0, 0.0, FB)
	mb.gauge(fp.call(-0.42, 0.5), fn, 0.1, A_TGVSPEED, -0.6, 0x1a1a1a)
	for r in 5:
		for c in 5:
			mb.cyl(fp.call(-0.6 + c * 0.025, 0.4 + r * 0.06), fp.call(-0.6 + c * 0.025, 0.4 + r * 0.06) + fn * 0.004, 0.006, 0x050505, 0.6, 0.0, 6)
	mb.quad(fp.call(-0.92, 0.5) + fn * 0.01, Vector3(-0.17, 0, 0), ft * 0.085, A_TGVBARS, 0.0, 0.4)
	for k in 4:
		_btn(mb, fp.call(0.9 - k * 0.06, 0.2), fn, 0.012, [0xe02020, 0x2ea84a, 0xe0c020, 0xffffff][k], 0.4)
	# the controller wheel lying on the desk in front of him: the leather-bound ring, its spokes, the cover on the hub
	var wc := Vector3(0, dy + 0.08, ZT - 4.95)
	var n := 28
	for k in n:
		var a0 := TAU * k / n
		var a1 := TAU * (k + 1) / n
		mb.cyl(wc + Vector3(cos(a0) * 0.27, 0, sin(a0) * 0.22), wc + Vector3(cos(a1) * 0.27, 0, sin(a1) * 0.22), 0.022, 0x7e5440, 0.5, 0.0, 8)
	for a in [PI * 0.5, PI * 1.15, PI * 1.85]:
		mb.cyl(wc, wc + Vector3(cos(a) * 0.26, -0.01, sin(a) * 0.21), 0.01, 0x8a8c8e, 0.3, 0.8, 6)
	mb.cyl(wc + Vector3(0, -0.08, 0), wc, 0.05, 0x1a1a1a, 0.5, 0.4, 12)
	mb.box(wc + Vector3(0, 0.035, 0.02), Vector3(0.42, 0.045, 0.28), 0x705444, 0.5, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.08))
	mb.box(wc + Vector3(0, 0.06, 0.0), Vector3(0.36, 0.005, 0.2), 0x5e4638, 0.5, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.08))
	# at his left: the switch box angled toward him, the small lever, the red emergency button, a few toggles
	var kb := Basis(Vector3(0, 1, 0), -0.35) * Basis(Vector3(1, 0, 0), -0.6)
	var kc := Vector3(0.5, dy + 0.06, ZT - 5.15)
	mb.box(kc, Vector3(0.3, 0.2, 0.12), dbrown, 0.6, 0, 0, 0.0, kb)
	mb.quad(kc + kb * Vector3(0, 0, -0.061), kb * Vector3(-0.14, 0, 0), kb * Vector3(0, 0.09, 0), A_TGVKEYS, 0.0, 0.5)
	mb.cyl(Vector3(0.62, dy, ZT - 4.85), Vector3(0.62, dy + 0.14, ZT - 4.82), 0.012, 0x111111, 0.5, 0.3, 8)
	mb.ball(Vector3(0.62, dy + 0.15, ZT - 4.82), 0.022, 0x111111, 0.5)
	mb.cyl(Vector3(0.95, dy, ZT - 4.8), Vector3(0.95, dy + 0.04, ZT - 4.8), 0.035, 0x1a1a1a, 0.5, 0.2, 12)
	mb.cyl(Vector3(0.95, dy + 0.04, ZT - 4.8), Vector3(0.95, dy + 0.07, ZT - 4.8), 0.045, 0xd81a14, 0.4, 0.0, 14)
	for k in 3:
		_toggle(mb, Vector3(0.78 + k * 0.05, dy + 0.01, ZT - 5.0), Vector3.UP, Vector3(0, 0, 1))
	# at his right: the black plate with its round knob, yellow and red buttons
	mb.box(Vector3(-0.55, dy + 0.01, ZT - 4.95), Vector3(0.3, 0.015, 0.28), 0x101010, 0.6)
	mb.cyl(Vector3(-0.55, dy + 0.01, ZT - 4.95), Vector3(-0.55, dy + 0.035, ZT - 4.95), 0.05, 0x1a1a1a, 0.5, 0.3, 14)
	mb.cyl(Vector3(-0.25, dy, ZT - 5.2), Vector3(-0.25, dy + 0.035, ZT - 5.2), 0.025, 0xe8c020, 0.4, 0.0, 12)
	mb.cyl(Vector3(-0.7, dy, ZT - 5.22), Vector3(-0.7, dy + 0.012, ZT - 5.22), 0.04, 0xc8281e, 0.4, 0.0, 12)
	mb.cyl(Vector3(-0.7, dy + 0.012, ZT - 5.22), Vector3(-0.7, dy + 0.05, ZT - 5.22), 0.022, 0x111111, 0.4, 0.0, 12)
	# the seat: orange cloth on a pedestal, the assistant's folded against the wall
	var sp := Vector3(0, fl, ZT - 6.2)
	mb.cyl(sp, sp + Vector3(0, 0.45, 0), 0.05, 0x2a2a2a, 0.4, 0.6, 10)
	mb.box(sp + Vector3(0, 0.52, 0), Vector3(0.52, 0.12, 0.5), 0x7a5246, 0.85)
	mb.box(sp + Vector3(0, 0.95, -0.27), Vector3(0.52, 0.72, 0.12), 0x7a5246, 0.85, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.12))
	mb.box(Vector3(1.15, fl + 0.6, ZT - 6.3), Vector3(0.3, 0.5, 0.12), 0x7a5246, 0.85)

static func _dda40x_nose(mb: MB) -> void:
	var rot := Basis(Vector3(1, 0, 0), 0.25)
	var rail := 0xd3d6d4
	mb.box(Vector3(0, 2.93, 13.6), Vector3(3.04, 0.1, 1.6), DD_YL, 0.38, 0, 0, 0.12, rot)
	for sx in [-1, 1]:   # the rounded shoulders, the yellow sides and the walkway beside the cab
		mb.box(Vector3(sx * 1.47, 2.8, 13.6), Vector3(0.14, 0.3, 1.6), DD_YL, 0.38, 0, 0, 0.12, rot * Basis(Vector3(0, 0, 1), sx * 0.5))
		mb.box(Vector3(sx * 1.53, 2.3, 13.6), Vector3(0.06, 1.2, 1.5), DD_YL, 0.38, 0, 0, 0.12)
	mb.box(Vector3(0, 2.42, 14.38), Vector3(0.3, 0.52, 0.1), 0x2f3133, 0.6, 0, 0, 0.35)   # the twin headlights, one over the other
	for y in [2.55, 2.29]:
		mb.cyl(Vector3(0, y, 14.4), Vector3(0, y, 14.46), 0.085, 0xfffbe6, 0.1, 0.0, 14, 0.5)
	for sx in [-1, 1]:   # the front platform's silver railings: corner posts, top and mid rails, back along the walkway
		var x0: float = sx * 1.5
		var x1: float = sx * 1.0
		mb.cyl(Vector3(x0, 1.66, 14.55), Vector3(x0, 2.75, 14.55), 0.022, rail, 0.3, 0.6, 6)
		mb.cyl(Vector3(x1, 1.66, 14.55), Vector3(x1, 2.72, 14.55), 0.02, rail, 0.3, 0.6, 6)
		mb.cyl(Vector3(x0, 2.72, 14.55), Vector3(x1, 2.72, 14.55), 0.02, rail, 0.3, 0.6, 6)
		mb.cyl(Vector3(x0, 2.2, 14.55), Vector3(x1, 2.2, 14.55), 0.016, rail, 0.3, 0.6, 6)
		mb.cyl(Vector3(x0, 2.72, 14.55), Vector3(x0, 2.72, 12.9), 0.02, rail, 0.3, 0.6, 6)
	mb.box(Vector3(0, 3.12, 13.1), Vector3(0.3, 0.05, 0.2), 0x2f3133, 0.6)   # sand filler hatch

## UP 6936's cab, from photos of it: cream walls and ceiling, a dark rubber floor, cream vinyl seats on pedestals.
## The AAR control stand stands at the engineer's left with its face toward him: at the back the 26L brake valves
## (automatic and independent, silver bodies on a grey plate, a brass filter pot under them); in the middle on black
## the throttle, reverser and dynamic brake handles in their slots, a column of switches and the maker's plate; on top
## a panel with the two load meters (one per engine) and the speed recorder in its square green-faced box; at the front
## the beige gauge box with the two air gauges over a red indicator strip and its rotary switches. A mirror under the
## ceiling, the radio and cab signal box on the shelf, the heater under the fireman's window.
static func _dda40x(mb: MB, e: Vector3) -> void:
	var fl := e.y - 1.95
	var ro := e.y + 0.97
	var zf := 12.78
	var zb := 10.12
	var W := 1.48
	var sd := signf(e.x)
	var fine := LR.quality >= 1
	var wall_c := 0x9a9378   # cream, a little grimy
	var low_c := 0x7a735e
	var frame_c := 0x8a8c88   # aluminium window frames
	var zc := (zf + zb) / 2
	var w0 := 3.22   # windshield bottom and top
	var w1 := 4.22
	# floor: dark ribbed rubber; ceiling: cream panels with a dome light and the mirror
	mb.box(Vector3(0, fl - 0.04, zc), Vector3(2 * W, 0.08, zf - zb), 0x3a3632, 0.95)
	for k in 14:
		mb.box(Vector3(0, fl + 0.003, zb + 0.25 + k * 0.17), Vector3(2 * W - 0.2, 0.01, 0.05), 0x2c2926, 0.95)
	mb.box(Vector3(0, ro + 0.04, zc), Vector3(2 * W, 0.08, zf - zb), 0xa8a290, 0.8)
	for k in 4:   # the ceiling's panel seams
		mb.box(Vector3(0, ro - 0.002, zb + 0.55 + k * 0.55), Vector3(2 * W, 0.01, 0.02), 0xa8a088, 0.8)
	mb.cyl(Vector3(0, ro, zc - 0.3), Vector3(0, ro - 0.07, zc - 0.3), 0.13, 0xfff4d8, 0.3, 0.0, 12, 1.4)
	mb.box(Vector3(0, ro - 0.12, zf - 0.3), Vector3(0.62, 0.16, 0.03), 0x9fa6a8, 0.05, 0, 0, 0.8, Basis(Vector3(1, 0, 0), -0.25))   # mirror
	mb.box(Vector3(0, ro - 0.12, zf - 0.32), Vector3(0.66, 0.2, 0.02), 0x2a2a2a, 0.5, 0, 0, 0.0, Basis(Vector3(1, 0, 0), -0.25))
	mb.cyl(Vector3(0, ro, zf - 0.33), Vector3(0, ro - 0.04, zf - 0.32), 0.012, STEEL, 0.3, 0.8, 6)
	# the console under the ceiling over the windshields: switch panels and the cab's loudspeaker
	mb.box(Vector3(0, ro - 0.08, zf - 0.12), Vector3(2 * W - 0.1, 0.16, 0.22), 0x8e866c, 0.7, 6)
	mb.box(Vector3(sd * 0.75, ro - 0.1, zf - 0.235), Vector3(0.5, 0.1, 0.01), 0x2a2c2e, 0.5)
	mb.cyl(Vector3(-sd * 0.8, ro - 0.08, zf - 0.23), Vector3(-sd * 0.8, ro - 0.08, zf - 0.25), 0.07, 0x3a3a38, 0.8, 0.0, 12)
	# side walls with the big sliding windows, arm rests below them
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zf, fl, ro, [[10.55, 12.35, w0, 4.12]], wall_c, 0.65, 6, 0.06, frame_c)
		mb.box(Vector3(sx * (W - 0.04), fl + 0.55, zc), Vector3(0.03, 1.1, zf - zb), low_c, 0.7, 6)
		mb.box(Vector3(sx * (W - 0.08), w0 - 0.08, 11.45), Vector3(0.12, 0.06, 1.7), 0x3a342c, 0.6, 2)
		mb.box(Vector3(sx * (W - 0.02), (w0 + 4.12) / 2, 11.45), Vector3(0.02, 0.8, 0.04), frame_c, 0.4, 0, 0, 0.6)   # the slider's frame
		mb.box(Vector3(sx * (W - 0.03), 4.12 + 0.03, 11.45), Vector3(0.04, 0.03, 1.8), frame_c, 0.4, 0, 0, 0.6)   # its top runner
	# front wall: two windshields, and between them below the shelf the door through to the nose
	var holes := [[0.16, 1.24, w0, w1], [-1.24, -0.16, w0, w1]]
	wall(mb, "z", zf, -W, W, fl, ro, holes, wall_c, 0.65, 6, 0.06, frame_c)
	for xr in holes:   # air wipers hanging from the top of each windshield
		var xc: float = (xr[0] + xr[1]) / 2
		_wiper(Vector3(xc, w1 - 0.04, zf + 0.07), Vector3(1, 0, 0), Vector3(0, -1, 0), (w1 - w0) * 0.82, -1.0, 1.0)
		_pane(Vector3(xc, (w0 + w1) / 2, zf - 0.04), xr[1] - xr[0], w1 - w0)
	mb.box(Vector3(0, fl + 0.6, zf - 0.04), Vector3(0.6, 1.2, 0.03), low_c, 0.6, 6)   # nose door
	mb.cyl(Vector3(0.22, fl + 0.65, zf - 0.06), Vector3(0.22, fl + 0.65, zf - 0.14), 0.025, STEEL, 0.3, 0.9)
	for sx in [-1, 1]:   # tinted sun visors over the windshields
		mb.box(Vector3(sx * 0.7, w1 + 0.1, zf - 0.3), Vector3(0.9, 0.02, 0.26), 0x3a3a30, 0.3, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.35))
	# the shelf under the windshields; the cab signal box at the fireman's side, the radio on the engineer's
	mb.box(Vector3(0, w0 - 0.12, zf - 0.2), Vector3(2 * W, 0.06, 0.38), 0x8a8270, 0.6, 6)
	mb.box(Vector3(-sd * 0.9, w0 - 0.4, zf - 0.22), Vector3(0.5, 0.5, 0.3), 0x4a4a44, 0.55, 6)
	mb.box(Vector3(-sd * 0.9, w0 - 0.02, zf - 0.25), Vector3(0.12, 0.06, 0.2), BLACK, 0.5)
	mb.box(Vector3(sd * 0.35, w0 - 0.25, zf - 0.12), Vector3(0.3, 0.22, 0.14), 0x26282a, 0.5)   # radio
	mb.box(Vector3(sd * 0.35, w0 - 0.25, zf - 0.2), Vector3(0.2, 0.12, 0.02), 0x2a6a3a, 0.2, 0, 0.6)
	mb.box(Vector3(sd * 0.55, w0 - 0.18, zf - 0.22), Vector3(0.08, 0.14, 0.05), BLACK, 0.5)   # its handset
	# back wall and the door into the engine room
	wall(mb, "z", zb, -W, W, fl, ro, [[-0.45, 0.35, fl, fl + 2.0]], wall_c, 0.65, 6)
	mb.box(Vector3(-0.05, fl + 1.0, zb + 0.03), Vector3(0.82, 2.02, 0.04), low_c, 0.6, 6)
	mb.box(Vector3(-0.05, fl + 1.55, zb + 0.06), Vector3(0.4, 0.45, 0.02), 0x15191c, 0.05, 0, 0.05)
	mb.cyl(Vector3(0.28, fl + 1.0, zb + 0.06), Vector3(0.28, fl + 1.0, zb + 0.14), 0.025, STEEL, 0.3, 0.9)
	mb.box(Vector3(sd * 1.0, fl + 1.45, zb + 0.05), Vector3(0.25, 0.35, 0.03), 0xd0ccbc, 0.8)   # the train order clipboard

	# ---- the AAR control stand, at the engineer's left, its face toward him ----
	var stand := 0x3c4858   # blue-black
	var cx := e.x - sd * 0.55
	var fx := cx + sd * 0.18   # the face toward the engineer
	var n := Vector3(sd, 0, 0)
	var z0 := e.z - 0.3   # its back end
	var z1 := e.z + 0.85  # its front end
	var top := fl + 1.22
	mb.box(Vector3(cx, (fl + top) / 2, (z0 + z1) / 2), Vector3(0.36, top - fl, z1 - z0), stand, 0.5, 6, 0, 0.15)
	mb.box(Vector3(cx, top + 0.02, (z0 + z1) / 2), Vector3(0.38, 0.04, z1 - z0 + 0.02), 0x2e3640, 0.5)
	mb.box(Vector3(cx + sd * 0.17, fl + 0.06, (z0 + z1) / 2), Vector3(0.04, 0.12, z1 - z0), 0x15181c, 0.7)   # kick plate
	# the back section: the 26L brake valves on a pale grey plate, a brass filter pot, the pipes under them
	var bz := z0 + 0.17
	mb.box(Vector3(fx + sd * 0.006, fl + 0.85, bz), Vector3(0.012, 0.6, 0.3), 0xb8b8b0, 0.5, 0, 0, 0.3)
	var av := Vector3(fx, fl + 1.0, bz)   # automatic brake valve: body, cap, handle reaching toward the engineer
	mb.cyl(av, av + n * 0.12, 0.07, 0xa8acae, 0.3, 0.8, 14)
	mb.cyl(av + n * 0.12, av + n * 0.15, 0.05, 0x8a8e90, 0.3, 0.8, 12)
	mb.lever(av + n * 0.13, n * 0.6 + Vector3(0, 0.15, 0.55), 0.26, STEEL, 0x1a1a1a, 0.013)
	var iv := Vector3(fx, fl + 0.75, bz + 0.02)   # independent brake valve below it
	mb.cyl(iv, iv + n * 0.1, 0.055, 0xa8acae, 0.3, 0.8, 12)
	mb.lever(iv + n * 0.1, n * 0.6 + Vector3(0, 0.1, 0.5), 0.2, STEEL, 0x1a1a1a, 0.012)
	mb.cyl(Vector3(fx + sd * 0.07, fl + 0.5, bz - 0.06), Vector3(fx + sd * 0.07, fl + 0.64, bz - 0.06), 0.05, 0xb89a42, 0.35, 0.7, 12)   # filter pot
	mb.cyl(Vector3(fx + sd * 0.07, fl + 0.12, bz - 0.06), Vector3(fx + sd * 0.07, fl + 0.5, bz - 0.06), 0.018, 0x6a6e70, 0.4, 0.7, 6)
	mb.cyl(Vector3(fx + sd * 0.04, fl + 0.35, bz + 0.08), Vector3(fx + sd * 0.04, fl + 0.72, bz + 0.08), 0.02, 0x6a6e70, 0.4, 0.7, 6)
	# the middle: throttle, reverser and dynamic brake in their slots, switches, the maker's plate
	var mz := z0 + 0.55
	mb.box(Vector3(fx + sd * 0.004, fl + 0.8, mz), Vector3(0.01, 0.7, 0.46), 0x2a2e32, 0.45)
	for k in 3:
		var y := fl + 1.02 - k * 0.2
		mb.box(Vector3(fx + sd * 0.01, y, mz - 0.04), Vector3(0.012, 0.035, 0.28), 0x0c0d0e, 0.5)   # the slot
		var hz: float = mz - 0.12 + [0.18, 0.0, 0.1][k]   # where each handle stands in its notch
		mb.cyl(Vector3(fx, y, hz), Vector3(fx + sd * 0.12, y, hz), 0.014, STEEL, 0.3, 0.8, 8)
		mb.cyl(Vector3(fx + sd * 0.12, y, hz - 0.06), Vector3(fx + sd * 0.12, y, hz + 0.06), 0.022, [0x1a1a1a, 0x8a1a12, 0xd8a81a][k], 0.4, 0.0, 10)
	mb.box(Vector3(fx + sd * 0.01, fl + 1.12, mz + 0.12), Vector3(0.008, 0.06, 0.18), 0xd8d4c4, 0.6)   # maker's plate
	for k in 6:   # a column of switches beside the handles
		var p := Vector3(fx + sd * 0.01, fl + 1.08 - k * 0.075, mz + 0.19)
		mb.box(p, Vector3(0.012, 0.045, 0.06), 0x111214, 0.4)
		mb.cyl(p, p + n * 0.035, 0.007, STEEL, 0.3, 0.8, 6)
	mb.cyl(Vector3(fx, fl + 0.45, mz - 0.1), Vector3(fx + sd * 0.03, fl + 0.45, mz - 0.1), 0.035, 0xe8c02a, 0.4, 0.0, 12, 0.2)   # sand button
	# on top: a panel leaning toward the engineer with the two load meters, the speed recorder over it
	var tp := Vector3(cx + sd * 0.02, top + 0.16, mz)
	var lean := Basis(Vector3(0, 0, 1), sd * 0.3)
	mb.box(tp, Vector3(0.1, 0.3, 0.46), stand, 0.5, 6, 0, 0.15, lean)
	var gn := Vector3(sd, 0.3, 0)
	for k in 2:
		mb.gauge(tp + Vector3(sd * 0.06, 0.0, -0.1 + k * 0.2), gn, 0.07, A_PRESS, -0.5 + k * 0.3, 0x2a2e32)
	# the speed recorder: a square box, green-faced, sitting on the stand
	var sr := Vector3(cx - sd * 0.02, top + 0.42, mz)
	mb.box(sr, Vector3(0.17, 0.2, 0.19), 0x2f6a4c, 0.45, 0, 0, 0.2)
	mb.box(sr + Vector3(sd * 0.087, 0, 0), Vector3(0.006, 0.17, 0.16), 0x2a2e2c, 0.4)
	mb.cyl(sr + Vector3(sd * 0.089, 0, 0), sr + Vector3(sd * 0.093, 0, 0), 0.068, 0x9ad8a8, 0.35, 0.0, 24, 0.12)   # the pale green dial
	for k in 11:   # its ticks and figures round the dial
		var a := lerpf(-2.3, 2.3, k / 10.0)
		var d := Vector3(0, cos(a), sin(a) * sd)
		mb.box(sr + Vector3(sd * 0.094, 0, 0) + d * 0.055, Vector3(0.004, 0.006 if k % 2 else 0.01, 0.018), 0x101010, 0.5, 0, 0, 0.0, Basis(Vector3(1, 0, 0), -a * sd))
	mb.cyl(sr + Vector3(sd * 0.096, 0, 0), sr + Vector3(sd * 0.096, 0, 0) + Vector3(0, 0.025, 0.045 * sd), 0.004, 0xc81a12, 0.5, 0.0, 4)   # needle
	mb.cyl(sr + Vector3(sd * 0.093, 0, 0), sr + Vector3(sd * 0.099, 0, 0), 0.01, 0x111111, 0.4, 0.0, 8)
	mb.box(sr + Vector3(0, -0.11, 0), Vector3(0.19, 0.02, 0.21), 0x2a2e2c, 0.5)
	# the front: the gauge box, beige, angled toward the engineer: two air gauges over a red strip, rotary switches
	var gb := Vector3(cx + sd * 0.04, top + 0.12, z1 - 0.17)
	var gyaw := Basis(Vector3(0, 1, 0), sd * 0.35)
	mb.box(gb, Vector3(0.3, 0.42, 0.34), 0x968a6e, 0.55, 6, 0, 0.1, gyaw)
	var gf := gyaw * Vector3(sd, 0, 0)
	var gu := gyaw * Vector3(0, 0, sd)   # across the face, left to right as the engineer sees it
	var gc := gb + gf * 0.152
	mb.box(gc, Vector3(0.012, 0.36, 0.28), 0x1e2226, 0.45, 0, 0, 0.0, gyaw)
	for k in 2:
		mb.gauge(gc + gu * (-0.065 + k * 0.13) + Vector3(0, 0.07, 0), gf, 0.055, A_PRESS, [-0.2, 0.5][k], 0x2a2e32)
	mb.box(gc + gf * 0.006 + Vector3(0, -0.04, 0), Vector3(0.008, 0.025, 0.22), 0xc81a12, 0.4, 0, 0.5, 0.0, gyaw)   # the red strip
	for k in 3:
		var p := gc + gf * 0.006 + gu * (-0.08 + k * 0.08) + Vector3(0, -0.12, 0)
		mb.cyl(p, p + gf * 0.03, 0.018, 0x111111, 0.4, 0.0, 10)
		mb.box(p + gf * 0.035, Vector3(0.008, 0.032, 0.008), 0xd8d8d0, 0.4, 0, 0, 0.0, gyaw)
	if fine:   # small labels, screws and the indicator lamps along the stand
		for k in 4:
			mb.cyl(Vector3(fx, fl + 1.16, z0 + 0.4 + k * 0.08), Vector3(fx + sd * 0.012, fl + 1.16, z0 + 0.4 + k * 0.08), 0.012, [0xd8301a, 0xe8c02a, 0x2aa83a, 0xf0f0e8][k], 0.3, 0.0, 8, 0.7)
		for y in [0.2, 0.55, 1.18]:
			for z in [z0 + 0.03, z1 - 0.03]:
				mb.cyl(Vector3(fx, fl + y, z), Vector3(fx + sd * 0.008, fl + y, z), 0.008, 0x8a8e90, 0.3, 0.8, 6)
		mb.box(Vector3(fx + sd * 0.008, fl + 0.3, mz + 0.05), Vector3(0.006, 0.08, 0.16), 0xd8d4c4, 0.6)
	# horn cord handle; the headlight and ditch light switch box over the engineer's window
	mb.box(Vector3(sd * (W - 0.12), ro - 0.25, 11.6), Vector3(0.12, 0.2, 0.36), 0x4a4a44, 0.55, 6)
	for k in 3:
		mb.cyl(Vector3(sd * (W - 0.18), ro - 0.25, 11.5 + k * 0.1), Vector3(sd * (W - 0.21), ro - 0.25, 11.5 + k * 0.1), 0.008, STEEL, 0.3, 0.8, 6)
	mb.lever(Vector3(e.x, ro - 0.06, zf - 0.45), Vector3(0, -1, 0.1), 0.2, STEEL, BLACK, 0.01)
	# seats: cream vinyl cushions and tall rounded backs on pedestals with a foot ring
	for sx in [-1, 1]:
		var sp := Vector3(sx * absf(e.x), fl, e.z - 0.45)
		mb.cyl(sp, sp + Vector3(0, 0.03, 0), 0.22, 0x5a5a56, 0.6, 0.3, 14)
		mb.cyl(sp, sp + Vector3(0, 0.5, 0), 0.05, 0x8a8e90, 0.4, 0.6, 10)
		mb.cyl(sp + Vector3(0, 0.28, 0), sp + Vector3(0, 0.3, 0), 0.2, 0x8a8e90, 0.4, 0.6, 14)
		mb.box(sp + Vector3(0, 0.55, 0.02), Vector3(0.5, 0.12, 0.48), 0xb4ad96, 0.5)
		mb.box(sp + Vector3(0, 0.62, 0.02), Vector3(0.46, 0.03, 0.44), 0xa8a088, 0.5)
		mb.box(sp + Vector3(0, 0.98, -0.25), Vector3(0.5, 0.66, 0.12), 0xb4ad96, 0.5, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.12))
		mb.cyl(sp + Vector3(-0.25, 1.31, -0.29), sp + Vector3(0.25, 1.31, -0.29), 0.06, 0xb4ad96, 0.5, 0.0, 10)
	# a heater under the fireman's window, a fire extinguisher by the back door, the hand brake wheel
	mb.box(Vector3(-sd * 1.15, fl + 0.25, 11.5), Vector3(0.3, 0.5, 0.8), 0x8a8270, 0.6, 6)
	for k in 6:
		mb.box(Vector3(-sd * 0.995, fl + 0.1 + k * 0.06, 11.5), Vector3(0.01, 0.02, 0.7), 0x4a463c, 0.6)
	mb.cyl(Vector3(sd * 1.25, fl + 0.02, zb + 0.3), Vector3(sd * 1.25, fl + 0.55, zb + 0.3), 0.07, 0xb01a12, 0.35, 0.1, 12)
	mb.wheel(Vector3(-sd * 1.2, fl + 1.1, zb + 0.12), Vector3(0, 0, 1), 0.2, 0x8a6a12)

## Waratah (A set), from a photo of an A set's cab: the driver on the left behind the widest of the three windscreen
## panes; a charcoal desk whose fascia leans back from the bottom of the glass: a panel of round coloured buttons, a
## column of lit square buttons, the train management screen, a column of small buttons with the red emergency
## button, the lighting and systems screen, the right-hand panel and the radio; three brake gauges in a pale grey pod
## on the left windscreen pillar; the power/brake controller on the console at the driver's left; a grey cloth seat;
## light grey walls and ceiling following the nose. The geometry follows the outside's (WR in engines.js).
static func _electric(mb: MB, e: Vector3) -> void:
	var zt := e.z + 1.25             # the front of the nose (the outside's zt)
	var zd := func(d: float) -> float: return zt - d
	var top := func(d: float) -> float:   # the outside's roof line by distance back from the front (WR.top)
		if d < 0.08:
			return 1.62 + 0.78 * d / 0.08
		if d < 1.4:
			return 4.41 - 2.01 * pow((1.4 - d) / 1.32, 3.4)
		return 4.41
	var fl := e.y - 1.3              # floor
	var W := 1.38                    # inside of the side walls
	var dB := 2.25                   # the bulkhead at the back of the cab
	var dG0 := 0.08                  # windscreen: the bottom of the glass, the top of the panes
	var dG1 := 0.39
	var wall_c := 0x8e918f
	var ceil := 0x9a9c9a
	var pale := 0xa3a6a3             # the windscreen pillars
	var desk := 0x1c1e20
	var bez := 0x2b2e31
	var blk := 0x111213
	var tilt := func(a: Vector3, b: Vector3) -> Basis:   # a box's local z along a to b (in the y-z plane)
		return Basis(Vector3(1, 0, 0), -atan2(b.y - a.y, b.z - a.z))
	var slab := func(a: Vector3, b: Vector3, wdt: float, th: float, col: int, rough: float, xc: float) -> void:   # a flat board from a to b
		var c := (a + b) / 2
		mb.box(Vector3(xc, c.y, c.z), Vector3(wdt, th, Vector2(b.z - a.z, b.y - a.y).length() + 0.004), col, rough, 6, 0, 0, tilt.call(a, b))
	# floor: grey rubber; the ceiling flat behind, then following the cap down to the destination unit; a light panel
	var zc: float = zd.call((0.12 + dB) / 2)
	mb.box(Vector3(0, fl - 0.04, zc), Vector3(2 * W, 0.08, dB - 0.12), 0x3a3e41, 0.9)
	for k in 8:
		mb.box(Vector3(e.x, fl + 0.004, zd.call(0.9 + k * 0.1)), Vector3(0.6, 0.008, 0.035), 0x33373a, 0.9)
	mb.box(Vector3(0, 4.27, zd.call((1.3 + dB) / 2)), Vector3(2 * W, 0.05, dB - 1.3), ceil, 0.7)
	mb.box(Vector3(e.x * 0.6, 4.245, zd.call(1.6)), Vector3(0.9, 0.02, 0.36), 0xfffcf0, 0.3, 0, 1.1)
	for k in 7:
		var da := 0.6 + 0.7 * k / 7.0
		var db := 0.6 + 0.7 * (k + 1) / 7.0
		slab.call(Vector3(0, minf(top.call(da) - 0.14, 4.27), zd.call(da)), Vector3(0, minf(top.call(db) - 0.14, 4.27), zd.call(db)), 2 * W, 0.05, ceil, 0.7, 0.0)
	for sx in [-1, 1]:   # the coves where the walls meet the ceiling
		mb.box(Vector3(sx * (W - 0.14), 4.12, zd.call(1.4)), Vector3(0.36, 0.05, 1.9), ceil, 0.7, 0, 0, 0, Basis(Vector3(0, 0, 1), sx * 0.8))
	# the windscreen: a black sill, mullions between the three panes, the pale pillars at the corners, the destination
	# unit's dark housing over the glass with a roller blind
	var g0 := Vector3(0, top.call(dG0), zd.call(dG0))
	var g1 := Vector3(0, top.call(dG1), zd.call(dG1))
	var gv := (g1 - g0).normalized()          # up the glass
	var gn := Vector3(1, 0, 0).cross(gv)      # into the cab (away from the glass)
	mb.box(g0 + gn * 0.05 + Vector3(0, -0.01, 0), Vector3(2.66, 0.05, 0.12), blk, 0.6)
	for x in [-0.63, 0.13]:
		slab.call(g0 + gn * 0.03, g1 + gn * 0.03, 0.05, 0.04, blk, 0.6, x)
		slab.call(g0 + gn * 0.06, g1 + gn * 0.06, 0.09, 0.05, pale, 0.6, x)
	for sx in [-1, 1]:
		slab.call(g0 + gn * 0.07, g1 + gn * 0.07, 0.16, 0.1, pale, 0.6, sx * 1.3)
		slab.call(g0 + gn * 0.02, g1 + gn * 0.02, 0.05, 0.05, blk, 0.6, sx * 1.235)
		mb.box(Vector3(sx * (W - 0.06), (g0.y + fl) / 2 + 0.2, g0.z - 0.12), Vector3(0.14, g0.y - fl - 0.4, 0.3), wall_c, 0.7)   # the corner under the pillar
	var h0 := g1 + gn * 0.04
	var h1 := Vector3(0, top.call(0.6) - 0.1, zd.call(0.6)) + gn * 0.04
	slab.call(h0, h1, 2 * W - 0.1, 0.05, 0x2a2d30, 0.6, 0.0)
	mb.box(g1 + gn * 0.1 - gv * 0.02, Vector3(2.4, 0.07, 0.07), 0x3a3e42, 0.5, 0, 0, 0, tilt.call(g0, g1))
	mb.box(h1 + Vector3(0, -0.06, -0.12), Vector3(2 * W, 0.1, 0.25), ceil, 0.7)
	# wipers on each pane, parked upright at the pane's left (as the driver sees it) and sweeping across
	var panes := [[-1.26, -0.66], [-0.6, 0.1], [0.16, 1.26]]
	for pn in panes:
		var x0: float = pn[0]
		var x1: float = pn[1]
		var gl := (g1 - g0).length()
		_wiper(g0 + Vector3(x1 - 0.1, 0, 0) + gv * 0.08 + gn * 0.03, Vector3(1, 0, 0), gv, gl * 0.82, 0.08, -1.25)
		_pane((g0 + g1) / 2 + Vector3((x0 + x1) / 2, 0, 0) - gn * 0.02, x1 - x0, gl)
	# side walls: pale grey round the cab-door windows (their front edge raked like the outside's), a dark lower panel
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zd.call(dB), zd.call(0.2), fl, 4.05, [[zd.call(2.04), zd.call(1.12), 2.5, 3.86]], wall_c, 0.7, 6, 0.06, 0x2a2c2e)
		mb.box(Vector3(sx * (W - 0.04), fl + 0.4, zd.call(1.2)), Vector3(0.03, 0.8, 2.0), 0x5a5e62, 0.8)
		mb.box(Vector3(sx * (W - 0.05), 2.35, zd.call(1.58)), Vector3(0.04, 0.05, 0.92), 0x2a2c2e, 0.5)   # the door's grab rail
		mb.box(Vector3(sx * (W - 0.05), 2.5, zd.call(1.95)), Vector3(0.05, 0.14, 0.04), STEEL, 0.3, 0, 0, 0.8)
	# the bulkhead behind, with the door to the saloon
	wall(mb, "z", zd.call(dB), -W, W, fl, 4.27, [[-0.42, 0.42, fl, fl + 2.0]], wall_c, 0.7, 6)
	mb.box(Vector3(0, fl + 1.0, zd.call(dB) + 0.03), Vector3(0.82, 2.0, 0.04), 0x7f8386, 0.6, 6)
	mb.box(Vector3(0, fl + 1.55, zd.call(dB) + 0.06), Vector3(0.36, 0.5, 0.02), 0x1a2228, 0.1, 0, 0, 0.3)
	mb.box(Vector3(-0.3, fl + 1.0, zd.call(dB) + 0.08), Vector3(0.04, 0.18, 0.05), STEEL, 0.3, 0, 0, 0.8)
	mb.cyl(Vector3(-0.9, fl + 0.15, zd.call(dB) + 0.15), Vector3(-0.9, fl + 0.72, zd.call(dB) + 0.15), 0.08, 0xc0201a, 0.35, 0.1, 12)   # fire extinguisher
	# the desk: the fascia leaning back from the bottom of the glass, the panels and screens on it
	var f0 := Vector3(0, g0.y - 0.03, zd.call(0.12))
	var f1 := Vector3(0, fl + 0.4, zd.call(0.42))
	var fv := (f0 - f1).normalized()          # up the fascia
	var fnn := Vector3(0, fv.z, -fv.y)         # out of it, toward the driver
	slab.call(f1, f0, 2 * W - 0.04, 0.06, desk, 0.6, 0.0)
	mb.box(Vector3(0, (fl + f1.y) / 2, f1.z + 0.03), Vector3(2 * W - 0.04, f1.y - fl, 0.06), desk, 0.7)   # the desk front below
	mb.box(Vector3(0, f0.y + 0.015, (f0.z + g0.z) / 2), Vector3(2 * W - 0.04, 0.03, absf(g0.z - f0.z) + 0.05), blk, 0.7)
	var on_fascia := func(x: float, t: float) -> Vector3:   # a point on the fascia: across at x, up it by t (0 bottom, 1 top)
		return f1.lerp(f0, t) + Vector3(x, 0, 0) + fnn * 0.035
	var pnl := func(x: float, hw: float, t: float, hh: float, rect: Rect2, em: float, frame: bool) -> void:
		var c: Vector3 = on_fascia.call(x, t)
		if frame:
			mb.box(c - fnn * 0.012, Vector3(hw * 2 + 0.03, 0.02, hh * 2 + 0.03), bez, 0.5, 0, 0, 0, tilt.call(f1, f0) * Basis(Vector3(1, 0, 0), PI / 2))
		mb.quad(c + fnn * 0.002, Vector3(-hw, 0, 0), fv * hh, rect, em)
	# in front of the driver, left to right as he sees them (the photo's view through his own pane)
	pnl.call(1.15, 0.12, 0.5, 0.18, A_WBTN, 0.5, false)
	pnl.call(0.995, 0.03, 0.5, 0.17, A_WLIT, 0.9, false)
	pnl.call(0.78, 0.175, 0.52, 0.125, A_WTCMS, 1.1, true)
	pnl.call(0.555, 0.045, 0.5, 0.17, A_WCOL, 0.4, false)
	pnl.call(0.33, 0.175, 0.52, 0.125, A_WLIGHT, 1.1, true)
	pnl.call(0.08, 0.07, 0.5, 0.17, A_WBTN2, 0.5, false)
	# the secondman's side: the radio and a key panel
	pnl.call(-0.45, 0.2, 0.55, 0.135, A_WRADIO, 0.7, true)
	pnl.call(-0.95, 0.19, 0.5, 0.05, A_LEDPANEL, 0.6, true)
	var mush: Vector3 = on_fascia.call(0.555, 0.17)   # the red emergency button
	mb.cyl(mush, mush + fnn * 0.03, 0.022, 0x2a2a2a, 0.5, 0.0, 10)
	mb.cyl(mush + fnn * 0.03, mush + fnn * 0.055, 0.04, 0xc8140e, 0.4, 0.0, 14)
	for k in 4:   # toggles along the bottom of the right-hand side
		var tp: Vector3 = on_fascia.call(-0.75 - k * 0.12, 0.15)
		_toggle(mb, tp, fnn, fv)
	# the gauge pod on the left pillar: three brake gauges, stepped down toward the driver
	var eye := e
	var pod := Vector3(1.24, 2.98, zd.call(0.34))
	mb.box(pod, Vector3(0.2, 0.58, 0.14), pale, 0.6, 0, 0, 0, Basis(Vector3(0, 1, 0), 0.5) * Basis(Vector3(1, 0, 0), -0.35))
	for k in 3:
		var gp := pod + Vector3(-0.02 - k * 0.03, 0.02 - k * 0.15, -0.04 - k * 0.025)
		mb.gauge(gp + (eye - gp).normalized() * 0.07, eye - gp, 0.068, A_PRESS, 0.5 + k * 0.4, 0x2a2c2e)
	# the console at the driver's left with the power/brake controller: a black handle in its gate, its knob forward
	var cz: float = zd.call(0.95)
	mb.box(Vector3(1.17, fl + 0.33, zd.call(0.72)), Vector3(0.38, 0.66, 0.6), desk, 0.7)
	mb.box(Vector3(1.17, fl + 0.67, zd.call(0.72)), Vector3(0.4, 0.04, 0.62), 0x2a2d30, 0.6)
	var mc := Vector3(1.12, fl + 0.69, zd.call(0.72))
	mb.box(mc + Vector3(0, 0.005, 0), Vector3(0.05, 0.01, 0.34), 0x0b0b0c, 0.6)
	mb.box(mc + Vector3(0, 0.01, 0), Vector3(0.14, 0.012, 0.4), 0x3a3d40, 0.5, 0, 0, 0.4)
	var hk := mc + Vector3(0, 0.0, 0.04)
	mb.cyl(hk, hk + Vector3(0, 0.17, 0.05), 0.02, 0x1a1a1a, 0.5, 0.2, 8)
	mb.cyl(hk + Vector3(-0.06, 0.18, 0.055), hk + Vector3(0.06, 0.18, 0.055), 0.03, 0x101010, 0.5, 0.0, 12)
	mb.ball(hk + Vector3(0, 0.2, 0.06), 0.035, 0x151515, 0.5)
	mb.box(Vector3(1.17, fl + 0.69, cz - 0.16), Vector3(0.24, 0.02, 0.18), 0x0b0b0c, 0.6)   # a small key panel behind it
	for k in 3:
		_btn(mb, Vector3(1.1 + k * 0.06, fl + 0.70, cz - 0.16), Vector3.UP, 0.014, [0xd02a1a, 0x2a8a3a, 0xe8e8e4][k], 0.4)
	# the driver's seat: grey cloth, a high back with a headrest, arm rests, on a column; the deadman pedal
	var sp := Vector3(e.x, fl, zd.call(1.5))
	mb.cyl(sp, sp + Vector3(0, 0.36, 0), 0.06, 0x2a2a2a, 0.5, 0.6, 10)
	mb.box(sp + Vector3(0, 0.42, 0), Vector3(0.52, 0.12, 0.5), 0x55595e, 0.95)
	mb.box(sp + Vector3(0, 0.88, -0.27), Vector3(0.5, 0.78, 0.12), 0x55595e, 0.95, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.12))
	mb.box(sp + Vector3(0, 1.36, -0.33), Vector3(0.3, 0.18, 0.1), 0x55595e, 0.95)
	for sx in [-1, 1]:
		mb.box(sp + Vector3(sx * 0.3, 0.66, -0.04), Vector3(0.06, 0.05, 0.36), 0x2a2a2a, 0.6)
	mb.box(Vector3(e.x, fl + 0.06, zd.call(0.55)), Vector3(0.3, 0.05, 0.22), 0x2a2a2a, 0.7, 0, 0, 0.0, Basis(Vector3(1, 0, 0), -0.3))
	# the second seat, folded up against the right wall
	mb.box(Vector3(-W + 0.1, fl + 0.62, zd.call(1.5)), Vector3(0.08, 0.4, 0.4), 0x55595e, 0.95)
	mb.box(Vector3(-W + 0.05, fl + 0.32, zd.call(1.5)), Vector3(0.04, 0.4, 0.06), 0x2a2a2a, 0.6)


# ---------- Melbourne trams ----------
## the shell of a tram cab: floor, roof, the side walls with their windows, the bulkhead behind with its door, and the
## windscreen frame (W: three panes round the end; Z3: one big raked pane; G: the wrap-round glass).
static func _tram_shell(mb: MB, e: Vector3, fl: float, ro: float, zb: float, zf: float, W: float, wall_c: int, roof_c: int, frame_c: int, wy0: float, wy1: float, kind: String, floor_c := 0x34383c) -> void:
	var zc := (zb + zf) / 2
	mb.box(Vector3(0, fl - 0.04, zc), Vector3(2 * W, 0.08, zf - zb + 0.2), floor_c, 0.95)
	mb.box(Vector3(0, ro + 0.04, zc), Vector3(2 * W, 0.08, zf - zb + 0.2), roof_c, 0.6)
	mb.box(Vector3(0, ro - 0.01, zc - 0.1), Vector3(0.6, 0.02, 0.3), 0xfffaea, 0.3, 0, 0.5 if kind == "w" else 1.1)
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zf - 0.35, fl, ro, [[zb + 0.25, zf - 0.55, wy0 + 0.1, wy1 - 0.05]], wall_c, 0.6, 6, 0.06, frame_c)
	wall(mb, "z", zb, -W, W, fl, ro, [[-0.4, 0.4, fl, fl + 1.95]], wall_c, 0.6, 6)
	mb.box(Vector3(0, fl + 0.97, zb + 0.03), Vector3(0.78, 1.95, 0.04), 0x6b4428 if kind == "w" else 0xa8acb0, 0.6, 2 if kind == "w" else 6)
	mb.box(Vector3(0, fl + 1.55, zb + 0.06), Vector3(0.5, 0.5, 0.02), 0x1a2228, 0.1, 0, 0, 0.3)
	mb.box(Vector3(-0.28, fl + 1.0, zb + 0.08), Vector3(0.04, 0.16, 0.05), STEEL, 0.3, 0, 0, 0.8)   # the door handle

static func _tram_l(mb: MB, e: Vector3) -> void:
	# Lisbon's Remodelado: varnished wood from the floor to the ceiling, cream above it, three tall windows; the driver
	# stands (or perches on a stool) at a slim brown desk: the upright controller with its brass handle at the left, the
	# black speedometer and air gauge in the middle, lamp-buttons, the brake handle at the right, the handbrake's big wheel
	var fl := e.y - 1.4
	var ro := e.y + 0.62
	var zb := e.z - 1.05
	var zf := e.z + 0.8
	var W := 0.98
	var wy0 := e.y - 0.62
	var wy1 := e.y + 0.22
	var VN := 0x988068   # (the cab's light turns a true varnish black)
	var VD := 0x786450
	var CR := 0xb8ab8c
	_tram_shell(mb, e, fl, ro, zb, zf, W, VN, CR, VD, wy0, wy1, "w", 0x3a3028)
	for sx in [-1, 1]:   # the varnished rails along the sides, matchboard grooves under them, a ceiling batten
		mb.box(Vector3(sx * (W - 0.04), wy0 + 0.06, (zb + zf - 0.35) / 2), Vector3(0.09, 0.05, zf - zb - 0.35), VD, 0.45, 2)
		mb.box(Vector3(sx * (W - 0.04), wy1 + 0.02, (zb + zf - 0.35) / 2), Vector3(0.08, 0.07, zf - zb - 0.35), VD, 0.45, 2)
		for k in 9:
			mb.box(Vector3(sx * (W - 0.032), (fl + wy0) / 2, zb + 0.2 + k * 0.17), Vector3(0.008, wy0 - fl - 0.1, 0.012), 0x35200f, 0.7)
		mb.box(Vector3(sx * 0.45, ro - 0.01, (zb + zf) / 2 - 0.1), Vector3(0.05, 0.03, zf - zb - 0.2), VD, 0.5, 2)
	var pts := [Vector3(W, 0, zf - 0.32), Vector3(0.4, 0, zf + 0.02), Vector3(-0.4, 0, zf + 0.02), Vector3(-W, 0, zf - 0.32)]
	for k in 3:
		var a: Vector3 = pts[k]
		var b: Vector3 = pts[k + 1]
		var m := (a + b) / 2
		var L := (b - a).length()
		var rb := Basis(Vector3.UP, -atan2(b.z - a.z, b.x - a.x))
		mb.box(Vector3(m.x, (fl + wy0) / 2, m.z), Vector3(L + 0.02, wy0 - fl, 0.06), VN, 0.5, 2, 0, 0, rb)
		mb.box(Vector3(m.x, (wy1 + ro) / 2, m.z), Vector3(L + 0.02, ro - wy1, 0.06), VN, 0.5, 2, 0, 0, rb)
		for y in [wy0, wy1]:
			mb.box(Vector3(m.x, y, m.z) + rb * Vector3(0, 0, -0.03), Vector3(L, 0.07, 0.08), VD, 0.4, 2, 0, 0, rb)
		if k == 1:
			var n := rb * Vector3(0, 0, 1)
			_wiper(Vector3(m.x, wy1 - 0.04, m.z) + n * 0.05, rb * Vector3(1, 0, 0), Vector3(0, -1, 0), (wy1 - wy0) * 0.7, -0.7, 0.7)
			_pane(Vector3(m.x, (wy0 + wy1) / 2, m.z) - n * 0.03, L * 0.5, (wy1 - wy0) * 0.5)
	for p in pts:
		mb.box(Vector3(p.x, (wy0 + wy1) / 2, p.z - 0.03), Vector3(0.075, wy1 - wy0, 0.08), VD, 0.4, 2)
	# the destination blind's box over the glass, its brass crank
	mb.box(Vector3(0, wy1 + 0.2, zf - 0.1), Vector3(0.86, 0.22, 0.16), VD, 0.45, 2)
	mb.cyl(Vector3(0.3, wy1 + 0.2, zf - 0.18), Vector3(0.3, wy1 + 0.2, zf - 0.26), 0.012, BRASS, 0.3, 0.9, 8)
	mb.cyl(Vector3(0.3, wy1 + 0.2, zf - 0.26), Vector3(0.36, wy1 + 0.16, zf - 0.26), 0.01, BRASS, 0.3, 0.9, 8)
	# the desk across the front, leaning back, with the instruments let into a black plate
	var tl := Basis(Vector3(1, 0, 0), 0.5)
	var dc := Vector3(0, wy0 + 0.02, zf - 0.22)
	var nn := tl * Vector3(0, 0, -1)
	mb.box(Vector3(0, (fl + wy0) / 2 - 0.06, zf - 0.17), Vector3(1.2, wy0 - fl - 0.12, 0.26), VN, 0.5, 2)
	mb.box(dc, Vector3(1.26, 0.34, 0.1), VD, 0.45, 2, 0, 0, tl)
	mb.box(dc + tl * Vector3(-0.02, 0, -0.053), Vector3(0.86, 0.26, 0.012), 0x17191b, 0.4, 0, 0, 0.1, tl)
	mb.gauge(dc + tl * Vector3(0.1, 0.01, -0.062), nn, 0.095, A_SPEED, -0.8, 0x2a2a2a)
	mb.gauge(dc + tl * Vector3(-0.13, 0.03, -0.062), nn, 0.06, A_PRESS, 0.3, 0x2a2a2a)
	for k in 5:
		_btn(mb, dc + tl * Vector3(-0.02 - k * 0.055, -0.085, -0.06), nn, 0.014, [0x2aa04a, 0xe08a1a, 0xd8dcdc, 0xd8dcdc, 0x3a6ac8][k], 0.3 if k < 2 else 0.05)
	for k in 4:
		_toggle(mb, dc + tl * Vector3(-0.25 - k * 0.045, 0.06, -0.06), nn, tl * Vector3(0, 1, 0))
	_btn(mb, dc + tl * Vector3(-0.36, -0.05, -0.06), nn, 0.03, 0xd0201a, 0.2, 0.035)
	mb.box(dc + tl * Vector3(0.28, 0.03, -0.062), Vector3(0.12, 0.1, 0.008), 0xe0c040, 0.5, 0, 0, 0, tl)   # the line's yellow running card
	mb.box(dc + tl * Vector3(0.28, 0.05, -0.067), Vector3(0.09, 0.012, 0.004), 0x1a1a1a, 0.5, 0, 0, 0, tl)
	mb.box(dc + tl * Vector3(0.28, 0.025, -0.067), Vector3(0.09, 0.012, 0.004), 0x1a1a1a, 0.5, 0, 0, 0, tl)
	# the controller at the left: a grey cast column with a brass cap, the long handle with its wooden knob
	var cp := Vector3(0.6, fl, e.z + 0.34)
	var ch := wy0 - fl + 0.04
	mb.cyl(cp, cp + Vector3(0, ch, 0), 0.13, 0x4a5250, 0.5, 0.3, 18)
	mb.cyl(cp + Vector3(0, ch, 0), cp + Vector3(0, ch + 0.03, 0), 0.15, 0x8a7440, 0.35, 0.85, 20)
	for k in 7:
		var an := -0.9 + k * 0.3
		mb.box(cp + Vector3(sin(an) * 0.12, ch + 0.033, cos(an) * 0.12), Vector3(0.012, 0.005, 0.02), 0x1a1a1a, 0.6)
	mb.cyl(cp + Vector3(0, ch + 0.03, 0), cp + Vector3(0, ch + 0.08, 0), 0.035, 0x8a7440, 0.3, 0.9, 12)
	mb.cyl(cp + Vector3(0, ch + 0.07, 0), cp + Vector3(-0.1, ch + 0.085, -0.15), 0.016, 0x8a7440, 0.3, 0.9, 8)
	mb.cyl(cp + Vector3(-0.1, ch + 0.085, -0.15), cp + Vector3(-0.1, ch + 0.19, -0.15), 0.024, 0x3a2212, 0.4, 0.0, 10)
	# the brake at the right: its valve on a pipe, the handle over the top; the handbrake's spoked wheel below it
	var bp := Vector3(-0.58, wy0 + 0.02, zf - 0.4)
	mb.cyl(Vector3(bp.x, fl, bp.z), bp, 0.03, 0x2a2c2e, 0.5, 0.5, 10)
	mb.cyl(bp - Vector3(0, 0.1, 0), bp + Vector3(0, 0.03, 0), 0.07, 0x8a7440, 0.4, 0.8, 14)
	mb.lever(bp + Vector3(0, 0.03, 0), Vector3(0.5, 0.1, -0.6), 0.22, BRASS, 0x3a2212, 0.013)
	var hw := Vector3(-0.7, fl + 0.62, e.z + 0.12)
	mb.cyl(Vector3(hw.x - 0.2, hw.y, hw.z), hw, 0.025, 0x2a2a2a, 0.5, 0.6, 8)
	mb.wheel(hw, Vector3(1, 0, 0), 0.17, 0x8f9498, 4, 0.014)
	mb.cyl(Vector3(0.12, fl, e.z + 0.4), Vector3(0.12, fl + 0.05, e.z + 0.4), 0.06, BRASS, 0.3, 0.9, 12)   # the gong's pedal
	mb.cyl(Vector3(0, fl, e.z - 0.3), Vector3(0, fl + 0.66, e.z - 0.3), 0.03, 0x2a2a2a, 0.5, 0.6, 8)
	mb.cyl(Vector3(0, fl + 0.66, e.z - 0.3), Vector3(0, fl + 0.72, e.z - 0.3), 0.18, 0x5a2018, 0.6, 0.0, 16)
	mb.cyl(Vector3(0.7, ro - 0.1, zb), Vector3(0.7, ro - 0.1, zf - 0.3), 0.007, 0x7a5a30, 0.8, 0.0, 4)

## a round push button (or lamp) on a panel: a short cylinder standing out along n
static func _btn(mb: MB, c: Vector3, n: Vector3, r: float, col: int, lit := 0.0, h := 0.02) -> void:
	mb.cyl(c - n * 0.004, c + n * h, r * 1.25, 0x202224, 0.5, 0.3, 10)
	mb.cyl(c + n * h, c + n * (h + 0.008), r, col, 0.35, 0.0, 10, lit)

## a toggle switch: a little bezel and a bat-handle leaning up
static func _toggle(mb: MB, c: Vector3, n: Vector3, up: Vector3) -> void:
	mb.cyl(c - n * 0.004, c + n * 0.008, 0.012, 0x9aa0a6, 0.3, 0.8, 8)
	mb.cyl(c + n * 0.008, c + n * 0.035 + up * 0.012, 0.004, 0xc8ccd0, 0.3, 0.9, 5)

static func _tram_w(mb: MB, e: Vector3) -> void:
	# W class W8 (the City Circle's): pale duck-egg green below the windows, a green ledge round under them, mustard
	# window frames, the smoke-darkened cream ceiling. At the left the old controller cabinet with its brass-boss power
	# handle and the reverser key; in the middle the modern black instrument box (speedometer, the traction system's LCD,
	# lamp-buttons); right of it the air-brake valve on its column, the emergency stop box and the brass air gauge on
	# the ledge; the hand-brake's steel handle low at the left, the foot gong on the floor.
	var fl := e.y - 1.42
	var ro := e.y + 0.6
	var zb := e.z - 1.05
	var zf := e.z + 0.95
	var W := 1.22
	var wy0 := e.y - 0.7
	var wy1 := e.y + 0.2
	var DUCK := 0x6f8279
	var SILL := 0x264f39
	var FRAME := 0x6f5f34
	var CREAM := 0x8c7a56   # the old varnished-cream ceiling, smoke-darkened
	_tram_shell(mb, e, fl, ro, zb, zf, W, DUCK, CREAM, FRAME, wy0, wy1, "w", 0x2e2c2a)
	for sx in [-1, 1]:   # the green ledge along each side, and the mustard rail above the side windows
		mb.box(Vector3(sx * (W - 0.09), wy0 + 0.08, (zb + zf - 0.35) / 2), Vector3(0.2, 0.05, zf - zb - 0.35), SILL, 0.5, 6)
		mb.box(Vector3(sx * (W - 0.05), wy1 + 0.02, (zb + zf - 0.35) / 2), Vector3(0.1, 0.08, zf - zb - 0.35), FRAME, 0.55, 6)
	# the end: posts between three panes, the panel below them, the header above, the green ledge running round
	var pts := [Vector3(W, 0, zf - 0.35), Vector3(0.62, 0, zf + 0.02), Vector3(-0.62, 0, zf + 0.02), Vector3(-W, 0, zf - 0.35)]
	for k in 3:
		var a: Vector3 = pts[k]
		var b: Vector3 = pts[k + 1]
		var m := (a + b) / 2
		var L := (b - a).length()
		var ang := atan2(b.z - a.z, b.x - a.x)
		var rb := Basis(Vector3.UP, -ang)
		mb.box(Vector3(m.x, (fl + wy0) / 2, m.z), Vector3(L + 0.02, wy0 - fl, 0.06), DUCK, 0.6, 6, 0, 0, rb)
		mb.box(Vector3(m.x, (wy1 + ro) / 2, m.z), Vector3(L + 0.02, ro - wy1, 0.06), CREAM, 0.7, 0, 0, 0, rb)
		mb.box(Vector3(m.x, wy0 + 0.03, m.z) + rb * Vector3(0, 0, -0.1), Vector3(L + 0.04, 0.05, 0.24), SILL, 0.45, 6, 0, 0, rb)
		mb.box(Vector3(m.x, wy0 + 0.0, m.z) + rb * Vector3(0, 0, -0.03), Vector3(L, 0.06, 0.08), FRAME, 0.5, 6, 0, 0, rb)
		mb.box(Vector3(m.x, wy1, m.z) + rb * Vector3(0, 0, -0.03), Vector3(L, 0.08, 0.08), FRAME, 0.5, 6, 0, 0, rb)
		var n := rb * Vector3(0, 0, 1)
		if k == 1:   # one wiper, on the driver's middle pane, hung from the top
			_wiper(Vector3(m.x, wy1 - 0.04, m.z) + n * 0.05, rb * Vector3(1, 0, 0), Vector3(0, -1, 0), (wy1 - wy0) * 0.75, -0.8, 0.8)
			_pane(Vector3(m.x, (wy0 + wy1) / 2, m.z) - n * 0.03, L * 0.5, (wy1 - wy0) * 0.5)
	for p in pts:   # the window posts, mustard, with a brass strip on the two in the middle
		var px: Vector3 = p
		mb.box(Vector3(px.x, (wy0 + wy1) / 2, px.z - 0.03), Vector3(0.09, wy1 - wy0, 0.08), FRAME, 0.5, 6)
		if absf(px.x) < 1.0:
			mb.box(Vector3(px.x, (wy0 + wy1) / 2, px.z - 0.075), Vector3(0.022, wy1 - wy0 - 0.06, 0.02), 0xb8963a, 0.3, 0, 0, 0.8)
	mb.cyl(Vector3(0.4, wy1 + 0.1, zf - 0.08), Vector3(0.4, wy1 + 0.1, zf - 0.2), 0.025, BRASS, 0.3, 0.9, 8)   # the destination roller's handle
	mb.box(Vector3(-0.85, wy0 + 0.35, zf - 0.32), Vector3(0.22, 0.16, 0.02), 0xf2d21a, 0.6)   # a yellow warning label on the left post
	# the controller: a duck-egg cabinet with a darker top plate (SERIES, PAR, OFF), the brass boss and the curved power
	# handle with its black knob and red cap; the reverser's square key beside it
	var cp := Vector3(0.62, fl, e.z + 0.5)
	var ch := wy0 - fl + 0.02
	mb.box(cp + Vector3(0, ch / 2, 0), Vector3(0.36, ch, 0.42), 0x8a9a92, 0.55, 6)
	mb.box(cp + Vector3(0, ch + 0.012, -0.01), Vector3(0.38, 0.025, 0.44), 0x6f7e77, 0.5, 6)
	for k in 4:   # the notch markings
		mb.box(cp + Vector3(0.1 - k * 0.06, ch + 0.026, -0.12 + absf(k - 1.5) * 0.02), Vector3(0.035, 0.004, 0.012), 0x2a2e2c, 0.6)
	var hb := cp + Vector3(0.02, ch + 0.025, 0.02)
	mb.cyl(hb, hb + Vector3(0, 0.06, 0), 0.06, 0x8a7a50, 0.35, 0.85, 14)
	mb.cyl(hb + Vector3(0, 0.06, 0), hb + Vector3(-0.05, 0.1, -0.12), 0.022, 0x9a8a5a, 0.3, 0.9, 8)
	mb.cyl(hb + Vector3(-0.05, 0.1, -0.12), hb + Vector3(-0.06, 0.2, -0.18), 0.02, 0x9a8a5a, 0.3, 0.9, 8)
	mb.cyl(hb + Vector3(-0.06, 0.2, -0.18), hb + Vector3(-0.065, 0.27, -0.2), 0.03, 0x1a1a1a, 0.4, 0.0, 10)
	mb.cyl(hb + Vector3(-0.065, 0.27, -0.2), hb + Vector3(-0.066, 0.285, -0.2), 0.024, 0xc8281e, 0.4, 0.0, 10, 0.25)
	mb.box(cp + Vector3(-0.08, ch + 0.05, 0.13), Vector3(0.06, 0.05, 0.06), 0x6e6a60, 0.4, 0, 0, 0.7)   # the reverser boss and its key
	mb.box(cp + Vector3(-0.08, ch + 0.09, 0.13), Vector3(0.1, 0.02, 0.025), 0x9aa0a6, 0.3, 0, 0, 0.8)
	# the instrument box in the middle: black, on a black pedestal, leaning back a little toward the driver
	var ib := Basis(Vector3(1, 0, 0), 0.35)
	var ic := Vector3(0.14, wy0 + 0.1, zf - 0.24)
	var nn := ib * Vector3(0, 0, -1)
	mb.box(Vector3(0.14, (fl + wy0) / 2 - 0.05, zf - 0.22), Vector3(0.32, wy0 - fl - 0.1, 0.22), 0x1e2022, 0.55)
	mb.box(ic, Vector3(0.58, 0.5, 0.12), 0x17191b, 0.45, 0, 0, 0.1, ib)
	for dx in [-0.27, 0.27]:
		for dy in [-0.23, 0.23]:
			mb.box(ic + ib * Vector3(dx, dy, -0.062), Vector3(0.012, 0.012, 0.006), 0x8a8e92, 0.3, 0, 0, 0.8, ib)   # screw heads
	mb.gauge(ic + ib * Vector3(0.15, 0.1, -0.065), nn, 0.075, A_WHITE, -0.9, 0x2a2a2a)
	mb.box(ic + ib * Vector3(-0.1, 0.17, -0.062), Vector3(0.24, 0.07, 0.008), 0x0c0d0e, 0.3, 0, 0, 0, ib)
	mb.quad(ic + ib * Vector3(-0.1, 0.17, -0.067), ib * Vector3(-0.1, 0, 0), ib * Vector3(0, 0.022, 0), A_LCD, 1.0)
	var row1 := [0x9a1a14, 0xd02a1a, 0xc8281e, 0xe08a1a]
	for k in 4:
		_btn(mb, ic + ib * Vector3(-0.21 + k * 0.07, 0.07, -0.06), nn, 0.017, row1[k], 0.35 if k == 1 else 0.1)
	for k in 4:
		_btn(mb, ic + ib * Vector3(-0.21 + k * 0.07, -0.03, -0.06), nn, 0.017, 0xd8dcdc, 0.05)
	var row3 := [0xe07a1a, 0xc8281e, 0xe07a1a]
	for k in 3:
		_btn(mb, ic + ib * Vector3(-0.18 + k * 0.08, -0.14, -0.06), nn, 0.019, row3[k], 0.2)
	_btn(mb, ic + ib * Vector3(0.18, -0.12, -0.06), nn, 0.03, 0x2aa04a, 0.25)   # the green track-brake button
	mb.cyl(ic + ib * Vector3(0.08, -0.12, -0.06), ic + ib * Vector3(0.08, -0.12, -0.1), 0.025, 0x111111, 0.5, 0.0, 10)   # a rotary switch
	mb.box(ic + ib * Vector3(0.08, -0.12, -0.105), Vector3(0.012, 0.045, 0.01), 0xd8dcdc, 0.5, 0, 0, 0, ib)
	for k in 3:
		_btn(mb, ic + ib * Vector3(-0.22 + k * 0.06, -0.21, -0.06), nn, 0.012, 0x3a3c3e, 0.0)
	# the air-brake valve: a pale grey cast body on a black column with its pipes, and its handle swinging over the top
	var bp := Vector3(-0.3, wy0 - 0.02, zf - 0.32)
	mb.cyl(Vector3(bp.x, fl, bp.z), bp - Vector3(0, 0.14, 0), 0.05, 0x1c1e20, 0.5, 0.5, 10)
	mb.box(bp - Vector3(0, 0.05, 0), Vector3(0.2, 0.2, 0.22), 0xb9bcb6, 0.6, 0, 0, 0.2)
	mb.cyl(bp + Vector3(0.1, -0.06, 0.02), bp + Vector3(0.22, -0.06, 0.06), 0.035, 0xb9bcb6, 0.6, 0.2, 10)
	mb.cyl(bp + Vector3(0.22, -0.06, 0.06), bp + Vector3(0.22, -0.3, 0.06), 0.022, 0x2a2a2a, 0.5, 0.5, 8)
	mb.cyl(bp + Vector3(0, 0.05, 0), bp + Vector3(0, 0.1, 0), 0.07, 0xa8aca6, 0.5, 0.4, 12)
	mb.lever(bp + Vector3(0, 0.1, 0), Vector3(0.45, 0.12, -0.6), 0.24, STEEL, 0x1a1a1a, 0.014)
	# on the ledge to the right: the emergency stop box (black, a red mushroom), the brass air gauge on its green pipes
	var es := Vector3(-0.78, wy0 + 0.14, zf - 0.38)
	mb.box(es, Vector3(0.14, 0.18, 0.12), 0x141516, 0.5)
	mb.cyl(es + Vector3(0, 0.09, 0), es + Vector3(0, 0.12, 0), 0.03, 0x2a2a2a, 0.4, 0.3, 10)
	mb.cyl(es + Vector3(0, 0.12, 0), es + Vector3(0, 0.15, 0), 0.04, 0xd0201a, 0.4, 0.0, 12, 0.2)
	mb.box(es + Vector3(0, 0.0, -0.062), Vector3(0.05, 0.05, 0.006), 0xc81e14, 0.4, 0, 0.6)
	mb.box(es + Vector3(0.0, 0.14, 0.09), Vector3(0.1, 0.09, 0.005), 0xf2c21a, 0.6, 0, 0, 0, Basis(Vector3(0, 1, 0), 0.0))
	var ag := Vector3(-1.02, wy0 + 0.22, zf - 0.6)
	mb.gauge(ag, Vector3(0.45, 0.1, -1), 0.07, A_PRESS, 0.2)
	for dx in [-0.03, 0.03]:
		mb.cyl(ag + Vector3(dx, -0.07, 0.02), ag + Vector3(dx, -0.22, 0.02), 0.012, 0x2f7a4a, 0.5, 0.3, 6)
		mb.cyl(ag + Vector3(dx, -0.13, 0.02), ag + Vector3(dx, -0.15, 0.02), 0.02, 0x9a8650, 0.3, 0.8, 8)
	# the hand brake: a steel D-handle on its shaft low at the left, the foot gong, a timber stool, the bell cord
	var hp := Vector3(0.98, fl + 0.55, e.z + 0.05)
	mb.cyl(Vector3(hp.x, fl, hp.z), hp, 0.03, 0x2a2a2a, 0.5, 0.6, 8)
	mb.wheel(hp + Vector3(-0.02, 0.0, -0.05), Vector3(1, 0, 0), 0.13, 0x8f9498, 0, 0.018)
	mb.cyl(Vector3(0.15, fl, e.z + 0.45), Vector3(0.15, fl + 0.05, e.z + 0.45), 0.07, BRASS, 0.3, 0.9, 12)
	mb.cyl(Vector3(0, fl, e.z - 0.25), Vector3(0, fl + 0.62, e.z - 0.25), 0.04, 0x2a2a2a, 0.5, 0.6, 8)
	mb.cyl(Vector3(0, fl + 0.62, e.z - 0.25), Vector3(0, fl + 0.68, e.z - 0.25), 0.2, WOOD, 0.6, 0.0, 14)
	mb.cyl(Vector3(0.9, ro - 0.12, zb), Vector3(0.9, ro - 0.12, zf - 0.3), 0.008, 0x8a6a3a, 0.8, 0.0, 4)

static func _tram_z(mb: MB, e: Vector3) -> void:
	# Z3: beige walls, blue carpet with a chequer-plate footrest and three pedals, and the AEG desk: a long black panel
	# leaning back toward the driver across the front of the cab (the breakers, the blue forward/reverse switch, the red
	# battery switch, rows of toggles and coloured push buttons, the speedometer and air gauge), with a black hood over
	# it under the windscreen and a grey casing below; the T-bar controller under the left hand, the ticketing console at
	# the right, one big raked windscreen with two wipers and a roller blind
	var fl := e.y - 1.47
	var ro := e.y + 0.72
	var zb := e.z - 1.2
	var zf := e.z + 0.62
	var W := 1.25
	var wy0 := e.y - 0.8
	var wy1 := e.y + 0.53
	var BEIGE := 0xcbbf9e
	_tram_shell(mb, e, fl, ro, zb, zf, W, BEIGE, 0xe6e2d8, 0x2a2c2e, wy0, wy1, "z", 0x2b3a62)
	var rk := Basis(Vector3(1, 0, 0), -0.18)
	var gz := zf + 0.25
	mb.box(Vector3(0, (wy1 + ro) / 2 + 0.05, gz - 0.25), Vector3(2 * W, ro - wy1 + 0.1, 0.06), 0xe6e2d8, 0.6)
	for sx in [-1, 1]:
		mb.box(Vector3(sx * (W - 0.08), (wy0 + wy1) / 2, gz - 0.18), Vector3(0.16, wy1 - wy0, 0.1), 0x1c1e20, 0.5, 0, 0, 0, rk)
		_wiper(Vector3(sx * 0.55, wy0 + 0.05, gz - 0.12), Vector3(1, 0, 0), rk * Vector3(0, 1, 0), (wy1 - wy0) * 0.8, 1.5 * sx, -0.15 * sx)
		_pane(Vector3(sx * 0.56, (wy0 + wy1) / 2, gz - 0.2), 0.56, (wy1 - wy0) * 0.5)
	mb.box(Vector3(0, wy1 + 0.02, gz - 0.25), Vector3(2 * W - 0.2, 0.06, 0.08), 0x1c1e20, 0.5)
	mb.box(Vector3(0, wy1 - 0.03, gz - 0.36), Vector3(1.6, 0.07, 0.07), 0x2a2c2e, 0.5)                                  # the roller blind's box
	mb.box(Vector3(0.25, wy1 - 0.15, gz - 0.42), Vector3(0.9, 0.2, 0.012), 0x3a3c3e, 0.7, 0, 0, 0, Basis(Vector3(1, 0, 0), 0.25))
	# the hood: a black shelf under the windscreen, running the full width
	var hy := wy0 + 0.02
	mb.box(Vector3(0, hy + 0.01, e.z + 0.73), Vector3(2 * W, 0.05, 0.12), 0x151617, 0.55)
	# the AEG panel: 1.7 m long, leaning back 50 degrees, aluminium edges top and bottom, the maker's plate
	var pb := Basis(Vector3(1, 0, 0), 0.88)
	var pc := Vector3(0.1, hy - 0.1, e.z + 0.57)
	var pn := pb * Vector3(0, 0, -1)
	mb.box(pc, Vector3(1.72, 0.34, 0.06), 0x16171a, 0.45, 0, 0, 0.1, pb)
	for dy in [-0.175, 0.175]:
		mb.box(pc + pb * Vector3(0, dy, -0.02), Vector3(1.74, 0.02, 0.07), 0xa8acb0, 0.3, 0, 0, 0.8, pb)
	for dx in [-0.86, -0.4, 0.42, 0.86]:
		mb.box(pc + pb * Vector3(dx, 0, -0.03), Vector3(0.012, 0.32, 0.01), 0x55585c, 0.4, 0, 0, 0.6, pb)   # the panel's seams
	mb.box(pc + pb * Vector3(-0.62, -0.12, -0.034), Vector3(0.12, 0.035, 0.004), 0xc8ccd0, 0.4, 0, 0, 0.7, pb)   # AEG
	var P := func(a: float, b: float) -> Vector3: return pc + pb * Vector3(a, b, -0.032)
	# left end: a red breaker panel, the blue lamp, a toggle
	mb.box(P.call(0.78, 0.03), Vector3(0.1, 0.16, 0.01), 0x7a1a16, 0.5, 0, 0, 0, pb)
	mb.box(P.call(0.78, 0.07) + pn * 0.008, Vector3(0.03, 0.05, 0.012), 0xd8d0c8, 0.5, 0, 0, 0, pb)
	_btn(mb, P.call(0.64, -0.07), pn, 0.024, 0x1f5fc8, 0.35)
	_toggle(mb, P.call(0.64, 0.07), pn, pb * Vector3(0, 1, 0))
	# the forward/reverse switch (a blue key on a grey plate) and the red battery switch
	mb.box(P.call(0.47, 0.02), Vector3(0.1, 0.12, 0.006), 0x6a6e72, 0.5, 0, 0, 0.4, pb)
	mb.box(P.call(0.47, 0.02) + pn * 0.02, Vector3(0.035, 0.07, 0.03), 0x3f8fd8, 0.5, 0, 0, 0, pb)
	mb.cyl(P.call(0.33, 0.03), P.call(0.33, 0.03) + pn * 0.03, 0.035, 0x8a1810, 0.5, 0.0, 12)
	mb.box(P.call(0.33, 0.03) + pn * 0.04, Vector3(0.025, 0.09, 0.02), 0xc8281e, 0.5, 0, 0, 0, pb)
	for k in 4:
		_toggle(mb, P.call(0.18 + k * -0.055, 0.08), pn, pb * Vector3(0, 1, 0))
		mb.box(P.call(0.18 + k * -0.055, 0.03), Vector3(0.035, 0.012, 0.004), 0xd8dcdc, 0.5, 0, 0, 0, pb)
	_btn(mb, P.call(0.12, -0.09), pn, 0.016, 0x2a6ad0, 0.2)
	# the middle: a fault lamp, a row of coloured push buttons, the speedometer and the air gauge
	mb.box(P.call(-0.02, 0.09), Vector3(0.05, 0.035, 0.008), 0xe0a020, 0.4, 0, 0.5, 0, pb)
	var cols := [0xe8c21e, 0xd84a8a, 0xe8c21e, 0x2a6ad0, 0x2a6ad0, 0x2aa04a]
	for k in 6:
		mb.box(P.call(-0.05 + k * -0.045, -0.1) + pn * 0.008, Vector3(0.032, 0.022, 0.016), cols[k], 0.4, 0, 0.2, 0, pb)
	mb.gauge(P.call(-0.16, 0.04), pn, 0.075, A_WHITE, -0.9, 0x202224)
	mb.gauge(P.call(-0.32, 0.06), pn, 0.05, A_PRESS, 0.3, 0x202224)
	_btn(mb, P.call(-0.44, 0.08), pn, 0.016, 0xc8281e, 0.3)
	_btn(mb, P.call(-0.44, -0.02), pn, 0.016, 0xe8c21e, 0.1)
	for k in 3:
		_btn(mb, P.call(-0.36 + k * -0.05, -0.1), pn, 0.013, 0x2a6ad0, 0.1)
	# right end: small switches and lamps
	for k in 3:
		_toggle(mb, P.call(-0.58 + k * -0.06, 0.06), pn, pb * Vector3(0, 1, 0))
	_btn(mb, P.call(-0.76, 0.06), pn, 0.016, 0xc8281e, 0.25)
	_btn(mb, P.call(-0.76, -0.06), pn, 0.016, 0x2aa04a, 0.25)
	# the grey casing below the panel down to the floor, the knee recess, the footrest and pedals
	var yb := hy - 0.24
	mb.box(Vector3(0.62, (fl + yb) / 2, e.z + 0.42), Vector3(0.66, yb - fl, 0.5), 0x8e9294, 0.5, 6, 0, 0.3)
	mb.box(Vector3(-0.62, (fl + yb) / 2, e.z + 0.42), Vector3(0.66, yb - fl, 0.5), 0x8e9294, 0.5, 6, 0, 0.3)
	mb.box(Vector3(0, yb - 0.05, e.z + 0.42), Vector3(0.6, 0.1, 0.5), 0x8e9294, 0.5, 6, 0, 0.3)
	mb.box(Vector3(0, (fl + yb) / 2, e.z + 0.62), Vector3(0.6, yb - fl, 0.04), 0x6c7072, 0.6, 6, 0, 0.3)
	mb.box(Vector3(0, fl + 0.03, e.z + 0.38), Vector3(0.62, 0.05, 0.42), 0xa4a8aa, 0.35, 6, 0, 0.75, Basis(Vector3(1, 0, 0), -0.25))   # chequer plate
	for k in 3:
		var px := -0.18 + k * 0.18
		mb.box(Vector3(px, fl + 0.12, e.z + 0.42), Vector3(0.11, 0.03, 0.2), 0x1c1d1e, 0.7, 0, 0, 0, Basis(Vector3(1, 0, 0), -0.45))
		mb.box(Vector3(px, fl + 0.06, e.z + 0.5), Vector3(0.05, 0.1, 0.05), 0x2a2a2a, 0.6)
	# the T-bar controller under the left hand, the bell push
	var mc := Vector3(0.62, yb + 0.03, e.z + 0.22)
	mb.box(mc, Vector3(0.16, 0.06, 0.3), 0x1a1c1e, 0.5)
	mb.cyl(mc + Vector3(0, 0.03, 0.02), mc + Vector3(0, 0.2, 0.06), 0.015, 0x3a3a3a, 0.4, 0.5, 8)
	mb.cyl(mc + Vector3(-0.07, 0.2, 0.06), mc + Vector3(0.07, 0.2, 0.06), 0.022, 0x1a1a1a, 0.5, 0.0, 10)
	mb.cyl(Vector3(-0.5, yb, e.z + 0.3), Vector3(-0.5, yb + 0.03, e.z + 0.3), 0.04, 0xe8c21e, 0.4)
	# the ticketing console at the right: a grey stand, a keypad and a small green screen
	var tc := Vector3(-0.95, hy + 0.12, e.z + 0.05)
	mb.box(Vector3(tc.x, (fl + tc.y) / 2, tc.z), Vector3(0.3, tc.y - fl, 0.34), 0xb9b4a4, 0.6, 6)
	var tb := Basis(Vector3(1, 0, 0), 0.6)
	mb.box(tc + Vector3(0, 0.08, 0.02), Vector3(0.2, 0.14, 0.1), 0x202224, 0.4, 0, 0, 0, tb)
	mb.quad(tc + Vector3(0, 0.12, 0.0) + tb * Vector3(0, 0, -0.052), tb * Vector3(-0.07, 0, 0), tb * Vector3(0, 0.03, 0), A_LCD, 0.9)
	for r in 3:
		for c in 3:
			mb.box(tc + Vector3(-0.04 + c * 0.04, 0.05 - r * 0.025, 0.02) + tb * Vector3(0, 0, -0.055), Vector3(0.028, 0.018, 0.008), 0x9aa0a6, 0.5, 0, 0, 0, tb)
	# the driver's seat: blue fabric on a column
	var sp := Vector3(0, fl, e.z - 0.3)
	mb.cyl(sp, sp + Vector3(0, 0.45, 0), 0.05, 0x2a2a2a, 0.5, 0.6, 10)
	mb.box(sp + Vector3(0, 0.5, 0), Vector3(0.52, 0.12, 0.5), 0x26365e, 0.95)
	mb.box(sp + Vector3(0, 0.97, -0.25), Vector3(0.52, 0.82, 0.12), 0x26365e, 0.95, 0, 0, 0, Basis(Vector3(1, 0, 0), 0.12))
	mb.box(sp + Vector3(0, 1.45, -0.3), Vector3(0.3, 0.16, 0.1), 0x26365e, 0.95)

static func _tram_g(mb: MB, e: Vector3) -> void:
	# G class: the tall wrap-round windscreen with its pantograph wiper and a roller blind; below it a long charcoal desk
	# right across the cab. In the middle a black pod with the speedometer screen and its keys; at the left the driver's
	# touch screen; at the right the key panel with its amber readout, a row of lit round buttons and the red emergency
	# stop; the camera-mirror screens up at the corners; the master controller on the seat's left armrest.
	var fl := e.y - 1.55
	var ro := e.y + 1.15
	var zb := e.z - 1.1
	var zf := e.z + 0.85
	var W := 1.22
	var wy0 := e.y - 0.75
	var wy1 := e.y + 0.95
	_tram_shell(mb, e, fl, ro, zb, zf, W, 0xb8bcc0, 0xe4e6e8, 0x1c1e20, wy0, wy1, "g", 0x2e3236)
	var rk := Basis(Vector3(1, 0, 0), -0.32)
	var gz := zf + 0.55
	for sx in [-1, 1]:
		mb.box(Vector3(sx * (W + 0.02), (wy0 + wy1) / 2, gz - 0.35), Vector3(0.06, wy1 - wy0, 0.08), 0x16181a, 0.5, 0, 0, 0, rk)
		mb.box(Vector3(sx * (W - 0.2), wy1 - 0.35, gz - 0.52), Vector3(0.22, 0.16, 0.04), 0x101214, 0.3, 0, 0, 0, Basis(Vector3.UP, sx * 0.5))
		mb.quad(Vector3(sx * (W - 0.2), wy1 - 0.35, gz - 0.55) + Basis(Vector3.UP, sx * 0.5) * Vector3(0, 0, -0.022), Basis(Vector3.UP, sx * 0.5) * Vector3(-0.1, 0, 0), Vector3(0, 0.07, 0), A_SCREEN1, 1.0)
	mb.box(Vector3(0, wy1 + 0.04, gz - 0.62), Vector3(2 * W - 0.2, 0.08, 0.1), 0x16181a, 0.5)
	mb.box(Vector3(0, (wy1 + ro) / 2 + 0.06, gz - 0.66), Vector3(2 * W, ro - wy1 + 0.12, 0.06), 0xe4e6e8, 0.6)
	mb.box(Vector3(0, wy1 - 0.02, gz - 0.7), Vector3(1.7, 0.08, 0.08), 0x2a2c2e, 0.5)   # the roller blind's box
	# the pantograph wiper: one long blade kept upright by two arms from the middle of the dash
	_wiper(Vector3(0.1, wy0 + 0.06, gz - 0.2), Vector3(1, 0, 0), rk * Vector3(0, 1, 0), (wy1 - wy0) * 0.85, 1.5, -1.0)
	_pane(Vector3(0, (wy0 + wy1) / 2, gz - 0.42), W - 0.15, (wy1 - wy0) * 0.5)
	# the desk: a charcoal front, a black top sloping up to the glass, a lip at its edge
	var yd := wy0 - 0.05
	mb.box(Vector3(0, (fl + yd) / 2, e.z + 0.5), Vector3(2 * W, yd - fl, 0.6), 0x2b2e32, 0.7, 6)
	mb.box(Vector3(0, yd + 0.02, e.z + 0.58), Vector3(2 * W, 0.05, 0.76), 0x1a1c1f, 0.55, 6, 0, 0, Basis(Vector3(1, 0, 0), -0.1))
	mb.box(Vector3(0, yd + 0.035, e.z + 0.21), Vector3(2 * W - 0.1, 0.06, 0.05), 0x3a3e42, 0.5, 6)
	mb.box(Vector3(0, (fl + yd) / 2 - 0.1, e.z + 0.205), Vector3(0.7, yd - fl - 0.3, 0.02), 0x1e2124, 0.8)   # the knee recess
	# the middle pod: a black housing standing up from the desk, the speedometer screen and its keys
	var tb := Basis(Vector3(1, 0, 0), 0.35)
	var pc := Vector3(0, yd + 0.2, e.z + 0.56)
	mb.box(pc, Vector3(0.36, 0.3, 0.08), 0x0e0f11, 0.35, 0, 0, 0.1, tb)
	mb.box(pc + Vector3(0, -0.12, 0.06), Vector3(0.3, 0.12, 0.16), 0x141618, 0.5)
	mb.quad(pc + tb * Vector3(0, 0.01, -0.042), tb * Vector3(-0.13, 0, 0), tb * Vector3(0, 0.13, 0), A_GSPEED, 1.15)
	for sx in [-1, 1]:
		for k in 4:
			mb.box(pc + tb * Vector3(sx * 0.16, 0.1 - k * 0.065, -0.045), Vector3(0.022, 0.035, 0.01), 0x3a3e44, 0.5, 0, 0.05 if k else 0.3, 0, tb)
	# left: the touch screen, leaning back, in a thin black frame
	var lc := Vector3(0.5, yd + 0.13, e.z + 0.6)
	var lb := Basis(Vector3.UP, -0.22) * Basis(Vector3(1, 0, 0), 0.55)
	mb.box(lc, Vector3(0.4, 0.24, 0.03), 0x0b0c0d, 0.3, 0, 0, 0.1, lb)
	mb.quad(lc + lb * Vector3(0, 0, -0.017), lb * Vector3(-0.185, 0, 0), lb * Vector3(0, 0.105, 0), A_TABLET, 1.05)
	mb.box(lc + Vector3(0, -0.12, 0.05), Vector3(0.08, 0.06, 0.06), 0x16181a, 0.5)
	# right: the key panel and its readout, a row of lit round buttons, a key switch, the red emergency stop
	var rc := Vector3(-0.5, yd + 0.08, e.z + 0.55)
	var rb := Basis(Vector3.UP, 0.22) * Basis(Vector3(1, 0, 0), 0.5)
	var rn := rb * Vector3(0, 0, -1)
	mb.box(rc, Vector3(0.44, 0.22, 0.05), 0x101113, 0.4, 0, 0, 0.1, rb)
	mb.quad(rc + rb * Vector3(0, 0.04, -0.027), rb * Vector3(-0.19, 0, 0), rb * Vector3(0, 0.048, 0), A_LEDPANEL, 1.0)
	var lit := [0xe07a1a, 0xd02a1a, 0xd02a1a, 0x2aa04a]
	for k in 4:
		_btn(mb, rc + rb * Vector3(0.15 - k * 0.09, -0.06, -0.025), rn, 0.02, lit[k], 0.45)
	mb.cyl(rc + rb * Vector3(-0.19, -0.06, -0.025), rc + rb * Vector3(-0.19, -0.06, -0.04), 0.018, 0x9aa0a6, 0.3, 0.8, 10)   # key switch
	var es := Vector3(-0.92, yd + 0.08, e.z + 0.5)
	mb.cyl(es, es + Vector3(0, 0.02, 0), 0.06, 0xf2c21a, 0.5, 0.0, 14)
	mb.cyl(es + Vector3(0, 0.02, 0), es + Vector3(0, 0.06, 0), 0.022, 0x2a2a2a, 0.5, 0.3, 10)
	mb.cyl(es + Vector3(0, 0.06, 0), es + Vector3(0, 0.09, 0), 0.045, 0xd0201a, 0.4, 0.0, 14, 0.2)
	# small things on the desk: the radio handset, a row of rocker switches by the left screen
	mb.box(Vector3(0.9, yd + 0.06, e.z + 0.45), Vector3(0.08, 0.04, 0.22), 0x1a1a1a, 0.5)
	for k in 4:
		mb.box(Vector3(0.22 + k * 0.05, yd + 0.05, e.z + 0.38), Vector3(0.03, 0.02, 0.045), 0x3a3e44 if k % 2 else 0xd8dcdc, 0.5, 0, 0, 0, Basis(Vector3(1, 0, 0), -0.1))
	# the seat with the master controller on its left armrest
	var sp := Vector3(0, fl, e.z - 0.15)
	mb.cyl(sp, sp + Vector3(0, 0.42, 0), 0.05, 0x2a2a2a, 0.5, 0.6, 10)
	mb.box(sp + Vector3(0, 0.48, 0), Vector3(0.52, 0.12, 0.5), 0x2a3036, 0.9)
	mb.box(sp + Vector3(0, 0.98, -0.26), Vector3(0.5, 0.85, 0.12), 0x2a3036, 0.9, 0, 0, 0, Basis(Vector3(1, 0, 0), 0.1))
	for sx in [-1, 1]:
		mb.box(sp + Vector3(sx * 0.34, 0.72, 0.1), Vector3(0.1, 0.08, 0.48), 0x22262a, 0.7)
	mb.box(sp + Vector3(0.34, 0.8, 0.3), Vector3(0.12, 0.08, 0.14), 0x1a1a1a, 0.5)
	mb.cyl(sp + Vector3(0.34, 0.84, 0.3), sp + Vector3(0.34, 0.98, 0.34), 0.016, 0x2a2a2a, 0.4, 0.4, 8)
	mb.cyl(sp + Vector3(0.34, 0.98, 0.34), sp + Vector3(0.34, 1.03, 0.35), 0.03, 0x78be20, 0.5, 0.0, 10)

## The San Francisco cable car's grip section, round the gripman standing in the aisle between the outward-facing
## benches (the car's own outside stays drawn round him: LR.open_cab). What he works besides the grip lever (cc_grip,
## drawn with the car so it is seen from outside too): the wheel-brake pedal, the tall track-brake lever at his right
## with its wooden handle, the red emergency (slot) brake lever, the sand lever, the bell rope; the slot plate in the
## floor, the worn tread boards of the aisle, the back of the front dash with its lamp switch and fare box.
const CC_FL := 0.82
const CC_GRIP_Z := 2.95
static func _cablecar(mb: MB, e: Vector3) -> void:
	var fl := CC_FL
	var zf := 4.16
	var wood := 0x7a4a24
	var steel := 0x8a8e90
	# the aisle: tread boards running fore and aft, the slot plate the grip works through
	for k in 7:
		mb.box(Vector3(-0.42 + k * 0.14, fl + 0.06, 2.1), Vector3(0.12, 0.02, 3.4), 0x5e3c20 if k % 2 else 0x664226, 0.85, 2)
	mb.box(Vector3(0, fl + 0.075, CC_GRIP_Z), Vector3(0.36, 0.015, 0.9), 0x3a3c3e, 0.5, 0, 0, 0.6)
	mb.box(Vector3(0, fl + 0.083, CC_GRIP_Z), Vector3(0.05, 0.005, 0.8), 0x080808, 0.9)
	# the wheel-brake foot pedal and its ratchet, ahead of the gripman's right foot
	var pd := Vector3(-0.28, fl + 0.12, e.z + 0.35)
	mb.box(pd, Vector3(0.12, 0.03, 0.22), steel, 0.4, 0, 0, 0.8, Basis(Vector3(1, 0, 0), -0.35))
	mb.box(pd + Vector3(0, -0.04, 0.12), Vector3(0.04, 0.08, 0.04), 0x2a2a2a, 0.5)
	# the track-brake lever at his right: a long steel bar up from its quadrant, a varnished wooden handle
	var tb := Vector3(-0.52, fl + 0.08, e.z + 0.55)
	mb.box(tb + Vector3(0, 0.12, 0), Vector3(0.1, 0.24, 0.42), 0x2a2c2e, 0.5, 0, 0, 0.4)
	for k in 9:
		var a := lerpf(-0.5, 0.5, k / 8.0)
		mb.box(tb + Vector3(0, 0.25 + cos(a) * 0.05, sin(a) * 0.2), Vector3(0.11, 0.025, 0.025), steel, 0.4, 0, 0, 0.7)
	var tt := tb + Vector3(0, 1.1, 0.18)
	mb.cyl(tb + Vector3(0, 0.15, 0), tt, 0.022, steel, 0.35, 0.8, 8)
	mb.cyl(tt, tt + Vector3(0, 0.22, 0.04), 0.035, wood, 0.45, 0.0, 10)
	# the red emergency brake lever and the sand lever at his left
	var eb := Vector3(0.48, fl + 0.08, e.z + 0.75)
	mb.box(eb, Vector3(0.08, 0.1, 0.16), 0x2a2c2e, 0.5)
	mb.cyl(eb, eb + Vector3(0, 0.75, 0.12), 0.018, 0xb01a12, 0.35, 0.1, 8)
	mb.cyl(eb + Vector3(0, 0.75, 0.12), eb + Vector3(0, 0.82, 0.13), 0.03, 0x1a1a1a, 0.5, 0.0, 8)
	var sl := Vector3(0.36, fl + 0.08, e.z + 0.2)
	mb.cyl(sl, sl + Vector3(0, 0.55, 0.06), 0.014, steel, 0.4, 0.8, 6)
	mb.box(sl + Vector3(0, 0.56, 0.06), Vector3(0.1, 0.03, 0.03), 0x1a1a1a, 0.5)
	# the bell rope down from the bell under the roof, a wooden toggle on its end
	mb.cyl(Vector3(0, 2.62, 3.9), Vector3(0.55, 2.6, 3.2), 0.006, 0xd8d0b8, 0.9, 0.0, 4)
	mb.cyl(Vector3(0.55, 2.6, 3.2), Vector3(0.55, 2.05, 3.2), 0.006, 0xd8d0b8, 0.9, 0.0, 4)
	mb.cyl(Vector3(0.55, 2.05, 3.2), Vector3(0.55, 1.95, 3.2), 0.022, wood, 0.5, 0.0, 8)
	# the back of the front dash: varnished boards, the headlamp switch, the fare box and a grab rail
	mb.box(Vector3(0, fl + 0.5, zf - 0.05), Vector3(2.3, 0.9, 0.03), 0x5e3c22, 0.6, 2)
	for k in 6:
		mb.box(Vector3(0, fl + 0.12 + k * 0.15, zf - 0.065), Vector3(2.3, 0.01, 0.01), 0x5a3418, 0.6)
	mb.box(Vector3(-0.6, fl + 0.75, zf - 0.09), Vector3(0.12, 0.16, 0.06), 0x2a2a2a, 0.5)
	mb.cyl(Vector3(-0.6, fl + 0.78, zf - 0.12), Vector3(-0.6, fl + 0.78, zf - 0.15), 0.012, 0xc9a24a, 0.3, 0.8, 6)
	mb.cyl(Vector3(-0.9, fl + 0.95, zf - 0.12), Vector3(0.9, fl + 0.95, zf - 0.12), 0.018, 0xc9a24a, 0.25, 0.9, 8)
	for x in [-0.9, 0.9]:
		mb.cyl(Vector3(x, fl + 0.95, zf - 0.12), Vector3(x, fl + 0.95, zf - 0.06), 0.015, 0xc9a24a, 0.25, 0.9, 6)

## the grip lever, drawn with the car (seen from outside and from the grip section): the toothed quadrant on its stand
## over the slot, and the lever itself, a child named "lever" pivoting about x: leaning forward when let go, pulled
## back toward the gripman when gripping (game.gd turns it)
const CC_LEAN_OFF := 0.38
const CC_LEAN_ON := -0.32
static func cc_grip() -> Node3D:
	var root := Node3D.new()
	root.name = "grip"
	root.position = Vector3(0, CC_FL + 0.08, CC_GRIP_Z)
	var steel := 0x8a8e90
	var base := MB.new()
	base.box(Vector3(0, 0.1, 0), Vector3(0.16, 0.2, 0.5), 0x2a2c2e, 0.5, 0, 0, 0.4)
	for sx in [-1, 1]:   # the quadrant plates either side of the lever, their teeth along the top
		for k in 15:
			var a := lerpf(-0.6, 0.6, k / 14.0)
			base.box(Vector3(sx * 0.05, 0.2 + cos(a) * 0.32 - 0.32 + 0.3, sin(a) * 0.32), Vector3(0.02, 0.05, 0.03), steel, 0.35, 0, 0, 0.8, Basis(Vector3(1, 0, 0), a))
		base.box(Vector3(sx * 0.05, 0.25, 0), Vector3(0.02, 0.14, 0.42), 0x3a3c3e, 0.45, 0, 0, 0.5)
	var bm := MeshInstance3D.new()
	bm.mesh = base.mesh_outdoor()
	root.add_child(bm)
	var lv := MB.new()
	lv.cyl(Vector3(0, -0.05, 0), Vector3(0, 1.05, 0), 0.028, steel, 0.3, 0.85, 10)          # the shaft
	lv.cyl(Vector3(0, 0.1, 0.045), Vector3(0, 0.95, 0.045), 0.009, 0x6e7275, 0.4, 0.8, 6)   # the latch rod
	lv.box(Vector3(0, 0.33, 0.035), Vector3(0.05, 0.08, 0.05), 0x3a3c3e, 0.5, 0, 0, 0.5)    # the pawl
	lv.cyl(Vector3(0, 1.0, 0), Vector3(0, 1.24, 0), 0.04, 0x8a5a2c, 0.45, 0.0, 12)           # the wooden handle
	lv.box(Vector3(0, 0.95, 0.05), Vector3(0.03, 0.12, 0.05), steel, 0.35, 0, 0, 0.8)         # the latch grip
	var lm := MeshInstance3D.new()
	lm.name = "lever"
	lm.mesh = lv.mesh_outdoor()
	lm.rotation.x = CC_LEAN_OFF
	root.add_child(lm)
	return root

# ---------- the Fortescue battery locomotive's cab (SD70J-BB), its screens on an atlas of their own ----------
static var _fb_tex: ImageTexture
const A_FBS1 := Rect2(0, 0, 0.5, 0.40625)               # the operating screen: readouts, red blocks, the amber table
const A_FBS2 := Rect2(0.5, 0, 0.5, 0.40625)             # the battery screen: its two dials on violet
const A_FBS3 := Rect2(0, 0.40625, 0.5, 0.40625)         # the train-control screen in its silver case, dark
const A_FBCTL := Rect2(0.5, 0.40625, 0.5, 0.40625)      # the black controller face and its labels
const A_FBSW := Rect2(0, 0.8125, 0.5, 0.125)            # the row of small switches

static func _fb_atlas() -> ImageTexture:
	if _fb_tex:
		return _fb_tex
	var im := Image.create(512, 512, false, Image.FORMAT_RGBA8)
	im.fill(Color(0.03, 0.032, 0.036))
	var gn := Color(0.3, 0.95, 0.55)
	var am := Color(0.9, 0.68, 0.2)
	var wt := Color(0.85, 0.88, 0.9)
	var rd := Color(0.85, 0.16, 0.14)
	var bezel := func(o: Vector2i, frame: Color, key: Color):   # a black case, keys all round the glass
		im.fill_rect(Rect2i(o, Vector2i(256, 208)), frame)
		for i in 10:
			im.fill_rect(Rect2i(o.x + 34 + i * 19, o.y + 190, 14, 11), key)
			_dot(im, o + Vector2i(41 + i * 19, 195), 1, wt)
		for i in 6:
			im.fill_rect(Rect2i(o.x + 7, o.y + 26 + i * 25, 15, 14), key)
			im.fill_rect(Rect2i(o.x + 234, o.y + 26 + i * 25, 15, 14), key)
	# the operating screen
	var a := Vector2i(0, 0)
	bezel.call(a, Color(0.06, 0.063, 0.07), Color(0.2, 0.21, 0.23))
	im.fill_rect(Rect2i(28, 14, 200, 170), Color(0.012, 0.016, 0.022))
	for q in [[34, "PULL", "0"], [70, "BRAKE", "66"], [170, "KPH", "80"]]:
		im.fill_rect(Rect2i(q[0], 20, 34 if q[0] < 100 else 50, 30), Color(0.05, 0.16, 0.1))
		_gp_text(im, Vector2i(q[0] + 2, 22), q[1], 1, gn)
		_gp_text(im, Vector2i(q[0] + 8, 32), q[2], 2, gn)
	for k in 40:   # a dial between them
		var t := PI * 0.8 + PI * 1.4 * k / 39.0
		_dot(im, Vector2i(136 + int(cos(t) * 22), 44 + int(sin(t) * 22)), 1, wt if k < 26 else rd)
	_gp_text(im, Vector2i(129, 40), "75", 1, wt)
	for k in 3:
		im.fill_rect(Rect2i(66 + k * 46, 72, 34, 14), rd)
		im.fill_rect(Rect2i(70 + k * 46, 77, 24, 3), Color(0.98, 0.85, 0.8))
	_gp_text(im, Vector2i(34, 94), "BATTERY 90 PCT", 1, wt)
	_gp_text(im, Vector2i(34, 106), "REGEN READY", 1, gn)
	for i in 5:
		im.fill_rect(Rect2i(32, 120 + i * 9, 192, 7), am if i > 1 else Color(0.12, 0.13, 0.15))
		im.fill_rect(Rect2i(36, 122 + i * 9, 60 + (i * 37) % 80, 2), Color(0.15, 0.1, 0.02) if i > 1 else wt)
	for i in 6:
		im.fill_rect(Rect2i(32 + i * 33, 168, 29, 12), Color(0.35, 0.36, 0.4))
	# the battery screen: violet, two dials, an amber strip
	var b := Vector2i(256, 0)
	bezel.call(b, Color(0.06, 0.063, 0.07), Color(0.2, 0.21, 0.23))
	for y in 170:
		for x in 200:
			im.set_pixel(b.x + 28 + x, 14 + y, Color(0.09, 0.04, 0.08).lerp(Color(0.26, 0.1, 0.19), clampf(1.0 - Vector2(x - 110, y - 80).length() / 130.0, 0, 1)))
	im.fill_rect(Rect2i(b.x + 28, 14, 200, 16), Color(0.05, 0.05, 0.07))
	_gp_text(im, Vector2i(b.x + 34, 19), "BATTERY SYSTEM", 1, wt)
	im.fill_rect(Rect2i(b.x + 34, 36, 46, 26), Color(0.05, 0.05, 0.07))
	_gp_text(im, Vector2i(b.x + 38, 42), "IDLE", 2, wt)
	for c in [Vector2i(b.x + 116, 92), Vector2i(b.x + 184, 92)]:
		for k in 90:
			var t := PI * 0.75 + PI * 1.5 * k / 89.0
			for r in range(24, 29):
				im.set_pixel(c.x + int(cos(t) * r), c.y + int(sin(t) * r), Color(0.72, 0.42, 0.55) if k < 58 else Color(0.35, 0.12, 0.25))
		_gp_text(im, c + Vector2i(-8, -3), "MWH" if c.x < b.x + 150 else "KW", 1, wt)
	for i in 5:
		im.fill_rect(Rect2i(b.x + 34, 74 + i * 12, 38, 2), wt)
	im.fill_rect(Rect2i(b.x + 28, 140, 200, 22), am)
	for i in 3:
		im.fill_rect(Rect2i(b.x + 34, 143 + i * 6, 150 - i * 30, 2), Color(0.15, 0.1, 0.02))
	for i in 6:
		im.fill_rect(Rect2i(b.x + 32 + i * 33, 168, 29, 12), Color(0.35, 0.36, 0.4))
	# the train-control screen: a silver case, the glass dark, keys along the bottom and a cross of keys at the right
	im.fill_rect(Rect2i(0, 208, 256, 208), Color(0.34, 0.35, 0.37))
	im.fill_rect(Rect2i(4, 212, 248, 200), Color(0.42, 0.43, 0.45))
	im.fill_rect(Rect2i(22, 226, 170, 148), Color(0.018, 0.02, 0.026))
	im.fill_rect(Rect2i(24, 228, 60, 144), Color(0.03, 0.034, 0.045))
	for i in 9:
		im.fill_rect(Rect2i(24 + i * 19, 386, 14, 12), Color(0.12, 0.13, 0.14))
	for p in [[0, -18], [0, 18], [-15, 0], [15, 0], [0, 0]]:
		im.fill_rect(Rect2i(216 + p[0], 290 + p[1], 12, 14), Color(0.12, 0.13, 0.14))
	_dot(im, Vector2i(222, 384), 7, Color(0.3, 0.31, 0.33))
	_dot(im, Vector2i(222, 240), 4, Color(0.2, 0.6, 0.35))
	# the controller's face: black, white-on-black plates, a red and a green window, the yellow caution
	var o := Vector2i(256, 208)
	im.fill_rect(Rect2i(o, Vector2i(256, 208)), Color(0.035, 0.036, 0.04))
	_gp_text(im, o + Vector2i(14, 10), "CONTROLLER OPERATION", 1, wt)
	for i in 3:
		im.fill_rect(Rect2i(o.x + 14, o.y + 22 + i * 7, 110 - i * 16, 2), Color(0.6, 0.6, 0.6))
	im.fill_rect(Rect2i(o.x + 150, o.y + 10, 92, 44), Color(0.88, 0.74, 0.14))
	_gp_text(im, o + Vector2i(168, 14), "CAUTION", 1, Color(0.08, 0.07, 0.03))
	for i in 3:
		im.fill_rect(Rect2i(o.x + 156, o.y + 26 + i * 8, 78 - i * 10, 3), Color(0.1, 0.09, 0.03))
	im.fill_rect(Rect2i(o.x + 14, o.y + 62, 70, 20), Color(0.5, 0.06, 0.06))
	_gp_text(im, o + Vector2i(24, 68), "MOTORING", 1, wt)
	im.fill_rect(Rect2i(o.x + 14, o.y + 100, 70, 20), Color(0.08, 0.42, 0.2))
	_gp_text(im, o + Vector2i(30, 106), "REGEN", 1, wt)
	for i in 9:
		im.fill_rect(Rect2i(o.x + 104 + i * 15, o.y + 92, 2, 10 if i % 2 == 0 else 6), wt)
	_gp_text(im, o + Vector2i(102, 80), "8  6  4  2  0", 1, wt)
	im.fill_rect(Rect2i(o.x + 100, o.y + 108, 132, 16), Color(0.008, 0.008, 0.01))
	im.fill_rect(Rect2i(o.x + 60, o.y + 150, 120, 14), Color(0.008, 0.008, 0.01))
	_gp_text(im, o + Vector2i(62, 138), "FWD  NEUTRAL  REV", 1, wt)
	for p in [[6, 6], [250, 6], [6, 200], [250, 200], [92, 60], [240, 134]]:
		_dot(im, o + Vector2i(p[0], p[1]), 4, Color(0.5, 0.5, 0.5))
	im.fill_rect(Rect2i(o.x + 14, o.y + 176, 80, 22), Color(0.75, 0.75, 0.72))
	_gp_text(im, o + Vector2i(22, 183), "FORTESCUE", 1, Color(0.1, 0.1, 0.12))
	# the switches
	im.fill_rect(Rect2i(0, 416, 256, 64), Color(0.05, 0.052, 0.058))
	for i in 8:
		im.fill_rect(Rect2i(10 + i * 31, 424, 20, 5), wt)
		im.fill_rect(Rect2i(12 + i * 31, 434, 16, 26), Color(0.16, 0.17, 0.19))
		im.fill_rect(Rect2i(14 + i * 31, 436, 12, 11), Color(0.25, 0.5, 0.9) if i in [2, 5] else Color(0.3, 0.31, 0.33))
	im.generate_mipmaps()
	_fb_tex = ImageTexture.create_from_image(im)
	return _fb_tex

## what the cab's windscreen looks out on (FB in models/fortescue.js)
static func _fortescue_nose(mb: MB) -> void:
	var nv := 0x26335f
	var yl := 0xb8923a
	mb.box(Vector3(0, 2.5, 9.35), Vector3(3.0, 1.74, 0.85), nv, 0.8)
	for k in 6:
		var z := 9.8 + k * 0.145
		mb.box(Vector3(0, 2.48, z), Vector3(lerpf(2.88, 1.56, k / 5.0), 1.72, 0.15), nv, 0.8)
	mb.box(Vector3(0, 2.6, 9.92), Vector3(1.24, 2.1, 1.64), nv, 0.8)
	mb.box(Vector3(0, 1.69, 11.2), Vector3(2.0, 0.06, 1.15), 0x4a4c50, 0.9)
	for sx in [-1, 1]:
		var x: float = sx * 0.98
		for q in [[Vector3(sx * 1.3, 3.4, 9.25), Vector3(sx * 1.3, 3.6, 9.3)], [Vector3(sx * 1.3, 3.6, 9.3), Vector3(sx * 1.18, 3.56, 9.75)], [Vector3(sx * 1.18, 3.56, 9.75), Vector3(sx * 1.18, 3.36, 9.8)],
				[Vector3(sx * 1.02, 3.0, 10.32), Vector3(sx * 1.42, 2.75, 10.42)], [Vector3(sx * 1.42, 2.75, 10.42), Vector3(sx * 1.46, 0.7, 10.42)],
				[Vector3(x, 1.72, 10.74), Vector3(x, 2.72, 10.74)], [Vector3(x, 2.72, 10.74), Vector3(x, 2.72, 11.76)], [Vector3(x, 2.72, 11.76), Vector3(x, 1.72, 11.76)],
				[Vector3(sx * 0.36, 1.72, 11.76), Vector3(sx * 0.36, 2.72, 11.76)], [Vector3(sx * 0.36, 2.72, 11.76), Vector3(x, 2.72, 11.76)], [Vector3(x, 2.27, 11.76), Vector3(x, 2.27, 10.74)]]:
			mb.cyl(q[0], q[1], 0.024, yl, 0.6, 0.1, 8)

## the cab of 601, from a photo: beige walls and ceiling over a mauve-brown desk. The driver sits on the right. In front of
## him the desk's face bends round in three: at his left the control stand, the operating screen in a thick brown frame
## over the black controller with its handle, the switches beside it; ahead the train-control screen in its silver case;
## at his right the battery screen; under them the curved table top with its cup well. The wide raked panes with their
## wipers, speakers and a lamp panel in the ceiling, the sliding side windows, a black seat.
static func _fortescue(mb: MB, e: Vector3) -> void:
	var W := 1.44
	var fl := e.y - 1.65
	var z0 := 6.3
	var bg := 0x77716a
	var bg2 := 0x5f5a54
	var br := 0x6e5a56
	var br2 := 0x564744
	var bk := 0x202226
	var sv := 0x777b80
	var rub := 0x1a1b1d
	mb.box(Vector3(0, fl - 0.04, 7.6), Vector3(2 * W, 0.08, 2.7), 0x4a4a4c, 0.95, 3)
	# the sides with their sliding windows, the slope over them, the ceiling
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, z0, 8.75, fl, 4.24, [[6.62, 8.42, 3.5, 4.18]], bg, 0.8, 0, 0.05, rub)
		for z in [7.22, 7.82]:
			mb.box(Vector3(sx * (W - 0.01), 3.84, z), Vector3(0.04, 0.68, 0.04), 0x5c6064, 0.4, 0, 0, 0.4)
		mb.box(Vector3(sx * (W - 0.06), 3.4, 7.2), Vector3(0.09, 0.05, 1.1), bg2, 0.8)
		var c := Vector3(sx * (W + 1.06) / 2, 4.47, 7.35)
		mb.box(c, Vector3(Vector2(W - 1.06, 0.5).length() + 0.04, 0.04, 2.2), bg, 0.8, 0, 0, 0, Basis(Vector3(0, 0, 1), -sx * atan2(0.5, W - 1.06)))
		mb.box(Vector3(sx * (W - 0.03), 2.9, 7.4), Vector3(0.02, 0.03, 2.1), bg2, 0.8)
	mb.box(Vector3(0, 4.72, 7.3), Vector3(2.16, 0.04, 2.1), bg, 0.8)
	wall(mb, "z", z0, -W, W, fl, 4.74, [], bg, 0.8, 0, 0.05)
	mb.box(Vector3(0.75, 3.05, z0 + 0.04), Vector3(0.7, 1.9, 0.03), bg2, 0.75)
	mb.box(Vector3(0.48, 3.0, z0 + 0.08), Vector3(0.04, 0.16, 0.05), sv, 0.35, 0, 0, 0.5)
	mb.box(Vector3(-0.75, 3.2, z0 + 0.12), Vector3(0.9, 1.6, 0.18), bg2, 0.8)
	# the front: the wall under the glass, the raked panes' frames in black rubber, a beige pillar between them
	mb.box(Vector3(0, (fl + 3.46) / 2, 8.86), Vector3(2 * W, 3.46 - fl, 0.05), bg, 0.8)
	var bar := func(a: Vector3, b: Vector3, w: float, t: float, col: int):
		var y: Vector3 = (b - a).normalized()
		var x: Vector3 = y.cross(Vector3(0, 0, 1))
		if x.length() < 0.1:
			x = Vector3(1, 0, 0)
		x = x.normalized()
		mb.box((a + b) / 2, Vector3(w, (b - a).length() + w * 0.6, t), col, 0.75, 0, 0, 0, Basis(x, y, x.cross(y)))
	for sx in [-1, 1]:
		var a := Vector3(sx * 0.1, 3.52, 8.92)
		var b := Vector3(sx * 1.14, 3.52, 8.83)
		var c := Vector3(sx * 1.1, 4.38, 8.36)
		var d := Vector3(sx * 0.1, 4.38, 8.45)
		for q in [[a, b], [b, c], [c, d], [d, a]]:
			bar.call(q[0], q[1], 0.045, 0.05, rub)
		bar.call(Vector3(sx * 1.27, 3.46, 8.8), Vector3(sx * 1.24, 4.5, 8.26), 0.26, 0.05, bg)
		bar.call(Vector3(0, 4.52, 8.35), Vector3(sx * 1.2, 4.52, 8.25), 0.24, 0.05, bg)
		var u: Vector3 = (b - a).normalized() * float(sx)
		var v: Vector3 = (d - a).normalized()
		var top: Vector3 = (c + d) / 2
		_wiper(top + Vector3(0, -0.02, 0.06), u, -v, 0.78, 0.5, -0.5)
		_pane((a + b + c + d) / 4 + Vector3(0, 0, 0.03), 1.0, 0.92)
		# the round speaker and the grab bar over the pane, the sun visor folded up
		mb.cyl(Vector3(sx * 0.62, 4.69, 7.95), Vector3(sx * 0.62, 4.63, 7.93), 0.09, bk, 0.7, 0.0, 18)
		mb.box(Vector3(sx * 0.62, 4.5, 8.18), Vector3(0.7, 0.03, 0.2), bg2, 0.8, 0, 0, 0, Basis(Vector3(1, 0, 0), 0.5))
		mb.box(Vector3(sx * 0.95, 4.4, 8.22), Vector3(0.34, 0.05, 0.06), bk, 0.5)
	bar.call(Vector3(0, 3.46, 8.92), Vector3(0, 4.5, 8.42), 0.17, 0.06, bg)
	# the ledge under the glass
	mb.box(Vector3(0, 3.44, 8.75), Vector3(2 * W, 0.05, 0.24), bg, 0.75)
	# in the ceiling: the lamp panel, vents
	mb.box(Vector3(0, 4.69, 7.4), Vector3(0.6, 0.03, 0.9), bg2, 0.8)
	mb.box(Vector3(0, 4.67, 7.3), Vector3(0.34, 0.02, 0.5), 0xe4dfd0, 0.4, 0, 0.5)
	for k in 6:
		mb.box(Vector3(-0.75, 4.695, 7.05 + k * 0.07), Vector3(0.4, 0.012, 0.03), bg2, 0.8)
	# a screen on its panel: c its middle, looking at `to`; returns the panel's own frame
	var face := func(c: Vector3, to: Vector3) -> Basis:
		var n: Vector3 = (to - c).normalized()
		var u: Vector3 = Vector3.UP.cross(n).normalized()
		return Basis(u, n.cross(u), n)
	var eye := e + Vector3(0, -0.12, 0)
	# the desk's face in three: brown moulded housings, a lip round each screen
	for q in [[Vector3(-1.12, 3.2, 8.12), 0.52, 0.43, A_FBS2, false], [Vector3(-0.6, 3.2, 8.28), 0.5, 0.41, A_FBS3, true], [Vector3(-0.02, 3.46, 8.02), 0.56, 0.455, A_FBS1, false]]:
		var c: Vector3 = q[0]
		var B: Basis = face.call(c, eye)
		var w: float = q[1]
		var h: float = q[2]
		mb.box(c + B * Vector3(0, -0.02, -0.1), Vector3(w + 0.12, h + 0.14, 0.16), br, 0.7, 0, 0, 0, B)
		mb.box(c + B * Vector3(0, 0, -0.012), Vector3(w + 0.02, h + 0.02, 0.03), sv if q[4] else bk, 0.45, 0, 0, 0.5 if q[4] else 0.0, B)
		mb.quad(c + B * Vector3(0, 0, 0.006), B.x * w / 2, B.y * h / 2, q[3], 0.0 if q[4] else 0.55, 0.25)
	# the table: a brown top bending round to the driver, a thick rounded edge, the cup well
	mb.box(Vector3(-0.98, 2.9, 8.2), Vector3(0.9, 0.07, 0.9), br, 0.65)
	mb.cyl(Vector3(-0.92, 2.865, 7.86), Vector3(-0.92, 2.935, 7.86), 0.42, br, 0.65, 0.0, 28)
	mb.cyl(Vector3(-0.92, 2.87, 7.86), Vector3(-0.92, 2.9, 7.86), 0.435, br2, 0.6, 0.0, 28)
	mb.cyl(Vector3(-1.17, 2.93, 7.82), Vector3(-1.17, 2.941, 7.82), 0.07, br2, 0.5, 0.0, 18)
	mb.cyl(Vector3(-1.17, 2.932, 7.82), Vector3(-1.17, 2.943, 7.82), 0.056, 0x241c1a, 0.8, 0.0, 18)
	mb.box(Vector3(-0.8, (fl + 2.93) / 2, 8.45), Vector3(1.3, 2.93 - fl, 0.4), br2, 0.75)
	# the control stand at his left, turned to him: the controller's face, its handles, the switches
	var O := Vector3(0.02, 0, 7.72)
	var SB := Basis(Vector3(0, 1, 0), 0.62)
	mb.box(O + SB * Vector3(0, (fl + 3.24) / 2, 0.27), Vector3(0.74, 3.24 - fl, 0.5), br, 0.7, 0, 0, 0, SB)
	var cf := O + SB * Vector3(0, 2.96, 0.0)
	var CB := SB * Basis(Vector3(1, 0, 0), 0.22)
	mb.box(cf + CB * Vector3(0, 0, 0.03), Vector3(0.7, 0.52, 0.06), br, 0.7, 0, 0, 0, CB)
	mb.quad(cf + CB * Vector3(0.08, 0, -0.006), CB * Vector3(-0.26, 0, 0), CB * Vector3(0, 0.215, 0), A_FBCTL, 0.06, 0.5)
	var on := func(x: float, y: float, d: float) -> Vector3: return cf + CB * Vector3(x, y, -d)
	mb.cyl(on.call(-0.02, -0.02, 0.0), on.call(-0.02, -0.02, 0.1), 0.018, sv, 0.35, 0.6, 10)          # the throttle: a stout black grip across
	mb.cyl(on.call(0.05, -0.02, 0.11), on.call(-0.13, -0.035, 0.12), 0.026, 0x34363a, 0.45, 0.0, 14)
	mb.cyl(on.call(0.1, -0.11, 0.0), on.call(0.1, -0.11, 0.06), 0.012, sv, 0.35, 0.6, 8)
	mb.box(on.call(0.1, -0.11, 0.07), Vector3(0.1, 0.03, 0.025), 0x34363a, 0.45, 0, 0, 0, CB)
	for k in 3:   # the three blank plates, the round switch beneath them
		mb.box(on.call(-0.27, 0.16 - k * 0.1, 0.004), Vector3(0.1, 0.085, 0.01), 0x2a2c30, 0.6, 0, 0, 0, CB)
	mb.cyl(on.call(-0.27, -0.17, 0.0), on.call(-0.27, -0.17, 0.025), 0.034, 0x2a2c30, 0.5, 0.2, 14)
	mb.quad(cf + CB * Vector3(0.05, -0.3, 0.0) + SB * Vector3(0, 0, -0.02), SB * Vector3(-0.24, 0, 0), Vector3(0, 0.055, 0), A_FBSW, 0.12, 0.5)
	# the brake handle by the switches, the radio's handset on its hook at the window
	mb.lever(O + SB * Vector3(-0.3, 3.24, 0.14), SB * Vector3(-0.1, 0.5, -0.7), 0.16, sv, 0xb8342a, 0.011)
	mb.box(Vector3(-W + 0.08, 3.2, 8.0), Vector3(0.07, 0.24, 0.08), bk, 0.6)
	mb.box(Vector3(-W + 0.06, 3.75, 8.58), Vector3(0.05, 0.62, 0.07), bg2, 0.8)
	mb.cyl(Vector3(-W + 0.1, 3.5, 8.5), Vector3(-W + 0.1, 4.1, 8.42), 0.012, sv, 0.35, 0.6, 8)
	# the second side's desk, plain; the seats
	mb.box(Vector3(0.98, (fl + 3.1) / 2, 8.45), Vector3(0.86, 3.1 - fl, 0.6), br, 0.7)
	mb.box(Vector3(0.98, 3.12, 8.38), Vector3(0.9, 0.05, 0.74), br2, 0.65)
	for sp in [Vector3(-0.92, fl, 6.85), Vector3(0.92, fl, 6.95)]:
		mb.cyl(sp, sp + Vector3(0, 0.42, 0), 0.07, 0x3a3c40, 0.5, 0.3, 12)
		mb.box(sp + Vector3(0, 0.5, 0.05), Vector3(0.52, 0.14, 0.52), bk, 0.85)
		mb.box(sp + Vector3(0, 0.92, -0.22), Vector3(0.5, 0.74, 0.13), bk, 0.85, 0, 0, 0, Basis(Vector3(1, 0, 0), -0.1))
		mb.box(sp + Vector3(0, 1.4, -0.28), Vector3(0.3, 0.2, 0.1), bk, 0.85)


# ---------- the Chicago L 7000-series ----------
static var _ct7_tex: ImageTexture
const A_CT_SCR := Rect2(0, 0, 0.75, 0.5859375)          # the train's screen
const A_CT_CTL := Rect2(0, 0.59375, 0.5, 0.40625)       # the controller's quadrant and its lettering
const A_CT_LBL := Rect2(0.5, 0.59375, 0.5, 0.203125)    # OFF POSITION RELEASE, REV OFF FWD
const A_CT_ALT := Rect2(0.5, 0.8046875, 0.25, 0.0625)   # ALERTER
static func _ct7_atlas() -> ImageTexture:
	if _ct7_tex:
		return _ct7_tex
	var im := Image.create(256, 256, false, Image.FORMAT_RGBA8)
	im.fill(Color(0.03, 0.032, 0.036))
	var wt := Color(0.88, 0.92, 0.95)
	# the screen: slate blue, a title line, the speed large, the cars of the train, a row of keys at its foot
	for y in 150:
		im.fill_rect(Rect2i(0, y, 192, 1), Color(0.1, 0.16, 0.22).lerp(Color(0.2, 0.3, 0.38), y / 150.0))
	_gp_text(im, Vector2i(5, 5), "BROWN LINE", 1, wt)
	_gp_text(im, Vector2i(122, 5), "RUN 412", 1, wt)
	im.fill_rect(Rect2i(4, 15, 184, 1), wt)
	_gp_text(im, Vector2i(12, 26), "NEXT", 1, Color(0.6, 0.72, 0.8))
	_gp_text(im, Vector2i(12, 38), "THE LOOP", 2, wt)
	_gp_text(im, Vector2i(130, 26), "DOORS", 1, Color(0.6, 0.72, 0.8))
	im.fill_rect(Rect2i(130, 37, 46, 14), Color(0.1, 0.55, 0.3))
	_gp_text(im, Vector2i(134, 41), "CLOSED", 1, wt)
	for k in 6:
		im.fill_rect(Rect2i(12 + k * 28, 70, 25, 16), Color(0.62, 0.68, 0.72))
		im.fill_rect(Rect2i(14 + k * 28 + (0 if k % 2 else 19), 72, 3, 12), Color(0.15, 0.45, 0.9))
		_gp_text(im, Vector2i(20 + k * 28, 75), str(k + 1), 1, Color(0.08, 0.1, 0.12))
	_gp_text(im, Vector2i(12, 98), "TRACTION OK   BRAKES OK", 1, Color(0.5, 0.95, 0.6))
	im.fill_rect(Rect2i(4, 128, 184, 1), wt)
	for k in 4:
		im.fill_rect(Rect2i(6 + k * 46, 133, 42, 13), Color(0.05, 0.08, 0.1))
		_gp_text(im, Vector2i(11 + k * 46, 136), ["LIGHTS", "HEAT", "SIGNS", "RADIO"][k], 1, wt)
	# the quadrant: power above, brake below, a red line for emergency
	var o := Vector2i(0, 152)
	for k in 5:
		_gp_text(im, o + Vector2i(6, 6 + k * 19), ["POWER 3", "POWER 1", "COAST", "BRAKE", "EMERG"][k], 2 if k < 0 else 1, Color(0.95, 0.75, 0.2) if k == 3 else (Color(0.95, 0.25, 0.2) if k == 4 else wt))
		im.fill_rect(Rect2i(o.x + 60, o.y + 9 + k * 19, 40, 2), wt)
	im.fill_rect(Rect2i(108, 156, 10, 92), Color(0.005, 0.005, 0.006))
	_gp_text(im, Vector2i(134, 156), "OFF POSITION", 1, wt)
	_gp_text(im, Vector2i(146, 166), "RELEASE", 1, wt)
	_gp_text(im, Vector2i(134, 188), "REV  OFF  FWD", 1, wt)
	_gp_text(im, Vector2i(134, 210), "ALERTER", 1, wt)
	im.generate_mipmaps()
	_ct7_tex = ImageTexture.create_from_image(im)
	return _ct7_tex

## the 7000-series' cab, from a photo: a narrow booth on the right-hand side. The tall windscreen with a black roller blind
## across its top, the red emergency cord down its left side to a red ball, the coiled lead of the handset beside it; the
## slate-blue console in the corner with a sloping black plate (the reverser key, the controller on its quadrant with a long
## black grip, the yellow alerter), the screen on its stand in the corner, a fan over the glass; the big side window in black
## rubber, ribbed steel below it; brushed steel pillars; a tan seat. CT7 in models/cta7000.js has the outside.
static func _cta7000(mb: MB, e: Vector3) -> void:
	var zf := e.z + 1.12 - 0.09      # inside the front face
	var fl := e.y - 1.36
	var W := 1.33
	var gy := 0x7b838c
	var bl := 0x7d8da2
	var bk := 0x222528
	var sst := 0x96999b
	var zb := zf - 1.95
	var cl := 3.34
	mb.box(Vector3(0, fl - 0.04, zf - 0.95), Vector3(2 * W, 0.08, 2.1), 0x2a3140, 0.95, 3)
	mb.box(Vector3(0, cl, zf - 0.95), Vector3(2 * W, 0.05, 2.1), 0x8a8e90, 0.8)
	mb.box(Vector3(-0.78, cl - 0.03, zf - 1.15), Vector3(0.5, 0.02, 0.3), 0xf4f2e8, 0.4, 0, 0.7)
	# the front: slate panels round the two windscreens and the end door with its window
	wall(mb, "z", zf, -W, W, fl, cl, [[-1.25, -0.5, 1.95, 3.04], [-0.24, 0.24, 2.08, 2.92], [0.5, 1.25, 1.95, 3.04]], gy, 0.75, 0, 0.06, bk)
	for sx in [-1, 1]:   # the corners bend back to the sides
		mb.box(Vector3(sx * 1.3, (fl + cl) / 2, zf - 0.07), Vector3(0.1, cl - fl, 0.22), gy, 0.7)
		mb.box(Vector3(sx * 0.4, (fl + cl) / 2, zf - 0.05), Vector3(0.05, cl - fl, 0.08), sst, 0.35, 0, 0, 0.6)
	mb.box(Vector3(0, fl + 0.55, zf - 0.045), Vector3(0.7, 1.05, 0.03), 0x6b7075, 0.5, 0, 0, 0.3)
	mb.box(Vector3(0.26, fl + 1.0, zf - 0.08), Vector3(0.12, 0.03, 0.04), STEEL, 0.3, 0, 0, 0.8)
	_wiper(Vector3(-0.88, 3.02, zf + 0.04), Vector3(1, 0, 0), Vector3(0, -1, 0), 0.8, -0.45, 0.45)
	_pane(Vector3(-0.875, 2.5, zf + 0.03), 0.75, 1.09)
	# the roller blind over the top of the glass, the round fan in its grille beside it
	mb.box(Vector3(-0.78, 2.98, zf - 0.07), Vector3(0.62, 0.26, 0.03), 0x111214, 0.95)
	mb.cyl(Vector3(-1.1, 2.86, zf - 0.07), Vector3(-0.46, 2.86, zf - 0.07), 0.012, 0x3a3c3e, 0.4, 0.5, 8)
	var fan := Vector3(-1.13, 3.12, zf - 0.17)
	var fd := (e - fan).normalized()
	mb.cyl(fan, fan + fd * 0.07, 0.115, 0xa9adb0, 0.4, 0.3, 24)
	mb.cyl(fan + fd * 0.07, fan + fd * 0.074, 0.088, 0x0c0d0e, 0.6, 0.0, 24)
	mb.cyl(fan + fd * 0.07, fan + fd * 0.085, 0.03, 0x2c2e30, 0.5, 0.0, 14)
	for k in 3:
		mb.cyl(fan + fd * 0.076, fan + fd * 0.076 + Vector3(cos(k * 2.09), sin(k * 2.09), 0) * 0.085, 0.004, 0x5a5d60, 0.4, 0.4, 5)
	# the sides: the big window in its thick black rubber, a grab handle, ribbed steel below, the ledge
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zf, fl, cl, [[zf - 1.36, zf - 0.36, 2.0, 3.04]], gy, 0.75, 0, 0.05, bk)
		for q in [[Vector3(0, 3.06, -0.86), Vector3(0.05, 0.07, 1.1)], [Vector3(0, 1.98, -0.86), Vector3(0.05, 0.07, 1.1)], [Vector3(0, 2.52, -0.34), Vector3(0.05, 1.1, 0.07)], [Vector3(0, 2.52, -1.38), Vector3(0.05, 1.1, 0.07)]]:
			mb.box(Vector3(sx * (W - 0.04), q[0].y, zf + q[0].z), q[1], bk, 0.6)
		mb.box(Vector3(sx * (W - 0.05), 2.52, zf - 0.82), Vector3(0.03, 1.02, 0.025), 0x24272a, 0.5)
		mb.box(Vector3(sx * (W - 0.02), fl + 0.42, zf - 0.95), Vector3(0.02, 0.8, 1.8), 0x3c4045, 0.55, 6, 0, 0.3)
		for k in 20:
			mb.box(Vector3(sx * (W - 0.034), fl + 0.06 + k * 0.04, zf - 0.95), Vector3(0.006, 0.012, 1.8), 0x6a6f75, 0.4, 0, 0, 0.5)
		mb.box(Vector3(sx * (W - 0.05), fl + 0.86, zf - 0.95), Vector3(0.08, 0.035, 1.8), 0x8a8f93, 0.35, 0, 0, 0.6)
	mb.cyl(Vector3(-W + 0.09, 2.3, zf - 0.38), Vector3(-W + 0.09, 2.62, zf - 0.38), 0.016, bk, 0.5, 0.0, 8)
	# behind: the bulkhead with the cab door, brushed steel
	wall(mb, "z", zb, -W, W, fl, cl, [[0.05, 0.75, fl + 1.0, fl + 1.95]], 0x5a6067, 0.7)
	mb.box(Vector3(-0.8, fl + 1.0, zb + 0.04), Vector3(0.72, 2.0, 0.03), sst, 0.4, 6, 0, 0.5)
	# the partition at the driver's left: steel posts, a low panel (the upper half open to the other window)
	mb.box(Vector3(-0.38, fl + 0.45, zf - 0.75), Vector3(0.05, 0.9, 1.1), sst, 0.4, 6, 0, 0.5)
	mb.box(Vector3(-0.38, (fl + cl) / 2, zf - 0.16), Vector3(0.07, cl - fl, 0.12), sst, 0.35, 6, 0, 0.6)
	mb.box(Vector3(-0.38, (fl + cl) / 2, zf - 1.32), Vector3(0.05, cl - fl, 0.05), sst, 0.35, 0, 0, 0.6)
	# the red cord in its channel and the ball on its end; the handset's coiled lead
	mb.cyl(Vector3(-0.45, 3.25, zf - 0.09), Vector3(-0.455, 1.86, zf - 0.13), 0.006, 0xc81a14, 0.5, 0.0, 6)
	mb.ball(Vector3(-0.456, 1.83, zf - 0.13), 0.032, 0xd01c14, 0.3)
	var pv := Vector3(-0.47, 2.0, zf - 0.15)
	for k in 90:
		var u := (k + 1) / 90.0
		var q := Vector3(-0.49 - 0.05 * sin(u * PI), 2.0 - 0.62 * sin(u * PI), zf - 0.15 - 0.16 * u) + Vector3(cos(k * 1.3), 0, sin(k * 1.3)) * 0.012
		mb.cyl(pv, q, 0.004, 0x0e0f10, 0.6, 0.0, 4)
		pv = q
	mb.box(Vector3(-0.45, 2.06, zf - 0.33), Vector3(0.05, 0.2, 0.06), bk, 0.4)
	# the console across the corner: a slate moulding, the black plate sloping toward him
	var c0 := Vector3(-0.88, 1.84, zf - 0.36)
	mb.box(Vector3(-0.88, 1.42, zf - 0.27), Vector3(0.9, 0.78, 0.44), bl, 0.7)
	mb.box(Vector3(-0.9, 1.84, zf - 0.16), Vector3(0.86, 0.05, 0.28), bl, 0.65)
	mb.box(Vector3(-1.22, 1.66, zf - 0.55), Vector3(0.2, 0.36, 0.34), bl, 0.7)
	for k in 14:   # the defroster's slots under the glass
		mb.box(Vector3(-0.6 - k * 0.035, 1.868, zf - 0.075), Vector3(0.018, 0.004, 0.05), 0x15171a, 0.8)
	var B := Basis(Vector3.RIGHT, 0.8)      # the plate: local -z is its face
	var pc := c0 + Vector3(0.05, -0.03, -0.1)
	mb.box(pc, Vector3(0.62, 0.36, 0.05), 0x1b1d20, 0.45, 0, 0, 0.1, B)
	var n := B * Vector3(0, 0, -1)
	var on := func(x: float, y: float) -> Vector3: return pc + n * 0.028 + B * Vector3(-x, y, 0)   # x to his right, y up the plate
	mb.quad(on.call(0.09, 0.02), B * Vector3(-0.11, 0, 0), B * Vector3(0, 0.1, 0), A_CT_CTL, 0.3)
	mb.quad(on.call(-0.16, 0.06), B * Vector3(-0.11, 0, 0), B * Vector3(0, 0.045, 0), A_CT_LBL, 0.3)
	mb.cyl(on.call(-0.15, -0.03), on.call(-0.15, -0.03) + n * 0.022, 0.03, 0xb4b8bb, 0.25, 0.7, 18)
	mb.box(on.call(-0.15, -0.03) + n * 0.03, Vector3(0.012, 0.045, 0.02), 0x8d9194, 0.3, 0, 0, 0.6, B)
	mb.cyl(on.call(-0.17, 0.11), on.call(-0.17, 0.11) + n * 0.02, 0.011, 0x0c0d0e, 0.5, 0.0, 10)
	for p in [Vector2(-0.29, 0.16), Vector2(0.29, 0.16), Vector2(-0.29, -0.16), Vector2(0.29, -0.16)]:
		mb.cyl(on.call(p.x, p.y), on.call(p.x, p.y) + n * 0.004, 0.007, 0x9a9da0, 0.3, 0.7, 8)
	# the controller: a curved boss with its lever leaning toward him, the long black grip along it
	var k0: Vector3 = on.call(0.21, 0.03)
	mb.cyl(k0 - Vector3(0.05, 0, 0), k0 + Vector3(0.05, 0, 0), 0.055, 0x101113, 0.4, 0.1, 18)
	var k1 := k0 + n * 0.1 + Vector3(0, 0.02, -0.02)
	mb.cyl(k0, k1, 0.012, 0xb8bcc0, 0.25, 0.8, 8)
	mb.cyl(k1 + Vector3(0.05, 0.0, 0), k1 + Vector3(-0.11, 0.0, -0.01), 0.021, 0x0e0f10, 0.45, 0.0, 14)
	mb.ball(k1 + Vector3(0.05, 0, 0), 0.021, 0x0e0f10, 0.45)
	# the yellow buttons: the alerter on the console's corner, one on the front of the ledge
	var al := Vector3(-1.2, 1.86, zf - 0.5)
	mb.box(al, Vector3(0.12, 0.02, 0.12), 0x141517, 0.5)
	mb.cyl(al, al + Vector3(0, 0.025, 0), 0.03, 0xb8bcc0, 0.3, 0.6, 18)
	mb.cyl(al + Vector3(0, 0.02, 0), al + Vector3(0, 0.032, 0), 0.022, 0xe0a81c, 0.4, 0.0, 18, 0.25)
	mb.quad(al + Vector3(0, 0.012, -0.045), Vector3(-0.045, 0, 0), Vector3(0, 0.0, 0.011), A_CT_ALT, 0.3)
	_btn(mb, Vector3(-0.56, 1.87, zf - 0.24), Vector3(0, 1, -0.4).normalized(), 0.02, 0xe0a81c, 0.25)
	# the screen on its stand in the corner, turned to him
	var sc := Vector3(-1.08, 2.09, zf - 0.22)
	var zz := (e - Vector3(0, 0.3, 0) - sc).normalized()
	var xx := Vector3.UP.cross(zz).normalized()
	var SB := Basis(xx, zz.cross(xx), zz)
	mb.box(sc - zz * 0.05, Vector3(0.36, 0.3, 0.1), 0x15171a, 0.4, 0, 0, 0.1, SB)
	mb.box(sc - zz * 0.05 + SB * Vector3(0, 0.155, 0), Vector3(0.36, 0.02, 0.13), 0x24272a, 0.35, 0, 0, 0.2, SB)
	mb.quad(sc + zz * 0.004, xx * 0.15, SB.y * 0.118, A_CT_SCR, 0.55)
	mb.box(sc - Vector3(0, 0.2, 0.0), Vector3(0.2, 0.16, 0.16), bl, 0.7)
	# the seat: tan vinyl on a steel arm, a foot rest under the desk
	var sp := Vector3(e.x, fl, e.z - 0.12)
	mb.cyl(sp + Vector3(0, 0, 0), sp + Vector3(0, 0.44, 0), 0.05, 0x3a3d40, 0.4, 0.6, 12)
	mb.box(sp + Vector3(0, 0.5, 0.02), Vector3(0.46, 0.09, 0.44), 0xa8704a, 0.55)
	mb.box(sp + Vector3(0, 0.88, -0.24), Vector3(0.44, 0.5, 0.08), 0xa8704a, 0.55, 0, 0, 0, Basis(Vector3.RIGHT, -0.14))
	mb.box(Vector3(e.x, fl + 0.12, zf - 0.6), Vector3(0.6, 0.03, 0.3), 0x16181a, 0.8, 0, 0, 0.2, Basis(Vector3.RIGHT, -0.35))

# ---------- the E5 "Hayabusa" (and the E6 coupled to it) ----------
static var _e5_tex: ImageTexture
const A_5ATC := Rect2(0, 0, 0.5, 0.375)         # the driving screen: speed on its arc, the ATC's limit, power and brake
const A_5TIMS := Rect2(0.5, 0, 0.5, 0.375)      # the train's own screen: its cars, their doors and motors
const A_5TIME := Rect2(0, 0.375, 0.32, 0.25)    # the timetable screen
const A_5KEYS := Rect2(0.32, 0.375, 0.36, 0.25) # the keypad panel on the side console
const A_5AIR := Rect2(0.68, 0.375, 0.16, 0.16)  # the brake pipe's gauge
const A_5SW := Rect2(0.68, 0.545, 0.32, 0.08)   # a row of push buttons
const A_5CLOTH := Rect2(0, 0.64, 0.36, 0.36)    # the seat's grey corduroy
const A_5U2 := Rect2(0.4, 0.66, 0.2, 0.1)       # the set's number on the panel over the glass
const A_5FLOOR := Rect2(0.64, 0.64, 0.36, 0.36) # the speckled floor
const A_5PLATE := Rect2(0.4, 0.8, 0.2, 0.08)    # small printed plates
## e5.js E5S and E6S: P the roof line, WP the plan, Q how much of the arrow-line section, C0 C1 C2 the canopy, T the tip, W the width
const E5_SET := {
	"e5": {"P": [[0.0, 1.15], [0.04, 1.42], [0.15, 1.66], [0.4, 1.88], [0.9, 2.06], [1.8, 2.22], [3.0, 2.36], [4.5, 2.5], [5.8, 2.63], [6.5, 2.74], [7.4, 3.02], [8.4, 3.32], [9.4, 3.5], [11.0, 3.6], [13.0, 3.65], [15.0, 3.65]],
		"WP": [[0.0, 0.9], [0.04, 1.45], [0.15, 2.0], [0.4, 2.48], [0.9, 2.84], [1.8, 3.1], [3.2, 3.27], [5.0, 3.34], [7.0, 3.35], [15.0, 3.35]],
		"Q": [[0.0, 0.15], [0.5, 0.5], [1.5, 0.95], [2.6, 1.0], [5.4, 1.0], [8.6, 0.62], [13.0, 0.0], [15.0, 0.0]], "C0": 6.45, "C1": 8.75, "C2": 10.5, "T": 13.23, "W": 3.35, "UP": 0x239e8a},
	"e6": {"P": [[0.0, 1.12], [0.04, 1.38], [0.15, 1.6], [0.4, 1.8], [0.9, 1.98], [1.8, 2.15], [3.0, 2.32], [4.2, 2.5], [5.1, 2.65], [5.7, 2.78], [6.6, 3.08], [7.5, 3.36], [8.5, 3.53], [10.0, 3.62], [11.5, 3.65], [13.0, 3.65]],
		"WP": [[0.0, 0.85], [0.04, 1.35], [0.15, 1.8], [0.4, 2.2], [0.9, 2.5], [1.8, 2.73], [3.2, 2.87], [5.0, 2.94], [7.0, 2.945], [13.0, 2.945]],
		"Q": [[0.0, 0.15], [0.5, 0.45], [1.5, 0.85], [2.6, 0.95], [5.0, 0.9], [7.6, 0.45], [11.0, 0.0], [13.0, 0.0]], "C0": 5.65, "C1": 7.85, "C2": 9.3, "T": 11.5175, "W": 2.945, "UP": 0xb0243a}}
static var _e5s: Dictionary = E5_SET.e5

static func _e5_atlas() -> ImageTexture:
	if _e5_tex != null:
		return _e5_tex
	var S := 640
	var im := Image.create(S, S, false, Image.FORMAT_RGBA8)
	im.fill(Color(0.2, 0.22, 0.23))
	var R := func(a: Rect2) -> Rect2i: return Rect2i(Vector2i(a.position * S), Vector2i(a.size * S))
	var ink := Color(0.88, 0.93, 0.92)
	var teal := Color(0.2, 0.75, 0.66)
	var r: Rect2i = R.call(A_5ATC)
	im.fill_rect(r, Color(0.012, 0.03, 0.035))
	var c0 := r.position + Vector2i(108, 124)
	for k in 71:
		var a := deg_to_rad(-126.0 + 252.0 * k / 70.0)
		var big := k % 10 == 0
		for q in (14 if big else 7):
			im.fill_rect(Rect2i(c0 + Vector2i(int(sin(a) * (90 - q)), int(-cos(a) * (90 - q))), Vector2i(2, 2)), ink if k <= 64 else Color(0.95, 0.25, 0.3))
		if big:
			var t := str(k * 5)
			_gp_text(im, c0 + Vector2i(int(sin(a) * 66) - t.length() * 3, int(-cos(a) * 66) - 4), t, 1, ink)
		if k < 64:
			im.fill_rect(Rect2i(c0 + Vector2i(int(sin(a) * 98), int(-cos(a) * 98)), Vector2i(5, 5)), teal)
	_gp_text(im, c0 + Vector2i(-30, -10), "ATC", 2, teal)
	_gp_text(im, c0 + Vector2i(-24, 12), "KM/H", 1, ink)
	_gp_text(im, r.position + Vector2i(222, 14), "320", 3, teal)
	for j in 2:
		im.fill_rect(Rect2i(r.position + Vector2i(222, 62 + j * 44), Vector2i(84, 26)), Color(0.03, 0.09, 0.09))
		for k in 10:
			im.fill_rect(Rect2i(r.position + Vector2i(225 + k * 8, 66 + j * 44), Vector2i(6, 18)), ([teal, Color(0.95, 0.35, 0.55)][j]) * (1.0 if k < 6 - j * 5 else 0.22))
	_gp_text(im, r.position + Vector2i(222, 156), "SENDAI", 1, ink)
	_gp_text(im, r.position + Vector2i(222, 172), "MORIOKA", 1, ink)
	_gp_text(im, r.position + Vector2i(222, 200), "08:18", 2, Color(1.0, 0.82, 0.35))
	r = R.call(A_5TIMS)
	im.fill_rect(r, Color(0.02, 0.045, 0.075))
	im.fill_rect(Rect2i(r.position, Vector2i(r.size.x, 24)), Color(0.06, 0.24, 0.24))
	_gp_text(im, r.position + Vector2i(8, 7), "HAYABUSA 5   TRAIN STATE", 1, ink)
	for k in 10:
		var x := 10 + k * 30
		var col := Color(0.18, 0.66, 0.56) if k < 6 else Color(0.82, 0.2, 0.26)
		im.fill_rect(Rect2i(r.position + Vector2i(x, 44), Vector2i(27, 20)), col)
		_gp_text(im, r.position + Vector2i(x + 9, 50), str((k + 1) % 10), 1, Color.WHITE)
		for j in 4:
			im.fill_rect(Rect2i(r.position + Vector2i(x, 78 + j * 22), Vector2i(27, 15)), [Color(0.12, 0.5, 0.3), Color(0.12, 0.3, 0.55), Color(0.5, 0.42, 0.12), Color(0.18, 0.24, 0.3)][(j + (k / 3 if j == 2 else 0)) % 4])
	for k in 6:
		im.fill_rect(Rect2i(r.position + Vector2i(10 + k * 51, 182), Vector2i(45, 24)), Color(0.24, 0.3, 0.34))
		im.fill_rect(Rect2i(r.position + Vector2i(18 + k * 51, 192), Vector2i(29, 3)), Color(0.7, 0.76, 0.78))
	r = R.call(A_5TIME)
	im.fill_rect(r, Color(0.05, 0.1, 0.1))
	var rows := [["08:18", "TOKYO"], ["09:48", "SENDAI"], ["10:28", "MORIOKA"], ["11:16", "SHIN-AOMORI"], ["12:15", "HAKODATE"]]
	for k in rows.size():
		im.fill_rect(Rect2i(r.position + Vector2i(6, 12 + k * 28), Vector2i(192, 23)), Color(0.1, 0.24, 0.22) if k != 1 else Color(0.1, 0.5, 0.42))
		_gp_text(im, r.position + Vector2i(12, 19 + k * 28), rows[k][0], 1, Color(1.0, 0.86, 0.45))
		_gp_text(im, r.position + Vector2i(66, 16 + k * 28), rows[k][1], 2 if String(rows[k][1]).length() < 9 else 1, ink)
	r = R.call(A_5KEYS)
	im.fill_rect(r, Color(0.33, 0.37, 0.37))
	for j in 5:
		for k in 8:
			var p := r.position + Vector2i(12 + k * 27, 12 + j * 29)
			im.fill_rect(Rect2i(p, Vector2i(21, 20)), Color(0.1, 0.12, 0.12))
			im.fill_rect(Rect2i(p + Vector2i(2, 2), Vector2i(17, 16)), [Color(0.3, 0.62, 0.42), Color(0.62, 0.68, 0.66), Color(0.62, 0.68, 0.66), Color(0.68, 0.56, 0.24), Color(0.62, 0.68, 0.66), Color(0.62, 0.22, 0.2)][(k * 3 + j * 5) % 6])
	_dial(im, R.call(A_5AIR), Color(0.82, 0.84, 0.83), Color(0.1, 0.12, 0.12), Color(0.8, 0.15, 0.1), 0.8)
	r = R.call(A_5SW)
	im.fill_rect(r, Color(0.13, 0.15, 0.155))
	for k in 7:
		im.fill_rect(Rect2i(r.position + Vector2i(8 + k * 28, 10), Vector2i(21, 28)), Color(0.05, 0.055, 0.06))
		im.fill_rect(Rect2i(r.position + Vector2i(11 + k * 28, 13), Vector2i(15, 14)), [Color(0.2, 0.6, 0.35), Color(0.66, 0.7, 0.7), Color(0.72, 0.58, 0.2), Color(0.66, 0.7, 0.7)][k % 4])
	r = R.call(A_5CLOTH)
	for x in r.size.x:
		var st: float = 0.5 + 0.5 * sin(x * TAU / 11.5)
		var cl := Color(0.13, 0.13, 0.133).lerp(Color(0.235, 0.23, 0.228), st)
		for y in r.size.y:
			var nn := 0.94 + 0.1 * fmod(absf(sin(x * 12.9 + y * 78.2) * 43758.5), 1.0)
			im.set_pixel(r.position.x + x, r.position.y + y, Color(cl.r * nn, cl.g * nn, cl.b * nn))
	r = R.call(A_5FLOOR)
	for x in r.size.x:
		for y in r.size.y:
			var q := fmod(absf(sin(x * 91.7 + y * 37.3) * 24634.6), 1.0)
			im.set_pixel(r.position.x + x, r.position.y + y, Color(0.09, 0.095, 0.1) if q < 0.86 else (Color(0.17, 0.18, 0.185) if q < 0.97 else Color(0.28, 0.29, 0.29)))
	r = R.call(A_5U2)
	im.fill_rect(r, Color(0.2, 0.225, 0.23))
	_gp_text(im, r.position + Vector2i(22, 14), "U 2", 5, Color(0.8, 0.82, 0.82))
	r = R.call(A_5PLATE)
	im.fill_rect(r, Color(0.5, 0.51, 0.5))
	for k in 4:
		im.fill_rect(Rect2i(r.position + Vector2i(8, 8 + k * 9), Vector2i(60 + (k * 37) % 44, 3)), Color(0.3, 0.32, 0.34))
	im.generate_mipmaps()
	_e5_tex = ImageTexture.create_from_image(im)
	return _e5_tex

## how far out the body's side is at d back from the tip and y up (e5.js: the coach section drawn into the arrow line's)
static func _e5_x(d: float, y: float, inset := 0.05) -> float:
	var top := _pchip(_e5s.P, d) - inset
	var u := clampf((y - 0.42) / (top - 0.42), 0.0, 1.0)
	var cw: float = 1.0 - 0.04 * maxf(0.0, u - 0.45) if u < 0.8 else 0.986 * sqrt(maxf(0.0, 1.0 - pow((u - 0.8) / 0.2, 2)))
	var nw := lerpf(1.0, 0.72, smoothstep(0.36, 0.66, u)) * (pow(maxf(0.0, 1.0 - pow((u - 0.6) / 0.4, 2.5)), 1.0 / 2.2) if u > 0.6 else 1.0)
	return maxf(0.0, (_pchip(_e5s.WP, d) / 2.0 - inset) * lerpf(cw, nw, _pchip(_e5s.Q, d)))

static func _e5_pt(d: float, y: float, inset := 0.05) -> Vector3:   # on the side, y up
	return Vector3(_e5_x(d, y, inset), y, float(_e5s.T) - d)

static func _e5_up(d: float, x: float, inset := 0.05) -> Vector3:   # on the roof, x out from the middle
	var a := 1.6
	var b: float = _pchip(_e5s.P, d) - inset
	for q in 16:
		var m := (a + b) / 2
		if _e5_x(d, m, inset) > x:
			a = m
		else:
			b = m
	return Vector3(x, a, float(_e5s.T) - d)

static func _e5_ce(d: float) -> float:   # the glass's lower edge
	var t := clampf((d - _e5s.C0) / (_e5s.C2 - _e5s.C0), 0.0, 1.0)
	return lerpf(_pchip(_e5s.P, _e5s.C0) - 0.14, _pchip(_e5s.P, _e5s.C2) - 0.62, pow(t, 0.8))

static func _e5_yu(d: float) -> float:   # the side window's upper edge
	return maxf(_e5_ce(d) + 0.005, lerpf(_pchip(_e5s.P, _e5s.C1) - 0.1, _e5_ce(_e5s.C2) + 0.01, pow(clampf((d - _e5s.C1) / (_e5s.C2 - _e5s.C1), 0.0, 1.0), 1.5)))

## the long nose falling away ahead of the glass
static func _e5_nose(mb: MB) -> void:
	var vc := mb._vc(_e5s.UP, 0.15)
	var C0: float = _e5s.C0
	for sx in [1, -1]:
		var rows := []
		for i in 25:
			var d := lerpf(0.5, C0 + 0.12, i / 24.0)
			var w := _e5_x(d, _pchip(_e5s.P, d) - 0.5, 0.0)
			var row := []
			for j in 11:
				var p := _e5_up(d, w * j / 10.0, -0.006)
				row.append(Vector3(p.x * sx, p.y, p.z))
			rows.append(row)
		for i in 24:
			for j in 10:
				var q := [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]]
				var n: Vector3 = (q[2] - q[0]).cross(q[3] - q[1]).normalized()
				if n.y < 0:
					n = -n
				_ice_tri(mb, q[0], q[1], q[2], n, vc, Vector2(0.22, 0))
				_ice_tri(mb, q[0], q[2], q[3], n, vc, Vector2(0.22, 0))

## The cab, from a photo of set U2's: moulded grey all round under the canopy, the panel with the set's number over the glass,
## long windows running back to a point either side; the driver left of the middle inside a wide pale desk that sweeps round
## him: a white gauge and switches at his left, the two T-handled levers in front, one small screen ahead and two big ones in
## deep hoods turned in at his right, the shelf with the telephone beyond them; the keypad on the side console, a striped seat.
static func _e5(mb: MB, e: Vector3) -> void:
	var T: float = _e5s.T
	var C0: float = _e5s.C0
	var C1: float = _e5s.C1
	var C2: float = _e5s.C2
	var fl := e.y - 1.27
	var pale := 0x7f8789
	var pale2 := 0x757d80
	var desk := 0x5c6365
	var hood := 0x4c5759
	var rub := 0x0e1011
	var dB := C2 + 0.95
	var W: float = _e5s.W
	mb.quad(Vector3(0, fl, T - (C0 + dB) / 2), Vector3(W / 2 - 0.08, 0, 0), Vector3(0, 0, (dB - C0) / 2), A_5FLOOR, 0.0, 0.9)
	# the walls up to the glass, and behind it the roof
	var rows := []
	for i in 41:
		var d := lerpf(C0 - 0.05, dB, i / 40.0)
		var row := []
		for j in 7:
			row.append(_e5_pt(d, lerpf(fl, _e5_ce(d), j / 6.0)))
		rows.append(row)
	_ice_skin(mb, rows, pale2)
	rows = []
	for i in 31:
		var d := lerpf(C1, dB, i / 30.0)
		var y0 := _e5_yu(d) if d < C2 else _e5_ce(d)
		var ym: float = maxf(y0, _pchip(_e5s.P, d) - 0.42)
		var row := []
		for j in 4:
			row.append(_e5_pt(d, lerpf(y0, ym, j / 3.0)))
		var xm := _e5_x(d, ym)
		for j in 9:
			row.append(_e5_up(d, xm * cos((j + 1) / 9.0 * PI / 2.0)))
		rows.append(row)
	_ice_skin(mb, rows, pale)
	# the pillar between the windscreen and the side window, black rubber round the glass
	var strip := func(a: Vector3, b: Vector3, rr: float, col: int) -> void:
		for sx in [1, -1]:
			mb.cyl(Vector3(a.x * sx, a.y, a.z), Vector3(b.x * sx, b.y, b.z), rr, col, 0.6, 0.0, 6)
	rows = []
	for i in 3:
		var row := []
		for j in 11:
			var u := j / 10.0
			var d := C1 - 0.42 + i * 0.13 + 0.3 * u
			row.append(_e5_pt(d, lerpf(_e5_ce(d) - 0.02, minf(_pchip(_e5s.P, d) - 0.14, _e5_yu(maxf(d, C1)) + 0.05), u), 0.085 if i == 1 else 0.055))
		rows.append(row)
	_ice_skin(mb, rows, pale)
	for i in 30:
		var a := lerpf(C0 + 0.3, C2, i / 30.0)
		var b := lerpf(C0 + 0.3, C2, (i + 1) / 30.0)
		strip.call(_e5_pt(a, _e5_ce(a)), _e5_pt(b, _e5_ce(b)), 0.022, rub)
		if i < 24:
			a = lerpf(C1 + 0.02, C2, i / 24.0)
			b = lerpf(C1 + 0.02, C2, (i + 1) / 24.0)
			strip.call(_e5_pt(a, _e5_yu(a)), _e5_pt(b, _e5_yu(b)), 0.02, rub)
	var xa := _e5_x(C1, _pchip(_e5s.P, C1) - 0.16)
	for j in 10:   # the arch over the top of the windscreen, a rolled reveal under it
		strip.call(_e5_up(C1, xa * j / 10.0), _e5_up(C1, xa * (j + 1) / 10.0), 0.03, rub)
	rows = []
	for q in [[0.0, 0.05], [0.02, 0.13], [0.16, 0.17], [0.3, 0.05]]:
		var row := []
		for j in 11:
			row.append(_e5_up(C1 + q[0], xa * j / 10.0, q[1]))
		rows.append(row)
	_ice_skin(mb, rows, pale)
	# the panel over the glass with the set's number, its catch, the rolled blind under its edge
	var py: float = _pchip(_e5s.P, C1) - 0.13
	var pb := Basis(Vector3.RIGHT, 0.26)
	mb.box(Vector3(0, py, T - C1 - 0.12), Vector3(1.24, 0.07, 0.72), 0x787f81, 0.55, 0, 0, 0, pb)
	mb.box(Vector3(0, py - 0.043, T - C1 - 0.12), Vector3(1.16, 0.02, 0.64), 0x7e8587, 0.55, 0, 0, 0, pb)
	mb.quad(Vector3(-0.3, py - 0.056, T - C1 - 0.12), Vector3(-0.12, 0, 0), pb * Vector3(0, 0, -0.06), A_5U2, 0.1, 0.6)
	mb.box(Vector3(0.22, py - 0.056, T - C1 - 0.1), Vector3(0.12, 0.006, 0.05), 0xa09a80, 0.4, 0, 0, 0, pb)
	for k in 2:
		mb.cyl(Vector3(0.2 + k * 0.04, py - 0.055, T - C1 - 0.1), Vector3(0.2 + k * 0.04, py - 0.075, T - C1 - 0.1), 0.008, 0x1a1c1d, 0.4, 0.2, 8)
	mb.cyl(Vector3(-0.66, py - 0.1, T - C1 + 0.25), Vector3(0.66, py - 0.1, T - C1 + 0.25), 0.026, 0x4a5254, 0.8, 0.0, 10)
	# long tubes of light along the walls over the side windows' back ends, grab handles
	for sx in [-1, 1]:
		var a := _e5_pt(C2 - 0.35, _e5_ce(C2 - 0.35) - 0.09, 0.09)
		var b := _e5_pt(C2 - 1.15, _e5_ce(C2 - 1.15) - 0.09, 0.09)
		mb.cyl(Vector3(a.x * sx, a.y, a.z), Vector3(b.x * sx, b.y, b.z), 0.018, 0xb4babb, 0.4, 0.0, 8, 0.2)
	# the back wall and its door
	wall(mb, "z", T - dB, -W / 2 + 0.05, W / 2 - 0.05, fl, 3.62, [[-0.3, 0.3, fl + 0.95, fl + 1.75]], pale2, 0.75, 0, 0.05, 0x3a4042)
	for sx in [-1, 1]:
		mb.box(Vector3(sx * (W / 2 - 0.52), fl + 0.85, T - dB + 0.22), Vector3(0.7, 1.7, 0.4), 0x666e71, 0.7)
		mb.box(Vector3(sx * (W / 2 - 0.52), fl + 0.85, T - dB + 0.425), Vector3(0.62, 1.6, 0.01), 0x6f777a, 0.65)
	# two wipers from the foot of the glass, the panes the rain lands on
	var g0 := _e5_up(C0 + 0.12, 0.0, 0.0)
	var g1 := _e5_up(C1, 0.0, 0.0)
	var gv := (g1 - g0).normalized()
	var gn := Vector3(1, 0, 0).cross(gv).normalized()
	if gn.y < 0:
		gn = -gn
	for sx in [-1, 1]:
		_wiper(g0 + Vector3(sx * 0.5, -0.06, 0) + gv * 0.1 + gn * 0.07, Vector3(1, 0, 0), gv, 1.4, sx * 0.12, -sx * 0.8)
		_pane((g0 + g1) / 2 + Vector3(sx * 0.44, -0.08, 0) + gn * 0.02, 0.85, 2.0)
	# ---------- the desk ----------
	var x0 := e.x
	var dy := fl + 0.72
	var cz := e.z - 0.3
	var at := func(ph: float, r: float, y: float) -> Vector3: return Vector3(x0 + sin(ph) * r, y, cz + cos(ph) * r)
	var PA := 1.3    # round to his left
	var PB := -1.25  # and to his right
	var r0 := 0.66
	var r1 := 1.08
	var up := func(rs: Array, col: int, rough: float, ref: Vector3) -> void:
		var vc := mb._vc(col, 0.0)
		for i in rs.size() - 1:
			for j in rs[i].size() - 1:
				var a: Vector3 = rs[i][j]
				var b: Vector3 = rs[i + 1][j]
				var c: Vector3 = rs[i + 1][j + 1]
				var d: Vector3 = rs[i][j + 1]
				var n := (c - a).cross(d - b)
				if n.length() < 1e-7:
					continue
				n = n.normalized()
				if n.dot(ref - a) < 0:
					n = -n
				_ice_tri(mb, a, b, c, n, vc, Vector2(rough, 0))
				_ice_tri(mb, a, c, d, n, vc, Vector2(rough, 0))
	var eye := Vector3(x0, e.y, e.z)
	var top_rows := []
	var edge := []
	var apron := []
	var shelf := []
	for k in 31:
		var ph := lerpf(PB, PA, k / 30.0)
		var rr := r0 - 0.09 * pow(maxf(0.0, sin(ph * 1.2)), 2.0)   # (it reaches further round at his left)
		top_rows.append([at.call(ph, rr, dy), at.call(ph, r1 + 0.04, dy)])
		edge.append([at.call(ph, rr + 0.05, dy - 0.07), at.call(ph, rr - 0.01, dy - 0.045), at.call(ph, rr - 0.012, dy - 0.012), at.call(ph, rr, dy)])
		apron.append([at.call(ph, rr + 0.3, fl), at.call(ph, rr + 0.24, dy - 0.07), at.call(ph, rr + 0.05, dy - 0.07)])
		# out to the walls and the foot of the glass
		var o: Vector3 = at.call(ph, r1 + 0.03, dy)
		var dz := clampf(T - (o.z + cos(ph) * 1.4), C0 + 0.12, C2)
		var far := _e5_pt(dz, minf(dy, _e5_ce(dz)), 0.03)
		var lx := clampf(x0 + sin(ph) * 3.2, -far.x, far.x)
		var fy := minf(dy, _e5_ce(dz) - 0.02)
		if dz < C0 + 1.0:   # the cowl rising to the foot of the glass
			fy = maxf(fy, _e5_up(dz, minf(absf(lx), far.x - 0.02)).y - 0.02)
		shelf.append([o, Vector3(lerpf(o.x, lx, 0.72), dy + 0.015, lerpf(o.z, T - dz, 0.72)), Vector3(lx, fy, T - dz)])
	up.call(top_rows, desk, 0.4, eye)
	up.call(edge, 0x666e70, 0.4, eye)
	up.call(apron, 0x24282a, 0.9, eye)
	up.call(shelf, desk, 0.45, eye)
	# a facing panel leaning back at angle ph: its middle, U to his right, V up it, N toward him
	var pan := func(ph: float, r: float, y: float, lean: float) -> Array:
		var u := Vector3(-cos(ph), 0, sin(ph))
		var v := Vector3(sin(ph) * sin(lean), cos(lean), cos(ph) * sin(lean)).normalized()
		return [at.call(ph, r, y), u, v, u.cross(v)]
	# the hoods with the screens in them: [angle, radius, half width, half height, face]
	for q in [[0.16, 1.17, 0.15, 0.1, A_5TIME], [-0.36, 1.18, 0.21, 0.155, A_5ATC], [-0.84, 1.16, 0.21, 0.155, A_5TIMS]]:
		var hw: float = q[2]
		var hh: float = q[3]
		var p: Array = pan.call(q[0], q[1], dy + hh + 0.085, 0.36)
		var B := Basis(p[1], p[2], p[3])
		mb.box(p[0] - p[3] * 0.075, Vector3(hw * 2 + 0.13, hh * 2 + 0.13, 0.13), hood, 0.6, 0, 0, 0, B)
		mb.box(p[0] - p[3] * 0.002, Vector3(hw * 2 + 0.05, hh * 2 + 0.05, 0.012), 0x1b2021, 0.5, 0, 0, 0, B)
		mb.box(p[0] + p[2] * (hh + 0.052) + p[3] * 0.035, Vector3(hw * 2 + 0.15, 0.028, 0.11), 0x657173, 0.6, 0, 0, 0, B)   # the lip over it
		mb.quad(p[0] + p[3] * 0.007, p[1] * hw, p[2] * hh, q[4], 0.62, 0.25)
		mb.box(p[0] - p[2] * (hh + 0.1) - p[3] * 0.06, Vector3(hw * 2 + 0.13, 0.12, 0.1), 0x515b5d, 0.65, 0, 0, 0, B)
		for s in 4:   # the small keys down its side
			mb.box(p[0] - p[1] * (hw + 0.045) + p[2] * (0.09 - s * 0.045) + p[3] * 0.0, Vector3(0.022, 0.028, 0.02), 0x1b2021 if s else 0xb0262a, 0.5, 0, 0, 0, B)
	# at his left: the white gauge standing on the desk, a low bank of switches, printed plates
	var ga: Array = pan.call(0.78, 1.1, dy + 0.1, 0.4)
	mb.cyl(ga[0] - ga[3] * 0.05, ga[0] - ga[3] * 0.004, 0.082, 0x3c4547, 0.5, 0.0, 24)
	mb.gauge(ga[0], ga[3], 0.074, A_5AIR, -0.5, 0xaab0b1)
	mb.box(at.call(0.78, 1.14, dy + 0.03), Vector3(0.1, 0.09, 0.1), 0x4a5456, 0.6, 0, 0, 0, Basis(Vector3.UP, 0.78))
	for q in [[0.5, 0.12], [1.06, 0.13]]:
		var p: Array = pan.call(q[0], 1.13, dy + 0.055, 0.5)
		mb.box(p[0] - p[3] * 0.035, Vector3(q[1] * 2 + 0.04, 0.12, 0.07), hood, 0.6, 0, 0, 0, Basis(p[1], p[2], p[3]))
		mb.quad(p[0] + p[3] * 0.003, p[1] * q[1], p[2] * 0.036, A_5SW, 0.35, 0.4)
	# the levers: the T-handled master controller and brake in their slots on the desk, the reverser's key between them
	for q in [[0.2, 0xa8adae, 0.0], [-0.2, 0xa8adae, 0.05]]:
		var p: Vector3 = at.call(q[0], 0.86, dy + 0.004)
		var b := Basis(Vector3.UP, q[0])
		mb.box(p, Vector3(0.09, 0.01, 0.24), 0x3a4244, 0.5, 0, 0, 0, b)
		mb.box(p + Vector3(0, 0.006, 0), Vector3(0.02, 0.006, 0.2), 0x0d0f10, 0.7, 0, 0, 0, b)
		var f: Vector3 = at.call(q[0], 0.86 + q[2], dy)
		mb.cyl(f, f + Vector3(0, 0.1, 0), 0.013, q[1], 0.3, 0.7, 10)
		mb.cyl(f + Vector3(0, 0.108, 0) - b.x * 0.055, f + Vector3(0, 0.108, 0) + b.x * 0.055, 0.02, 0x17191b, 0.45, 0.0, 12)
		for s in [-1, 1]:
			mb.ball(f + Vector3(0, 0.108, 0) + b.x * 0.055 * s, 0.02, 0x17191b, 0.45)
	var kp: Vector3 = at.call(0.0, 0.94, dy)
	mb.cyl(kp, kp + Vector3(0, 0.02, 0), 0.03, 0x3a4244, 0.4, 0.3, 16)
	mb.box(kp + Vector3(0, 0.032, 0), Vector3(0.012, 0.03, 0.05), 0xb0b6b7, 0.3, 0, 0, 0.6)
	mb.quad(at.call(-0.62, 0.86, dy + 0.004), Vector3(-0.1, 0, -0.06), Vector3(-0.03, 0, 0.05), A_5PLATE, 0.0, 0.8)
	for k in 5:
		var p: Vector3 = at.call(-0.46 - k * 0.07, 1.0, dy)
		mb.cyl(p, p + Vector3(0, 0.012, 0), 0.015, [0xb8a040, 0x9aa0a1, 0x3a7a58, 0x9aa0a1, 0xa03a34][k], 0.4, 0.0, 12)
	# the telephone on the shelf at the right, its dark cradle and coiled lead; the second man's switch plate
	var tx := -(W / 2 - 0.36)
	var tp := Vector3(tx, dy + 0.02, e.z + 0.42)
	mb.box(tp, Vector3(0.22, 0.04, 0.26), 0x2a3032, 0.6)
	mb.cyl(tp + Vector3(-0.02, 0.05, -0.1), tp + Vector3(-0.02, 0.05, 0.1), 0.02, 0x131516, 0.5, 0.0, 10)
	for s in [-1, 1]:
		mb.cyl(tp + Vector3(-0.02, 0.022, 0.1 * s), tp + Vector3(-0.02, 0.06, 0.1 * s), 0.033, 0x131516, 0.5, 0.0, 14)
	for k in 34:
		var f := func(t: float) -> Vector3: return tp + Vector3(0.1 + 0.1 * sin(t * PI), 0.01 + 0.02 * sin(t * 3.0), 0.1 - 0.3 * t) + Vector3(cos(t * 88.0), sin(t * 88.0), 0) * 0.011
		mb.cyl(f.call(k / 34.0), f.call((k + 1) / 34.0), 0.004, 0x131516, 0.6, 0.0, 5)
	mb.quad(tp + Vector3(0.0, 0.0, -0.32) + Vector3(0, -0.012, 0), Vector3(-0.09, 0, 0), Vector3(0, 0, 0.055), A_5SW, 0.2, 0.5)
	# the side console at his left with its keypad, the lockers under the windows
	var kx := W / 2 - 0.27
	mb.box(Vector3(kx, fl + 0.36, e.z - 0.55), Vector3(0.36, 0.72, 0.9), 0x6a7275, 0.6)
	mb.box(Vector3(kx - 0.02, fl + 0.735, e.z - 0.55), Vector3(0.42, 0.03, 0.92), desk, 0.45)
	mb.quad(Vector3(kx - 0.03, fl + 0.753, e.z - 0.52), Vector3(0, 0, -0.24), Vector3(0.14, 0, 0), A_5KEYS, 0.3, 0.45)
	mb.box(Vector3(-kx, fl + 0.36, e.z - 0.5), Vector3(0.36, 0.72, 1.3), 0x6a7275, 0.6)
	mb.box(Vector3(-kx + 0.02, fl + 0.735, e.z - 0.5), Vector3(0.42, 0.03, 1.32), desk, 0.45)
	for sx in [-1, 1]:
		for k in 2:
			mb.box(Vector3(sx * (kx - 0.183), fl + 0.36, e.z - 0.78 + k * 0.44), Vector3(0.006, 0.6, 0.4), 0x737b7e, 0.6)
			mb.box(Vector3(sx * (kx - 0.188), fl + 0.58, e.z - 0.78 + k * 0.44), Vector3(0.008, 0.03, 0.08), 0x1b2021, 0.6)
	# the seat, in striped grey corduroy, one arm rest up
	var sp := Vector3(x0, fl, e.z - 0.24)
	mb.cyl(sp, sp + Vector3(0, 0.38, 0), 0.08, 0x1c1f20, 0.5, 0.4, 14)
	mb.box(sp + Vector3(0, 0.44, 0.02), Vector3(0.54, 0.13, 0.54), 0x4e4e50, 0.95)
	mb.quad(sp + Vector3(0, 0.508, 0.02), Vector3(-0.26, 0, 0), Vector3(0, 0, 0.26), A_5CLOTH, 0.0, 0.95)
	var bb := Basis(Vector3.RIGHT, 0.12)
	mb.box(sp + Vector3(0, 0.86, -0.3), Vector3(0.52, 0.66, 0.13), 0x4e4e50, 0.95, 0, 0, 0.0, bb)
	mb.quad(sp + Vector3(0, 0.86, -0.3) + bb * Vector3(0, 0, 0.068), Vector3(-0.25, 0, 0), bb * Vector3(0, 0.32, 0), A_5CLOTH, 0.0, 0.95)
	mb.box(sp + Vector3(0, 1.28, -0.35), Vector3(0.34, 0.2, 0.12), 0x525254, 0.95, 0, 0, 0.0, bb)
	for sx in [-1, 1]:
		mb.box(sp + Vector3(sx * 0.32, 0.68, -0.06), Vector3(0.08, 0.07, 0.4), 0x525254, 0.9)

# ---------- the ICE 3 ----------
static var _ice_tex: ImageTexture
const A_IRAD := Rect2(0, 0, 0.4, 0.3)        # the radio: a blue display in a ring of round keys
const A_IPLAN := Rect2(0.4, 0, 0.3, 0.3)     # the electronic timetable
const A_IDIAG := Rect2(0.7, 0, 0.3, 0.3)     # the train's own screen: eight cars, their motors and brakes
const A_ISPEED := Rect2(0, 0.3, 0.3, 0.3)    # the speedometer, 0 to 330
const A_IBAR := Rect2(0.3, 0.3, 0.15, 0.3)   # line volts and pull, two bars
const A_ISMALL := Rect2(0.45, 0.3, 0.15, 0.15)   # a small round gauge (brake pipe)
const A_ILAMP := Rect2(0.6, 0.3, 0.4, 0.1)   # rows of coloured lamps
const A_ISIDE := Rect2(0.6, 0.4, 0.4, 0.2)   # the side console's buttons
const A_IPAPER := Rect2(0.45, 0.45, 0.15, 0.15)  # the working timetable on its sheet
const ICE_P := [[0.0, 1.2], [0.05, 1.42], [0.18, 1.62], [0.45, 1.83], [0.85, 2.01], [1.25, 2.17], [1.6, 2.37], [2.2, 2.77], [3.0, 3.22], [3.8, 3.54], [4.8, 3.78], [5.8, 3.87], [6.6, 3.89]]   # ice3.js ICE.P: the roof line by distance back from the tip
const ICE_WP := [[0.0, 0.7], [0.05, 1.05], [0.18, 1.45], [0.45, 1.86], [0.9, 2.24], [1.6, 2.58], [2.6, 2.83], [3.8, 2.93], [5.0, 2.95]]
const ICE_ZT := 12.88   # the tip of the nose

static func _ice_atlas() -> ImageTexture:
	if _ice_tex != null:
		return _ice_tex
	var S := 640
	var im := Image.create(S, S, false, Image.FORMAT_RGBA8)
	im.fill(Color(0.2, 0.215, 0.24))
	var R := func(a: Rect2) -> Rect2i: return Rect2i(Vector2i(a.position * S), Vector2i(a.size * S))
	var ink := Color(0.86, 0.88, 0.9)
	# round keys: a pale ring with its number
	var key := func(x: int, y: int, r: int) -> void:
		_dot(im, Vector2i(x, y), r, Color(0.62, 0.65, 0.69))
		_dot(im, Vector2i(x, y), r - 2, Color(0.07, 0.08, 0.1))
	var r: Rect2i = R.call(A_IRAD)
	im.fill_rect(Rect2i(r.position + Vector2i(60, 40), Vector2i(150, 76)), Color(0.08, 0.13, 0.34))
	_gp_text(im, r.position + Vector2i(66, 46), "GSM-R", 1, Color(0.75, 0.82, 1.0))
	_gp_text(im, r.position + Vector2i(66, 66), "ICE 71", 2, Color(0.85, 0.9, 1.0))
	_gp_text(im, r.position + Vector2i(66, 92), "KOELN HBF", 1, Color(0.7, 0.78, 1.0))
	for k in 11:
		key.call(r.position.x + 24 + k * 19, r.position.y + 140, 8)
	for k in 4:
		key.call(r.position.x + 18, r.position.y + 48 + k * 20, 8)
		key.call(r.position.x + 40, r.position.y + 48 + k * 20, 8)
		key.call(r.position.x + 226, r.position.y + 48 + k * 20, 8)
	_dot(im, r.position + Vector2i(22, 18), 8, Color(0.8, 0.12, 0.1))
	# the two screens, each in its ring of soft keys
	for a in [A_IPLAN, A_IDIAG]:
		r = R.call(a)
		im.fill_rect(Rect2i(r.position + Vector2i(24, 24), r.size - Vector2i(48, 48)), Color(0.02, 0.03, 0.03))
		for k in 9:
			key.call(r.position.x + 28 + k * 17, r.position.y + 12, 6)
			key.call(r.position.x + 28 + k * 17, r.position.y + r.size.y - 12, 6)
		for k in 7:
			key.call(r.position.x + r.size.x - 11, r.position.y + 40 + k * 18, 6)
	r = R.call(A_IPLAN)
	im.fill_rect(Rect2i(r.position + Vector2i(28, 28), Vector2i(136, 136)), Color(0.66, 0.74, 0.62))
	var dk := Color(0.06, 0.1, 0.08)
	im.fill_rect(Rect2i(r.position + Vector2i(28, 28), Vector2i(136, 16)), Color(0.2, 0.32, 0.28))
	_gp_text(im, r.position + Vector2i(32, 29), "71  300 KM/H", 1, Color(0.9, 0.95, 0.9))
	var rows := [["0.0", "KOELN HBF"], ["24", "SIEGBURG"], ["88", "MONTABAUR"], ["110", "LIMBURG"], ["169", "FLUGHAFEN"], ["180", "FRANKFURT"]]
	for k in rows.size():
		_gp_text(im, r.position + Vector2i(31, 49 + k * 19), rows[k][0], 1, dk)
		_gp_text(im, r.position + Vector2i(62, 49 + k * 19), rows[k][1], 1, dk)
		im.fill_rect(Rect2i(r.position + Vector2i(28, 64 + k * 19), Vector2i(136, 1)), Color(0.4, 0.5, 0.42))
	im.fill_rect(Rect2i(r.position + Vector2i(57, 44), Vector2i(1, 120)), Color(0.4, 0.5, 0.42))
	r = R.call(A_IDIAG)
	im.fill_rect(Rect2i(r.position + Vector2i(28, 28), Vector2i(136, 136)), Color(0.05, 0.12, 0.2))
	_gp_text(im, r.position + Vector2i(32, 30), "BR 403", 2, Color(0.85, 0.92, 1.0))
	for k in 8:
		im.fill_rect(Rect2i(r.position + Vector2i(31 + k * 16, 54), Vector2i(14, 12)), Color(0.72, 0.77, 0.82))
		im.fill_rect(Rect2i(r.position + Vector2i(31 + k * 16, 72), Vector2i(14, 6)), Color(0.15, 0.75, 0.3))
		if k % 2 == 0:
			im.fill_rect(Rect2i(r.position + Vector2i(34 + k * 16, 122 - 26), Vector2i(8, 26)), Color(0.9, 0.72, 0.15))
		im.fill_rect(Rect2i(r.position + Vector2i(31 + k * 16, 124), Vector2i(14, 2)), Color(0.5, 0.58, 0.66))
	for k in 3:
		im.fill_rect(Rect2i(r.position + Vector2i(32, 134 + k * 9), Vector2i(110 - k * 24, 4)), Color(0.45, 0.6, 0.75))
	# the speedometer, a small gauge, the bars, the lamps
	_dial(im, R.call(A_ISPEED), Color(0.05, 0.055, 0.06), ink, Color(0.9, 0.2, 0.12), 0.92)
	r = R.call(A_ISPEED)
	for k in 7:
		var a := PI + TAU * (0.125 + 0.75 * (k * 50.0) / 330.0)
		var c := r.position + r.size / 2 + Vector2i(int(sin(a) * 50), int(-cos(a) * 50))
		_gp_text(im, c - Vector2i(6 if k > 1 else 3, 4), str(k * 50), 1, ink)
	_gp_text(im, r.position + r.size / 2 + Vector2i(-11, 44), "KM/H", 1, ink)
	_dial(im, R.call(A_ISMALL), Color(0.05, 0.055, 0.06), ink, Color(0.9, 0.2, 0.12), 0.5)
	r = R.call(A_IBAR)
	for k in 2:
		var x := r.position.x + 14 + k * 42
		im.fill_rect(Rect2i(x, r.position.y + 14, 22, 160), Color(0.03, 0.035, 0.04))
		var hh: int = [118, 74][k]
		im.fill_rect(Rect2i(x + 5, r.position.y + 172 - hh, 12, hh), [Color(0.95, 0.75, 0.15), Color(0.3, 0.75, 0.95)][k])
		for j in 9:
			im.fill_rect(Rect2i(x + 24, r.position.y + 16 + j * 19, 8 if j % 2 == 0 else 5, 1), ink)
	r = R.call(A_ILAMP)
	var lc := [Color(0.85, 0.15, 0.1), Color(0.95, 0.8, 0.15), Color(0.25, 0.45, 0.9), Color(0.9, 0.9, 0.9), Color(0.15, 0.7, 0.3), Color(0.32, 0.35, 0.4)]
	for j in 2:
		for k in 13:
			var c := r.position + Vector2i(13 + k * 19, 18 + j * 26)
			_dot(im, c, 7, Color(0.05, 0.05, 0.06))
			_dot(im, c, 5, lc[(k * 5 + j * 3) % 6] * (1.0 if (k + j) % 3 == 0 else 0.5))
	r = R.call(A_ISIDE)
	im.fill_rect(r, Color(0.21, 0.23, 0.25))
	for j in 4:
		for k in 7:
			if (j * 7 + k) % 5 == 3:
				continue
			var c := r.position + Vector2i(24 + k * 34, 18 + j * 30)
			_dot(im, c, 9, Color(0.04, 0.045, 0.05))
			_dot(im, c, 7, [Color(0.86, 0.88, 0.88), Color(0.86, 0.88, 0.88), Color(0.8, 0.15, 0.1), Color(0.35, 0.4, 0.45)][(j + k * 3) % 4])
			im.fill_rect(Rect2i(c + Vector2i(-9, 12), Vector2i(18, 3)), Color(0.55, 0.6, 0.65))
	r = R.call(A_IPAPER)
	im.fill_rect(r, Color(0.84, 0.84, 0.8))
	for k in 11:
		im.fill_rect(Rect2i(r.position + Vector2i(8, 10 + k * 7), Vector2i(34 + (k * 17) % 40, 2)), Color(0.35, 0.36, 0.38))
	im.generate_mipmaps()
	_ice_tex = ImageTexture.create_from_image(im)
	return _ice_tex

## a triangle turned to face along its normal (the shader lights a face by the side it shows)
static func _ice_tri(mb: MB, a: Vector3, b: Vector3, c: Vector3, n: Vector3, vc: Color, uv: Vector2) -> void:
	if (b - a).cross(c - a).dot(n) > 0.0:
		mb.tri(a, c, b, n, vc, uv)
	else:
		mb.tri(a, b, c, n, vc, uv)

static func _ice_cw(d: float) -> float:   # the windscreen's half width (ice3.js ICE.cw)
	var u := (d - 1.15) / 3.35
	return 0.0 if u <= 0.0 or u >= 1.0 else 1.27 * pow(1.0 - pow(absf(2.0 * pow(u, 0.8) - 1.0), 2.35), 0.52)

static func _ice_sail(y: float) -> float:   # the side window's front edge
	return 3.0 + 2.3 * pow(maxf(0.0, (y - 2.0) / 0.9), 1.75)

## how far out the body's cross-section reaches along the angle th from its middle: the flat-sided coach shape and the
## round one (engines.js SHAPES.coach, SHAPES.round), mixed ring by ring
static var _ice_ray: Array = []
const ICE_N := 72
static func _ice_rays() -> void:
	if not _ice_ray.is_empty():
		return
	for k in ICE_N + 1:
		var th := -PI / 2 + PI * k / ICE_N
		var out := []
		for kind in 2:
			var a := 0.0
			var b := 2.0
			for q in 22:
				var m := (a + b) / 2
				var x := absf(cos(th) * m)
				var y := 0.45 + sin(th) * m
				var inside := false
				if kind == 0:
					if y >= 0.0 and y <= 1.0:
						inside = x <= (1.0 - 0.04 * maxf(0.0, y - 0.45) if y < 0.8 else 0.986 * sqrt(maxf(0.0, 1.0 - pow((y - 0.8) / 0.2, 2))))
				else:
					inside = pow(x, 2.6) + pow(absf((y - 0.5) / 0.5), 2.6) <= 1.0
				if inside:
					a = m
				else:
					b = m
			out.append(a)
		_ice_ray.append(out)

## a point on the body at d back from the tip: k from 0 (the bottom) to ICE_N (the top), `inset` inside the skin
static func _ice_pt(d: float, k: float, inset := 0.05) -> Vector3:
	k = clampf(k, 0.0, ICE_N)
	var i := mini(int(k), ICE_N - 1)
	var f := k - i
	var rd := 0.22 + 0.5 * pow(maxf(0.0, 1.0 - d / 6.6), 1.5)
	var r0: float = lerpf(_ice_ray[i][0], _ice_ray[i][1], rd)
	var r1: float = lerpf(_ice_ray[i + 1][0], _ice_ray[i + 1][1], rd)
	var a0 := -PI / 2 + PI * i / ICE_N
	var a1 := -PI / 2 + PI * (i + 1) / ICE_N
	var p := Vector2(cos(a0), sin(a0)) * r0
	p = p.lerp(Vector2(cos(a1), sin(a1)) * r1, f)
	var w := _pchip(ICE_WP, minf(d, 5.0)) / 2 - inset
	var top := _pchip(ICE_P, minf(d, 6.6)) - inset
	var bot := 0.36 if d < 2.5 else (0.36 + 0.31 * (1.0 - cos(PI * (d - 2.5) / 0.55)) if d < 3.05 else 0.98)
	return Vector3(p.x * w, bot + (0.45 + p.y) * (top - bot), ICE_ZT - d)

static func _ice_ky(d: float, y: float) -> float:   # the k where the side is y high
	var a := 0.0
	var b := float(ICE_N)
	for q in 18:
		var m := (a + b) / 2
		if _ice_pt(d, m).y < y:
			a = m
		else:
			b = m
	return a

static func _ice_kx(d: float, x: float) -> float:   # the k where the upper side is x out
	var a := ICE_N * 0.45
	var b := float(ICE_N)
	if x <= 0.001:
		return b
	for q in 18:
		var m := (a + b) / 2
		if _ice_pt(d, m).x > x:
			a = m
		else:
			b = m
	return a

## a skin through a grid of points (rows of equal length), on both sides of the cab, lit on its inside
static func _ice_skin(mb: MB, rows: Array, col: int, rough := 0.7, both := true) -> void:
	var vc := mb._vc(col, 0.0)
	var uv := Vector2(rough, 0)
	for sx in ([1, -1] if both else [1]):
		for i in rows.size() - 1:
			for j in rows[i].size() - 1:
				var q := []
				for p in [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]]:
					q.append(Vector3(p.x * sx, p.y, p.z))
				var n: Vector3 = (q[2] - q[0]).cross(q[3] - q[1])
				if n.length() < 1e-7:
					continue
				n = n.normalized()
				if n.dot(Vector3(0, 2.5, q[0].z) - q[0]) < 0:
					n = -n
				_ice_tri(mb, q[0], q[1], q[2], n, vc, uv)
				_ice_tri(mb, q[0], q[2], q[3], n, vc, uv)

## the bonnet ahead of the glass, seen over the dash
static func _ice3_nose(mb: MB) -> void:
	_ice_rays()
	var rows := []
	for i in 15:
		var d := 0.004 + 1.5 * pow(i / 14.0, 1.5)
		var row := []
		for j in 17:
			row.append(_ice_pt(d, ICE_N * (0.45 + 0.55 * j / 16.0), 0.004))
		rows.append(row)
	var vc := mb._vc(0xb9bcbf, 0.1)
	for sx in [1, -1]:
		for i in rows.size() - 1:
			for j in 16:
				var q := []
				for p in [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]]:
					q.append(Vector3(p.x * sx, p.y, p.z))
				var n: Vector3 = (q[2] - q[0]).cross(q[3] - q[1]).normalized()
				if n.y < 0:
					n = -n
				_ice_tri(mb, q[0], q[1], q[2], n, vc, Vector2(0.3, 0))
				_ice_tri(mb, q[0], q[2], q[3], n, vc, Vector2(0.3, 0))

## The cab, from two photos of its family's (411 073 and a class 605): moulded pale grey panels all round, the great
## egg of the windscreen with an arch across it and the roof glass behind the arch, two side windows either side of a
## pillar; the driver in the middle inside a curved pale desk, five dark panels leaning back round it (radio and handset,
## timetable screen, speedometer and lamps, the train's screen, a plain one), ball-topped levers, a wedge-handled one.
static func _ice3(mb: MB, e: Vector3) -> void:
	_ice_rays()
	var ZT := ICE_ZT
	var fl := e.y - 1.3
	var pale := 0x8f9298
	var pale2 := 0x868a91
	var dark := 0x626974
	var lock := 0x4d5257
	var rub := 0x0e0f11
	var dB := 6.0
	var W0 := 2.0
	var W1 := 2.9
	mb.box(Vector3(0, fl - 0.04, ZT - 3.9), Vector3(2.8, 0.08, 4.4), 0x33363b, 0.95)
	# the lower walls
	var rows := []
	for i in 25:
		var d := 1.2 + (dB - 1.2) * i / 24.0
		var ka := _ice_ky(d, fl)
		var kb := _ice_ky(d, W0)
		var row := []
		for j in 5:
			row.append(_ice_pt(d, lerpf(ka, kb, j / 4.0)))
		rows.append(row)
	_ice_skin(mb, rows, pale2)
	# between the windscreen and the side window
	var edge_d := func(y: float) -> float:   # how far back the windscreen's edge has climbed to y
		var a := 1.16
		var b := 4.3
		for q in 18:
			var m := (a + b) / 2
			if _ice_pt(m, _ice_kx(m, _ice_cw(m))).y < y:
				a = m
			else:
				b = m
		return a
	rows = []
	for j in 15:
		var y := lerpf(W0, W1, j / 14.0)
		var d0: float = edge_d.call(y)
		var row := []
		for i in 15:
			var d := lerpf(d0, _ice_sail(y), i / 14.0)
			row.append(_ice_pt(d, _ice_ky(d, y)))
		rows.append(row)
	_ice_skin(mb, rows, pale)
	# over the side window, round the back of the windscreen and across the roof behind it
	var d2: float = edge_d.call(W1)
	rows = []
	for i in 31:
		var d := lerpf(d2, dB, i / 30.0)
		var ka := _ice_ky(d, W1)
		var kb := _ice_kx(d, _ice_cw(d))
		var row := []
		for j in 11:
			row.append(_ice_pt(d, lerpf(ka, kb, j / 10.0)))
		rows.append(row)
	_ice_skin(mb, rows, pale)
	# the pillar between the side windows, the sills, black rubber round the glass
	var strip := func(a: Vector3, b: Vector3, r: float, col: int) -> void:
		for sx in [1, -1]:
			mb.cyl(Vector3(a.x * sx, a.y, a.z), Vector3(b.x * sx, b.y, b.z), r, col, 0.6, 0.0, 6)
	for dp in [4.62]:
		rows = []
		for i in 2:
			var row := []
			for j in 7:
				var y := lerpf(W0 - 0.02, 2.88, j / 6.0)
				var d: float = dp + (0.17 if i == 1 else 0.0) + 0.12 * (y - W0)
				row.append(_ice_pt(d, _ice_ky(d, y), 0.055))
			rows.append(row)
		_ice_skin(mb, rows, pale)
	var prev := Vector3.ZERO
	for j in 19:
		var y := lerpf(W0, W1, j / 18.0)
		var d := _ice_sail(y)
		var p := _ice_pt(d, _ice_ky(d, y))
		if j > 0:
			strip.call(prev, p, 0.022, rub)
		prev = p
	for yy in [W0, W1]:
		for i in 10:
			var da := lerpf(_ice_sail(yy), dB, i / 10.0)
			var db := lerpf(_ice_sail(yy), dB, (i + 1) / 10.0)
			strip.call(_ice_pt(da, _ice_ky(da, yy)), _ice_pt(db, _ice_ky(db, yy)), 0.022, rub)
	# the windscreen's edge: the pale reveal rolled in round it, the rubber
	var ep := func(q: float) -> Vector3:
		var u := (1.0 - cos(q * PI)) / 2.0
		var d := 1.152 + 3.345 * u
		return _ice_pt(d, _ice_kx(d, _ice_cw(d)), 0.03)
	for k in 48:
		var a: Vector3 = ep.call(k / 48.0)
		var b: Vector3 = ep.call((k + 1) / 48.0)
		strip.call(a, b, 0.024, rub)
	rows = []
	for k in 49:
		var a: Vector3 = ep.call(k / 48.0)
		var inw := (Vector3(0, 2.5, ZT - 3.2) - a).normalized()
		rows.append([a + inw * 0.01, a + inw * 0.06 + Vector3(0, -0.012, 0), a + inw * 0.075 + Vector3(0, -0.05, -0.01)])
	_ice_skin(mb, rows, pale)
	# the arch across the glass, with the rolled-up blind under it; the light in its middle
	rows = []
	for i in 3:
		var d: float = 2.95 + i * 0.13
		var kc := _ice_kx(d, _ice_cw(d) + 0.03)
		var row := []
		for j in 13:
			row.append(_ice_pt(d, lerpf(kc, ICE_N, j / 12.0), 0.1 if i == 1 else 0.05))
		rows.append(row)
	_ice_skin(mb, rows, pale)
	for j in 12:
		var kc := _ice_kx(2.95, _ice_cw(2.95))
		strip.call(_ice_pt(2.93, lerpf(kc, ICE_N, j / 12.0), 0.07), _ice_pt(2.93, lerpf(kc, ICE_N, (j + 1) / 12.0), 0.07), 0.028, 0x3a3d43)
	mb.box(_ice_pt(3.08, ICE_N, 0.13), Vector3(0.14, 0.02, 0.05), 0xc8cac8, 0.4)
	# seams between the mouldings, the round air vents and the small lamps in them
	for dd in [3.45, 4.35]:
		var ka := _ice_ky(dd, maxf(W0, minf(W1, 2.0 + 0.9 * pow(maxf(0.0, (dd - 3.0) / 2.3), 0.571))) + 0.03)
		var kb := _ice_kx(dd, _ice_cw(dd) + 0.05)
		for j in 8:
			strip.call(_ice_pt(dd, lerpf(ka, kb, j / 8.0), 0.056), _ice_pt(dd, lerpf(ka, kb, (j + 1) / 8.0), 0.056), 0.004, 0x3c3e42)
	for v in [[2.75, 2.42, 0.055, 0x33363b], [2.3, 2.27, 0.03, 0x6a6e74], [5.0, 3.2, 0.055, 0x33363b]]:
		var p := _ice_pt(v[0], _ice_ky(v[0], v[1]), 0.05)
		var n := (Vector3(0, p.y - 0.3, p.z - 0.2) - p).normalized()
		for sx in [1, -1]:
			var ps := Vector3(p.x * sx, p.y, p.z)
			var ns := Vector3(n.x * sx, n.y, n.z)
			mb.cyl(ps - ns * 0.02, ps + ns * 0.012, v[2] * 1.2, 0x74777d, 0.6, 0.0, 16)
			mb.cyl(ps, ps + ns * 0.016, v[2], v[3], 0.6, 0.1, 16)
	# the back wall: a glazed door into the train between grey lockers
	wall(mb, "z", ZT - dB, -1.42, 1.42, fl, 3.8, [[-0.36, 0.36, fl + 0.9, fl + 1.95]], pale2, 0.75, 0, 0.05, 0x3a3d42)
	mb.box(Vector3(0, fl + 1.0, ZT - dB + 0.03), Vector3(0.02, 2.0, 0.01), 0x4a4d52, 0.7)
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 0.98, fl + 0.9, ZT - dB + 0.2), Vector3(0.78, 1.8, 0.36), lock, 0.7)
		mb.box(Vector3(sx * 0.98, fl + 0.9, ZT - dB + 0.385), Vector3(0.7, 1.7, 0.01), 0x565b61, 0.65)
	# two wipers from the foot of the glass, the panes the rain lands on
	var g0 := _ice_pt(1.22, ICE_N, 0.0)
	var g1 := _ice_pt(2.95, ICE_N, 0.0)
	var gv := (g1 - g0).normalized()
	var gn := Vector3(1, 0, 0).cross(gv).normalized()
	if gn.y < 0:
		gn = -gn
	for sx in [-1, 1]:
		_wiper(g0 + Vector3(sx * 0.42, -0.02, 0) + gv * 0.08 + gn * 0.07, Vector3(1, 0, 0), gv, 1.35, sx * 0.3, -sx * 0.75)
		_pane((g0 + g1) / 2 + Vector3(sx * 0.52, -0.07, 0) + gn * 0.02, 1.0, 1.7)
	# ---------- the desk, curved round him ----------
	var dy := fl + 0.74
	var cz := e.z - 0.28
	var at := func(ph: float, r: float, y: float) -> Vector3: return Vector3(sin(ph) * r, y, cz + cos(ph) * r)
	var PM := 1.16   # how far round it reaches, either side
	var r0 := 0.72
	var r1 := 1.1
	var fr := 0.17    # the panels lean back this far
	var fh := 0.29    # and stand this high
	var desk := 0x787e89
	var ns := 26
	var top_rows := []
	var edge_rows := []
	var apron := []
	var cap_rows := []
	var ledge := []
	var back_rows := []
	for k in ns + 1:
		var ph := -PM + 2.0 * PM * k / ns
		top_rows.append([at.call(ph, r0, dy), at.call(ph, r1 + 0.02, dy)])
		edge_rows.append([at.call(ph, r0 + 0.02, dy - 0.05), at.call(ph, r0 - 0.012, dy - 0.03), at.call(ph, r0 - 0.012, dy - 0.012), at.call(ph, r0, dy)])
		apron.append([at.call(ph, r0 + 0.16, fl), at.call(ph, r0 + 0.12, dy - 0.05), at.call(ph, r0 + 0.02, dy - 0.05)])
		cap_rows.append([at.call(ph, r1 + fr - 0.05, dy + fh - 0.005), at.call(ph, r1 + fr - 0.045, dy + fh + 0.03), at.call(ph, r1 + fr + 0.05, dy + fh + 0.035)])
		# from the cap across to the foot of the windscreen and the side walls
		var q: Vector3 = at.call(ph, r1 + fr + 0.05, dy + fh + 0.035)
		var dd := clampf(ZT - (q.z + cos(ph) * 0.9), 1.24, 4.0)
		var lx := clampf(sin(ph) * 2.4, -_ice_pt(dd, _ice_ky(dd, 2.05)).x, _ice_pt(dd, _ice_ky(dd, 2.05)).x)
		var ly := 2.11 if absf(ph) < 0.8 else lerpf(2.11, 1.98, (absf(ph) - 0.8) / 0.4)
		ledge.append([q, Vector3(lerpf(q.x, lx, 0.5), lerpf(q.y, ly, 0.5) + 0.02, lerpf(q.z, ZT - dd, 0.5)), Vector3(lx, ly, ZT - dd)])
		back_rows.append([at.call(ph, r1, dy), at.call(ph, r1 + fr - 0.045, dy + fh)])
	var up := func(rs: Array, col: int, rough: float, ref: Vector3) -> void:
		var vc := mb._vc(col, 0.0)
		for i in rs.size() - 1:
			for j in rs[i].size() - 1:
				var a: Vector3 = rs[i][j]
				var b: Vector3 = rs[i + 1][j]
				var c: Vector3 = rs[i + 1][j + 1]
				var d: Vector3 = rs[i][j + 1]
				var n := (c - a).cross(d - b)
				if n.length() < 1e-7:
					continue
				n = n.normalized()
				if n.dot(ref - a) < 0:
					n = -n
				_ice_tri(mb, a, b, c, n, vc, Vector2(rough, 0))
				_ice_tri(mb, a, c, d, n, vc, Vector2(rough, 0))
	var eye := Vector3(0, e.y, e.z)
	up.call(top_rows, desk, 0.45, eye)
	up.call(edge_rows, 0x858b96, 0.45, eye)
	up.call(apron, 0x1f2227, 0.9, eye)
	up.call(back_rows, dark, 0.6, eye)
	up.call(cap_rows, 0x4c525b, 0.75, eye)
	up.call(ledge, pale2, 0.7, eye)
	for sx in [-1, 1]:   # the ends of the panels
		var ph: float = sx * PM
		var vc := mb._vc(dark, 0.0)
		var n := Vector3(sx * cos(ph), 0, -sin(ph) * sx)
		_ice_tri(mb, at.call(ph, r1, dy), at.call(ph, r1 + fr + 0.05, dy), at.call(ph, r1 + fr + 0.05, dy + fh + 0.035), n, vc, Vector2(0.6, 0))
		_ice_tri(mb, at.call(ph, r1, dy), at.call(ph, r1 + fr + 0.05, dy + fh + 0.035), at.call(ph, r1 + fr - 0.045, dy + fh), n, vc, Vector2(0.6, 0))
	# the panels: P(i) the middle of one, U to his right, V up it, N out of it toward him
	var step := 2.0 * PM / 5.0
	var L := Vector2(fr - 0.045, fh).length()
	var pan := func(i: int) -> Array:
		var ph := PM - step * (i + 0.5)
		var c: Vector3 = (at.call(ph, r1, dy) + at.call(ph, r1 + fr - 0.045, dy + fh)) / 2
		var u := Vector3(-cos(ph), 0, sin(ph))
		var v := Vector3(sin(ph) * (fr - 0.045), fh, cos(ph) * (fr - 0.045)).normalized()
		return [c + u.cross(v) * 0.012, u, v, u.cross(v)]
	for i in 5:
		var p: Array = pan.call(i)
		mb.box(p[0] - p[3] * 0.012, Vector3(0.5, L - 0.02, 0.012), 0x6a717c, 0.5, 0, 0, 0, Basis(p[1], p[2], p[3]))
		for s in [-1, 1]:
			mb.box(p[0] + p[1] * s * 0.255 - p[3] * 0.004, Vector3(0.006, L, 0.012), 0x15171a, 0.6, 0, 0, 0, Basis(p[1], p[2], p[3]))
	var H := L / 2 - 0.02
	var a: Array = pan.call(0)
	mb.quad(a[0] + a[2] * 0.045 + a[3] * 0.002, a[1] * 0.2, a[2] * 0.1, A_IRAD, 0.35, 0.4)
	# the handset in its cradle under the radio, and its curly lead
	var hs: Vector3 = a[0] - a[2] * 0.1 + a[3] * 0.03
	mb.cyl(hs - a[1] * 0.12, hs + a[1] * 0.12, 0.018, 0x101113, 0.5, 0.0, 10)
	for s in [-1, 1]:
		mb.cyl(hs + a[1] * 0.11 * s - a[3] * 0.02, hs + a[1] * 0.11 * s + a[3] * 0.02, 0.032, 0x101113, 0.5, 0.0, 12)
	var cp: Vector3 = hs - a[1] * 0.12
	for k in 40:
		var t := k / 40.0
		var t2 := (k + 1) / 40.0
		var f := func(q: float) -> Vector3:
			return cp + Vector3(0.02 * q, -0.34 * sin(q * PI * 0.62), -0.16 * q) + Vector3(cos(q * 95.0), sin(q * 95.0) * 0.5, sin(q * 95.0)) * 0.012
		mb.cyl(f.call(t), f.call(t2), 0.004, 0x101113, 0.6, 0.0, 5)
	a = pan.call(1)
	mb.quad(a[0] + a[3] * 0.002, a[1] * 0.17, a[2] * H, A_IPLAN, 0.55, 0.3)
	a = pan.call(2)
	mb.gauge(a[0] - a[1] * 0.12 + a[2] * 0.03 + a[3] * 0.006, a[3], 0.095, A_ISPEED, -1.2, 0x15171a)
	mb.quad(a[0] + a[1] * 0.045 + a[2] * 0.03 + a[3] * 0.003, a[1] * 0.045, a[2] * 0.09, A_IBAR, 0.5, 0.4)
	mb.gauge(a[0] + a[1] * 0.165 + a[2] * 0.045 + a[3] * 0.006, a[3], 0.06, A_ISMALL, 0.5, 0x15171a)
	mb.quad(a[0] - a[2] * 0.108 + a[3] * 0.004, a[1] * 0.22, a[2] * 0.035, A_ILAMP, 0.7, 0.4)
	a = pan.call(3)
	mb.quad(a[0] + a[3] * 0.002, a[1] * 0.17, a[2] * H, A_IDIAG, 0.6, 0.3)
	a = pan.call(4)
	mb.gauge(a[0] - a[1] * 0.1 + a[3] * 0.006, a[3], 0.055, A_ISMALL, -0.4, 0x15171a)
	mb.cyl(a[0] + a[1] * 0.12 + a[3] * 0.0, a[0] + a[1] * 0.12 + a[3] * 0.02, 0.03, 0x0c0d0e, 0.6, 0.0, 14)
	mb.cyl(a[0] + a[1] * 0.12 + a[3] * 0.02, a[0] + a[1] * 0.12 + a[3] * 0.035, 0.026, 0xc8201a, 0.4, 0.0, 14)
	# ---------- on the desk ----------
	var slot := func(ph: float, r: float, ln: float, col: int) -> void:   # a lever's slot, running toward him
		mb.box(at.call(ph, r, dy + 0.004), Vector3(0.055, 0.008, ln), col, 0.5, 0, 0, 0, Basis(Vector3.UP, ph))
		mb.box(at.call(ph, r, dy + 0.009), Vector3(0.014, 0.004, ln - 0.03), 0x15171a, 0.7, 0, 0, 0, Basis(Vector3.UP, ph))
	for lv in [[0.5, 0.93], [0.24, 0.93]]:   # the two ball-topped levers
		slot.call(lv[0], lv[1], 0.17, 0xa9aeb6)
		var b: Vector3 = at.call(lv[0], lv[1] + 0.02, dy)
		var t: Vector3 = at.call(lv[0], lv[1] - 0.03, dy + 0.095)
		mb.cyl(b, t, 0.012, 0x8d9299, 0.35, 0.6, 8)
		mb.ball(t, 0.032, 0x5c6168, 0.4)
	# the wedge-handled lever at his right hand on its notched quarter circle
	slot.call(-0.42, 0.93, 0.2, 0xb8bcc2)
	for k in 9:
		mb.box(at.call(-0.42 - 0.018, 0.85 + k * 0.02, dy + 0.012), Vector3(0.016, 0.006, 0.004), 0x3a3d42, 0.6, 0, 0, 0, Basis(Vector3.UP, -0.42))
	var tb: Vector3 = at.call(-0.42, 0.97, dy)
	var tt2: Vector3 = at.call(-0.42, 1.0, dy + 0.13)
	mb.cyl(tb, tt2, 0.011, 0x8d9299, 0.35, 0.6, 8)
	mb.box(tt2, Vector3(0.04, 0.085, 0.03), 0x6a6f77, 0.45, 0, 0, 0, Basis(Vector3.UP, -0.42) * Basis(Vector3(1, 0, 0), 0.25))
	for tg in [0.95, 0.88, 0.7, 0.36, 0.06, 0.0, -0.06, -0.2, -0.27, -0.62, -0.72, -0.92]:   # small grey switches along the back of the desk
		var p: Vector3 = at.call(tg, 1.045, dy)
		mb.cyl(p, p + Vector3(0, 0.012, 0), 0.016, 0xa4a9b1, 0.4, 0.2, 10)
		mb.box(p + Vector3(0, 0.026, 0), Vector3(0.012, 0.034, 0.018), 0x70757d, 0.4, 0, 0, 0, Basis(Vector3.UP, tg))
	var kn: Vector3 = at.call(0.98, 0.84, dy)
	mb.cyl(kn, kn + Vector3(0, 0.02, 0), 0.03, 0x0f1012, 0.5, 0.0, 16)
	var pp: Vector3 = at.call(-0.12, 0.88, dy + 0.004)
	mb.quad(pp, Vector3(-0.1, 0, -0.012), Vector3(-0.009, 0, 0.075), A_IPAPER, 0.0, 0.9)
	# ---------- beside him: dark lockers under the windows, buttons on the right one, a red book on the left ----------
	for sx in [-1, 1]:
		var lx: float = sx * 1.14
		mb.box(Vector3(lx, fl + 0.3, e.z - 0.55), Vector3(0.42, 0.6, 1.5), lock, 0.6)
		mb.box(Vector3(lx, fl + 0.61, e.z - 0.55), Vector3(0.44, 0.03, 1.52), 0x53585e, 0.5)
		for k in 3:
			mb.box(Vector3(sx * 0.927, fl + 0.3, e.z - 1.05 + k * 0.5), Vector3(0.006, 0.52, 0.46), 0x565b61, 0.6)
			mb.box(Vector3(sx * 0.922, fl + 0.48, e.z - 1.05 + k * 0.5), Vector3(0.008, 0.035, 0.09), 0x14171a, 0.6)
	mb.quad(Vector3(-1.13, fl + 0.628, e.z - 0.3), Vector3(0, 0, -0.26), Vector3(-0.15, 0, 0), A_ISIDE, 0.3, 0.5)
	mb.cyl(Vector3(-1.1, fl + 0.62, e.z - 0.75), Vector3(-1.0, fl + 0.82, e.z - 0.72), 0.014, 0x111214, 0.5, 0.2, 8)
	mb.cyl(Vector3(-1.0, fl + 0.82, e.z - 0.72), Vector3(-0.98, fl + 0.84, e.z - 0.55), 0.016, 0x111214, 0.5, 0.2, 8)
	mb.box(Vector3(1.12, fl + 0.7, e.z + 0.02), Vector3(0.26, 0.16, 0.34), 0x8a8d92, 0.6)
	mb.box(Vector3(1.1, fl + 0.79, e.z + 0.02), Vector3(0.2, 0.03, 0.27), 0x6e3a36, 0.7, 0, 0, 0, Basis(Vector3.UP, 0.15))
	var mug := Vector3(-1.12, fl + 0.625, e.z + 0.1)
	mb.cyl(mug, mug + Vector3(0, 0.1, 0), 0.034, 0xb8b4ac, 0.5, 0.0, 14, 0.0, 0.042)
	mb.cyl(mug + Vector3(0, 0.094, 0), mug + Vector3(0, 0.101, 0), 0.037, 0x2a1810, 0.4, 0.0, 14)
	# the seat: dark grey cloth, a tall back, one arm rest
	var sp := Vector3(0, fl, e.z - 0.2)
	mb.cyl(sp, sp + Vector3(0, 0.4, 0), 0.07, 0x1c1d1f, 0.5, 0.4, 12)
	mb.box(sp + Vector3(0, 0.47, 0), Vector3(0.52, 0.13, 0.5), 0x6c6e72, 0.95)
	mb.box(sp + Vector3(0, 0.95, -0.29), Vector3(0.5, 0.86, 0.13), 0x6c6e72, 0.95, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.1))
	for sx in [-1, 1]:
		mb.box(sp + Vector3(sx * 0.31, 0.7, -0.05), Vector3(0.07, 0.06, 0.4), 0x44474b, 0.8)
