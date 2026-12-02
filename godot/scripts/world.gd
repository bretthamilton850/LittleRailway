class_name World
extends Node3D
## Builds one route from its baked data: sky, sun, terrain, scenery, trees, grass, water, people and moving props.

var pack: Dictionary
var sc: Dictionary
var tr: Track
var far_chunks: Array = []
var far_trees: Array = []
var env: Environment
var sun: DirectionalLight3D
var sun_energy := 3.6
var fill: DirectionalLight3D
var fill_energy := 0.55
var fog_base := 0.0005
var amb_base := 0.8
var sat_base := 1.08
var exp_k := 0.9
var fog_col := Color.WHITE
var stations: Array = []     # {name,s,ps,PL,i0,n,under,people:[idx]}
var sites: Dictionary = {}
var anims: Array = []
var people: Array = []       # dictionaries
var people_mm: Array = []    # two MultiMeshes (body, head)
var boats: Array = []
var grass_mi: MultiMeshInstance3D
var grass_mat: ShaderMaterial
var smoke_mat: ShaderMaterial
var water_y := -100.0
var hf_tex: ImageTexture
var fogb := 0.0

func build(job_id: String) -> void:
	Mats.water_mats.clear()
	pack = LRData.load_pack(job_id)
	var m: Dictionary = pack.meta
	sc = m.sc
	tr = Track.new(pack)
	LR.track = tr
	water_y = sc.get("water", -100.0)
	fogb = m.get("fogb", 0.0)
	_environment()
	hf_tex = tr.hf_texture()
	# static scenery and terrain, cut into tiles
	for c in m.chunks:
		var mi := MeshInstance3D.new()
		mi.mesh = LRData.mesh(pack, c)
		mi.cast_shadow = LRData.shadow_mode(c)
		if c.get("terrain", false):
			mi.set_meta("terrain", true)
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		else:
			mi.visibility_range_end = Settings.pick(1000.0, 1300.0, 1600.0)
			far_chunks.append(mi)
		add_child(mi)
	for id in m.trees:
		var n := LRData.node(pack, int(id))
		if n:
			n.visibility_range_end = Settings.pick(600.0, 850.0, 1100.0)
			far_trees.append(n)
			# tree shadows come from a small set of copies near the camera (see _tree_shadows), not from these big tiles
			if n is MultiMeshInstance3D and n.cast_shadow != GeometryInstance3D.SHADOW_CASTING_SETTING_OFF:
				_tree_shadow_src(n)
			n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			add_child(n)
	_tree_shadow_build()
	_portals()
	if int(m.water) >= 0:
		var w := LRData.node(pack, int(m.water))
		w.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(w)
	for wm in Mats.water_mats:
		wm.set_shader_parameter("hf", hf_tex)
		wm.set_shader_parameter("hfi", Vector3(tr.GX0, tr.GZ0, tr.TST))
		_sky_params(wm)
	for b in m.boats:
		var n := LRData.node(pack, int(b.m))
		add_child(n)
		boats.append({"n": n, "x": b.x, "z": b.z, "yaw": b.yaw, "ph": b.ph})
	for a in m.anims:
		var p := Props.make(pack, a)
		add_child(p)
		anims.append(p)
	sites = m.sites
	for st in m.stn:
		var d: Dictionary = st.duplicate()
		d.people = []
		stations.append(d)
	_people(m.get("people"))
	if sc.get("grass", false) and LR.quality > 0:
		_grass()
	_smoke_mat()

func anim(k: String):
	if sites.has(k) and sites[k] is Dictionary and sites[k].has("anim"):
		return anims[int(sites[k].anim)]
	return null

func turntables() -> Array:
	var out := []
	for i in sites.get("tt", []):
		out.append(anims[int(i)])
	return out

