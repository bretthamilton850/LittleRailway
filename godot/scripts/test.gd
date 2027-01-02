extends Node
## Scripted test runs for headless checks:  godot --path . -- test=res://steps.json  (or an absolute path)
## Steps: ["start", job] ["wait", s] ["sim", s] ["do", expr] ["print", expr] ["shot", name] ["quit"]

var main
var g: GameCtl:
	get: return LR.game
var j: Jobs:
	get: return LR.jobs
var w: World:
	get: return LR.world
var hud: Hud:
	get: return LR.hud
var tr: Track:
	get: return LR.track

func setp(o: Object, p: String, v) -> bool:
	o.set(p, v)
	return true

func teleport(s: float) -> bool:
	g.s = s
	g.v = 0
	g.place()
	g.snap = true
	return true

func sim(sec: float) -> bool:
	for k in int(sec * 20):
		g.sim_step(0.05)
	return true

func run(m, path: String) -> void:
	main = m
	var steps = JSON.parse_string(FileAccess.get_file_as_string(path))
	DirAccess.make_dir_recursive_absolute("/tmp/gshots")
	for st in steps:
		match st[0]:
			"start":
				await main.start(st[1], st[2] if st.size() > 2 else "")
			"wait":
				await get_tree().create_timer(st[1]).timeout
			"sim":
				sim(st[1])
			"scan":
				print("SCAN ", JSON.stringify(await clearance_scan()))
			"do", "print":
				var e := Expression.new()
				if e.parse(st[1]) != OK:
					print("PARSE ERR ", st[1], " ", e.get_error_text())
					continue
				var r = e.execute([], self)
				if e.has_execute_failed():
					print("EXEC ERR ", st[1], " ", e.get_error_text())
				elif st[0] == "print":
					print(st[1], " => ", r)
			"shot":
				await RenderingServer.frame_post_draw
				await RenderingServer.frame_post_draw
				get_viewport().get_texture().get_image().save_png("/tmp/gshots/%s.png" % st[1])
				print("shot ", st[1], "  fps ", Engine.get_frames_per_second())
			"monkey":
				print("MONKEY ", await monkey(st[1], st[2] if st.size() > 2 else 1))
			"quit":
				get_tree().quit()

func dbg_terrain():
	var m = LR.world.get_child(60).mesh.surface_get_material(0)
	return [m.shader.code.length(), Mats.TERRAIN.length(), m == Mats.terrain_mat, Mats.cache.keys(), m.get_shader_parameter("grassA")]

func hide_water() -> bool:
	for c in LR.world.get_children():
		if c is MeshInstance3D and Mats.water_mats.has(c.mesh.surface_get_material(0)):
			c.visible = false
	return true

func hide_terrain() -> bool:
	for c in LR.world.get_children():
		if c is MeshInstance3D and c.mesh.surface_get_material(0) == Mats.terrain_mat:
			c.visible = false
	return true

func plain_terrain() -> bool:
	var sm := StandardMaterial3D.new()
	sm.albedo_color = Color(1, 0, 0)
	sm.cull_mode = BaseMaterial3D.CULL_BACK
	for c in LR.world.get_children():
		if c is MeshInstance3D and c.mesh.surface_get_material(0) == Mats.terrain_mat:
			c.material_override = sm
	return true

func look_tree(k: int) -> Array:
	var n = null
	for c in LR.world.get_children():
		if c is MultiMeshInstance3D and c.multimesh.instance_count > 3 and c != LR.world.grass_mi:
			n = c
			k -= 1
			if k < 0:
				break
	var t: Transform3D = n.multimesh.get_instance_transform(0)
	g.free_cam = [t.origin + Vector3(8, 5, 8), t.origin + Vector3(0, 3, 0)]
	return [t, n.multimesh.get_instance_custom_data(0), n.multimesh.instance_count]

func no_inst() -> bool:
	for c in LR.world.get_children():
		if c is MultiMeshInstance3D and c != LR.world.grass_mi:
			c.multimesh.mesh.surface_get_material(0).set_shader_parameter("instanced", false)
	return true

func leaf_dbg(p: String, v) -> Array:
	var out := []
	for c in LR.world.get_children():
		if c is MultiMeshInstance3D and c != LR.world.grass_mi:
			var m = c.multimesh.mesh.surface_get_material(0)
			if m.get_shader_parameter("use_tex"):
				out.append([m.get_shader_parameter("tex"), m.get_shader_parameter("tex").get_image().get_pixel(128, 128) if m.get_shader_parameter("tex") else null])
				m.set_shader_parameter(p, v)
	return out

