class_name Traffic
extends Node3D
## The City Circle's road traffic: cars driving the lanes round the route and across it, the other trams (W and G
## classes the other way round the inner track, and up and down William, Elizabeth and Swanston Streets across the
## route, calling at their stops), the traffic lights they and the tram obey, and what happens when the tram runs a red light into them.
##  - Lanes (exported from melbourne.js) are polylines. The two lanes round the route are loops; the cross-street lanes
##    run past one intersection, and a T-junction's turning lanes join a loop when their turn is done.
##  - Each intersection cycles: the route's green, amber, all red, then the cross street's green, amber, all red.
##  - A car follows the one ahead (a simple intelligent-driver model), stops for its red or amber light, and waits
##    while the tram is across its path. It can't always stop for a tram that comes through on red: then they collide.
##  - A crash turns the car into a rigid body, knocks it away from the tram, stops the tram, and ends the run: the
##    driver restarts from the last stop.

const VMAX := 11.5          # 40 km/h in the CBD, a little over
const AMAX := 2.0
const BCOMF := 3.0
const GAP0 := 2.2
const HEAD_T := 1.1
const CAR_W := 1.9
const TRAM_W := 2.7
const BOX := 30.0          # an intersection, stop line to the far side
const KEYS := ["sedan", "hatch", "suv", "ute", "van"]

var T: Dictionary
var lanes: Array = []    # {p: PackedVector3Array, cum: PackedFloat32Array, L, loop, xs, join, cars: Array, spawn_t}
var xings: Array = []    # {name, s0, s1, stop, sc, off, ran}
var cars: Array = []
var t := 0.0
var step_dt := 0.016
var cyc := 48.0
var frame := 0
# worked out once a frame for all the cars: each intersection's light for the route and the cross street, and whether the tram is in it
var now_m := PackedInt32Array()
var now_c := PackedInt32Array()
var now_in := PackedByteArray()
var made := 0            # how many vehicles have been made (spreads the far ones' turns over the frames)
const FAR := 150.0       # beyond this from both the camera and the tram a car is worked out every FAR_N-th frame only
const FAR_N := 5
var meshes := {}         # car key -> [body mesh, glass mesh, length]
var lamp_mm: Array = []  # MultiMesh per colour: red, amber, green
var heads: Array = []
var head_state: PackedInt32Array
var crash = null         # {t, car, body, name, shown}
var shake := 0.0
var last := 0            # the last stop the tram served
var warned := {}
var ground: StaticBody3D
var pitch := false       # hill streets (San Francisco): the cars tilt with the road

func setup(d: Dictionary) -> void:
	T = d
	LR.traffic = self
	cyc = float(T.cyc)
	pitch = bool(T.get("pitch", false))
	for x in T.xings:
		xings.append({"name": x.name, "s0": float(x.s0), "s1": float(x.s1), "stop": float(x.stop), "back": float(x.get("back", x.stop)), "sc": float(x.sc), "off": float(x.off), "ran": false,
			"br": bool(x.get("br", false)), "pseudo": bool(x.get("pseudo", false))})
	for l in T.lanes:
		var p := PackedVector3Array()
		var a: Array = l.p
		for k in range(0, a.size(), 3):
			p.append(Vector3(a[k], a[k + 1], a[k + 2]))
		var cum := PackedFloat32Array([0.0])
		for k in range(1, p.size()):
			cum.append(cum[k - 1] + Vector2(p[k].x - p[k - 1].x, p[k].z - p[k - 1].z).length())
		var L: float = cum[cum.size() - 1]
		if l.loop:
			L += Vector2(p[0].x - p[p.size() - 1].x, p[0].z - p[p.size() - 1].z).length()
		lanes.append({"p": p, "cum": cum, "L": L, "loop": bool(l.loop), "xs": l.xs, "join": l.join, "cars": [], "spawn_t": randf() * 6.0,
			"tram": bool(l.get("tram", false)), "train": bool(l.get("train", false)), "gap": float(l.get("gap", 0.0)), "v": float(l.get("v", 0.0)), "stops": l.get("stops", []), "next": l.get("next", null), "mix": bool(l.get("mix", false))})
	_car_meshes()
	_lamps()
	ground = StaticBody3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = WorldBoundaryShape3D.new()
	ground.add_child(cs)
	ground.process_mode = Node.PROCESS_MODE_DISABLED
	add_child(ground)
	populate()

