class_name GameCtl
extends Node3D
## Driving: physics, cameras, smoke and particles. Ported from game.js.

var world: World
var train: Train
var cam: Camera3D
var time := 0.0
var running := false
var paused := false

# driving state (G in the web version)
var s := 0.0
var v := 0.0
var thr := 0.0
var brk := 0.0
var brk_hold := false
var gear := 1
var dir := 1
var t := 0.0
var lock := false
var auto = null          # {list:[{front,pause,t,on_pause}], done}
var dist := 0.0
var smoke_t := 0.0
var chuff := 0.0
var clack := 0.0
var tun := 0.0

# camera
var cam_mode := 0
var yaw := -0.55
var pitch := 0.22
var cdist := 24.0
var lanes := PackedFloat32Array()   # the street's half widths [left, right] every 4 m, where the line runs between houses
var cy := 0.0
var cp := -0.12
var cpos := Vector3.ZERO
var snap := true
var ts = null
var in_tun := false
var free_cam = null    # [eye, target]: the photo stops (sights.gd) and tests
const Sights := preload("res://scripts/sights.gd")
var sights: Node = null
var gates: Gates = null   # level crossings (gates.gd)
var ly := 0.0          # pan / tilt added to the trackside and tunnel views
var lp := 0.0
var touches := {}      # finger index -> position, for fingers that started on the 3D view
var pinch := 0.0

# smoke and particles
const SMK_N := 230
var smk: Array = []
var smk_mm: MultiMesh
var smk_mmi: MultiMeshInstance3D
const Weather := preload("res://scripts/weather.gd")
var smk_cap: int = Settings.pick(90, 150, SMK_N)   # fewer, the same-looking plume: each puff is sorted and placed every frame

func start(job: Dictionary) -> void:
	LR.game = self
	world = World.new()
	LR.world = world
	add_child(world)
	Weather.roll(String(job.get("route", job.id)))
	preload("res://scripts/daycycle.gd").roll(job.id)
	Headlights.on = preload("res://scripts/daycycle.gd").dark()   # night departures start with the lights on
	WiperRig.on = false
	world.build(job.scenes[job.eng] if job.has("scenes") else job.id)   # (the Chicago limiteds: a scene for each engine's road)
	LR.traffic = null
	if world.sites.has("traffic"):
		var tf := Traffic.new()
		add_child(tf)
		tf.setup(world.sites.traffic)
	gates = null
	if world.sites.has("gates"):
		gates = Gates.new()
		add_child(gates)
		gates.setup(world.sites.gates)
	train = Train.new()
	add_child(train)
	train.build(job)
	LR.branch = null
	if world.sites.has("branch"):
		var bl := Branch.new()
		add_child(bl)
		bl.setup(world.sites.branch)
	var dr := Derail.new()
	add_child(dr)
	dr.setup()
	sights = null
	if world.sites.has("sights"):
		sights = Sights.new()
		add_child(sights)
		sights.setup(world.sites.sights)
	cam = Camera3D.new()
	cam.far = Settings.pick(3500.0, 4200.0, 5000.0) * maxf(Weather.vis_k(), 0.6)
	add_child(cam)
	cam.current = true
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_custom_data = true
	var q := QuadMesh.new()
	q.size = Vector2(2, 2)
	q.material = world.smoke_mat
	mm.mesh = q
	mm.instance_count = SMK_N
	mm.visible_instance_count = 0
	smk_mm = mm
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mmi.custom_aabb = AABB(Vector3(-1e5, -1e3, -1e5), Vector3(2e5, 2e3, 2e5))
	add_child(mmi)
	smk_mmi = mmi
	cam_mode = 0
	yaw = -0.55
	pitch = 0.22
	cdist = clampf(train.length * 0.35, 22, 40)
	lanes = PackedFloat32Array(LR.world.sites.get("lanes", []))
	if not lanes.is_empty():
		cdist = 17.0
		yaw *= 0.55
	snap = true
	running = true

func reset_state() -> void:
	s = 0; v = 0; thr = 0; brk = 0; brk_hold = false; gear = 1; dir = 1; t = 0
	lock = false; auto = null; dist = 0; smoke_t = 0; chuff = 0; clack = 0
	Battery.reset()