func drag(dx: float, dy: float) -> Array:
	var t := InputEventScreenTouch.new()
	t.index = 0
	t.position = Vector2(450, 200)
	t.pressed = true
	Input.parse_input_event(t)
	for k in 5:
		var d := InputEventScreenDrag.new()
		d.index = 0
		d.position = Vector2(450 + dx * (k + 1) / 5.0, 200 + dy * (k + 1) / 5.0)
		d.relative = Vector2(dx / 5.0, dy / 5.0)
		Input.parse_input_event(d)
	t = t.duplicate()
	t.pressed = false
	Input.parse_input_event(t)
	return [g.yaw, g.pitch, g.cy, g.cp, g.ly, g.lp]

## a finger drawn across the screen, through the real input path
func swipe(x0: float, y0: float, x1: float, y1: float) -> bool:
	for p in [[true, x0, y0], [false, x1, y1]]:
		var ev := InputEventMouseButton.new()
		ev.button_index = MOUSE_BUTTON_LEFT
		ev.pressed = p[0]
		ev.position = Vector2(p[1], p[2])
		ev.global_position = ev.position
		main.get_viewport().push_input(ev, true)
	return true

func sfx_state() -> Array:
	var playing := []
	for k in LR.sfx.loops:
		if LR.sfx.loops[k].playing:
			playing.append(k)
	return [g.v, LR.sfx.rpm, LR.sfx.pending.size(), playing]

func look_at_lat(s: float, lat_eye: float, up: float, ds: float, lat_tgt: float, up_t: float) -> bool:
	var e := tr.fr_s(s + ds, lat_eye, 0).origin
	var t := tr.fr_s(s, lat_tgt, 0).origin
	g.free_cam = [Vector3(e.x, tr.height_at(e.x, e.z) + up, e.z), Vector3(t.x, tr.height_at(t.x, t.z) + up_t, t.z)]
	return true

func sfx_plays() -> Array:
	var busy := 0
	for p in LR.sfx.pool:
		if p.playing:
			busy += 1
	return [LR.sfx.plays, busy, g.v, g.dist]

## put the train on the turntable at one end and start the run-around
func at_tt(end_i: int) -> bool:
	var t = w.turntables()[end_i]
	g.dir = 1 if t.end > 0 else -1
	g.s = t.end - g.dir * 0.6
	g.v = 0
	g.place()
	g.snap = true
	j.phase = "toTT"
	j.start_turn(t)
	return true

## drive by hand: lever and gear
func drive(thr: float, gear: int) -> bool:
	g.gear = gear
	g.thr = thr
	g.brk_hold = false
	return true

func ra_info() -> Array:
	if j.ra == null:
		return ["coupled", j.phase, g.s, g.dir, g.train.vehs.size()]
	return [j.ra.stage, j.ra.q, g.s, g.v, j.ra.a_win]

func rinfo() -> Array:
	var R := RenderingServer
	return [R.get_rendering_info(R.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), R.get_rendering_info(R.RENDERING_INFO_TOTAL_OBJECTS_IN_FRAME), R.get_rendering_info(R.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), Engine.get_frames_per_second()]

## tap the centre of a control the way a phone does: a touch, then the emulated mouse click
func tap_ctrl(c: Control) -> bool:
	var xf := get_viewport().get_screen_transform() * c.get_global_transform_with_canvas()
	var p: Vector2 = xf * (c.size / 2)
	for pressed in [true, false]:
		var t := InputEventScreenTouch.new()
		t.index = 0
		t.pressed = pressed
		t.position = p
		Input.parse_input_event(t)
		var m := InputEventMouseButton.new()
		m.button_index = MOUSE_BUTTON_LEFT
		m.pressed = pressed
		m.position = p
		m.global_position = p
		Input.parse_input_event(m)
	return true

func menu_rows() -> Array:
	return main.menu.list.get_children().filter(func(c): return not c.is_queued_for_deletion())

func stations_s() -> Array:
	var o := []
	for s in w.stations:
		o.append([s.name, int(s.s)])
	return o

func flag_ranges(f: int) -> Array:
	var o := []
	var on := false
	var s := 0.0
	while s < tr.L:
		var h := tr.in_flag(s, f)
		if h != on:
			o.append(int(s))
			on = h
		s += 5
	return o

func perf_toggle(what: String, on: bool) -> bool:
	match what:
		"shadows":
			w.sun.shadow_enabled = on
		"trees":
			for c in w.get_children():
				if c is MultiMeshInstance3D and c != w.grass_mi:
					c.visible = on
		"grass":
			w.grass_mi.visible = on
		"chunks":
			for c in w.get_children():
				if c is MeshInstance3D:
					c.visible = on
		"fog":
			w.env.fog_enabled = on
		"msaa":
			get_viewport().msaa_3d = Viewport.MSAA_2X if on else Viewport.MSAA_DISABLED
	return true

func fps_now() -> float:
	return Engine.get_frames_per_second()