func _car_meshes() -> void:
	var pk := LR.veh_pack
	var V: Dictionary = pk.meta.vehicles
	for k in KEYS:
		for c in 8:
			var key := "car|%s|%d" % [k, c]
			if not V.has(key):
				continue
			var d: Dictionary = V[key]
			var b := LRData.mesh(pk, pk.meta.meshes[int(d.body)])
			var gl = LRData.mesh(pk, pk.meta.meshes[int(d.glass)]) if int(d.glass) >= 0 else null
			meshes[key] = [b, gl, float(d.len)]

## the lamps of every signal head: three MultiMeshes (red, amber, green), an instance per head, hidden by scaling to 0
func _lamps() -> void:
	for h in T.heads:
		heads.append({"k": int(h.k), "g": h.g, "p": Vector3(h.p[0], h.p[1], h.p[2]), "n": Vector3(h.n[0], 0, h.n[1])})
	head_state.resize(heads.size())
	head_state.fill(-1)
	var cols := [Color(1.0, 0.12, 0.08), Color(1.0, 0.62, 0.05), Color(0.2, 1.0, 0.45)]
	for i in 3:
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.albedo_color = cols[i] * 1.6
		var q := SphereMesh.new()
		q.radius = 0.1
		q.height = 0.2
		q.radial_segments = 12
		q.rings = 4
		q.material = m
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = q
		mm.instance_count = heads.size()
		var mi := MultiMeshInstance3D.new()
		mi.multimesh = mm
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.custom_aabb = AABB(Vector3(-1e5, -1e3, -1e5), Vector3(2e5, 2e3, 2e5))
		add_child(mi)
		lamp_mm.append(mm)
	for k in heads.size():
		for i in 3:
			lamp_mm[i].set_instance_transform(k, Transform3D(Basis().scaled(Vector3.ZERO), heads[k].p))

# ---------- the lights ----------
## 0 green, 1 amber, 2 red, for the route ('m') or the cross street ('c') at intersection k
func light(k: int, g: String) -> int:
	if g == "n":
		return 0   # a give-way place: no lights, only the tram
	var ph := fposmod(t + float(xings[k].off), cyc)
	if g == "m":
		return 0 if ph < T.green[1] else (1 if ph < T.amber[1] else 2)
	return 0 if ph >= T.cgreen[0] and ph < T.cgreen[1] else (1 if ph >= T.camber[0] and ph < T.camber[1] else 2)

func _look_round() -> void:
	var n := xings.size()
	now_m.resize(n)
	now_c.resize(n)
	now_in.resize(n)
	for k in n:
		now_m[k] = light(k, "m")
		now_c[k] = light(k, "c")
		now_in[k] = 1 if tram_in(k) else 0

func _draw_lamps() -> void:
	for k in heads.size():
		var h: Dictionary = heads[k]
		var st := now_m[h.k] if h.g == "m" else now_c[h.k]
		if st == head_state[k]:
			continue
		var old := head_state[k]
		head_state[k] = st
		if old >= 0:
			lamp_mm[2 - old].set_instance_transform(k, Transform3D(Basis().scaled(Vector3.ZERO), h.p))
		var lp: Vector3 = h.p + h.n * 0.33 + Vector3(0, [-0.33, 0.0, 0.33][st], 0)
		lamp_mm[2 - st].set_instance_transform(k, Transform3D(Basis(), lp))

# ---------- the tram ----------
func _unwrap(s: float, ref: float) -> float:
	var L := LR.track.L
	return ref + fposmod(s - ref + L / 2, L) - L / 2

## is the tram on the Nicholson St branch (its s is then the branch's)?
func _on_br() -> bool:
	return LR.branch != null and LR.branch.on_branch()

## is the tram across intersection k (any part of it between the kerbs)?
func tram_in(k: int) -> bool:
	var x: Dictionary = xings[k]
	if x.br != _on_br():
		return false
	var f := _unwrap(LR.game.s, x.sc)
	var r := f - LR.game.dir * LR.game.train.length
	return maxf(f, r) > x.s0 - 1.0 and minf(f, r) < x.s1 + 1.0

## is the cable car coming up to give-way place k (within 35 m of it)? The cars at the stop signs let it by.
func tram_near(k: int) -> bool:
	var x: Dictionary = xings[k]
	var f := _unwrap(LR.game.s, x.sc)
	return f > x.s0 - 35.0 and f < x.s1 + 1.0 and absf(LR.game.v) > 0.3