func place() -> void:
	if LR.jobs and LR.jobs.ra != null:
		LR.jobs.ra_place()
		return
	if LR.jobs and LR.jobs.cut != null:   # the engine on its own, the uncoupled wagons wherever they have rolled to
		train.place_group(s, dir, LR.jobs.cut.ng)
		LR.jobs.cut_place()
		return
	train.place(s, dir, LR.jobs.turn if LR.jobs else null)

# ---------- physics ----------
func auto_drive(dt: float) -> void:
	var A: Dictionary = auto
	if A.list.is_empty():
		auto = null
		v = 0
		A.done.call()
		return
	var it: Dictionary = A.list[0]
	var rem: float = (it.front - s) * dir
	if absf(rem) < 0.15 and absf(v) < 0.35:
		s = it.front
		v = 0
		it.t = it.get("t", 0.0) + dt
		if it.has("on_pause"):
			it.on_pause.call(dt)
		if it.t >= it.pause:
			A.list.pop_front()
		return
	var want := signf(rem) * minf(5.0, sqrt(2 * 0.8 * absf(rem)))
	v += clampf(want - v, -2.2 * dt, 2.2 * dt)

func physics(dt: float) -> void:
	var v_was := v
	var E: Dictionary = LR.eng
	var cutd = LR.jobs.cut if LR.jobs else null
	var n: int = (cutd.ng if cutd != null else train.vehs.size()) - 1
	brk = minf(1, brk + dt * 3) if brk_hold else maxf(0, brk - dt * 4)
	if auto != null:
		auto_drive(dt)
	elif LR.jobs and LR.jobs.ra != null and LR.jobs.ra.auto:
		pass   # the run-around autopilot sets the speed
	else:
		# the lever sets a target speed: the train speeds up to it, or eases back down when the lever is pulled back
		var av := absf(v)
		var th := 0.0 if lock else thr
		var tgt: float = th * E.vmax
		var sv := v * gear
		var a := 0.0
		var pull: float = (LR.jobs.job.get("pull", 1.0) if LR.jobs else 1.0) * Battery.pull_k()   # the Indian Pacific: a continent in eight minutes needs a quick getaway
		var dec: float = brk * E.brk / (1 + 0.03 * n) + (3.0 if lock else 0.0)
		if th > 0 and sv < tgt - 0.1:
			if E.id == "shinkansen" or E.id == "zero" or E.id == "tgv" or E.id == "ice3" or E.id == "e5":   # every car is motored (the TGV: a power car at each end): no drag from trailing cars, full pull until near top speed
				a = (LR.jobs.job.get("pull", 1.0) if LR.jobs else 1.0) * E.acc * maxf(0.25, 1 - pow(av / E.vmax, 8)) * (0.35 + 0.65 * th) * gear
			else:
				a = pull * E.acc / (1 + 0.09 * n) * maxf(0.2, 1 - pow(av / E.vmax, 2)) * (0.35 + 0.65 * th) * gear
		elif sv > tgt + 0.1 or th == 0:
			dec += 0.045 + 0.00022 * av * av + minf(0.9, 0.3 + 0.03 * maxf(0, sv - tgt))
		var nv := v + a * dt
		if nv != 0:
			var sg := signf(nv)
			var v2 := nv - sg * dec * dt
			nv = 0.0 if signf(v2) != sg else v2
		v = nv
	if Battery.fitted():
		Battery.step(self, v_was, dt)
	var tr := LR.track
	dist += absf(v * dt)
	if LR.jobs and LR.jobs.ra != null and LR.jobs.ra.stage == "loop":
		LR.jobs.ra_move(v * dt)
		place()
		train.spin(v * dt)
		return
	s += v * dir * dt
	if tr.closed:
		s = fposmod(s, tr.L)
		var cf: float = LR.jobs.cusp_fix(s, v * dir, train.length) if LR.jobs and not LR.jobs.turns.is_empty() else 0.0
		if cf != 0.0:   # the cable car's turntable: the line turns back on itself at its far edge
			s = fposmod(s + cf, tr.L)
			if absf(v) > 1.5:
				LR.sfx.bump(absf(v))
				LR.hud.toast("Bump! That's the end of the line" if LR.jobs.turns[0].get("ends", false) else "Bump! Stop on the turntable")
			v = 0
	else:
		var lo := tr.s_min(train.route) + 0.3   # the buffer stop: the line's end, or the end of the siding the train is in
		var hi := tr.L - 0.3
		if train.route == Track.BR and tr.br.get("dead", false):   # a branch that ends at its own buffer stop
			hi = float(tr.br.sp) + float(tr.br.Lb) - 0.3
		var front := s + dir * train.ahead
		var back := s - dir * train.behind()
		var fix := 0.0
		if dir > 0:
			if front > hi: fix = hi - front
			elif back < lo: fix = lo - back
		else:
			if front < lo: fix = lo - front
			elif back > hi: fix = hi - back
		if fix != 0:
			s += fix
			if absf(v) > Derail.BUFFER_V and LR.derail and Settings.derail and not LR.derail.off_rails() and auto == null:
				LR.derail.derail("buffer", absf(v), Derail.BUFFER_V)
			elif absf(v) > 1.5:
				LR.sfx.bump(absf(v))
				LR.hud.toast("Bump! That's the end of the line")
			v = 0
	if LR.jobs:
		LR.jobs.yard_step(dt)
	if sights:
		sights.step(dt)
	if LR.branch:
		LR.branch.step(dt)
	if cutd != null:
		LR.jobs.cut_step(dt)
	place()
	train.spin(v * dt, LR.jobs.cut.ng if LR.jobs.cut != null else -1)