func _environment() -> void:
	var s: Dictionary = sc.sky
	env = Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var psm := ShaderMaterial.new()   # sky with clouds, ported from the web version
	psm.shader = Mats.shader("sky", Mats.SKY)
	psm.set_shader_parameter("top", Mats.v(LRData.lin(s.top)))
	psm.set_shader_parameter("hor", Mats.v(LRData.lin(s.hor)))
	psm.set_shader_parameter("gnd", Mats.v(LRData.lin(s.gnd)))
	psm.set_shader_parameter("sun_dir", LR.v3(s.sun).normalized())
	psm.set_shader_parameter("sun_col", Mats.v(LRData.lin(s.sunC)) * 3.1)
	psm.set_shader_parameter("cloud", float(s.get("cloud", 0.5)))
	sky.radiance_size = Sky.RADIANCE_SIZE_64
	psm.set_shader_parameter("oct", Settings.pick(3, 4, 6))   # fewer layers of cloud noise per pixel on Low/Medium
	sky.sky_material = psm
	env.sky = sky
	# flat sky-coloured ambient like the web version (sky ambient picked up the sun disc and washed everything out)
	var amb := LRData.lin(s.top) * 0.55 + LRData.lin(s.hor) * 0.45
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = amb.linear_to_srgb()
	amb_col = env.ambient_light_color
	env.ambient_light_energy = amb_base
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = float(s.exp) * exp_k
	env.adjustment_enabled = true
	env.adjustment_saturation = sat_base
	env.adjustment_contrast = 1.08
	fog_base = float(s.get("fog", 1.0 / 1500.0)) * 0.3
	env.fog_enabled = true
	fog_col = LRData.col(int(s.hor))
	env.fog_light_color = fog_col
	env.fog_density = fog_base
	env.fog_sky_affect = 0.0
	env.fog_aerial_perspective = 0.0
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	sun = DirectionalLight3D.new()
	var d := LR.v3(s.sun).normalized()
	sun.transform = Transform3D(Basis.looking_at(-d, Vector3.UP if absf(d.y) < 0.99 else Vector3.FORWARD), Vector3.ZERO)
	sun.light_color = LRData.col(int(s.sunC))
	sun.light_energy = sun_energy * (1.0 if LR.quality >= 2 else 2.0)
	_shadow_quality()
	sun.directional_shadow_split_1 = 0.18
	sun.shadow_blur = 1.0
	add_child(sun)
	# skylight bouncing back from the far side: shaded sides keep their colour and shape instead of going flat and dark
	fill = DirectionalLight3D.new()
	var fd := Vector3(-d.x, 0.0, -d.z).normalized() * 0.8 + Vector3(0, 0.6, 0)
	fill.transform = Transform3D(Basis.looking_at(-fd.normalized(), Vector3.UP), Vector3.ZERO)
	fill.light_color = LRData.col(int(s.hor)).lerp(Color(1, 1, 1), 0.35)
	fill.light_energy = fill_energy
	fill.light_specular = 0.25
	fill.shadow_enabled = false
	add_child(fill)

func _sky_params(m: ShaderMaterial) -> void:
	var s: Dictionary = sc.sky
	m.set_shader_parameter("sky_top", Mats.v(LRData.lin(s.top)))
	m.set_shader_parameter("sky_hor", Mats.v(LRData.lin(s.hor)))
	m.set_shader_parameter("sky_gnd", Mats.v(LRData.lin(s.gnd)))
	m.set_shader_parameter("sun_dir", LR.v3(s.sun).normalized())
	m.set_shader_parameter("sun_col", Mats.v(LRData.lin(s.sunC)) * 3.1)

func _smoke_mat() -> void:
	smoke_mat = ShaderMaterial.new()
	smoke_mat.shader = Mats.shader("smoke", Mats.SMOKE.replace("{NOISE}", Mats.NOISE))
	_sky_params(smoke_mat)

## tunnel darkness 0..1
var amb_col := Color.WHITE

func _shadow_quality() -> void:
	# the sun's shadows make this renderer draw everything a second time, so only High has them;
	# Low and Medium give the trains a soft shadow on the ballast instead
	sun.shadow_enabled = LR.quality >= 2
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.directional_shadow_max_distance = 160.0
	if LR.game and LR.game.train:
		for v in LR.game.train.vehs:
			v.blob.visible = not sun.shadow_enabled

## the graphics setting changed while driving: what can change without rebuilding
func apply_quality() -> void:
	_shadow_quality()
	for n in far_chunks:
		if is_instance_valid(n):
			n.visibility_range_end = Settings.pick(1000.0, 1300.0, 1600.0)
	for n in far_trees:
		if is_instance_valid(n):
			n.visibility_range_end = Settings.pick(600.0, 850.0, 1100.0)