## the next light ahead of the tram within d metres: [k, distance to its stop line] or []
func light_ahead(d := 80.0) -> Array:
	var best := []
	var bd := d
	var ob := _on_br()
	for k in xings.size():
		var x: Dictionary = xings[k]
		if x.pseudo or x.br != ob:
			continue
		var r := _to_line(x)
		if r < bd:
			bd = r
			best = [k, r]
	return best

## how far ahead of the tram the stop line at x is, whichever way it runs (a line worked both ways has one each side)
func _to_line(x: Dictionary) -> float:
	if LR.game.dir < 0:
		return fposmod(LR.game.s - x.back, LR.track.L)
	return fposmod(x.stop - LR.game.s, LR.track.L)

func red_ahead() -> bool:
	var a := light_ahead(60.0)
	return not a.is_empty() and light(a[0], "m") != 0

# ---------- cars ----------
func populate() -> void:
	for c in cars:
		if c.node:
			c.node.queue_free()
	cars.clear()
	for L in lanes:
		L.cars = []
		if L.tram:
			# trams: a W or a G every 500-700 m round the inner track, one now and then on the cross streets
			if L.loop:
				var d0 := randf() * 300.0
				while d0 < L.L - 200.0:
					_spawn_tram(L, d0)
					d0 += 500.0 + randf() * 200.0
			elif L.mix:   # the other track: more 28s, and the cars that share it
				_fill_mix(L)
			elif L.v > 0.0:   # a main line's other track: a train every few kilometres, at speed
				var dt := 1500.0 + randf() * 2500.0
				while dt < L.L - 1500.0:
					_spawn_tram(L, dt).v = L.v * 0.9
					dt += 6500.0 + randf() * 2000.0
			else:
				_spawn_tram(L, 60.0 + randf() * (L.L - 300.0))
			L.spawn_t = 20.0 + randf() * 40.0
			continue
		var step: float = L.gap if L.gap > 0.0 else (55.0 if L.loop else 34.0)
		var d := randf() * step
		while d < L.L - 8.0:
			if not L.loop and randf() < 0.4:
				d += step
				continue
			_spawn(L, d, (L.v if L.v > 0.0 else VMAX) * 0.6)
			d += step * (0.7 + randf() * 0.7)

## a track shared by trams and cars: a tram every 300 m or so, three or four cars between
func _fill_mix(L: Dictionary) -> void:
	var d := 20.0 + randf() * 60.0
	var k := randi() % 5
	while d < L.L - 25.0:
		if k % 5 == 0:
			_spawn_tram(L, d)
		else:
			_spawn(L, d, VMAX * 0.5)
		k += 1
		d += 45.0 + randf() * 40.0

func _spawn(L: Dictionary, d: float, v: float) -> Dictionary:
	var keys := meshes.keys()
	var key: String = keys[randi() % keys.size()]
	var m: Array = meshes[key]
	var n := Node3D.new()
	var b := MeshInstance3D.new()
	b.mesh = m[0]
	n.add_child(b)
	if m[1] != null:
		var gl := MeshInstance3D.new()
		gl.mesh = m[1]
		gl.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		n.add_child(gl)
	add_child(n)
	var c := {"lane": L, "d": d, "v": v, "len": m[2], "node": n, "vmax": (L.v if L.v > 0.0 else VMAX) * (0.85 + randf() * 0.25), "wait": 0.0, "honk": 0.0, "pos": Vector3.ZERO, "fw": Vector3.FORWARD, "acc": 0.0, "far": false, "id": made}
	made += 1
	L.cars.append(c)
	cars.append(c)
	_place(c)
	return c