## find scenery inside the space a train needs: a box 2.6 m wide from 1.3 to 4.3 m above the rails, every 4 m
func clearance_scan() -> Array:
	var space := w.get_world_3d().direct_space_state
	var body_of := {}
	for c in w.get_children():
		if c is MeshInstance3D and c.mesh and c.visible:
			var sb := StaticBody3D.new()
			var cs := CollisionShape3D.new()
			cs.shape = c.mesh.create_trimesh_shape()
			sb.add_child(cs)
			c.add_child(sb)
			body_of[sb.get_rid()] = c
	await get_tree().physics_frame
	await get_tree().physics_frame
	var box := BoxShape3D.new()
	box.size = Vector3(2.4, 3.0, 3.6)
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = box
	var hits := []
	var s := 10.0
	while s < tr.L - 10:
		var M := tr.veh_xform(s + 1.8, s - 1.8)
		q.transform = Transform3D(M.basis, M.origin + M.basis.y * 2.8)
		var r := space.intersect_shape(q, 4)
		if r.size() > 0:
			var kinds := []
			for h in r:
				var n = body_of.get(h.rid)
				kinds.append("terrain" if n and n.has_meta("terrain") else ("mesh%d" % n.get_index() if n else "?"))
			hits.append([int(s), kinds, tr.in_flag(s, 1)])
		s += 4.0
	return hits

func set_quality(q: int) -> bool:
	LR.quality = q
	Settings.show_fps = true
	Settings.apply(get_viewport())
	hud.fps_l.visible = true
	return true

## metro: arrive at the end station (0 first, 1 last), finish the stop and press "Switch"
func metro_end(last: bool) -> bool:
	var i := w.stations.size() - 1 if last else 0
	var st: Dictionary = w.stations[i]
	g.dir = 1 if last else -1
	j.next = i
	g.s = j.st_front(st)
	g.v = 0
	g.place()
	g.snap = true
	j.after_stop(st)
	j.press_action()
	return true

## free camera placed relative to the track (heights above the rails, not the ground)
func look_tr(se: float, late: float, upe: float, st: float, latt: float, upt: float) -> bool:
	g.free_cam = [tr.fr_s(se, late, upe).origin, tr.fr_s(st, latt, upt).origin]
	return true

## the camera anywhere in the world: x, height over the train's rail level at sea level (world y), z
func look_w(ex: float, ey: float, ez: float, tx: float, ty: float, tz: float) -> bool:
	g.free_cam = [Vector3(ex, ey, ez), Vector3(tx, ty, tz)]
	return true

## pin the weather for the next start ("" = random)
func set_weather(k: String) -> bool:
	preload("res://scripts/weather.gd").force = k
	return true

## hide one kind of scenery (to measure what it costs): trees, chunks, terrain, grass, water
func hide_group(name: String, on: bool) -> bool:
	match name:
		"trees":
			for n in w.far_trees:
				n.visible = not on
			for k in w.lod_nodes:
				w.lod_nodes[k].visible = not on
		"chunks":
			for n in w.far_chunks:
				n.visible = not on
		"terrain":
			for c in w.get_children():
				if c is MeshInstance3D and c.has_meta("terrain"):
					c.visible = not on
	return true

## the night in the hotel is over (1) or still to come (0)
func set_slept(k: float) -> bool:
	preload("res://scripts/daycycle.gd").slept = k
	return true

func set_daymode(k: String) -> bool:
	preload("res://scripts/daycycle.gd").force = k
	return true

## make every engine haul n wagons (to try the longest trains the stations are built for)
func set_wagons(n: int) -> bool:
	for e in LR.engines:
		e.wagons = n
	return true

## stand the train at station i's stopping mark and frame the whole platform from above
func stop_at(i: int) -> Array:
	var st: Dictionary = w.stations[i]
	j.next = i
	g.v = 0
	g.s = j.st_front(st)
	g.place()
	g.snap = true
	var m: float = st.ps + st.PL / 2
	g.free_cam = [tr.fr_s(m - st.PL * 0.55, 70, 55).origin, tr.fr_s(m, 0, 0).origin]
	return [st.name, st.PL, g.train.length, j.alongside(st), g.s - g.dir * g.train.length >= st.ps - 0.5]

## the HUD's headlight and wiper switches
func set_lights(b: bool) -> bool:
	Headlights.on = b
	return true

func set_wipers(b: bool) -> bool:
	WiperRig.on = b
	return true

## the coal train arrived at the colliery turntable: couple everything up there, uncouple and start the turn
func coal_at_tt() -> bool:
	var t = w.turntables()[1]
	tr.route = 0
	g.train.route = 0
	j.cut = null
	var T: Train = g.train
	T.length = 0.0
	for v in T.vehs:
		T.length += v.len
	T.length += (T.vehs.size() - 1) * 0.5
	g.dir = 1
	g.s = t.end - 0.6
	g.v = 0
	g.place()
	j.uncouple()
	j.cut.cv = 0.0
	j.phase = "toTT"
	j.start_turn(t)
	return true