# ---------- smoke and particles ----------
func spawn_p(p: Vector3, vel: Vector3, o := {}) -> void:
	if smk.size() >= smk_cap:
		smk.pop_front()
	var q := {"p": p, "v": vel, "age": 0.0, "life": 1.6, "s0": 0.5, "s1": 0.9, "sh": 0.4, "a": 0.9, "sd": randf(), "g": 9.8, "tint": 1.0}
	q.merge(o, true)
	smk.append(q)

## Steam. The exhaust goes up in beats, as many to a turn of the wheels as the engine you hear: separate white clouds as she
## sets off, running together into a plume at speed. It leaves the chimney fast, slows, swells, drifts off on the wind and
## thins away; it hangs longer in the cold, the wet and the dark, and turns grey when the fire is worked hard. Also the
## cylinder cocks blowing as she starts, the safety valves lifting when she stands a while, and the whistle's jet.
const BEATS := {"bigboy": [5.03, 8.0], "qj": [4.71, 4.0], "hudson": [6.31, 4.0], "black5": [5.74, 4.0], "jupiter": [4.79, 4.0]}   # the driving wheels' way round, beats to a turn (as sfx.gd)
const STEAM_K := {"bigboy": 1.45, "qj": 1.2, "hudson": 1.1}   # how big the engine's clouds are
var beat_t := 0.0
var cocks := 0.0      # seconds the cylinder cocks have left to blow
var stand_t := 0.0    # how long she has stood
var valve := 0.0      # seconds the safety valves have left to blow
var jet_t := 0.0