## a Z or a G class tram: its sections (the G's three, joined) follow one another along the lane
const TRAM_KEYS := [["zclass"], ["gclass", "gmid_gclass", "rearcab_gclass"]]   # Z3s and G classes (W8s run only on the City Circle itself)
const TRAM_GAP := 0.35
func _spawn_tram(L: Dictionary, d: float) -> Dictionary:
	var pk := LR.veh_pack
	var V: Dictionary = pk.meta.vehicles
	var keys: Array = T.train_keys if L.train else (T.tram_keys if T.has("tram_keys") else TRAM_KEYS[randi() % 2])   # (Chicago: trains on the Loop's inner track and the Red Line)
	var n := Node3D.new()
	n.top_level = true
	var secs: Array = []
	var tot := 0.0
	for k in keys:
		if not V.has(k):
			continue
		var v := Train.Veh.new(pk, V[k])
		v.blob.visible = false
		n.add_child(v)
		v.top_level = true
		secs.append(v)
		tot += v.len + TRAM_GAP
	add_child(n)
	var g: bool = keys[0] == "gclass"
	var c := {"lane": L, "d": d + tot, "v": 0.0, "len": tot, "node": n, "secs": secs, "tram": true,
		"vmax": L.v if L.v > 0.0 else (15.0 if L.train else (12.5 if g else (9.0 if pitch else 11.5))) * (0.9 + randf() * 0.15), "wait": 0.0, "honk": 0.0, "pos": Vector3.ZERO, "fw": Vector3.FORWARD,
		"dwell": 0.0, "served": -1e9, "rev": false, "term": 0.0, "acc": 0.0, "far": false, "id": made}
	made += 1
	L.cars.append(c)
	cars.append(c)
	_place_tram(c)
	return c

func _place_tram(c: Dictionary) -> void:
	var off := 0.0
	var secs: Array = c.secs.duplicate()
	if c.rev:
		secs.reverse()   # driven from the other end: the sections in the other order, each turned round
	for v in secs:
		var qa := at(c.lane, c.d - off)
		var qb := at(c.lane, c.d - off - v.len)
		var a: Vector3 = qa[0]
		var b: Vector3 = qb[0]
		var fw := (a - b).normalized() if a.distance_squared_to(b) > 0.01 else Vector3(qa[1])
		v.global_transform = Transform3D(Basis.looking_at(fw if c.rev else -fw, Vector3.UP), (a + b) / 2 - Vector3(0, 0.02, 0))
		off += v.len + TRAM_GAP
	c.pos = secs[0].global_position
	c.fw = secs[0].global_transform.basis.z * (-1.0 if c.rev else 1.0)

## at the end of a cross-street line: the driver changes ends and the tram sets off back down the other track
## (once it has stood a while, the other track's start is clear, and nobody is close enough to see it hop across)
func _terminus(c: Dictionary, L: Dictionary, cam: Vector3, dt: float) -> void:
	if c.d < L.L - 2.5 or c.v > 0.3:
		c.term = 0.0
		return
	c.term += dt
	if L.next == null or c.term < 20.0:
		return
	var N: Dictionary = lanes[int(L.next)]
	for o in N.cars:
		if o.d - o.len < c.len + 6.0:
			return
	if c.pos.distance_to(cam) < (700.0 if L.v > 50.0 else 70.0) and c.term < 120.0:
		return
	_drop(L.cars, c)
	c.lane = N
	c.d = c.len + 0.5
	c.v = 0.0
	c.term = 0.0
	c.served = -1e9
	c.rev = not c.rev
	N.cars.append(c)
	_place_tram(c)

## the tram ran into another tram: both stop where they are
func _crash_tram(c: Dictionary, _v) -> void:
	var g := LR.game
	c.v = 0.0
	g.v *= 0.2
	g.lock = true
	g.thr = 0.0
	LR.hud.set_lever(0)
	shake = 1.2
	LR.sfx.play("crash", 1.0)
	LR.sfx.horn_off()
	crash = {"t": 0.0, "body": null, "name": _xing_name_near(c.pos), "shown": false}

func _remove(c: Dictionary) -> void:
	_drop(c.lane.cars, c)
	_drop(cars, c)
	if c.node:
		c.node.queue_free()

func at(L: Dictionary, d: float) -> Array:
	var p: PackedVector3Array = L.p
	var cum: PackedFloat32Array = L.cum
	var n := p.size()
	if L.loop:
		d = fposmod(d, L.L)
	else:
		d = clampf(d, 0.0, cum[n - 1])
	var i := cum.bsearch(d, false) - 1
	i = clampi(i, 0, n - 1)
	var j := i + 1
	var a := p[i]
	var b: Vector3
	var seg: float
	if j >= n:
		if not L.loop:
			return [a, (a - p[i - 1]).normalized()]
		b = p[0]
		seg = L.L - cum[i]
	else:
		b = p[j]
		seg = cum[j] - cum[i]
	var f := clampf((d - cum[i]) / maxf(seg, 0.001), 0.0, 1.0)
	return [a.lerp(b, f), (b - a).normalized()]