## where the ground stands above the rails beside the track (lat ±2.5), between s0 and s1
func clip_scan(s0: float, s1: float) -> Array:
	var out := []
	var s := s0
	while s < s1:
		for lat in [-2.5, 0.0, 2.5]:
			var F: Transform3D = tr.fr_s(s, lat, 0)
			var h: float = tr.height_at(F.origin.x, F.origin.z)
			if h > F.origin.y - 0.15:
				out.append([int(s), lat, snappedf(h - F.origin.y, 0.01)])
		s += 4.0
	return out

## ground heights beside the track at s, at each lateral offset
func prof(s: float, lats: Array) -> Array:
	var out := []
	for l in lats:
		var F: Transform3D = tr.fr_s(s, l, 0)
		out.append(snappedf(tr.height_at(F.origin.x, F.origin.z), 0.1))
	return out

## sound the horn or whistle (true) or let it go (false); returns how far the engine sound is ducked under it
func horn(b: bool) -> Array:
	LR.hud.horn_held = b
	if b:
		LR.sfx.horn_on()
	return [LR.sfx.duck, LR.sfx.on, LR.sfx.horn_held, LR.sfx.horn_p.playing, LR.sfx.horn_p.stream != null]

## the City Circle's traffic: [cars, crashed?, the light ahead [k, distance] and its state]
func traffic_state() -> Array:
	var T = LR.traffic
	if T == null:
		return []
	var a: Array = T.light_ahead(200.0)
	return [T.cars.size(), T.crash != null, a, T.light(a[0], "m") if not a.is_empty() else -1, T.t]

## run on, full power, until the tram crashes (or max_t seconds of game time)
func run_till_crash(max_t: float) -> Array:
	var T = LR.traffic
	var e := 0.0
	g.thr = 1.0
	while e < max_t and T.crash == null:
		g.sim_step(0.05)
		e += 0.05
	return [e, T.crash != null, g.s, T.crash.name if T.crash else ""]

## where the crashed car is, and how fast it's moving
func crash_pos() -> Array:
	var c = LR.traffic.crash
	if c == null or not is_instance_valid(c.body):
		return []
	return [c.body.global_position, c.body.linear_velocity, g.train.vehs[0].global_position]

func LR_crash() -> Array:
	var c = LR.traffic.crash
	return [] if c == null else [c.t, c.shown, c.name, LR.jobs.obj, LR.jobs.act != null]

func LR_press() -> bool:
	LR.jobs.press_action()
	return true

func curve_stats() -> Array:
	var D: Derail = LR.derail
	var tr := LR.track
	var vm: float = LR.eng.vmax
	var mn := 999.0
	var warn := 0.0
	var der := 0.0
	var worst := 0.0
	for i in tr.N:
		var k := absf(D.kap[i])
		var sv := sqrt(D.a_safe / k) if k > 1e-5 else 999.0
		if sv < mn:
			mn = sv
			worst = i * tr.ds
		if vm > sv:
			warn += tr.ds
		if vm > sv * D.OVER:
			der += tr.ds
	return [LR.eng.id, int(mn * 3.6), int(worst), int(warn), int(der), int(tr.L)]

func open_pause_t() -> bool:
	hud.visible = true
	hud.open_pause()
	return true

func dr_state() -> Array:
	var D: Derail = LR.derail
	return [D.off, LR.jobs.obj, LR.jobs.act.label if LR.jobs.act != null else ""]

func dr_veh() -> Array:
	var out := []
	for st in LR.derail.vst:
		out.append([snappedf(st.lat, 0.1), st.fall, st.lie, snappedf(st.drop, 0.1)])
	return out

func pts_state() -> Array:
	return [snappedf(g.s, 0.1), g.train.route, LR.derail.in_points(), LR.derail.limit_info()]

func pts_dbg() -> Array:
	var out := []
	for v in g.train.vehs:
		out.append([snappedf(v.sc, 1), snappedf(LR.track.lat_of(v.sc, g.train.route), 0.1)])
	return out

## the s on the line nearest a world point
func near_s(x: float, z: float) -> float:
	var tr := LR.track
	var best := 0.0
	var bd := 1e18
	var s := 0.0
	while s < tr.L:
		var p := tr.at(s)
		var d := (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z)
		if d < bd:
			bd = d
			best = s
		s += 2.0
	return best

