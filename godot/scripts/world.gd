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
var movers := PackedInt32Array()   # those who wait at a stop: the people in the streets never move
var people_mm: Array = []    # two MultiMeshes (body, head)
var boats: Array = []
var grass_mi: MultiMeshInstance3D
var grass_mat: ShaderMaterial
var smoke_mat: ShaderMaterial
var water_y := -100.0
var hf_tex: ImageTexture
var fogb := 0.0
var glows: Glows   # the glow round the lamps at night

func build(job_id: String) -> void:
	Mats.water_mats.clear()
	pack = LRData.load_pack(job_id)
	var m: Dictionary = pack.meta
	sc = m.sc.duplicate(true)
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
		if c.get("far", false):   # landmarks on the skyline (Mount Fuji, the Cascade volcano): always drawn
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		elif c.get("terrain", false):
			mi.set_meta("terrain", true)
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		else:
			mi.visibility_range_end = chunk_range()
			far_chunks.append(mi)
		add_child(mi)
	for id in m.trees:
		var n := LRData.node(pack, int(id))
		if n:
			n.visibility_range_end = tree_range()
			far_trees.append(n)
			# tree shadows come from a small set of copies near the camera (see _tree_shadows), not from these big tiles
			if n is MultiMeshInstance3D and n.cast_shadow != GeometryInstance3D.SHADOW_CASTING_SETTING_OFF:
				_tree_shadow_src(n)
			n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			if n is MultiMeshInstance3D:
				_tree_lod_src(n)
			add_child(n)
	_tree_shadow_build()
	_tree_lod_build()
	glows = Glows.new()
	add_child(glows)
	glows.setup(job_id)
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
	if sc.get("grass", false) and LR.quality > 0 and Weather.kind != "snow":
		_grass()
	_smoke_mat()
	weather = Weather.new()
	add_child(weather)
	weather.setup(self)
	daycycle = DayCycle.new()
	add_child(daycycle)
	daycycle.setup(self)
	# the fine day's light, kept so the weather (and the time of day) can be laid over it as they change
	var s: Dictionary = sc.sky
	base0 = {"top": LRData.lin(s.top), "hor": LRData.lin(s.hor), "gnd": LRData.lin(s.gnd), "sunC": LRData.lin(s.sunC),
		"sun_e": sun_energy, "fill_e": fill_energy, "amb": amb_base, "sat": sat_base, "exp": env.tonemap_exposure,
		"fog": fog_raw, "cloud": float(s.get("cloud", 0.5)), "fogc": fog_col}
	if DayCycle.active():   # setup() has already dimmed the light for the hour the run starts at: a run that starts at dusk must not take that for the fine day's
		base0.sun_e = daycycle.base.sun_e
		base0.fill_e = daycycle.base.fill_e
		base0.amb = daycycle.base.amb
		base0.fogc = daycycle.base.fog
	sky_update()

var base0 := {}
var vis_now := 1.0
var sky_t := 0.0

## the weather moved on: the sky, the light and the haze follow (a few times a second), and how far is drawn
func weather_changed() -> void:
	sky_t -= get_process_delta_time()
	if sky_t > 0.0:
		return
	sky_t = 0.2
	sky_update()

