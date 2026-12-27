class_name Derail
extends Node
## Derailing. Every curve on the line has a top speed, worked out from how sharply it bends (the sideways
## acceleration the train can take before it climbs off the rails); go faster and the train comes off. The same goes
## for running fast through the points (the coal yard's roads, the run-round loops) and for hitting a buffer stop.
## The HUD's limit sign always shows the top speed here, or a lower one coming up within braking distance.
## Off the rails the vehicles slew outwards, jack-knife and roll over in a cloud of dust and sparks; on a bridge or
## viaduct the ones that go over the edge fall to the ground or into the water. The driver then has the train put
## back on the line a little way back.

## sideways acceleration (m/s²) at which a train comes off on a curve (cant included)
const A_OFF := {"tram": 3.8, "highspeed": 7.0}
const A_OFF_DEF := 5.9
const POINTS_V := 25.0 / 3.6    # the limit through the points and on the yard's roads
const POINTS_OFF := 45.0 / 3.6  # ... and where it comes off
const BUFFER_V := 27.0 / 3.6     # hitting the buffer stop harder than this throws the engine off the rails
const G := 9.8

var kap: PackedFloat32Array      # curvature (1/m) along the main line
var bkap: PackedFloat32Array     # ... and along a branch line (Track.br), every metre
var a_off := A_OFF_DEF
var off = null                   # the derailment: {t, kind, kmh, lim, side, shown, v0}
var vst: Array = []              # per vehicle: where it is going and how it is falling
var warned := -1e9
var warn_t := 0.0
var told_pts := 0.0
var shake := 0.0
var saved: Array = []            # the driver's job before it happened: [objective, target, slow-down message]

func setup() -> void:
	LR.derail = self
	var tr := LR.track
	a_off = float(A_OFF.get(String(LR.eng.get("fit", LR.eng.get("cat", ""))), A_OFF_DEF))
	kap.resize(tr.N)
	var w := maxi(1, int(round(9.0 / tr.ds)))
	for i in tr.N:
		var a := tr.T[tr.idx(i - w)]
		var b := tr.T[tr.idx(i + w)]
		var span := float(tr.idx(i + w) - tr.idx(i - w)) * tr.ds
		if span <= 0.0:
			kap[i] = 0.0
			continue
		kap[i] = -Vector2(a.x, a.z).normalized().angle_to(Vector2(b.x, b.z).normalized()) / span
	var sm := kap.duplicate()
	for i in tr.N:
		sm[i] = (kap[tr.idx(i - 1)] + kap[i] * 2.0 + kap[tr.idx(i + 1)]) / 4.0
	kap = sm
	for t in LR.world.sites.get("turns", []):   # the cable car's turntables: the line folds back on itself there
		for d in range(-16, 17):
			kap[tr.s_i(float(t.c) + d)] = 0.0
	if not tr.br.is_empty():
		var n := int(float(tr.br.Lb)) + 1
		bkap.resize(n)
		for i in n:
			var a := tr.br_at(i - 9.0) if i >= 9 else tr.at(float(tr.br.sp) + i - 9.0)
			var c := tr.br_at(float(i))
			var b := tr.br_at(i + 9.0)
			var da := Vector2(c.x - a.x, c.z - a.z).normalized()
			var db := Vector2(b.x - c.x, b.z - c.z).normalized()
			bkap[i] = -da.angle_to(db) / 18.0 if da.length() > 0.5 and db.length() > 0.5 else 0.0

func kappa(s: float) -> float:
	var tr := LR.track
	if not tr.br.is_empty() and _road(s) == Track.BR:
		var sp: float = tr.br.sp
		if s > sp and s <= sp + float(tr.br.Lb):
			return bkap[clampi(int(s - sp), 0, bkap.size() - 1)]
		if s > sp:
			return kap[tr.s_i(s - float(tr.br.D))]
	return kap[tr.s_i(s)]