func _steam(e: Train.Veh, dt: float) -> void:
	var X := e.global_transform
	var fw := X.basis.z
	var side := X.basis.x
	var av := absf(v)
	var th: float = 0.0 if lock else thr
	var k: float = STEAM_K.get(LR.eng.id, 1.0)
	var cur: Dictionary = Weather.cur
	var cold: float = clampf(float(cur.snow) + 0.6 * float(cur.rain) + 0.5 * float(cur.fog) + 0.35 * preload("res://scripts/daycycle.gd").night_now, 0.0, 1.0)
	var fire: float = Headlights.darkness() * (0.25 + 0.75 * th)
	var chim: Vector3 = X * e.smoke
	var run := fw * v * dir
	var life := lerpf(3.6, 5.4, cold) * (0.8 + 0.2 * k)
	var most := smk_cap * 0.8 / life          # puffs a second the quality allows without cutting old ones off short
	# the exhaust
	if th > 0.02 and (av > 0.05 or th > 0.05):
		var B: Array = BEATS.get(LR.eng.id, [6.38, 4.0])
		var rate: float = maxf(av, th * 1.2) / B[0] * B[1]
		beat_t += dt * rate
		var per: float = clampf(most * (0.45 + 0.55 * th) / maxf(rate, 0.1), 0.0, 4.0)   # puffs to a beat
		while beat_t >= 1.0:
			beat_t -= 1.0
			smoke_t += per
			var soot: float = (0.04 + 0.3 * maxf(0.0, sin(t * 0.23))) * th * (1.25 if LR.eng.id in ["bigboy", "qj"] else 1.0)
			var i := 0
			while smoke_t >= 1.0:
				smoke_t -= 1.0
				var up := 5.5 + 6.5 * th + randf() * 1.5 - i * 1.3   # the head of each beat climbs away from its tail
				i += 1
				spawn_p(chim + Vector3(randf() - 0.5, 0, randf() - 0.5) * 0.25, Vector3((randf() - 0.5) * 1.1, up, (randf() - 0.5) * 1.1) + run * 0.55,
					{"life": life * randf_range(0.8, 1.15), "s0": 0.55 * k, "s1": (4.6 + 2.6 * th + randf() * 1.4) * k, "sh": clampf((1.0 - soot) * randf_range(0.93, 1.04), 0.25, 1.0),
					"a": 0.5 + 0.2 * th + 0.1 * cold, "g": 0.0, "tint": -fire * 0.4 if fire > 0.02 else 0.0, "gas": true})
	else:   # shut off: the blower keeps a wisp going
		smoke_t += dt * 3.0
		while smoke_t >= 1.0:
			smoke_t -= 1.0
			spawn_p(chim, Vector3((randf() - 0.5) * 0.5, 1.8 + randf() * 0.8, (randf() - 0.5) * 0.5) + run * 0.5, {"life": life * 0.7, "s0": 0.35 * k, "s1": 2.8 * k, "sh": 0.8, "a": 0.32, "g": 0.0, "tint": -fire * 0.2, "gas": true})
	# the cylinder cocks: open while she stands, blowing out over the ballast for the first few turns of the wheels
	if av < 0.3 and th < 0.02:
		cocks = 5.5
	elif av > 0.05 or th > 0.05:
		cocks = maxf(0.0, cocks - dt)
	stand_t = stand_t + dt if av < 0.1 else 0.0
	valve = maxf(0.0, valve - dt)
	if stand_t > 14.0:
		stand_t = -26.0 - randf() * 20.0   # (longer before they lift again)
		valve = 4.5
	jet_t += dt * (13.0 if LR.quality > 0 else 8.0)
	while jet_t >= 1.0:
		jet_t -= 1.0
		if cocks > 0.0 and th > 0.02:
			for sx in [-1.0, 1.0]:
				var p: Vector3 = X * Vector3(sx * 1.35, 0.62, e.smoke.z - 0.2)
				spawn_p(p, side * sx * (4.2 + randf() * 2.2) + fw * (randf() - 0.2) * 2.4 + Vector3(0, 0.4 + randf() * 0.5, 0) + run, {"life": 1.0 + randf() * 0.7, "s0": 0.2, "s1": (2.0 + randf()) * k, "sh": 1.0, "a": 0.5 * minf(1.0, cocks), "g": 0.0, "tint": 0.0, "gas": true})
		var dome: Vector3 = X * Vector3(0, e.smoke.y - (0.62 if LR.eng.id == "jupiter" else 0.25), lerpf(e.smoke.z, e.cab.z if e.cab != null else 0.0, 0.66))
		if valve > 0.0 or (LR.sfx and LR.sfx.horn_held):
			var h: bool = LR.sfx.horn_held if LR.sfx else false
			spawn_p(dome + side * (0.35 if h else 0.0), Vector3((randf() - 0.5) * 0.7, 7.0 + randf() * 3.0, (randf() - 0.5) * 0.7) + run * 0.6, {"life": 1.5 + randf() * 0.6, "s0": 0.16, "s1": 2.1 * k, "sh": 1.0, "a": 0.6, "g": 0.0, "tint": 0.0, "gas": true})