func sky_update() -> void:
	if base0.is_empty():
		return
	var c := Weather.tint(base0)
	env.adjustment_saturation = c.sat
	env.tonemap_exposure = c.exp
	psm.set_shader_parameter("cloud", c.cloud)
	fog_raw = c.fog
	fog_base = c.fog * lerpf(_fog_k(), 1.0, smoothstep(0.0, 0.6, float(Weather.cur.fog))) # (Low's extra haze is for a fine day's far edge)
	env.fog_sky_affect = c.fog_sky
	if daycycle and DayCycle.active():
		daycycle.base = {"top": c.top, "hor": c.hor, "gnd": c.gnd, "sunC": c.sunC, "sun_e": c.sun_e, "fill_e": c.fill_e, "amb": c.amb, "fog": base0.fogc}
		daycycle.apply(self, LR.game.s if LR.game else daycycle.p0)
	else:
		sun_energy = c.sun_e
		amb_base = c.amb
		sun.light_color = c.sunC.linear_to_srgb()
		amb_col = (c.top * 0.55 + c.hor * 0.45).linear_to_srgb()
		fog_col = c.hor.linear_to_srgb() if c.dull > 0.05 else base0.fogc
		psm.set_shader_parameter("top", Mats.v(c.top))
		psm.set_shader_parameter("hor", Mats.v(c.hor))
		psm.set_shader_parameter("sun_col", Mats.v(c.sunC) * 3.1 * lerpf(1.0, 0.5, c.dull))
		var sd: Vector3 = LR.v3(sc.sky.sun).normalized()
		var others: Array = Mats.water_mats.duplicate()
		if smoke_mat:
			others.append(smoke_mat)
		for m in others:
			if is_instance_valid(m):
				m.set_shader_parameter("sky_top", Mats.v(c.top))
				m.set_shader_parameter("sky_hor", Mats.v(c.hor))
				m.set_shader_parameter("sun_col", Mats.v(c.sunC) * 3.1 * lerpf(1.0, 0.4, c.dull))
		Mats.set_env(Mats.v(c.top), Mats.v(c.hor), sd, Mats.v(c.sunC) * 3.1 * lerpf(1.0, 0.4, c.dull))
		set_tunnel(tunnel_k)
	# draw ranges follow how far you can see, in steps (each change touches every tile)
	var v := Weather.vis_k()
	if absf(v - vis_now) > 0.06 or (v == 1.0 and vis_now != 1.0):
		vis_now = v
		apply_ranges()

func apply_ranges() -> void:
	for n in far_chunks:
		if is_instance_valid(n):
			n.visibility_range_end = chunk_range()
	for n in far_trees:
		if is_instance_valid(n):
			n.visibility_range_end = tree_range()
	if LR.game and LR.game.cam:
		LR.game.cam.far = Settings.pick(3500.0, 4200.0, 5000.0) * maxf(Weather.vis_k(), 0.6)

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
	psm = ShaderMaterial.new()   # sky with clouds, ported from the web version
	psm.shader = Mats.shader("sky", Mats.SKY)
	psm.set_shader_parameter("top", Mats.v(LRData.lin(s.top)))
	psm.set_shader_parameter("hor", Mats.v(LRData.lin(s.hor)))
	psm.set_shader_parameter("gnd", Mats.v(LRData.lin(s.gnd)))
	psm.set_shader_parameter("sun_dir", LR.v3(s.sun).normalized())
	psm.set_shader_parameter("sun_col", Mats.v(LRData.lin(s.sunC)) * 3.1)
	psm.set_shader_parameter("cloud", float(s.get("cloud", 0.5)))
	Mats.set_env(Mats.v(LRData.lin(s.top)), Mats.v(LRData.lin(s.hor)), LR.v3(s.sun), Mats.v(LRData.lin(s.sunC)) * 3.1)
	RenderingServer.global_shader_parameter_set("env_k", 1.0)
	sky.radiance_size = Sky.RADIANCE_SIZE_64
	psm.set_shader_parameter("oct", Settings.pick(3, 4, 6))   # fewer layers of cloud noise per pixel on Low/Medium
	sky.sky_material = psm
	env.sky = sky
	# flat sky-coloured ambient like the web version (sky ambient picked up the sun disc and washed everything out)
	var amb := LRData.lin(s.top) * 0.55 + LRData.lin(s.hor) * 0.45
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = amb.linear_to_srgb()
	amb_col = env.ambient_light_color
	if sc.has("amb"):   # a city's streets lie in the shade of its buildings: more light from the sky
		amb_base *= float(sc.amb)
	env.ambient_light_energy = amb_base
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = float(s.exp) * exp_k
	env.adjustment_enabled = true
	env.adjustment_saturation = sat_base
	env.adjustment_contrast = 1.08
	fog_raw = float(s.get("fog", 1.0 / 1500.0)) * 0.3
	fog_base = fog_raw * _fog_k()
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
	sun.shadow_blur = 2.2
	sun.shadow_normal_bias = 2.6   # round bodies (the 500 series) caught by a low sun: no saw-tooth self-shadow along the terminator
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
	smoke_mat.shader = Mats.shader("smoke", Mats.SMOKE.replace("{NOISE}", Mats.NOISE).replace("{BEAM}", Mats.BEAM))
	_sky_params(smoke_mat)