func set_tunnel(k: float) -> void:
	# underground: no sun, dim grey ambient, no bright sky reflections
	# this renderer lights a shadow-casting sun more strongly than one without shadows; match the two looks
	sun.light_energy = sun_energy * (1.0 - k) * (1.0 if sun.shadow_enabled else 2.0)
	if fill:
		fill.light_energy = fill_energy * (1.0 - k)
	# lamp-lit tunnels: neutral warm light rather than the sky's blue, and a little brighter than outside shade
	env.ambient_light_energy = amb_base * (1.0 + 0.55 * k)
	env.ambient_light_color = amb_col.lerp(Color(0.86, 0.82, 0.76), k)
	env.background_energy_multiplier = 1.0 - 0.92 * k
	env.fog_density = fog_base * (1.0 + k * 2.0)
	env.fog_light_color = fog_col.lerp(Color(0.12, 0.12, 0.13), k)
	if smoke_mat:
		smoke_mat.set_shader_parameter("dark", 1.0 - 0.8 * k)

# ---------- grass: clumps on a grid that follows the camera ----------
func _grass() -> void:
	var g := SurfaceTool.new()
	g.begin(Mesh.PRIMITIVE_TRIANGLES)
	var rng := RandomNumberGenerator.new()
	rng.seed = 77
	for b in 6:
		var ox := (rng.randf() - 0.5) * 0.4
		var oz := (rng.randf() - 0.5) * 0.4
		var a := rng.randf() * TAU
		var h := 0.3 + rng.randf() * 0.32
		var w := 0.04 + rng.randf() * 0.03
		var bend := 0.06 + rng.randf() * 0.16
		var dx := cos(a)
		var dz := sin(a)
		var sx := -dz
		var sz := dx
		var v := 0.8 + rng.randf() * 0.4
		var c := Color(v * (0.95 + rng.randf() * 0.1), v, v * (0.85 + rng.randf() * 0.2))
		var pts := []
		for k in 4:
			var t := k / 3.0
			var y := t * h
			var off := bend * t * t
			var ww := w * (1 - t * 0.92)
			pts.append([Vector3(ox + dx * off - sx * ww, y, oz + dz * off - sz * ww), Vector3(ox + dx * off + sx * ww, y, oz + dz * off + sz * ww)])
		for k in 3:
			for tri in [[pts[k][0], pts[k + 1][0], pts[k][1]], [pts[k][1], pts[k + 1][0], pts[k + 1][1]]]:
				for p in tri:
					g.set_color(c)
					g.set_normal(Vector3(dx, 0.5, dz).normalized())
					g.add_vertex(p)
	var mesh := g.commit()
	grass_mat = ShaderMaterial.new()
	grass_mat.shader = Mats.shader("grass", Mats.GRASS.replace("{NOISE}", Mats.NOISE))
	var tp: Dictionary = sc.tp
	grass_mat.set_shader_parameter("grassA", Mats.v(LRData.lin(tp.grassA)))
	grass_mat.set_shader_parameter("grassB", Mats.v(LRData.lin(tp.grassB)))
	grass_mat.set_shader_parameter("dry", Mats.v(LRData.lin(tp.dry)))
	grass_mat.set_shader_parameter("hf", hf_tex)
	grass_mat.set_shader_parameter("hfi", Vector3(tr.GX0, tr.GZ0, tr.TST))
	grass_mat.set_shader_parameter("water_y", water_y)
	var R: float = Settings.pick(14.0, 18.0, 30.0)
	var sp: float = Settings.pick(0.75, 0.6, 0.45)
	var n := int(ceil(2 * R / sp))
	grass_mat.set_shader_parameter("R", R)
	grass_mat.set_shader_parameter("sp", sp)
	grass_mat.set_shader_parameter("n", n)
	mesh.surface_set_material(0, grass_mat)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = mesh
	mm.instance_count = n * n
	grass_mi = MultiMeshInstance3D.new()
	grass_mi.multimesh = mm
	grass_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	grass_mi.custom_aabb = AABB(Vector3(-1e5, -1e3, -1e5), Vector3(2e5, 2e3, 2e5))
	add_child(grass_mi)

# ---------- people on platforms: wait, board, step off ----------
func _people(p) -> void:
	if p == null:
		return
	for id in [p.a, p.b]:
		var n: MultiMeshInstance3D = LRData.node(pack, int(id))
		n.custom_aabb = AABB(Vector3(-1e5, -1e3, -1e5), Vector3(2e5, 2e3, 2e5))
		add_child(n)
		people_mm.append(n.multimesh)
	for e in p.list:
		var d := {"x": e[0], "y": e[1], "z": e[2], "hx": e[0], "hz": e[2], "ex": e[3], "ez": e[4], "yaw": e[5], "s": e[6], "s0": e[6], "state": "idle", "ph": randf() * 6, "wait": 0.0}
		people.append(d)
		if int(e[7]) >= 0:
			stations[int(e[7])].people.append(d)
	update_people(0)