func smoke_update(dt: float) -> void:
	var e: Train.Veh = train.vehs[0]
	if e.smoke != null and not (LR.jobs and LR.jobs.turn):
		if LR.is_steam():
			_steam(e, dt)
		else:
			smoke_t += dt * (1.5 + thr * 12)
			while smoke_t > 1:
				smoke_t -= 1
				var fw := e.global_transform.basis.z
				var vel := Vector3((randf() - 0.5) * 0.8, 2.0 + randf() * 1.5 + thr * 2, (randf() - 0.5) * 0.8) + fw * v * 0.25 * dir
				spawn_p(e.global_transform * e.smoke + Vector3((randf() - 0.5) * 0.3, 0, (randf() - 0.5) * 0.3), vel, {"life": 1.8, "s0": 0.35, "s1": 2.6, "sh": 0.22, "a": 0.35, "g": 0.0, "tint": 0.0})
	var keep := []
	for q in smk:
		q.age += dt
		if q.has("gas"):   # it bursts out, stops against the air, then rises gently and goes with the wind
			var dr: float = exp(-dt * 1.9)
			q.v = Vector3(lerpf(1.1, q.v.x, dr), lerpf(0.85, q.v.y, dr), lerpf(0.35, q.v.z, dr))
		elif q.g > 0:
			q.v.y -= q.g * dt
		else:
			q.v.y *= 1 - dt * 0.35
			q.v.x = q.v.x * (1 - dt * 0.5) + 0.6 * dt
			q.v.z *= 1 - dt * 0.5
		q.p += q.v * dt
		if q.age < q.life:
			keep.append(q)
	smk = keep

func smoke_draw() -> void:
	var eye := cam.global_position
	var arr := smk.duplicate()
	arr.sort_custom(func(a, b): return a.p.distance_squared_to(eye) > b.p.distance_squared_to(eye))
	smk_mm.visible_instance_count = arr.size()
	for k in arr.size():
		var q: Dictionary = arr[k]
		var f: float = q.age / q.life
		var sz := lerpf(q.s0, q.s1, sqrt(f))
		smk_mm.set_instance_transform(k, Transform3D(Basis.from_scale(Vector3(sz, sz, sz)), q.p))
		smk_mm.set_instance_custom_data(k, Color(q.a * (1 - f) * minf(1, q.age * 6), q.sh, q.sd, q.tint * maxf(0.0, 1.0 - q.age * 1.8) if q.tint < 0.0 else q.tint))   # (the fire's light only reaches the plume's foot)

# ---------- camera ----------
func in_tunnel() -> bool:
	var tr := LR.track
	return tr.in_flag(s, Track.F_TUN) and tr.in_flag(s + dir * 15, Track.F_TUN)

func set_cam(m: int) -> void:
	cam_mode = m
	if LR.world and LR.world.weather:
		LR.world.weather.set_view(m == 1)
	snap = true
	ts = null
	cy = 0
	cp = (-0.3 if LR.is_cable() else -0.12) if m != 3 else -0.04   # the cable car: looking down a little, at the grip lever
	ly = 0
	lp = 0
	for v in train.vehs:
		if v.cabin:
			var inside: bool = m == 1 and v == cab_veh()
			v.cabin.visible = inside
			# a closed cab (diesel, electric) hides its own outside, which would otherwise poke into the cab;
			# the steam engines keep their boilers, seen through the spectacle glasses
			if not LR.open_cab():
				for n in v.shell:
					n.visible = not inside and (n != v.fine or LR.quality >= 1)

## the cab the driver is in. Changing trains at Hornsby or Central places the whole consist facing the new way
## (Train.place lines it up with dir), so the leading cab is always the first vehicle's.
func cab_veh() -> Train.Veh:
	return train.vehs[0]