func sx_s() -> Array:
	var c := cos(deg_to_rad(20.0))
	var sn := sin(deg_to_rad(20.0))
	var out := []
	for uv in [[-140.0, 806.0], [-240.0, 806.0], [-40.0, 806.0], [-140.0, 0.0]]:
		var u: float = uv[0]
		var v: float = uv[1]
		out.append(near_s(u * c - v * sn, -u * sn - v * c))
	return out

func tram_ai() -> Array:
	var T: Traffic = LR.traffic
	var n := 0
	var nc := 0
	var ds := []
	for c in T.cars:
		if c.get("tram", false):
			n += 1
			ds.append([LR.traffic.lanes.find(c.lane), snappedf(c.d, 1), snappedf(c.v, 0.1), c.secs.size()])
		else:
			nc += 1
	return [n, nc, ds]

## look at the i-th other tram (loop: true for the inner track) from the side and ahead
func look_ai(i: int, loop: bool, side: float, up: float) -> bool:
	var k := 0
	for c in LR.traffic.cars:
		if c.get("tram", false) and c.lane.loop == loop:
			if k == i:
				var q: Array = LR.traffic.at(c.lane, c.d - 8.0)
				var p: Vector3 = q[0]
				var f: Vector3 = q[1]
				var r := f.cross(Vector3.UP)
				g.free_cam = [p + f * 14.0 + r * side + Vector3(0, up, 0), p - f * 6.0 + Vector3(0, 1.8, 0)]
				return true
			k += 1
	return false

func tr_crash() -> Array:
	var T: Traffic = LR.traffic
	return [T.crash != null, T.crash.name if T.crash != null else "", LR.game.s, LR.game.v]

func tr_dbg(n: int) -> Array:
	var T: Traffic = LR.traffic
	var out := []
	var k := 0
	for c in T.cars:
		if k >= n:
			break
		if not c.get("tram", false):
			continue
		var L: Dictionary = c.lane
		var idx: int = L.cars.find(c)
		out.append([c.get("tram", false), snappedf(c.d, 1), snappedf(c.v, 0.1), snappedf(T._limit(c, idx), 0.1), L.loop, L.cars.size(), snappedf(c.dwell, 0.1), c.served])
		k += 1
	return out

func br_state() -> Array:
	var b: Branch = LR.branch
	return [snappedf(g.s, 0.1), g.train.route, tr.route, b.phase, snappedf(g.v, 0.1), LR.jobs.obj, b.sp(), snappedf(b.Lb(), 1), LR.derail.limit_info()]

func br_switch() -> bool:
	LR.branch.switch()
	return true

func br_go(v: float) -> bool:
	g.v = v
	g.thr = 0.5
	return true

func br_at(d: float, enter: bool) -> bool:
	var b: Branch = LR.branch
	tr.route = Track.BR
	g.train.route = Track.BR
	g.s = b.sp() + d
	g.v = 0
	b.prev_hi = g.s
	if enter:
		b._enter()
	g.place()
	g.snap = true
	return true

func br_park_d() -> Array:
	var b: Branch = LR.branch
	return [float(b.B.park[0]) - b.sp(), float(b.B.park[1]) - b.sp()]

func look_br(de: float, late: float, upe: float, dt_: float, latt: float, upt: float) -> bool:
	var b: Branch = LR.branch
	var Fe := tr.fr_r(b.sp() + de, Track.BR, upe)
	var Ft := tr.fr_r(b.sp() + dt_, Track.BR, upt)
	g.free_cam = [Fe.origin - Fe.basis.x * late, Ft.origin - Ft.basis.x * latt]
	return true

## set a terrain shader parameter (to see which layer is which)
func tmat(k: String, v) -> bool:
	Mats.terrain_mat.set_shader_parameter(k, v)
	return true

## change the weather now (instant) or start blending across to it
func wx(k: String, instant: bool) -> bool:
	var W := preload("res://scripts/weather.gd")
	var n = w.weather
	n.from = W.cur.duplicate()
	W.kind = k
	n.blend = 1.0 if instant else 0.0
	n.blend_t = 20.0
	if instant:
		W.cur = W.MIX[k].duplicate()
		W.wet_now = W._wet_target()
		W.snow_now = W.cur.snow * 0.85
		n._globals()
		n._draw_drops()
		w.sky_t = 0.0
		w.weather_changed()
	return true

## the cable car: where it is, its job phase, its next stop and whether the action button is up
func cc_state() -> Array:
	return [snappedf(g.s, 0.1), snappedf(g.v, 0.1), g.train.length, g.train.ahead, LR.jobs.phase, LR.jobs.next, LR.jobs.act != null, LR.jobs.obj, LR.jobs.turns]

func set_next(i: int) -> bool:
	LR.jobs.next = i
	return true

## switch the graphics setting from a test script (["do", "quality(2)"])
func quality(n: int) -> bool:
	LR.quality = n
	Settings.apply(get_viewport())
	return true

