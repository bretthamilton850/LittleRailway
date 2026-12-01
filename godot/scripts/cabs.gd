class_name Cabs
## Driver's cab interiors, built around each engine's eye position (vehicle space: +z forward, +x left, y up from the rail).
## The outside of the engine is only seen from outside, so the cab needs its own walls, roof, windows and controls.

class MB:
	var st := SurfaceTool.new()
	func _init() -> void:
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
	## a box; mode/rough go to UV2 the way the exported meshes do, colour is stored with the sqrt curve
	func box(c: Vector3, sz: Vector3, col: int, rough := 0.8, mode := 0, em := 0.0, metal := 0.0, rot := Basis()) -> void:
		var lc := LRData.lin(col)
		var vc := Color(sqrt(lc.r), sqrt(lc.g), sqrt(lc.b), metal)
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
				st.set_color(vc)
				st.set_uv2(Vector2(mode * 2 + rough, em))
				st.set_normal(rot * n)
				st.add_vertex(c + rot * q[i])
	func disc(c: Vector3, r: float, normal_axis: Vector3, col: int, em := 0.0) -> void:
		# a flat octagon facing normal_axis (for gauges and dials)
		var lc := LRData.lin(col)
		var vc := Color(sqrt(lc.r), sqrt(lc.g), sqrt(lc.b), 0)
		var n := normal_axis.normalized()
		var a := n.cross(Vector3.UP if absf(n.y) < 0.9 else Vector3.RIGHT).normalized()
		var b := n.cross(a)
		for k in 8:
			var p0 := c + (a * cos(k * TAU / 8) + b * sin(k * TAU / 8)) * r
			var p1 := c + (a * cos((k + 1) * TAU / 8) + b * sin((k + 1) * TAU / 8)) * r
			for p in [c, p1, p0]:
				st.set_color(vc)
				st.set_uv2(Vector2(0.4, em))
				st.set_normal(n)
				st.add_vertex(p)
	func mesh() -> ArrayMesh:
		var m := st.commit()
		var mat := ShaderMaterial.new()
		mat.shader = Mats.lit_shader("cull_disabled", false)
		m.surface_set_material(0, mat)
		return m

## a wall in the plane x = const (or z = const) with rectangular openings, made of strips around them
static func wall(mb: MB, axis: String, at: float, a0: float, a1: float, y0: float, y1: float, holes: Array, col: int, rough := 0.8, mode := 0, th := 0.06) -> void:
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
	for h in holes:   # window frames
		var fc := 0x2a2a2a
		if axis == "x":
			mb.box(Vector3(at, h[2], (h[0] + h[1]) / 2), Vector3(th + 0.03, 0.05, h[1] - h[0]), fc, 0.6)
			mb.box(Vector3(at, h[3], (h[0] + h[1]) / 2), Vector3(th + 0.03, 0.05, h[1] - h[0]), fc, 0.6)
		else:
			mb.box(Vector3((h[0] + h[1]) / 2, h[2], at), Vector3(h[1] - h[0], 0.05, th + 0.03), fc, 0.6)
			mb.box(Vector3((h[0] + h[1]) / 2, h[3], at), Vector3(h[1] - h[0], 0.05, th + 0.03), fc, 0.6)

static func build(id: String, eye: Vector3) -> MeshInstance3D:
	var mb := MB.new()
	match id:
		"steam": _steam(mb, eye)
		"diesel": _diesel(mb, eye)
		_: _electric(mb, eye)
	var mi := MeshInstance3D.new()
	mi.mesh = mb.mesh()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# a soft cab lamp so the inside reads in warm tones rather than taking the sky's blue ambient
	var lamp := OmniLight3D.new()
	lamp.position = eye + Vector3(-eye.x * 0.6, 0.35, -0.3)
	lamp.light_color = Color(1.0, 0.86, 0.68) if id == "steam" else Color(1.0, 0.96, 0.9)
	lamp.light_energy = 0.9 if id == "steam" else 0.6
	lamp.omni_range = 3.2
	lamp.shadow_enabled = false
	mi.add_child(lamp)
	return mi