func _place(c: Dictionary) -> void:
	var q := at(c.lane, c.d - c.len / 2)
	var pos: Vector3 = q[0]
	var fw: Vector3 = q[1]
	if not pitch:
		fw.y = 0
	fw = fw.normalized()
	c.pos = pos
	c.fw = fw
	c.node.transform = Transform3D(Basis.looking_at(-fw, Vector3.UP), pos)

## how far the car can go before it must stop: the car ahead, its light, the tram across its way, a merge
func _limit(c: Dictionary, idx: int) -> float:
	var L: Dictionary = c.lane
	var lim := 1e9
	if L.mix:
		lim = L.L + GAP0 - 0.5 - c.d
	if c.get("tram", false):
		if not L.loop:
			lim = L.L + GAP0 - 0.5 - c.d   # the end of the line (the following model stops GAP0 short of its limit)
		# its next stop: pull up at it, wait while the passengers get on and off, then on
		for sd in L.stops:
			var dist: float = float(sd) - c.d
			if L.loop:
				dist = fposmod(dist + 3.0, L.L) - 3.0
			if dist > -1.5 and dist < 60.0 and absf(float(sd) - float(c.served)) > 1.0:
				if dist < 1.5 and c.v < 0.3:
					c.dwell += step_dt
					if c.dwell > 14.0:
						c.served = float(sd)
						c.dwell = 0.0
					else:
						lim = minf(lim, 0.0)
				else:
					lim = minf(lim, dist + GAP0)
				break
	var cs: Array = L.cars
	var gap_ahead := 1e9
	var ahead_v := 99.0
	if cs.size() > 1:
		var ahead: Dictionary = cs[(idx + 1) % cs.size()]
		if ahead != c:
			var gap: float = ahead.d - ahead.len - c.d
			if L.loop:
				gap = fposmod(gap, L.L)
			elif idx + 1 >= cs.size():
				gap = 1e9
			lim = minf(lim, gap)
			gap_ahead = gap
			ahead_v = ahead.v
	var cd: float = c.d
	for x in L.xs:
		var dist: float = x[1] - cd
		if L.loop:
			dist = fposmod(dist + 3.0, L.L) - 3.0
		var b0: float = x[3]
		var near := dist >= -2.0 and dist <= 70.0
		var before := b0 >= 0.0 and cd < b0 + 0.5 and b0 - cd < 70.0
		if not near and not before:
			continue
		var k := int(x[0])
		if near:
			var st: int = 0 if x[2] == "n" else (now_m[k] if x[2] == "m" else now_c[k])
			var go: bool = st == 0 or (st == 1 and dist < c.v * c.v / (2.0 * BCOMF) + 1.0)
			if not go and dist > -1.0:
				lim = minf(lim, dist)
			# a merge onto the lane round the route: wait at the line for a gap
			if go and L.join != null and x == L.xs[L.xs.size() - 1] and dist > -1.0 and dist < 8.0 and not _gap_ok(L.join):
				lim = minf(lim, dist)
		# keep the intersection clear: don't go in unless there is room beyond it for the whole vehicle
		if x[2] != "n" and dist > -1.0 and dist < 40.0 and gap_ahead < 1e8 and gap_ahead < dist + BOX + c.len + 2.0 and ahead_v < 3.0:
			lim = minf(lim, dist)
		if before and (now_in[k] == 1 or (pitch and x[2] == "n" and tram_near(k))):
			lim = minf(lim, b0 - 1.0 - cd)
	return lim

func _gap_ok(j: Array) -> bool:
	var R: Dictionary = lanes[int(j[0])]
	var jd: float = j[1]
	for o in R.cars:
		var r: float = fposmod(o.d - jd + R.L / 2, R.L) - R.L / 2
		if r > -22.0 and r < 9.0:
			return false
	return true

func _drive(c: Dictionary, idx: int, dt: float) -> void:
	var s := maxf(_limit(c, idx), 0.0)
	var v: float = c.v
	var v0: float = c.vmax
	var sstar := GAP0 + v * HEAD_T + v * v / (2.0 * sqrt(AMAX * BCOMF)) * 0.5
	var a := AMAX * (1.0 - pow(v / v0, 4.0) - pow(sstar / maxf(s, 0.1), 2.0))
	a = clampf(a, -8.0, AMAX)
	if s < 0.3:
		a = minf(a, -v / maxf(dt, 0.01))
	c.v = maxf(0.0, v + a * dt)
	c.d += c.v * dt
	if c.lane.loop and c.d >= c.lane.L:
		c.d -= c.lane.L   # round the loop again (the lane's order is by position)