## free camera in the engine's own frame (x left, y up, z forward, metres): for looking at a model from any side
func look_eng(ex: float, ey: float, ez: float, tx: float, ty: float, tz: float) -> bool:
	var M: Transform3D = g.train.vehs[0].global_transform
	g.free_cam = [M * Vector3(ex, ey, ez), M * Vector3(tx, ty, tz)]
	return true

## the cab view, looking cy to the side and cp up or down (radians)
func cab_look(yaw: float, pitch: float) -> bool:
	g.free_cam = null
	g.set_cam(1)
	g.cy = yaw
	g.cp = pitch
	return true

# ---------- a run with a yard: drive it through by script ----------
const DC := preload("res://scripts/daycycle.gd")

func ct_state() -> Array:
	return [j.phase, j.obj, snappedf(g.s, 0.1), g.dir, tr.route, g.train.route, j.cut != null, j.stop_i, snappedf(DC.hour_now, 0.01), j.act != null, Headlights.on, g.train.vehs.size()]

## drive the front of the train to s = target (either way), no faster than vmax
func auto_to(target: float, vmax: float) -> Array:
	for k in 30000:
		var d := target - g.s
		if absf(d) < 0.5 and absf(g.v) < 0.1:
			break
		var want_gear := 1 if d * g.dir > 0 else -1
		var want := minf(vmax, sqrt(2.0 * 0.3 * absf(d)) + 0.2)
		g.brk_hold = false
		if g.gear != want_gear and absf(g.v) > 0.05:
			g.thr = 0.0
		else:
			g.gear = want_gear
			g.thr = clampf(want / LR.eng.vmax, 0.0, 1.0) if absf(d) > 0.5 else 0.0
		g.sim_step(0.05)
	g.thr = 0.0
	for k in 40:
		g.sim_step(0.05)
	return ct_state()

## back gently until the engine couples up (cut gone)
func auto_couple(gear: int) -> Array:
	for k in 6000:
		if j.cut == null:
			break
		g.gear = gear
		g.thr = 0.9 / LR.eng.vmax
		g.sim_step(0.05)
	g.thr = 0.0
	for k in 20:
		g.sim_step(0.05)
	return ct_state()

## let the cranes work until the train may go again
func work(max_s: float) -> Array:
	var t := 0.0
	while t < max_s and j.phase in ["loading", "unloading"]:
		g.sim_step(0.05)
		t += 0.05
	return ct_state() + [snappedf(t, 1)]

## a timetable line's state: the clock, dark or not, the lamps, minutes since the run started
func tt_state() -> Array:
	return [DC.clock_text(DC.hour_now), DC.dark(), Headlights.on, snappedf(g.t / 60.0, 0.01), g.dir, j.next, j.phase, j.obj, LR.derail.off_rails()]

## drive to a stop the way a player does: flat out, then one steady brake; returns [seconds, how far short]
func drive_to(target: float, b: float) -> Array:
	var t := 0.0
	var braking := false
	while t < 600.0:
		var d := (target - g.s) * g.dir - 3.0
		g.gear = 1
		var need := g.v * g.v / (2.0 * maxf(d, 0.3))   # the braking it would take from here
		if d < 0.0 or need >= b:
			braking = true
		g.thr = 0.0 if braking else 1.0
		g.brk_hold = braking and (d < 0.0 or need >= b * 0.95)
		var lim: float = LR.derail.limit_info()[0] / 3.6   # keeping to the limit sign
		if g.v > lim - 1.0:
			g.thr = 0.0
			g.brk_hold = g.brk_hold or g.v > lim
		if braking and absf(g.v) < 0.05:
			if d < 25.0:
				break
			braking = false
		g.sim_step(0.05)
		t += 0.05
	g.brk_hold = false
	g.thr = 0.0
	return [snappedf(t, 0.1), snappedf((target - g.s) * g.dir, 0.1)]

func press() -> bool:
	j.press_action()
	return true

func pts_to(r: int) -> Array:
	for k in 4:
		if tr.route == r:
			break
		j.switch_points()
	return ct_state()

## far end: turn the engine, run round on the loop line and couple up again, by script
func ct_runround(end := 1) -> Array:
	var t = w.turntables()[end]
	auto_to(t.end + (0.8 if end == 0 else -0.8), 10.0)
	j.uncouple()
	for k in 40:
		g.sim_step(0.05)
	var log := [ct_state()]
	if j.act == null:
		return log + ["no turn action"]
	j.press_action()
	for k in 400:
		g.sim_step(0.05)
		if j.turn == null:
			break
	log.append(["turned", j.ra.stage if j.ra else "none"])
	j.switch_points()
	for k in 8000:
		if j.ra == null or j.ra.stage == "main":
			break
		g.gear = 1
		g.thr = 4.0 / LR.eng.vmax
		g.sim_step(0.05)
	g.thr = 0
	for k in 80:
		g.sim_step(0.05)
	log.append(["main", j.ra.stage if j.ra else "none", snappedf(g.s, 0.1)])
	j.switch_points()
	for k in 8000:
		if j.ra == null:
			break
		g.gear = -1
		g.thr = 1.0 / LR.eng.vmax
		g.sim_step(0.05)
	g.thr = 0
	for k in 20:
		g.sim_step(0.05)
	return log + [ct_state()]