var fog_raw := 0.0
const Weather := preload("res://scripts/weather.gd")
const DayCycle := preload("res://scripts/daycycle.gd")
var daycycle: Node
var was_dark := false
var sun_dir_now := Vector3.UP
var day_t := 0.0
var weather: Node
var tunnel_k := 0.0
var psm: ShaderMaterial
## Low draws less of the far distance, so its haze thickens to hide where the scenery ends
func _fog_k() -> float:
	return Settings.pick(1.7, 1.25, 1.0)

## tunnel darkness 0..1
var amb_col := Color.WHITE

func _shadow_quality() -> void:
	# the sun's shadows make this renderer draw everything a second time, so only High has them;
	# Low and Medium give the trains a soft shadow on the ballast instead
	sun.shadow_enabled = LR.quality >= 2
	# High (flagship): two cascades reaching a little further than before, on a 4096 map. Four cascades looked
	# only slightly better but drew the shadow-casting scenery twice as often (measured: +40% triangles).
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.directional_shadow_max_distance = 200.0
	sun.directional_shadow_split_1 = 0.22
	if LR.game and LR.game.train:
		for v in LR.game.train.vehs:
			v.blob.visible = not sun.shadow_enabled

## the graphics setting changed while driving: what can change without rebuilding
func apply_quality() -> void:
	_shadow_quality()
	for n in far_chunks:
		if is_instance_valid(n):
			n.visibility_range_end = chunk_range()
	for n in far_trees:
		if is_instance_valid(n):
			n.visibility_range_end = tree_range()
	fog_base = fog_raw * _fog_k()
	env.fog_density = fog_base
	sky_update()
	if psm:
		psm.set_shader_parameter("oct", Settings.pick(3, 4, 6))

# rain and snow halve how far you can see, and the drops and flakes are paid for by drawing less far away
static func chunk_range() -> float:
	return Settings.pick(850.0, 1300.0, 2200.0) * Weather.vis_k()

static func tree_range() -> float:
	return Settings.pick(480.0, 800.0, 1500.0) * Weather.vis_k()

func set_tunnel(k: float) -> void:
	tunnel_k = k
	if weather:
		weather.set_tunnel(k)
	# underground: no sun, dim grey ambient, no bright sky reflections
	# this renderer lights a shadow-casting sun more strongly than one without shadows; match the two looks
	sun.light_energy = sun_energy * (1.0 - k) * (1.0 if sun.shadow_enabled else 2.0)
	if fill:
		fill.light_energy = fill_energy * (1.0 - k)
	# lamp-lit tunnels: neutral warm light rather than the sky's blue, and a little brighter than outside shade
	env.ambient_light_energy = amb_base * (1.0 + 0.55 * k)
	env.ambient_light_color = amb_col.lerp(Color(0.86, 0.82, 0.76), k)
	env.background_energy_multiplier = 1.0 - 0.92 * k
	RenderingServer.global_shader_parameter_set("env_k", 1.0 - 0.85 * k)
	env.fog_density = fog_base * (1.0 + k * 2.0)
	env.fog_light_color = fog_col.lerp(Color(0.12, 0.12, 0.13), k)
	if psm:
		psm.set_shader_parameter("haze", env.fog_sky_affect)
		psm.set_shader_parameter("haze_col", Mats.v(env.fog_light_color.srgb_to_linear()) * 1.4)   # (the sky comes out darker than fogged ground in the same colour)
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
	grass_mat.shader = Mats.shader("grass", Mats.GRASS.replace("{NOISE}", Mats.NOISE).replace("{BEAM}", Mats.BEAM))
	var tp: Dictionary = sc.tp
	grass_mat.set_shader_parameter("grassA", Mats.v(LRData.lin(tp.grassA)))
	grass_mat.set_shader_parameter("grassB", Mats.v(LRData.lin(tp.grassB)))
	grass_mat.set_shader_parameter("dry", Mats.v(LRData.lin(tp.dry)))
	grass_mat.set_shader_parameter("hf", hf_tex)
	grass_mat.set_shader_parameter("hfi", Vector3(tr.GX0, tr.GZ0, tr.TST))
	grass_mat.set_shader_parameter("water_y", water_y)
	var R: float = Settings.pick(14.0, 18.0, 38.0)
	var sp: float = Settings.pick(0.75, 0.6, 0.42)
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
			movers.append(people.size() - 1)
			stations[int(e[7])].people.append(d)
	update_people(0)