func update_people(dt: float) -> void:
	if people.is_empty():
		return
	for k in people.size():
		var p: Dictionary = people[k]
		p.ph += dt
		match p.state:
			"board":
				if _walk(p, p.ex, p.ez, dt):
					p.s -= dt * 2.5
					if p.s <= 0:
						p.s = 0.0
						p.state = "gone"
			"alight":
				p.wait -= dt
				if p.wait > 0:
					p.s = 0.0
				else:
					p.s = minf(p.s0, p.s + dt * 3)
					if _walk(p, p.hx, p.hz, dt) and p.s >= p.s0:
						p.state = "idle"
			"back":
				p.s = minf(p.s0, p.s + dt * 2)
				if p.s >= p.s0:
					p.state = "idle"
		var bob := absf(sin(p.ph * 9)) * 0.06 if (p.state == "board" or p.state == "alight") and p.s > 0 else 0.0
		var sc := maxf(p.s, 0.0001)
		var t := Transform3D(Basis(Vector3.UP, p.yaw).scaled(Vector3(sc, sc, sc)), Vector3(p.x, p.y + bob, p.z))
		for mm in people_mm:
			mm.set_instance_transform(k, t)

func _walk(p: Dictionary, tx: float, tz: float, dt: float) -> bool:
	var dx: float = tx - p.x
	var dz: float = tz - p.z
	var d := sqrt(dx * dx + dz * dz)
	if d > 0.2:
		p.x += dx / d * minf(d, dt * 1.6)
		p.z += dz / d * minf(d, dt * 1.6)
		p.yaw = atan2(dx, dz)
		return false
	return true

func swap_passengers(st: Dictionary, has_pax: bool) -> Dictionary:
	var nb := 0
	var na := 0
	var off := func(p):
		p.state = "alight"
		p.x = p.ex
		p.z = p.ez
		p.wait = 0.3 + randf() * 1.2
	for p in st.people:
		if p.state == "gone" and randf() < 0.7:
			off.call(p)
			na += 1
	var waiting := []
	for p in st.people:
		if p.state == "idle" or p.state == "back":
			waiting.append(p)
	if na == 0 and has_pax:
		for p in waiting:
			if randf() < 0.4:
				off.call(p)
				na += 1
	for p in waiting:
		if p.state != "alight":
			p.state = "board"
			nb += 1
	return {"nb": nb, "na": na}

# ---------- tunnel mouths ----------
const PORTAL_CUT := 36.0
func _portals() -> void:
	var P := PackedVector4Array()
	var D := PackedVector4Array()
	var mb := Cabs.MB.new()
	var s := tr.ds
	var prev := tr.in_flag(0.0, Track.F_TUN)
	while s < tr.L:
		var cur := tr.in_flag(s, Track.F_TUN)
		if cur != prev and P.size() < 12:
			var sp := s - tr.ds * 0.5
			var out := 1 if prev else -1   # which way the open air is, along the track
			var a := tr.at(sp)
			var t := tr.at(sp + out * 2.0) - a
			t.y = 0
			t = t.normalized()
			P.append(Vector4(a.x, a.z, a.y, PORTAL_CUT))
			D.append(Vector4(t.x, t.z, 0, 0))
			_cutting_walls(mb, sp, out)
		prev = cur
		s += tr.ds
	var m: ShaderMaterial = Mats.terrain_mat
	if m:
		m.set_shader_parameter("portal_p", P)
		m.set_shader_parameter("portal_d", D)
		m.set_shader_parameter("n_portal", P.size())
	if P.size() > 0:
		var n := MeshInstance3D.new()
		n.mesh = mb.mesh()
		add_child(n)