## put the empties at the home end as if just turned there: the engine at their top end facing up the line
func ct_home_turned() -> Array:
	var T: Train = g.train
	j.cut = null
	tr.route = 0
	g.train.route = 0
	T.length = 0.0
	for v in T.vehs:
		T.length += v.len
	T.length += (T.vehs.size() - 1) * 0.5
	g.dir = 1
	g.s = 60.0 + T.length
	g.v = 0
	DC.ret = true
	for v in j.wagons():
		v.load = 0.0
		v.update_parts()
	g.place()
	g.snap = true
	j.phase = "yardIn"
	j.set_obj("Pull the flatcars up the yard, past the points", float(tr.yard.sp) + T.length + 10.0, null)
	return ct_state()

## The battery locomotive's charge, its flow and whether it is plugged in; and a way to set the charge.
func bat() -> Array:
	return [snappedf(Battery.q, 0.001), snappedf(Battery.flow, 0.01), Battery.plugged, snappedf(g.s, 0.1), snappedf(g.v, 0.1)]

func bat_set(q: float) -> void:
	Battery.q = q

## drive a tram line stop to stop, keeping to the limit and stopping for red lights: n stops, either way (changing ends
## at a terminus); a line for each: [stop left, seconds, passengers, the lights waited at, crash, off the rails]
func tram_run(n: int) -> Array:
	var out := []
	for i in n:
		if j.act != null:
			j.press_action()
		var st: Dictionary = w.stations[j.next]
		var e := 0.0
		var waits := 0
		var stopped := false
		var brd := false
		while e < 400.0:
			var d: float = (j.st_front(st) - g.s) * g.dir
			if tr.closed and d < -tr.L / 2:   # round past the start of a loop
				d += tr.L
			var a: Array = LR.traffic.light_ahead(70.0) if LR.traffic else []
			var red: bool = not a.is_empty() and LR.traffic.light(a[0], "m") != 0 and a[1] < d and a[1] > g.v * g.v / 3.6 - 1.0
			if red:
				d = a[1] - 1.5
			var want := minf(sqrt(2.0 * 0.9 * maxf(d - 0.5, 0.0)), LR.derail.limit_info()[0] / 3.6 - 0.8)
			g.gear = 1
			g.thr = clampf(want / LR.eng.vmax + 0.05, 0.0, 1.0) if g.v < want and d > 0.8 else 0.0
			g.brk_hold = g.v > want + 0.3
			if red and g.v < 0.1 and not stopped:
				waits += 1
			stopped = red and g.v < 0.1
			g.sim_step(0.05)
			e += 0.05
			brd = brd or j.board != null
			if (LR.traffic and LR.traffic.crash != null) or LR.derail.off_rails():
				break
			if brd and j.board == null and not red and g.v < 0.05:
				break
		g.brk_hold = false
		out.append([st.name, snappedf(e, 1), waits, LR.traffic != null and LR.traffic.crash != null, LR.derail.off_rails(), g.dir, j.next, j.obj])
		print("  ", out[-1])
	return out

## what the game's own code costs per frame, in microseconds: each part run n times over
func costs(n := 200) -> Dictionary:
	var out := {}
	var parts := {
		"physics": func(): g.physics(1.0 / 60.0),
		"jobs": func(): LR.jobs.update(1.0 / 60.0),
		"derail": func(): LR.derail.tick(1.0 / 60.0) if LR.derail else null,
		"smoke": func(): g.smoke_update(1.0 / 60.0),
		"traffic": func(): LR.traffic.tick(1.0 / 60.0) if LR.traffic else null,
		"world": func(): w.tick(1.0 / 60.0, g.cam.global_position, g.time),
		"sfx": func(): LR.sfx.update(1.0 / 60.0),
		"hud": func(): LR.hud.update_hud(),
		"camera": func(): g.update_cam(1.0 / 60.0),
		"place": func(): g.place(),
	}
	for k in parts:
		var t0 := Time.get_ticks_usec()
		for i in n:
			parts[k].call()
		out[k] = int((Time.get_ticks_usec() - t0) / float(n))
	return out