## the road a point at s is on: the train's own, or (looking ahead from the main line) the branch the points are set for
func _road(s: float) -> int:
	var g := LR.game
	if g.train.route == Track.BR:
		return Track.BR
	var tr := LR.track
	if tr.route == Track.BR and s > float(tr.br.sp) and g.s <= float(tr.br.sp) + 1.0:
		return Track.BR
	return 0

## the speed (m/s) above which the train comes off at s
func off_v(s: float) -> float:
	var k := absf(kappa(s))
	return sqrt(a_off / k) if k > 1e-5 else 999.0

## a limit to show: a little under the speed it comes off at, in steps of 5 km/h
static func shown(v: float) -> int:
	return int(floor(v * 3.6 * 0.97 / 5.0) * 5.0)

func off_rails() -> bool:
	return off != null

## is any part of the train off the main line: in the points, on a yard road or on the run-round loop?
func in_points() -> bool:
	var g := LR.game
	var j := LR.jobs
	var tr := LR.track
	if g.train.route == Track.BR:
		if LR.branch and LR.branch.B.get("fast", false):   # high-speed points: only the curve's own limit
			return false
		# through the branch's points (its first 34 m, round the corner off La Trobe St)
		for v in g.train.vehs:
			if v.sc > float(tr.br.sp) and v.sc < float(tr.br.sp) + 34.0:
				return true
		return false
	if g.train.route == 0 and (j.ra == null or j.ra.get("auto", false)):
		return false
	for v in g.train.vehs:
		if g.train.route != 0:
			# the yard's roads: only where this road actually leaves the main line (through the points and beyond)
			if absf(tr.lat_of(v.sc, g.train.route)) > 0.5:
				return true
		else:
			var p: Vector3 = v.global_position
			var m := tr.at(v.sc)
			if Vector2(p.x - m.x, p.z - m.z).length() > 0.8:
				return true
	return false

## the limit for the HUD: [km/h, metres ahead (0 = here)]
func limit_info() -> Array:
	var g := LR.game
	var E: Dictionary = LR.eng
	var top := shown(float(E.vmax) / 0.97 + 0.01)
	if off != null:
		return [int(off.lim), 0.0]
	if in_points():
		return [int(POINTS_V * 3.6), 0.0]
	var here := 999.0
	for v in g.train.vehs:
		here = minf(here, off_v(v.sc))
	var lim := mini(top, shown(here))
	# a lower limit coming up within braking distance
	var av := absf(g.v)
	var look: float = av * av / (2.0 * maxf(float(E.brk) * 0.6, 0.4)) + 60.0
	var d := 10.0
	while d < look:
		var l2 := mini(top, shown(off_v(g.s + g.dir * d)))
		if l2 < lim and l2 < int(av * 3.6):
			return [l2, d]
		d += 10.0
	return [lim, 0.0]

func tick(dt: float) -> void:
	var g := LR.game
	var j := LR.jobs
	if off != null:
		_step(dt)
		return
	if not Settings.derail or g.auto != null or j.turn != null or (LR.traffic != null and LR.traffic.crash != null):
		return
	var av := absf(g.v)
	if in_points():
		if av > POINTS_OFF:
			derail("points", av, POINTS_V)
			return
		told_pts -= dt
		if av > POINTS_V and told_pts <= 0.0:
			LR.hud.toast("Slow down over the points: %d km/h" % int(POINTS_V * 3.6))
			told_pts = 5.0
		return
	if j.ra != null or j.cut != null:
		return
	for v in g.train.vehs:
		var ov := off_v(v.sc)
		if av > ov:
			derail("curve", av, ov, v.sc)
			return
	# a sharp curve ahead that the train is going too fast for: warn while there is still room to brake
	warn_t -= dt
	var E: Dictionary = LR.eng
	var look: float = av * av / (2.0 * maxf(float(E.brk) * 0.6, 0.4)) + 80.0
	var d := 10.0
	while d < look:
		var sa: float = g.s + g.dir * d
		var ov := off_v(sa)
		if ov < av * 1.02:
			if absf(sa - warned) > 250.0 and warn_t <= 0.0:
				warned = sa
				warn_t = 6.0
				LR.hud.toast("Sharp curve ahead: %d km/h" % shown(ov))
			break
		d += 10.0