## concrete retaining walls either side of the cutting in front of a portal, up to the ground
func _cutting_walls(mb, sp: float, out: int) -> void:
	var q := 0.0
	while q < PORTAL_CUT:
		var s0 := sp + out * q
		var s1 := sp + out * (q + 2.0)
		var a := tr.at(s0)
		var b := tr.at(s1)
		var z := b - a
		z.y = 0
		var L := z.length()
		z = z.normalized()
		var x := Vector3.UP.cross(z).normalized()
		var B := Basis(x, Vector3.UP, z)
		var m := (a + b) / 2
		# the floor of the cutting, under the ballast out to the walls
		mb.box(Vector3(m.x, m.y - 0.8, m.z), Vector3(11.4, 0.9, L + 0.05), 0x7e7c76, 0.95, 3, 0, 0, B)
		for side in [-1, 1]:
			var w: Vector3 = m + x * (side * 5.65)
			var gy := tr.height_at(w.x, w.z)
			var top := maxf(gy + 0.4, m.y + 0.6)
			if gy > m.y - 0.6:
				var bot := m.y - 1.2
				mb.box(Vector3(w.x, (top + bot) / 2, w.z), Vector3(0.55, top - bot, L + 0.05), 0xa39a8a, 0.9, 7, 0, 0, B)
				mb.box(Vector3(w.x, top + 0.12, w.z), Vector3(0.75, 0.24, L + 0.05), 0xb8b0a0, 0.85, 3, 0, 0, B)
		q += 2.0

# ---------- tree shadows ----------
# The shadow map only covers ~160 m around the camera, but a tree tile casts as a whole, so every tree in every tile
# touching that area was drawn again into the shadow map. Instead the tiles cast nothing, and one shadow-only copy per
# kind of tree holds just the trees near the camera, rebuilt whenever the camera has moved on a little.
const TS_CELL := 48.0
const TS_R := 190.0
var ts_src := {}      # mesh -> {"buf": PackedFloat32Array rows of 16, "cells": {Vector2i: PackedInt32Array}}
var ts_nodes := {}    # mesh -> MultiMeshInstance3D (shadows only)
var ts_at := Vector3(1e9, 0, 1e9)

func _tree_shadow_src(n: MultiMeshInstance3D) -> void:
	var mm: MultiMesh = n.multimesh
	var key: Mesh = mm.mesh
	if not ts_src.has(key):
		ts_src[key] = {"buf": PackedFloat32Array(), "cells": {}, "mat": n.material_override, "colors": mm.use_colors}
	var S: Dictionary = ts_src[key]
	var b: PackedFloat32Array = mm.buffer
	var stride := 16 if mm.use_colors else 12
	var base: int = S.buf.size() / 16
	for i in mm.instance_count:
		var row := b.slice(i * stride, i * stride + stride)
		if stride == 12:
			row.append_array(PackedFloat32Array([1, 1, 1, 1]))
		S.buf.append_array(row)
		var c := Vector2i(int(floor(row[3] / TS_CELL)), int(floor(row[11] / TS_CELL)))
		if not S.cells.has(c):
			S.cells[c] = PackedInt32Array()
		S.cells[c].append(base + i)

func _tree_shadow_build() -> void:
	for key in ts_src:
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = true
		mm.mesh = key
		var n := MultiMeshInstance3D.new()
		n.multimesh = mm
		n.material_override = ts_src[key].mat
		n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
		add_child(n)
		ts_nodes[key] = n

func _tree_shadows(cam: Vector3) -> void:
	if ts_src.is_empty() or Vector2(cam.x - ts_at.x, cam.z - ts_at.z).length() < 35.0:
		return
	ts_at = cam
	var c0 := Vector2i(int(floor((cam.x - TS_R) / TS_CELL)), int(floor((cam.z - TS_R) / TS_CELL)))
	var c1 := Vector2i(int(floor((cam.x + TS_R) / TS_CELL)), int(floor((cam.z + TS_R) / TS_CELL)))
	for key in ts_src:
		var S: Dictionary = ts_src[key]
		var out := PackedFloat32Array()
		for cx in range(c0.x, c1.x + 1):
			for cz in range(c0.y, c1.y + 1):
				var c := Vector2i(cx, cz)
				if S.cells.has(c):
					for i in S.cells[c]:
						out.append_array(S.buf.slice(i * 16, i * 16 + 16))
		var mm: MultiMesh = ts_nodes[key].multimesh
		mm.instance_count = 0
		mm.instance_count = out.size() / 16
		if out.size() > 0:
			mm.buffer = out

func tick(dt: float, cam: Vector3, time: float) -> void:
	update_people(dt)
	_tree_shadows(cam)
	for a in anims:
		a.upd(dt)
	for b in boats:
		var y: float = sin(time * 1.1 + b.ph) * 0.25
		b.n.transform = Transform3D(Basis(Vector3.UP, b.yaw) * LR.eul(sin(time * 0.9 + b.ph) * 0.05, 0, sin(time * 0.7 + b.ph) * 0.06), Vector3(b.x, water_y + y, b.z))
	if grass_mat:
		grass_mat.set_shader_parameter("cam", cam)