func tick(dt: float) -> void:
	t += dt
	step_dt = dt
	_look_round()
	_draw_lamps()
	if crash != null:
		_crash_step(dt)
		return
	var cam := LR.game.cam.global_position if LR.game and LR.game.cam else Vector3.ZERO
	frame += 1
	for L in lanes:
		var cs: Array = L.cars
		# in order of position: nearly always so already (nobody overtakes), but for one joining or coming round the loop
		for i in range(1, cs.size()):
			if cs[i].d < cs[i - 1].d:
				cs.sort_custom(func(a, b): return a.d < b.d)
				break
		for i in cs.size():
			var c: Dictionary = cs[i]
			c.acc += dt
			if c.far and (frame + c.id) % FAR_N != 0:
				continue
			step_dt = c.acc
			_drive(c, i, c.acc)
			c.acc = 0.0
		# off the end of a lane: on round the route after a turn, or gone up the cross street
		if not L.loop:
			for c in cs.duplicate():
				if L.mix:   # the end of a shared track: off it when nobody is near enough to see, and another at its start
					if c.d > L.L - 6.0 and c.v < 0.4 and c.pos.distance_to(cam) > 130.0:
						_remove(c)
					continue
				if c.get("tram", false):
					_terminus(c, L, cam, dt)
					continue
				if c.d > L.L - 0.5:
					if L.join != null:
						var R: Dictionary = lanes[int(L.join[0])]
						_drop(L.cars, c)
						c.lane = R
						c.d = float(L.join[1]) + (c.d - L.L) + 0.5
						R.cars.append(c)
						_trim(R, cam)
					else:
						_remove(c)
			# new cars (and trams) come in at the far end of the cross streets, out of sight
			L.spawn_t -= dt
			if L.mix:
				if L.spawn_t <= 0.0:
					L.spawn_t = 9.0 + randf() * 8.0
					var q0: Vector3 = L.p[0]
					if q0.distance_to(cam) > 130.0 and cs.size() < int(L.L / 60.0) and (cs.is_empty() or cs[0].d - cs[0].len > 14.0):
						if randi() % 5 == 0:
							_spawn_tram(L, 0.0)
						else:
							_spawn(L, 5.0, VMAX * 0.5)
				continue
			if L.spawn_t <= 0.0:
				L.spawn_t = (45.0 + randf() * 50.0) if L.tram else (4.0 + randf() * 6.0) * (maxf(L.gap, 34.0) / 34.0)
				var p0: Vector3 = L.p[0]
				var free := true
				for c in L.cars:
					if c.d < (40.0 if L.tram else 14.0):
						free = false
				if free and not L.tram and p0.distance_to(cam) > 90.0:
					if cars.size() < 330:
						_spawn(L, 0.0, VMAX * 0.8)
	var tram: Vector3 = LR.game.train.vehs[0].global_position
	for c in cars:
		if c.acc > 0.0:
			continue   # not its turn: it hasn't moved
		var d2: float = c.pos.distance_squared_to(cam)
		c.far = d2 > FAR * FAR and not (c.lane.v > 50.0 and d2 < 1200.0 * 1200.0) and c.pos.distance_squared_to(tram) > FAR * FAR
		if c.node.visible != (d2 < 600.0 * 600.0):
			c.node.visible = not c.node.visible
		if c.node.visible:
			if c.get("tram", false):
				_place_tram(c)
			else:
				_place(c)
		else:
			var q := at(c.lane, c.d - c.len / 2)
			c.pos = q[0]
	_tram_vs_cars(dt)
	_red_lights()

## keep the lanes round the route from filling up as the turning cars join: drop one out of sight
func _trim(R: Dictionary, cam: Vector3) -> void:
	if R.cars.size() <= int(R.L / 70.0):
		return
	for o in R.cars:
		if o.pos.distance_to(cam) > 300.0:
			_remove(o)
			return