## the train came off the rails
func derail(kind: String, v: float, lim: float, at := 0.0) -> void:
	var g := LR.game
	var j := LR.jobs
	saved = [j.obj, j.tgt, j.slow]
	var side := -signf(kappa(at)) if kind == "curve" else (1.0 if randf() < 0.5 else -1.0)
	if side == 0.0:
		side = 1.0
	off = {"t": 0.0, "kind": kind, "kmh": v * 3.6, "lim": shown(lim) if kind == "curve" else int(round(lim * 3.6)), "side": side,
		"shown": false, "v0": v}
	# how violently: the faster over the limit, the further each vehicle goes and the more of them roll over
	var sev := clampf((v - lim) / maxf(lim, 4.0) * 3.0 + 1.3, 1.3, 2.5) if kind != "buffer" else 0.9
	var n: int = g.train.vehs.size()
	vst.clear()
	for i in n:
		var veh: Train.Veh = g.train.vehs[i]   # vehs[0] stands at g.s, the leading end
		var reach := maxf(0.0, 1.0 - float(i) / maxf(3.0, n * 0.95))
		if kind == "buffer":
			reach = 1.0 if i == 0 else (0.35 if i == 1 else 0.0)
		var alt: float = 1.0 if i % 2 == 0 else -0.8   # jack-knifing: every other one kicks the other way
		var sg: float = side * (1.0 if i < 2 else alt)
		var roll_over: bool = kind != "buffer" and (i == 0 or randf() < reach * 0.45 * sev)
		vst.append({"veh": veh, "lat": sg * (2.0 + randf() * 3.0) * reach * sev,
			"yaw": sg * (0.15 + randf() * 0.45) * reach * sev * (1.0 if i % 2 == 0 else -1.0),
			"roll": -sg * (1.45 if roll_over else (0.08 + randf() * 0.25) * reach * sev),
			"pitch": randf_range(-0.06, 0.06) * reach * sev, "sink": 0.35 * reach,
			"drop": 0.0, "vy": 0.0, "fall": false, "lie": false, "spin": 0.0})
	g.lock = true
	g.thr = 0.0
	g.brk_hold = false
	LR.hud.set_lever(0)
	LR.sfx.play("derail" if kind != "buffer" else "crash", 1.0)
	LR.sfx.horn_off()
	shake = 1.6 if kind != "buffer" else 1.0
	_dust(g.train.vehs[0].global_position, 10)