func update_cam(dt: float) -> void:
	var tr := LR.track
	var e: Train.Veh = train.vehs[0]
	var M := e.global_transform
	var ep := M.origin
	var Z := M.basis.z
	var eye: Vector3
	var tgt: Vector3
	var up := Vector3.UP
	var fovy := 0.95
	var near := 0.3
	var tn = cam_mode != 1 and cam_mode != 3 and not (LR.jobs and LR.jobs.turn) and in_tunnel()
	if tn != in_tun:
		in_tun = tn
		snap = true
		ts = null
	if tn:
		var a := tr.at(s + dir * 15)
		var want := Vector3(a.x, a.y + 3.1, a.z)
		cpos = want if snap else cpos.lerp(want, 1 - exp(-dt * 5))
		eye = cpos
		tgt = ep - Z * 6 + Vector3(0, 1.6, 0)
		fovy = 1.0
	elif cam_mode == 0:
		var h := atan2(Z.x, Z.z)
		var yw := h + PI + yaw
		var cpch := cos(pitch)
		tgt = ep + Vector3(0, 2.4, 0)
		var want := tgt + Vector3(sin(yw) * cpch * cdist, sin(pitch) * cdist, cos(yw) * cpch * cdist)
		if not lanes.is_empty():
			want = _in_street(want, tgt)
		want.y = maxf(want.y, tr.height_at(want.x, want.z) + 1.3)
		cpos = want if snap else cpos.lerp(want, 1 - exp(-dt * 7))
		eye = cpos
	elif cam_mode == 1:
		var cv := cab_veh()
		var CM := cv.global_transform
		if cv.cabin and not cv.cabin.visible:
			set_cam(1)
		var ce: Vector3 = cv.cab
		if LR.is_steam():   # stand back a little from the backhead, toward the side, to see through the spectacle glass
			ce += Vector3(signf(ce.x) * 0.1, 0.05, -0.35)
		eye = CM * ce
		eye.y += sin(t * 7.3) * 0.006 * minf(1, absf(v) / 15)
		var cpp := cos(cp)
		var fz := -1.0 if cv.cab_back else 1.0
		var d := CM.basis * Vector3(sin(cy) * cpp * fz, sin(cp), cos(cy) * cpp * fz)
		tgt = eye + d
		up = CM.basis.y
		fovy = 1.12
		near = 0.05
	elif cam_mode == 3:
		# the driver leaning out of the cab side to see past the long boiler
		var CM := e.global_transform
		var c: Vector3 = e.cab if e.cab != null else Vector3(0.9, 3.0, -4.0)
		var sd := signf(c.x) if c.x != 0 else 1.0
		var lean := 0.55 + 0.1 * smoothstep(-0.3, 0.6, -sd * cy)
		eye = CM * Vector3(sd * (1.45 + lean), c.y + 0.12, c.z + 0.35)
		eye += CM.basis.x * sin(t * 6.1) * 0.01 * minf(1, absf(v) / 15) + Vector3(0, sin(t * 7.3) * 0.008 * minf(1, absf(v) / 15), 0)
		var cpp := cos(cp)
		var d := CM.basis * Vector3(sin(cy - sd * 0.035) * cpp, sin(cp), cos(cy - sd * 0.035) * cpp)
		tgt = eye + d
		up = Vector3.UP
		fovy = 1.05
		near = 0.08
	else:
		var dr := dir * (-1 if v < -0.2 else 1)
		var pick := func(k: float) -> float:
			var ss := s + dr * k
			if not tr.closed:
				ss = clampf(ss, 20, tr.L - 20)
			var tries := 0
			while tr.in_flag(ss, Track.F_TUN | Track.F_TT) and tries < 40:
				ss += dr * 20
				tries += 1
			return ss
		if ts == null:
			ts = {"s": pick.call(140.0 if lanes.is_empty() else 42.0), "side": 1 if randf() < 0.5 else -1}
		var rel: float = (fposmod(ts.s - s + tr.L / 2, tr.L) - tr.L / 2) if tr.closed else (ts.s - s)
		rel *= dr
		if rel < -train.length - 60 or rel > 420:
			ts = {"s": pick.call(130 + randf() * 60 if lanes.is_empty() else 40 + randf() * 14), "side": -ts.side}
		var mid: Vector3 = train.vehs[mini(1, train.vehs.size() - 1)].global_position
		tgt = (ep + Vector3(0, 2, 0)).lerp(mid + Vector3(0, 2, 0), 0.4)
		if not ts.has("up"):   # find a spot (this side, the other side, then higher) with nothing in the way
			ts.up = -1.0
			for side in [ts.side, -ts.side]:
				for upx in [0.0, 4.0, 9.0, 16.0]:
					var e2 := _ts_eye(ts.s, side, upx)
					if _clear(e2, tgt) or upx == 16.0 and side == -ts.side:
						ts.side = side
						ts.up = upx
						break
				if ts.up >= 0:
					break
		eye = _ts_eye(ts.s, ts.side, ts.up)
		if not _clear(eye, tgt):
			ts.blocked = ts.get("blocked", 0.0) + dt
			if ts.blocked > 0.4:
				ts = {"s": pick.call(110 + randf() * 50 if lanes.is_empty() else 22 + randf() * 26), "side": -ts.side}
		else:
			ts.blocked = 0.0
		fovy = 0.75
		cpos = eye
	if (tn or cam_mode == 2) and (ly != 0 or lp != 0):
		var dv := (tgt - eye).normalized()
		var yw0 := atan2(dv.x, dv.z) + ly
		var pt0 := clampf(asin(clampf(dv.y, -1, 1)) + lp, -1.2, 1.2)
		tgt = eye + Vector3(sin(yw0) * cos(pt0), sin(pt0), cos(yw0) * cos(pt0)) * 20.0
	if free_cam != null:
		eye = free_cam[0]
		tgt = free_cam[1]
		up = Vector3.UP
	snap = false
	cam.fov = rad_to_deg(fovy)
	cam.near = near
	if eye.distance_to(tgt) > 0.01:
		cam.look_at_from_position(eye, tgt, up)
	if LR.traffic:
		LR.traffic.shake_cam(cam)
	if LR.derail:
		LR.derail.shake_cam(cam)