# ---------- the tram and the red lights ----------
func _red_lights() -> void:
	var g := LR.game
	var ob := _on_br()
	for k in xings.size():
		var x: Dictionary = xings[k]
		if x.pseudo or x.br != ob:
			continue
		var r := _to_line(x)
		# the warning as the tram comes up to a red light
		if r > 8.0 and r < 55.0 and light(k, "m") == 2 and absf(g.v) > 3.0 and not warned.get(k, false):
			warned[k] = true
			LR.hud.toast("Red light at %s – stop at the line!" % x.name)
		if r > 60.0 and r < 200.0:
			warned[k] = false
		# through the line on red
		var past := fposmod(-r, LR.track.L)
		if past < 2.0 and absf(g.v) > 0.5:
			if not x.ran and light(k, "m") == 2:
				x.ran = true
				LR.hud.toast("You ran the red light at %s!" % x.name)
				LR.sfx.play("sad")
		elif past > 30.0 and past < 200.0:
			x.ran = false

## the tram's sections and the cars as rectangles on the ground: any overlap is a crash
func _tram_vs_cars(_dt: float) -> void:
	if T.get("ell", false):
		return   # Chicago: the traffic runs in the streets under the L
	var tv: Array = LR.game.train.vehs
	var tf: Vector3 = tv[0].global_position
	for c in cars:
		if c.far or c.lane.mix or c.pos.distance_squared_to(tf) > 90.0 * 90.0:   # (a shared other track: they pass each other)
			continue
		for v in tv:
			var M: Transform3D = v.global_transform
			if c.get("tram", false):
				if c.lane.loop:
					continue   # the other track round the route: they pass each other
				for sec in c.secs:
					var S: Transform3D = sec.global_transform
					if _obb(M.origin, M.basis.z, v.len, TRAM_W, S.origin, S.basis.z, sec.len, TRAM_W):
						_crash_tram(c, v)
						return
			elif _obb(M.origin, M.basis.z, v.len, TRAM_W, c.pos + c.fw * 0.0, c.fw, c.len, CAR_W):
				_crash(c, v)
				return

func _obb(pa: Vector3, fa: Vector3, la: float, wa: float, pb: Vector3, fb: Vector3, lb: float, wb: float) -> bool:
	var A := Vector2(fa.x, fa.z).normalized()
	var B := Vector2(fb.x, fb.z).normalized()
	var d := Vector2(pb.x - pa.x, pb.z - pa.z)
	for ax in [A, A.orthogonal(), B, B.orthogonal()]:
		var ra := absf(ax.dot(A)) * la / 2 + absf(ax.dot(A.orthogonal())) * wa / 2
		var rb := absf(ax.dot(B)) * lb / 2 + absf(ax.dot(B.orthogonal())) * wb / 2
		if absf(ax.dot(d)) > ra + rb:
			return false
	return true

func _xing_name_near(p: Vector3) -> String:
	var best := ""
	var bd := 1e9
	for x in xings:
		var q := LR.track.at(x.sc)
		var d := q.distance_to(p)
		if d < bd:
			bd = d
			best = x.name
	return best