func update_people(dt: float) -> void:
	if people.is_empty():
		return
	for k in (movers if dt > 0.0 else PackedInt32Array(range(people.size()))):   # (the first time, everyone is put in place)
		var p: Dictionary = people[k]
		# someone standing still on the platform doesn't move: skip them (after the first placement), so a busier
		# platform costs nothing per frame
		if dt > 0.0 and (p.state == "idle" or (p.state == "gone" and p.s <= 0.0)) and p.get("placed", false):
			continue
		p.placed = true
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
		if cur != prev and P.size() < 16:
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
		if tr.in_flag(s0, Track.F_BRIDGE):   # the line comes straight off a bridge: no cutting there
			break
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

## put these trees (rows of 16 numbers) in a set that is refilled as the camera moves. Its graphics buffer only ever grows
## and is written over in place: throwing it away and making another every 30 m is what phones' graphics drivers like least.
func _refill(n: MultiMeshInstance3D, rows: PackedFloat32Array) -> void:
	var mm := n.multimesh
	var k := rows.size() / 16
	n.visible = k > 0
	if k == 0:
		return
	if k > mm.instance_count:
		mm.visible_instance_count = -1
		mm.instance_count = (k * 5 / 4 / 32 + 1) * 32
	var spare := PackedFloat32Array()
	spare.resize(mm.instance_count * 16 - rows.size())
	spare.fill(0.0)
	mm.visible_instance_count = k
	mm.buffer = rows + spare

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
	if not sun.shadow_enabled:
		return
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
		_refill(ts_nodes[key], out)

# ---------- tree detail by distance ----------
# Most of a route's trees are far away, yet each was drawn with its full leaf cards, every card cut out pixel by pixel.
# Now the big tiles hold a simple solid tree (a few dozen triangles, nothing cut out) and draw it only beyond LOD_R;
# the detailed trees come from one small set per kind holding just the trees around the camera, drawn only within LOD_R.
const LOD_CELL := 48.0
var lod_src := {}     # detailed mesh -> {"cells": {Vector2i: PackedFloat32Array of 16-float rows}, "mat": Material}
var lod_nodes := {}   # detailed mesh -> MultiMeshInstance3D
var lod_far := {}     # detailed mesh -> simple mesh
var lod_at := Vector3(1e9, 0, 1e9)
const FILLER_ROUTES := ["logging", "rathole", "overland", "mountain", "mining", "shinkansen", "highlands"]
const FRONT_ROW := 22.0   # trees nearer the line than this are the detailed front row
var filler_mesh := {}
var lod_r := 0.0

func _lod_radius() -> float:
	return Settings.pick(120.0, 200.0, 420.0)