## cars that stand in one another: [vehicles, overlaps, how many are moving, the biggest overlap in m]
func traffic_overlaps() -> Array:
	var n := 0
	var worst := 0.0
	var mv := 0
	for L in LR.traffic.lanes:
		var cs: Array = L.cars.duplicate()
		cs.sort_custom(func(a, b): return a.d < b.d)
		for i in cs.size():
			if cs[i].v > 0.5:
				mv += 1
			if i > 0:
				var gap: float = cs[i].d - cs[i].len - cs[i - 1].d
				if gap < -0.3:
					n += 1
					worst = minf(worst, gap)
	return [LR.traffic.cars.size(), n, mv, worst]

func LR_vmax() -> float:
	return LR.eng.vmax

## the uncouple button as the driver sees it: [shown, its words, greyed, can be used]
func uc() -> Array:
	LR.hud.update_hud(true)
	var b: Button = LR.hud.uc_b
	return [b.visible, b.text, b.modulate.a < 0.9, not b.disabled, LR.jobs.phase, LR.jobs.cut != null]

func uc_press() -> void:
	LR.hud.uc_b.pressed.emit()

## the sounds played so far, by name
func plays() -> Dictionary:
	return LR.sfx.plays

## where the line is tightest: the speeds (km/h) that would throw a train off, the lowest in every `step` metres
func limits(step: float) -> Array:
	var out := []
	var s := 0.0
	while s < tr.L:
		var lo := 9999.0
		var d := 0.0
		while d < step:
			lo = minf(lo, LR.derail.off_v(minf(s + d, tr.L)) * 3.6)
			d += 5.0
		out.append(int(lo))
		s += step
	return out

## memory in MiB: scripts and data, its peak, meshes and other buffers, textures; then the process, and how many objects and nodes
func mem() -> Array:
	var rss := 0
	var f := FileAccess.open("/proc/self/status", FileAccess.READ)
	if f:
		for l in f.get_buffer(8192).get_string_from_ascii().split("\n"):
			if l.begins_with("VmRSS"):
				rss = int(l) / 1024
	var M := 1048576.0
	return [snappedf(OS.get_static_memory_usage() / M, 0.1), snappedf(OS.get_static_memory_peak_usage() / M, 0.1),
		snappedf(Performance.get_monitor(Performance.RENDER_BUFFER_MEM_USED) / M, 0.1), snappedf(Performance.get_monitor(Performance.RENDER_TEXTURE_MEM_USED) / M, 0.1),
		rss, int(Performance.get_monitor(Performance.OBJECT_COUNT)), int(Performance.get_monitor(Performance.OBJECT_NODE_COUNT)), g.smk.size() if g else 0]

## drive on to target with the picture drawn: each call goes half a second or so further (use with "wait" between)
func creep_on(target: float, k := 1.0) -> Array:
	for n in 10:
		var d := (target - g.s) * g.dir
		var want := minf(LR.eng.vmax * k, sqrt(2.0 * 0.5 * maxf(d, 0.0)))
		g.gear = 1
		g.brk_hold = absf(g.v) > want + 0.5 or d < 0.3
		g.thr = 1.0 if absf(g.v) < want and not g.brk_hold else 0.0
		g.sim_step(0.05)
	g.brk_hold = false
	return [snappedf(g.s, 1), snappedf(g.v, 0.1)]

## tap, drag and hold at random all over the screen for sec seconds, as a child would, the picture drawn all the while
## (never the pause button or the menu). Returns how many things it did.
func monkey(sec: float, seed_n := 1) -> int:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_n
	var vs := get_viewport().get_visible_rect().size
	var n := 0
	var end := Time.get_ticks_msec() + int(sec * 1000)
	while Time.get_ticks_msec() < end and is_instance_valid(g):
		var idx := rng.randi() % 3
		var p := Vector2(rng.randf() * vs.x, rng.randf() * vs.y)
		if p.x > vs.x * 0.85 and p.y < vs.y * 0.2:
			continue
		_touch(idx, p, true)
		for q in rng.randi() % 4:
			var d := InputEventScreenDrag.new()
			d.index = idx
			d.relative = Vector2(rng.randf_range(-60, 60), rng.randf_range(-60, 60))
			p += d.relative
			d.position = p
			Input.parse_input_event(d)
			await get_tree().process_frame
		if rng.randf() < 0.9:
			_touch(idx, p, false)
		match rng.randi() % 9:
			0: hud.set_cam(rng.randi() % 4)
			1: hud.toggle_dir()
			2: j.press_action()
			3: hud.set_lever(rng.randf())
			4: LR.sfx.horn_tap()
			5: j.switch_points()
			6: LR.sfx.horn_on()
		n += 1
		await get_tree().process_frame
	return n

func _touch(idx: int, p: Vector2, on: bool) -> void:
	var e := InputEventScreenTouch.new()
	e.index = idx
	e.position = p
	e.pressed = on
	Input.parse_input_event(e)