## LNER A3: open-backed cab behind the boiler, spectacle windows either side of the firebox, brass fittings
static func _steam(mb: MB, e: Vector3) -> void:
	var fl := e.y - 1.65
	var ro := e.y + 0.55
	var zf := e.z + 1.05    # spectacle plate
	var zb := e.z - 1.55    # open back toward the tender
	var W := 1.38
	var green := 0x1f5a35
	var inner := 0x7a5a3a
	mb.box(Vector3(0, fl - 0.04, (zf + zb) / 2), Vector3(2 * W, 0.08, zf - zb), 0x5a4a3a, 0.9, 2)          # wooden floor
	mb.box(Vector3(0, ro + 0.05, (zf + zb) / 2 - 0.1), Vector3(2 * W + 0.2, 0.08, zf - zb + 0.3), 0x2e2a26, 0.8)   # roof
	for sx in [-1, 1]:   # cab sides: solid below the waist, a window at the front, open cut-out behind
		wall(mb, "x", sx * W, zb, zf, fl, ro, [[zb + 0.15, zf - 0.75, fl + 1.05, ro - 0.12], [zf - 0.62, zf - 0.12, fl + 1.2, ro - 0.25]], green, 0.6, 6)
		mb.box(Vector3(sx * (W - 0.05), fl + 1.0, (zf + zb) / 2), Vector3(0.12, 0.08, zf - zb), 0x6b4226, 0.7, 2)   # arm rests
	wall(mb, "z", zf, -W, W, fl, ro, [[0.55, 1.15, fl + 1.55, fl + 2.05], [-1.15, -0.55, fl + 1.55, fl + 2.05]], inner, 0.7, 6)
	# boiler backhead and firebox
	mb.box(Vector3(0, fl + 1.05, zf - 0.32), Vector3(1.5, 2.0, 0.55), 0x1c1c1a, 0.5, 6, 0, 0.3)
	mb.box(Vector3(0, fl + 0.8, zf - 0.62), Vector3(0.55, 0.42, 0.05), 0xff7a1a, 0.5, 0, 3.0)   # fire through the door
	mb.box(Vector3(0, fl + 0.8, zf - 0.64), Vector3(0.7, 0.55, 0.03), 0x2a2a2a, 0.4, 0, 0, 0.6)
	mb.box(Vector3(0, fl + 0.8, zf - 0.66), Vector3(0.5, 0.36, 0.02), 0xff9a3a, 0.5, 0, 2.2)
	for sx in [-1, 1]:
		mb.disc(Vector3(sx * 0.36, fl + 1.75, zf - 0.61), 0.09, Vector3(0, 0, -1), 0xc9a24a)
		mb.disc(Vector3(sx * 0.36, fl + 1.75, zf - 0.62), 0.07, Vector3(0, 0, -1), 0xf4f0e2)
		mb.box(Vector3(sx * 0.62, fl + 1.3, zf - 0.6), Vector3(0.05, 0.45, 0.05), 0xd8e8f0, 0.1, 0, 0.15)   # water gauge glasses
		mb.box(Vector3(sx * 0.62, fl + 1.3, zf - 0.58), Vector3(0.1, 0.55, 0.03), 0xb08a3a, 0.4, 0, 0, 0.7)
	mb.box(Vector3(0, fl + 1.45, zf - 0.6), Vector3(1.2, 0.05, 0.05), 0xb07040, 0.4, 0, 0, 0.8)   # copper pipes
	mb.box(Vector3(0, fl + 1.95, zf - 0.6), Vector3(1.0, 0.05, 0.05), 0xb07040, 0.4, 0, 0, 0.8)
	mb.box(Vector3(0.3, fl + 1.5, zf - 0.66), Vector3(0.32, 0.05, 0.05), 0xc9a24a, 0.3, 0, 0, 0.8, Basis(Vector3(0, 0, 1), -0.5))   # regulator
	mb.disc(Vector3(e.x, fl + 0.85, zf - 0.75), 0.18, Vector3(0, 0, -1), 0x2a2a2a)   # reverser wheel
	for sx in [-1, 1]:
		mb.box(Vector3(sx * 1.0, fl + 0.55, zb + 0.6), Vector3(0.5, 0.08, 0.45), 0x6b4226, 0.8, 2)   # tip-up seats