func _ts_eye(ss: float, side: int, upx: float) -> Vector3:
	var tr := LR.track
	var out := 4.5 if tr.in_flag(ss, Track.F_BRIDGE) else 10.0
	if not lanes.is_empty():
		out = minf(out, _lane(ss, side) - 2.0)
	var F := tr.fr_s(ss, side * out, 0)
	var ty := tr.at(ss).y
	var gy := maxf(tr.height_at(F.origin.x, F.origin.z), ty)
	return Vector3(F.origin.x, maxf(gy + 1.8, ty + 3.2) + upx, F.origin.z)

## how far the open street reaches beside the track at s, on the right (side 1) or the left (-1)
func _lane(at_s: float, side: float) -> float:
	var k := clampi(int(at_s / 4.0), 0, lanes.size() / 2 - 1) * 2
	return lanes[k + 1] if side > 0 else lanes[k]

## a place for the outside camera in a line that runs between houses (SITES.lanes: Lisbon): the nearest one to `want`
## that is in the street and sees the tram, drawn in along the way there if a corner is in between
func _in_street(want: Vector3, tgt: Vector3) -> Vector3:
	var p := _pull_in(want)
	for n in 5:
		var clear := true
		for f in [0.25, 0.5, 0.75]:
			var q := p.lerp(tgt, f)
			if q.distance_squared_to(_pull_in(q)) > 0.3:
				clear = false
				break
		if clear:
			break
		p = _pull_in(p.lerp(tgt, 0.22))
	return p

func _pull_in(p: Vector3) -> Vector3:
	var tr := LR.track
	var bs := s
	var bd := 1e12
	for pass_n in 2:   # the nearest point of the line: every 8 m, then closely round the best
		var mid := s if pass_n == 0 else bs
		var reach := 56.0 if pass_n == 0 else 7.0
		var step := 8.0 if pass_n == 0 else 1.4
		for n in int(2.0 * reach / step) + 1:
			var k := clampf(mid - reach + n * step, 0.0, tr.L)
			var a := tr.at(k)
			var d := (a.x - p.x) * (a.x - p.x) + (a.z - p.z) * (a.z - p.z)
			if d < bd:
				bd = d
				bs = k
	var F := tr.fr_s(bs, 1.0, 0)
	var c := tr.at(bs)
	var rt := F.origin - c
	rt.y = 0.0
	rt = rt.normalized()
	var lat := (p - c).dot(rt)
	if p.y - c.y > 21.0:
		return p   # up over the roofs
	return p + rt * (clampf(lat, 2.1 - _lane(bs, -1), _lane(bs, 1) - 2.1) - lat)

## is the line from a to b above the ground all the way?
func _clear(a: Vector3, b: Vector3) -> bool:
	var tr := LR.track
	if not lanes.is_empty():   # and not through the houses
		for f in [0.2, 0.4, 0.6, 0.8]:
			var q := a.lerp(b, f)
			if q.distance_squared_to(_pull_in(q)) > 0.5:
				return false
	for k in range(1, 12):
		var p := a.lerp(b, k / 12.0)
		if tr.height_at(p.x, p.z) > p.y - 0.6:
			return false
	return true