func _tree_lod_src(n: MultiMeshInstance3D) -> void:
	var mm: MultiMesh = n.multimesh
	var key: Mesh = mm.mesh
	if key.get_surface_count() < 1:
		return
	var leafy: bool = key.surface_get_array_index_len(0) >= 240 and _has_tex(key)
	# forest routes always; every other route too on Low, where leaf cards are the tablet's biggest cost
	var split: bool = pack.name in FILLER_ROUTES or LR.quality == 0
	if not split and not leafy:
		return   # trunks and other small meshes are cheap enough as they are
	if leafy and not lod_far.has(key):
		var far := _simple_tree(key, 4, 5)
		if far:
			lod_far[key] = far
			lod_src[key] = {"cells": {}}
		else:
			leafy = false
	var b: PackedFloat32Array = mm.buffer
	var stride := 16 if mm.use_colors else 12
	# forest routes: only the first row of trees beside the line is ever drawn in full; every tree behind it is a
	# very simple filler at any distance, so the forest can be thick without the cost of leaf cards
	var tr: Track = LR.track
	var keep := PackedFloat32Array()
	var fill := PackedFloat32Array()
	for i in mm.instance_count:
		var row := b.slice(i * stride, i * stride + stride)
		if stride == 12:
			row.append_array(PackedFloat32Array([1, 1, 1, 1]))
		if split and tr.dist_at(row[3], row[11]) > FRONT_ROW:
			fill.append_array(row)
			continue
		keep.append_array(row)
		if leafy:
			var S: Dictionary = lod_src[key]
			var c := Vector2i(int(floor(row[3] / LOD_CELL)), int(floor(row[11] / LOD_CELL)))
			if not S.cells.has(c):
				S.cells[c] = PackedFloat32Array()
			S.cells[c].append_array(row)
	if leafy:
		mm.mesh = lod_far[key]
	if not split:
		return
	mm.instance_count = 0
	mm.use_colors = true
	mm.instance_count = keep.size() / 16
	if keep.size() > 0:
		mm.buffer = keep
	if fill.is_empty():
		return
	if not filler_mesh.has(key):
		filler_mesh[key] = _simple_tree(key, 3, 5, 1.15) if _has_tex(key) else _simple_trunk(key)
	var fmesh: ArrayMesh = filler_mesh[key]
	if fmesh == null:
		return
	var fm := MultiMesh.new()
	fm.transform_format = MultiMesh.TRANSFORM_3D
	fm.use_colors = true
	fm.mesh = fmesh
	fm.instance_count = fill.size() / 16
	fm.buffer = fill
	var fnode := MultiMeshInstance3D.new()
	fnode.multimesh = fm
	fnode.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	fnode.visibility_range_end = n.visibility_range_end
	far_trees.append(fnode)
	add_child(fnode)

func _has_tex(m: Mesh) -> bool:
	var mat = m.surface_get_material(0)
	return mat is ShaderMaterial and mat.get_shader_parameter("use_tex") == true

## a filler trunk: a plain four-sided post in the trunk's colour (8 triangles)
func _simple_trunk(m: Mesh) -> ArrayMesh:
	var a := m.surface_get_arrays(0)
	var P: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	if P.size() < 4:
		return null
	var C = a[Mesh.ARRAY_COLOR]
	var y0 := INF
	var y1 := -INF
	for p in P:
		y0 = minf(y0, p.y); y1 = maxf(y1, p.y)
	var H := y1 - y0
	var ds := []
	var col := Color(0, 0, 0)
	var nc := 0
	for i in P.size():
		if P[i].y < y0 + H * 0.3:
			ds.append(Vector2(P[i].x, P[i].z).length())
		if C is PackedColorArray and i < C.size():
			col += C[i]; nc += 1
	ds.sort()
	var r: float = ds[ds.size() / 2] if ds.size() > 0 else 0.2
	col = col / maxf(nc, 1)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var top := y0 + H * 0.8
	for j in 4:
		var a0 := TAU * j / 4.0 + PI / 4
		var a1 := TAU * (j + 1) / 4.0 + PI / 4
		var p0 := Vector3(cos(a0) * r, y0, sin(a0) * r)
		var p1 := Vector3(cos(a1) * r, y0, sin(a1) * r)
		var q0 := Vector3(cos(a0) * r * 0.6, top, sin(a0) * r * 0.6)
		var q1 := Vector3(cos(a1) * r * 0.6, top, sin(a1) * r * 0.6)
		var nn := Vector3(cos((a0 + a1) / 2), 0, sin((a0 + a1) / 2))
		for v in [p0, p1, q0, p1, q1, q0]:
			st.set_normal(nn)
			st.set_color(Color(col.r, col.g, col.b, 0))
			st.set_uv2(Vector2(1.0, 0.0))
			st.add_vertex(v)
	var out := st.commit()
	var mat := ShaderMaterial.new()
	mat.shader = Mats.lit_shader("cull_back", false)
	mat.set_shader_parameter("instanced", true)
	mat.set_shader_parameter("proc_far", 0.0)
	out.surface_set_material(0, mat)
	out.custom_aabb = m.get_aabb()
	return out