func _step(dt: float) -> void:
	var g := LR.game
	off.t += dt
	g.lock = true
	g.v = move_toward(g.v, 0.0, dt * (7.0 if off.kind != "buffer" else 30.0))
	shake = maxf(0.0, shake - dt * 0.9)
	var k: float = minf(1.0, off.t / 1.1)
	var e := k * k * (3.0 - 2.0 * k)
	var tr := LR.track
	var wy: float = LR.world.water_y if LR.world else -100.0
	for st in vst:
		var v: Train.Veh = st.veh
		var t := v.global_transform
		var b := t.basis
		var p := t.origin + b.x.normalized() * float(st.lat) * e
		# over the side of a bridge or viaduct: it falls, turning over, until it hits the ground or the water
		# (anywhere the line is up in the air: a bridge, a viaduct or a high embankment's edge)
		if absf(float(st.lat)) * e > 2.4 and not st.lie and not st.fall:
			var fy := maxf(tr.height_at(p.x, p.z), wy - 1.6)
			if p.y - fy > 3.0:
				st.fall = true
		if st.fall and not st.lie:
			st.vy += G * dt
			st.drop += st.vy * dt
			st.spin = minf(1.0, st.spin + dt * 0.9)
		var floor_y: float = maxf(tr.height_at(p.x, p.z), wy - 1.6)   # in the water it sinks to its roof
		var y := p.y - float(st.sink) * e - float(st.drop)
		if st.fall and y <= floor_y + 0.2:
			y = floor_y + 0.2
			st.drop = p.y - float(st.sink) * e - y
			if not st.lie:
				st.lie = true
				shake = maxf(shake, 0.9)
				LR.sfx.play("crash", 0.8)
				_dust(Vector3(p.x, y + 1.0, p.z), 14)
		var roll: float = float(st.roll) * e + (-signf(float(st.lat)) * 1.5 * float(st.spin) if st.fall else 0.0)
		var rb := Basis(Vector3.UP, float(st.yaw) * e) * Basis(b.z.normalized(), roll) * Basis(b.x.normalized(), float(st.pitch) * e)
		v.global_transform = Transform3D(rb * b, Vector3(p.x, y, p.z))
		# dust and sparks while it ploughs along
		if absf(g.v) > 0.5 and randf() < 0.35:
			_dust(v.global_position + Vector3(randf_range(-1.5, 1.5), 0.2, randf_range(-3, 3)), 1)
			if randf() < 0.5:
				g.spawn_p(v.global_position + Vector3(randf_range(-1, 1), -0.8, randf_range(-3, 3)), Vector3(randf_range(-3, 3), 2.5 + randf() * 2, randf_range(-3, 3)),
					{"life": 0.5, "s0": 0.15, "s1": 0.05, "sh": 1.0, "a": 1.0, "g": 9.8, "tint": 0.0})
	if off.t > 2.4 and not off.shown:
		off.shown = true
		var why := ""
		match String(off.kind):
			"curve": why = "Derailed! You took the curve at %d km/h: the limit there is %d km/h." % [int(off.kmh), int(off.lim)]
			"points": why = "Derailed! You ran through the points at %d km/h: keep to %d km/h." % [int(off.kmh), int(off.lim)]
			_: why = "Derailed! You hit the buffer stop at %d km/h." % int(off.kmh)
		LR.jobs.set_obj(why, null)
		LR.hud.show_mission(30)
		LR.jobs.show_action("Put the train back on the rails", func(): LR.hud.fade("Re-railing the train…", rerail))

func _dust(p: Vector3, n: int) -> void:
	for i in n:
		LR.game.spawn_p(p + Vector3(randf_range(-2, 2), 0.2, randf_range(-3, 3)), Vector3(randf_range(-1.5, 1.5), 1.0 + randf() * 1.5, randf_range(-1.5, 1.5)),
			{"life": 2.8, "s0": 1.2, "s1": 5.5, "sh": 0.55, "a": 0.55, "g": 0.0, "tint": 0.0})

## the camera's jolt
func shake_cam(cam: Camera3D) -> void:
	if shake <= 0.0:
		return
	var q := shake * shake * 0.35
	cam.global_position += Vector3(randf_range(-q, q), randf_range(-q, q) * 0.6, randf_range(-q, q))

## back on the line, stopped a little way short of where it came off
func rerail() -> void:
	var g := LR.game
	var j := LR.jobs
	var back: float = 60.0 if off != null and off.kind != "buffer" else 6.0
	off = null
	vst.clear()
	shake = 0.0
	g.v = 0.0
	g.thr = 0.0
	g.lock = false
	j.hide_action()
	if j.cut == null and j.ra == null:
		var tr := LR.track
		var s: float = g.s - g.dir * back
		if not tr.closed:
			s = clampf(s, tr.s_min(g.train.route) + g.train.behind() + 1.0, tr.L - g.train.ahead - 1.0) if g.dir > 0 else clampf(s, tr.s_min(g.train.route) + g.train.ahead + 1.0, tr.L - g.train.behind() - 1.0)
		g.s = tr.wrap_s(s)
	g.place()
	g.snap = true
	warned = -1e9
	if saved.size() == 3:
		j.set_obj(saved[0], saved[1], saved[2])
	LR.hud.toast("Back on the rails. Mind the limit!")