func _crash(c: Dictionary, v) -> void:
	var g := LR.game
	_place(c)
	c.node.visible = true
	var fw: Vector3 = g.train.vehs[0].global_transform.basis.z * float(g.dir)
	var vt := fw * g.v
	var vc: Vector3 = c.fw * c.v
	# the car becomes a rigid body: pushed on by the heavy tram, spun round
	# first move the car out of the tram's way: ahead of the nose if it was hit head-on, else out to the side
	var rel: Vector3 = c.pos - v.global_position
	var along := rel.dot(fw)
	var lat := fw.cross(Vector3.UP)
	var out := fw if along > v.len / 2 - 1.0 else lat * (signf(rel.dot(lat)) if absf(rel.dot(lat)) > 0.05 else 1.0)
	for k in 40:
		var hit := false
		for tv in g.train.vehs:
			if _obb(tv.global_position, tv.global_transform.basis.z, tv.len, TRAM_W + 0.3, c.pos, c.fw, c.len, CAR_W):
				hit = true
		if not hit:
			break
		c.pos += out * 0.15
	c.node.global_position = c.pos
	var body := RigidBody3D.new()
	body.mass = 1400.0
	var sh := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = Vector3(CAR_W, 1.45, c.len)
	sh.shape = bs
	sh.position = Vector3(0, 0.75, 0)
	body.add_child(sh)
	add_child(body)
	body.global_transform = c.node.global_transform
	c.node.reparent(body, true)
	var side := signf((c.pos - v.global_position).dot(fw.cross(Vector3.UP))) if (c.pos - v.global_position).length() > 0.1 else 1.0
	# a heavy tram shoves a car along at little more than its own speed, and the tyres scrub it to a stop within a few
	# metres: the shove is capped and the body damped hard
	var vs := vt.normalized() * minf(absf(g.v) * 0.8, 7.0) if vt.length() > 0.1 else Vector3.ZERO
	var push := vs + vc * 0.25 - fw.cross(Vector3.UP) * side * minf(1.5, 0.5 + absf(g.v) * 0.1) + Vector3(0, 0.4, 0)
	body.linear_velocity = push
	body.angular_velocity = Vector3(randf_range(-0.2, 0.2), side * minf(2.2, 0.8 + absf(g.v) * 0.12), randf_range(-0.25, 0.25))
	body.linear_damp = 1.0
	body.angular_damp = 2.0
	var pm := PhysicsMaterial.new()
	pm.friction = 0.9
	pm.bounce = 0.05
	body.physics_material_override = pm
	ground.position = Vector3(c.pos.x, c.pos.y, c.pos.z)
	ground.process_mode = Node.PROCESS_MODE_INHERIT
	# the tram stands in the way too
	for tv in g.train.vehs:
		var sb := StaticBody3D.new()
		var cs := CollisionShape3D.new()
		var b2 := BoxShape3D.new()
		b2.size = Vector3(TRAM_W, 3.2, tv.len)
		cs.shape = b2
		cs.position = Vector3(0, 1.7, 0)
		sb.add_child(cs)
		add_child(sb)
		sb.global_transform = tv.global_transform
		sb.add_to_group("tram_block")
	_drop(c.lane.cars, c)
	_drop(cars, c)
	c.node = null
	g.v *= 0.35
	g.lock = true
	g.thr = 0.0
	LR.hud.set_lever(0)
	shake = 1.0
	LR.sfx.play("crash", 1.0)
	LR.sfx.horn_off()
	crash = {"t": 0.0, "body": body, "name": _xing_name_near(c.pos), "shown": false}

func _crash_step(dt: float) -> void:
	crash.t += dt
	var g := LR.game
	g.v = move_toward(g.v, 0.0, dt * 6.0)
	shake = maxf(0.0, shake - dt * 1.6)
	if crash.t > 1.8 and not crash.shown:
		crash.shown = true
		var st: Dictionary = LR.world.stations[last]
		if LR.job.get("id", "") == "sanfrancisco":
			LR.jobs.set_obj("Crash! The cable car hit a car at %s." % crash.name, null)
		else:
			LR.jobs.set_obj("Crash! The tram ran the red light at %s." % crash.name, null)
		LR.hud.show_mission(30)
		LR.jobs.show_action("Start again from " + st.name, func(): LR.hud.fade("Back to %s…" % st.name, restart))

## the camera's jolt in a crash
func shake_cam(cam: Camera3D) -> void:
	if shake <= 0.0:
		return
	var k := shake * shake * 0.25
	cam.global_position += Vector3(randf_range(-k, k), randf_range(-k, k) * 0.6, randf_range(-k, k))

func restart() -> void:
	if crash and crash.body != null and is_instance_valid(crash.body):
		crash.body.queue_free()
	for n in get_tree().get_nodes_in_group("tram_block"):
		n.queue_free()
	crash = null
	shake = 0.0
	ground.process_mode = Node.PROCESS_MODE_DISABLED
	populate()
	var j := LR.jobs
	var n := LR.world.stations.size()
	var st: Dictionary = LR.world.stations[last]
	var g := LR.game
	if LR.branch:
		LR.branch.reset()
	g.s = st.ps + st.PL - 4 if g.dir > 0 else st.ps + 4
	g.v = 0
	g.lock = false
	g.thr = 0
	j.board = null
	j.hide_action()
	if j.next != last:
		j.next = clampi(last + g.dir, 0, n - 1) if LR.job.kind == "metro" else (last + 1) % n
	g.place()
	g.snap = true
	g.ts = null
	for x in xings:
		x.ran = false
	warned.clear()
	j.next_obj()
	LR.hud.toast("Watch the lights this time!")

## take a car out of a list by identity (Array.erase compares dictionaries deeply, and a car holds its lane, which
## holds the car: the comparison recurses until it gives up)
static func _drop(a: Array, c: Dictionary) -> void:
	for i in a.size():
		if is_same(a[i], c):
			a.remove_at(i)
			return