func _tree_lod_build() -> void:
	lod_r = _lod_radius()
	for key in lod_src:
		var mat: ShaderMaterial = (key as Mesh).surface_get_material(0).duplicate()
		mat.set_shader_parameter("lod_cut", lod_r)
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = true
		mm.mesh = key
		var n := MultiMeshInstance3D.new()
		n.multimesh = mm
		n.material_override = mat
		n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(n)
		lod_nodes[key] = n
		(lod_far[key] as Mesh).surface_get_material(0).set_shader_parameter("lod_cut", -lod_r)

func _tree_lod(cam: Vector3) -> void:
	if lod_src.is_empty():
		return
	var r := _lod_radius()
	if r != lod_r:   # graphics setting changed
		lod_r = r
		for key in lod_src:
			(lod_nodes[key].material_override as ShaderMaterial).set_shader_parameter("lod_cut", r)
			(lod_far[key] as Mesh).surface_get_material(0).set_shader_parameter("lod_cut", -r)
		lod_at = Vector3(1e9, 0, 1e9)
	if Vector2(cam.x - lod_at.x, cam.z - lod_at.z).length() < 30.0:
		return
	lod_at = cam
	var R := r + 40.0   # the camera can move 30 m before the next rebuild; the shader trims to exactly r
	var c0 := Vector2i(int(floor((cam.x - R) / LOD_CELL)), int(floor((cam.z - R) / LOD_CELL)))
	var c1 := Vector2i(int(floor((cam.x + R) / LOD_CELL)), int(floor((cam.z + R) / LOD_CELL)))
	for key in lod_src:
		var cells: Dictionary = lod_src[key].cells
		var out := PackedFloat32Array()
		for cx in range(c0.x, c1.x + 1):
			for cz in range(c0.y, c1.y + 1):
				var cc := Vector2i(cx, cz)
				if cells.has(cc):
					var ctr := Vector2((cx + 0.5) * LOD_CELL - cam.x, (cz + 0.5) * LOD_CELL - cam.z)
					if ctr.length() < R + LOD_CELL * 0.71:
						out.append_array(cells[cc])
		_refill(lod_nodes[key], out)