## EMD FT: a high cab behind the nose, two-pane windscreen, control stand on the right
static func _diesel(mb: MB, e: Vector3) -> void:
	var fl := e.y - 1.55
	var ro := e.y + 0.75
	var zf := e.z + 1.0
	var zb := e.z - 1.65
	var W := 1.48
	var wall_c := 0x5d6a58
	mb.box(Vector3(0, fl - 0.04, (zf + zb) / 2), Vector3(2 * W, 0.08, zf - zb), 0x3a3a38, 0.9)
	mb.box(Vector3(0, ro + 0.04, (zf + zb) / 2), Vector3(2 * W, 0.08, zf - zb), 0xd8d4c8, 0.8)
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zf, fl, ro, [[zb + 0.5, zf - 0.25, fl + 1.15, ro - 0.2]], wall_c, 0.7, 6)
	wall(mb, "z", zf, -W, W, fl, ro, [[0.08, W - 0.15, fl + 1.2, ro - 0.12], [-W + 0.15, -0.08, fl + 1.2, ro - 0.12]], wall_c, 0.7, 6)
	wall(mb, "z", zb, -W, W, fl, ro, [[-0.4, 0.4, fl, fl + 2.0]], wall_c, 0.7, 6)
	mb.box(Vector3(0, fl + 1.05, zf - 0.3), Vector3(2 * W, 0.18, 0.55), 0x2c2f30, 0.6, 6)   # dash
	for sx in [-0.5, 0.0, 0.5]:
		mb.disc(Vector3(e.x + sx * 0.5, fl + 1.2, zf - 0.56), 0.05, Vector3(0, 0.4, -1), 0xf4f0e2, 0.3)
	# control stand beside the engineer
	var cs := Vector3(e.x - 0.55, fl + 0.6, e.z + 0.35)
	mb.box(cs, Vector3(0.45, 1.2, 0.7), 0x3a3e40, 0.6, 6)
	mb.box(cs + Vector3(0, 0.62, 0.0), Vector3(0.05, 0.4, 0.05), 0xb0b0b0, 0.3, 0, 0, 0.8, Basis(Vector3(1, 0, 0), 0.4))   # throttle
	mb.box(cs + Vector3(0, 0.84, 0.12), Vector3(0.12, 0.08, 0.08), 0x1a1a1a, 0.6)
	mb.box(cs + Vector3(0.05, 0.62, -0.22), Vector3(0.05, 0.3, 0.05), 0xa02020, 0.4, 0, 0, 0.4, Basis(Vector3(1, 0, 0), -0.5))   # brake
	mb.box(Vector3(e.x, fl + 0.5, e.z - 0.4), Vector3(0.55, 0.12, 0.5), 0x4a3a2a, 0.9)   # seat
	mb.box(Vector3(e.x, fl + 0.9, e.z - 0.66), Vector3(0.55, 0.7, 0.1), 0x4a3a2a, 0.9)
	mb.box(Vector3(-e.x, fl + 0.5, e.z - 0.4), Vector3(0.55, 0.12, 0.5), 0x4a3a2a, 0.9)

## Waratah: a modern cab with a wide windscreen, grey desk with screens and the master controller
static func _electric(mb: MB, e: Vector3) -> void:
	var fl := e.y - 1.6
	var ro := e.y + 0.65
	var zf := e.z + 0.95
	var zb := e.z - 1.5
	var W := 1.45
	var wc := 0xc8ccd0
	mb.box(Vector3(0, fl - 0.04, (zf + zb) / 2), Vector3(2 * W, 0.08, zf - zb), 0x3c3f42, 0.9)
	mb.box(Vector3(0, ro + 0.04, (zf + zb) / 2), Vector3(2 * W, 0.08, zf - zb), 0xe4e6e8, 0.6)
	for sx in [-1, 1]:
		wall(mb, "x", sx * W, zb, zf, fl, ro, [[zb + 0.3, zf - 0.3, fl + 1.1, ro - 0.15]], wc, 0.6, 6)
	wall(mb, "z", zf, -W, W, fl, ro, [[-W + 0.12, W - 0.12, fl + 1.05, ro - 0.1]], 0x2b2f33, 0.5, 6)
	wall(mb, "z", zb, -W, W, fl, ro, [[-0.45, 0.45, fl, fl + 2.0]], wc, 0.6, 6)
	mb.box(Vector3(0, fl + 0.9, zf - 0.42), Vector3(2 * W, 0.12, 0.8), 0x4a4e52, 0.5, 6)   # desk
	mb.box(Vector3(0, fl + 0.45, zf - 0.6), Vector3(2 * W, 0.9, 0.5), 0x34383b, 0.6, 6)
	for sx in [-0.35, 0.35]:   # two screens
		var c := Vector3(e.x + sx, fl + 1.12, zf - 0.6)
		mb.box(c, Vector3(0.42, 0.28, 0.04), 0x111417, 0.3, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.5))
		mb.box(c + Vector3(0, 0.0, -0.025), Vector3(0.36, 0.22, 0.01), 0x2f7fd8, 0.3, 0, 1.2, 0.0, Basis(Vector3(1, 0, 0), 0.5))
	mb.box(Vector3(e.x - 0.55, fl + 1.02, zf - 0.25), Vector3(0.08, 0.22, 0.08), 0x202020, 0.5, 0, 0, 0.0, Basis(Vector3(1, 0, 0), 0.3))   # master controller
	mb.box(Vector3(e.x - 0.55, fl + 1.15, zf - 0.23), Vector3(0.14, 0.06, 0.1), 0xffc20e, 0.5)
	mb.box(Vector3(e.x, fl + 0.5, e.z - 0.25), Vector3(0.55, 0.12, 0.55), 0x1f2a44, 0.9)   # seat
	mb.box(Vector3(e.x, fl + 0.95, e.z - 0.55), Vector3(0.55, 0.8, 0.12), 0x1f2a44, 0.9)