# ---------- main step ----------
func sim_step(dt: float) -> void:
	time += dt
	physics(dt)
	if train.grip:   # the cable car's grip lever follows the grip: pulled back onto the cable, thrown forward to let go
		var lv: Node3D = train.grip.get_node("lever")
		lv.rotation.x = move_toward(lv.rotation.x, Cabs.CC_LEAN_ON if thr > 0 else Cabs.CC_LEAN_OFF, dt * 3.0)
	LR.jobs.update(dt)
	if LR.jobs.turn:
		place()
	if LR.derail:
		LR.derail.tick(dt)
	smoke_update(dt)
	if gates:
		gates.tick(dt)
	if LR.traffic:
		LR.traffic.tick(dt)
	world.tick(dt, cam.global_position if cam else Vector3.ZERO, time)
	var k := 1.0 if (not LR.jobs.turn and in_tunnel()) else 0.0
	tun = lerpf(tun, k, 1 - exp(-dt * 3))
	world.set_tunnel(tun)

func _process(dt: float) -> void:
	if not running:
		return
	dt = minf(dt, 0.05)
	if not paused:
		sim_step(dt)
		LR.sfx.update(dt)
		LR.hud.update_hud()
	update_cam(dt)
	smoke_draw()

## Drag a finger on the scene to look around (orbit outside, pan and tilt in the cab and trackside views); pinch to zoom.
func _input(ev: InputEvent) -> void:
	if not running or paused:
		return
	if ev is InputEventScreenTouch:
		if ev.pressed:
			if not LR.hud.is_over_control(ev.position):
				touches[ev.index] = ev.position
				pinch = 0.0
		else:
			touches.erase(ev.index)
			pinch = 0.0
	elif ev is InputEventScreenDrag and touches.has(ev.index):
		touches[ev.index] = ev.position
		if touches.size() >= 2:
			var k: Array = touches.keys()
			var dd: float = touches[k[0]].distance_to(touches[k[1]])
			if pinch > 0:
				cdist = clampf(cdist * pinch / maxf(dd, 1), 8, 120)
			pinch = dd
			return
		var r: Vector2 = ev.relative
		if cam_mode == 1 or cam_mode == 3:
			cy = clampf(cy - r.x * 0.005, -2.8, 2.8)
			cp = clampf(cp - r.y * 0.004, -0.9, 0.7)
		elif cam_mode == 0 and not in_tun:
			yaw -= r.x * 0.006
			pitch = clampf(pitch + r.y * 0.004, 0.02, 1.35)
		else:
			ly -= r.x * 0.005
			lp = clampf(lp - r.y * 0.004, -0.9, 0.9)

func _unhandled_input(ev: InputEvent) -> void:
	if not running or paused:
		return
	if ev is InputEventMouseButton and ev.pressed:
		if ev.button_index == MOUSE_BUTTON_WHEEL_UP:
			cdist = clampf(cdist * 0.9, 8, 120)
		elif ev.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			cdist = clampf(cdist * 1.1, 8, 120)
	elif ev is InputEventKey and ev.pressed and not ev.echo:
		match ev.keycode:
			KEY_H: LR.sfx.horn_tap()
			KEY_C: LR.hud.set_cam((cam_mode + 1) % 3)
			KEY_R: LR.hud.toggle_dir()
			KEY_ENTER: LR.jobs.press_action()
			KEY_W, KEY_UP: LR.hud.set_lever(thr + 0.25)
			KEY_S, KEY_DOWN: LR.hud.set_lever(thr - 0.25)
			KEY_SPACE: LR.hud.brake(true)
	elif ev is InputEventKey and not ev.pressed and ev.keycode == KEY_SPACE:
		LR.hud.brake(false)

## the graphics setting changed while driving
func apply_quality() -> void:
	cam.far = Settings.pick(3500.0, 4200.0, 5000.0) * maxf(Weather.vis_k(), 0.6)
	if train:
		for v in train.vehs:
			if v.fine and not (v.cabin and v.cabin.visible and not LR.open_cab()):
				v.fine.visible = LR.quality >= 1
	smk_cap = Settings.pick(90, 150, SMK_N)