## A stand-in for a tree seen from afar: a solid six-sided shape that follows the outline of the real tree at five
## heights, coloured from its vertex colours and the average colour of its leaf texture.
func _simple_tree(m: Mesh, RINGS := 4, SIDES := 5, bright := 0.72) -> ArrayMesh:
	var a := m.surface_get_arrays(0)
	var P: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	if P.size() < 8:
		return null
	var C = a[Mesh.ARRAY_COLOR]
	var U2 = a[Mesh.ARRAY_TEX_UV2]
	var UV = a[Mesh.ARRAY_TEX_UV]
	var IDX = a[Mesh.ARRAY_INDEX]
	var src: ShaderMaterial = m.surface_get_material(0)
	var im: Image = null
	var t = src.get_shader_parameter("tex") if src.get_shader_parameter("use_tex") else null
	if t is Texture2D and UV is PackedVector2Array and UV.size() == P.size():
		im = (t as Texture2D).get_image()
		if im and im.is_compressed():
			im.decompress()
	if im == null:
		return null   # only leaf-card foliage is worth swapping; plain solid meshes are cheap already
	var flip: bool = src.get_shader_parameter("flipv") == true
	var has_c: bool = C is PackedColorArray and C.size() == P.size()
	var y0 := INF
	var y1 := -INF
	var cx := 0.0
	var cz := 0.0
	for p in P:
		y0 = minf(y0, p.y); y1 = maxf(y1, p.y); cx += p.x; cz += p.z
	cx /= P.size(); cz /= P.size()
	var H := maxf(y1 - y0, 0.01)
	# colour samples: points inside each triangle, coloured as the shader would (vertex colour squared x texel), cut-out texels skipped
	var samp_y := PackedFloat32Array()
	var samp_c := []
	if IDX is PackedInt32Array and IDX.size() >= 3:
		var bary := [Vector3(1, 1, 1) / 3.0, Vector3(0.6, 0.2, 0.2), Vector3(0.2, 0.6, 0.2), Vector3(0.2, 0.2, 0.6)]
		for ti in range(0, IDX.size() - 2, 3):
			var i0: int = IDX[ti]
			var i1: int = IDX[ti + 1]
			var i2: int = IDX[ti + 2]
			for w in bary:
				var cc := Color(1, 1, 1)
				if has_c:
					var vc: Color = C[i0] * w.x + C[i1] * w.y + C[i2] * w.z
					cc = Color(vc.r * vc.r, vc.g * vc.g, vc.b * vc.b)
				if im:
					var uv: Vector2 = UV[i0] * w.x + UV[i1] * w.y + UV[i2] * w.z
					if flip:
						uv.y = 1.0 - uv.y
					var px := im.get_pixel(clampi(int(uv.x * im.get_width()), 0, im.get_width() - 1), clampi(int(uv.y * im.get_height()), 0, im.get_height() - 1))
					if px.a < 0.42:
						continue
					cc = Color(cc.r * pow(px.r, 2.2), cc.g * pow(px.g, 2.2), cc.b * pow(px.b, 2.2))
				samp_y.append((P[i0] * w.x + P[i1] * w.y + P[i2] * w.z).y)
				samp_c.append(cc)
	var rad := []
	var col := []
	for k in RINGS:
		var yk := y0 + H * (0.08 + 0.84 * k / (RINGS - 1.0))
		var ds := []
		for i in P.size():
			if absf(P[i].y - yk) < H * 0.16:
				ds.append(Vector2(P[i].x - cx, P[i].z - cz).length())
		ds.sort()
		rad.append(ds[int(ds.size() * 0.6)] * 0.8 if ds.size() > 0 else 0.0)
		var cs := Color(0, 0, 0)
		var n := 0
		for j in samp_y.size():
			if absf(samp_y[j] - yk) < H * 0.2:
				cs += samp_c[j]; n += 1
		col.append(Color(cs.r / n, cs.g / n, cs.b / n) if n > 0 else Color(-1, 0, 0))
	# low, wide plants (spinifex, bushes) become a dome, wide at the ground and rounding over the top, instead of the
	# umbrella their spiky leaf cards would give
	var rmax := 0.0
	for r0 in rad:
		rmax = maxf(rmax, r0)
	var dome := H < 1.3 * rmax or H < 2.5
	if dome:
		var all_d := []
		for pp in P:
			all_d.append(Vector2(pp.x - cx, pp.z - cz).length())
		all_d.sort()
		rmax = maxf(all_d[int(all_d.size() * 0.75)] * 0.8, H * 0.45)
		for k in RINGS:
			var tk := float(k) / (RINGS - 1)
			rad[k] = rmax * 0.85 * sqrt(maxf(0.0, 1.0 - tk * tk * 0.92))
	# rings with no samples borrow from the nearest ring that has some
	for k in RINGS:
		if col[k].r < 0.0:
			for dk in range(1, RINGS):
				for kk in [k - dk, k + dk]:
					if kk >= 0 and kk < RINGS and col[kk].r >= 0.0 and col[k].r < 0.0:
						col[k] = col[kk]
		if col[k].r < 0.0:
			col[k] = Color(0.1, 0.15, 0.06)
	if dome:
		# a solid dome reads much brighter than a tuft of thin blades: tone it down to a dull straw-green
		for k in RINGS:
			var c: Color = col[k]
			var gy := (c.r + c.g + c.b) / 3.0
			col[k] = Color(lerpf(gy, c.r, 0.6), lerpf(gy, c.g, 0.6), lerpf(gy, c.b, 0.6)) * 0.55
	var uv2 := Vector2(1.0, 0.0)   # plain material, fully rough: a far tree shouldn't mirror the sky
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var ring_pts := []
	for k in RINGS:
		var yk := y0 + H * (0.08 + 0.84 * k / (RINGS - 1.0))
		var pts := []
		for j in SIDES:
			var an := TAU * (j + 0.5 * (k % 2)) / SIDES
			pts.append(Vector3(cx + cos(an) * rad[k], yk, cz + sin(an) * rad[k]))
		ring_pts.append(pts)
	var shade := func(l: Color) -> Color:
		# colours are linear here; a solid shape has none of the shade between the leaf cards, so darken it a little
		l = l * bright
		return Color(sqrt(l.r), sqrt(l.g), sqrt(l.b), 0.0)
	var add := func(p: Vector3, c: Color) -> void:
		var nr := Vector3(p.x - cx, 0, p.z - cz)
		var nn := (nr.normalized() * 0.9 + Vector3.UP * 0.3).normalized() if nr.length() > 1e-4 else Vector3.UP
		st.set_normal(nn)
		st.set_color(shade.call(c))
		st.set_uv2(uv2)
		st.add_vertex(p)
	for k in RINGS - 1:
		for j in SIDES:
			var a0: Vector3 = ring_pts[k][j]
			var a1: Vector3 = ring_pts[k][(j + 1) % SIDES]
			var b0: Vector3 = ring_pts[k + 1][j]
			var b1: Vector3 = ring_pts[k + 1][(j + 1) % SIDES]
			add.call(a0, col[k]); add.call(a1, col[k]); add.call(b0, col[k + 1])
			add.call(a1, col[k]); add.call(b1, col[k + 1]); add.call(b0, col[k + 1])
	var top := Vector3(cx, y1, cz)
	var bot := Vector3(cx, y0 + H * 0.04, cz)
	for j in SIDES:
		add.call(ring_pts[RINGS - 1][j], col[RINGS - 1]); add.call(ring_pts[RINGS - 1][(j + 1) % SIDES], col[RINGS - 1]); add.call(top, col[RINGS - 1])
		add.call(ring_pts[0][(j + 1) % SIDES], col[0]); add.call(ring_pts[0][j], col[0]); add.call(bot, col[0])
	var out := st.commit()
	var mat := ShaderMaterial.new()
	mat.shader = Mats.lit_shader("cull_back", false)
	mat.set_shader_parameter("wind", 0.0)   # sway can't be seen this far off; skipping it saves work on every vertex
	mat.set_shader_parameter("instanced", true)
	mat.set_shader_parameter("proc_far", 0.0)
	out.surface_set_material(0, mat)
	out.custom_aabb = m.get_aabb()
	return out

func tick(dt: float, cam: Vector3, time: float) -> void:
	update_people(dt)
	_tree_shadows(cam)
	_tree_lod(cam)
	if weather:
		weather.tick(dt, self, LR.game != null and LR.game.cam_mode == 1)
	if daycycle and DayCycle.active() and LR.game:
		DayCycle.tick(dt)
		if DayCycle.lamps_follow() and DayCycle.dark() != was_dark:   # lamps on at dusk, off in the morning
			was_dark = DayCycle.dark()
			Headlights.on = was_dark
		day_t -= dt
		if day_t <= 0.0:
			day_t = 0.1
			daycycle.apply(self, LR.game.s)
	for a in anims:
		a.upd(dt)
	for b in boats:
		var y: float = sin(time * 1.1 + b.ph) * 0.25
		b.n.transform = Transform3D(Basis(Vector3.UP, b.yaw) * LR.eul(sin(time * 0.9 + b.ph) * 0.05, 0, sin(time * 0.7 + b.ph) * 0.06), Vector3(b.x, water_y + y, b.z))
	if grass_mat:
		grass_mat.set_shader_parameter("cam", cam)
