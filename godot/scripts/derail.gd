class_name Derail
extends Node
## Derailing. Every curve on the line has a safe speed, worked out from how sharply it bends (the lateral
## acceleration a train can take, cant and all); take it much faster and the train comes off the rails. The same
## goes for running fast over points (the coal yard's roads, the run-round loops) and for hitting the buffer stop.
## The driver is warned of a sharp curve ahead in time to brake. Off the rails, the vehicles slew outwards and
## jack-knife in a cloud of dust; the driver then has the train put back on the line a little way back.

## lateral acceleration (m/s²) at a curve's safe speed, and how far past the safe speed the train stays on the rails
const A_SAFE := {"tram": 1.3, "highspeed": 2.4}
const A_SAFE_DEF := 2.0
const OVER := 1.4
const POINTS_V := 25.0 / 3.6    # through the points and the yard's roads
const POINTS_OFF := 36.0 / 3.6
const BUFFER_V := 18.0 / 3.6     # hitting the buffer stop harder than this throws the engine off the rails

var kap: PackedFloat32Array      # curvature (1/m) along the main line, + = curving left
var a_safe := A_SAFE_DEF
var off = null                   # the derailment: {t, kind, kmh, lim, side, shown, k}
var warned := -1e9               # the s of the last curve we warned about
var warn_t := 0.0
var told_pts := 0.0
var over_t := 0.0
var shake := 0.0
var saved: Array = []           # the driver's job before it happened: [objective, target, slow-down message]

func setup() -> void:
	LR.derail = self
	var tr := LR.track
	a_safe = float(A_SAFE.get(String(LR.eng.get("cat", "")), A_SAFE_DEF))
	kap.resize(tr.N)
	var w := maxi(1, int(round(9.0 / tr.ds)))
	for i in tr.N:
		var a := tr.T[tr.idx(i - w)]
		var b := tr.T[tr.idx(i + w)]
		var span := float(tr.idx(i + w) - tr.idx(i - w)) * tr.ds
		if span <= 0.0:
			kap[i] = 0.0
			continue
		var ha := Vector2(a.x, a.z).normalized()
		var hb := Vector2(b.x, b.z).normalized()
		var ang := ha.angle_to(hb)
		kap[i] = -ang / span
	# smooth out the kinks between straights and curves a little
	var sm := kap.duplicate()
	for i in tr.N:
		sm[i] = (kap[tr.idx(i - 1)] + kap[i] * 2.0 + kap[tr.idx(i + 1)]) / 4.0
	kap = sm

func kappa(s: float) -> float:
	return kap[LR.track.s_i(s)]

## the safe speed (m/s) at s, or a big number on the straight
func safe_v(s: float) -> float:
	var k := absf(kappa(s))
	return sqrt(a_safe / k) if k > 1e-5 else 999.0

func off_rails() -> bool:
	return off != null

## the tightest curve under the train now (its safe speed and where)
func _under() -> Vector2:
	var g := LR.game
	var best := Vector2(999.0, g.s)
	for v in g.train.vehs:
		var sv := safe_v(v.sc)
		if sv < best.x:
			best = Vector2(sv, v.sc)
	return best

func tick(dt: float) -> void:
	var g := LR.game
	var j := LR.jobs
	if off != null:
		_step(dt)
		return
	if not Settings.derail or g.auto != null or j.turn != null or (LR.traffic != null and LR.traffic.crash != null):
		return
	var av := absf(g.v)
	# over the points: in the yard's roads or on the run-round loop
	var on_pts: bool = g.train.route != 0 or (j.ra != null and j.ra.get("stage", "") == "loop" and not j.ra.get("auto", false))
	if on_pts:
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
	var u := _under()
	if av > u.x * OVER:
		over_t += dt
		if over_t > 0.25:
			derail("curve", av, u.x, u.y)
			return
	else:
		over_t = 0.0
	# a sharp curve ahead that the train is going too fast for: warn while there is still room to brake
	warn_t -= dt
	var E: Dictionary = LR.eng
	var look: float = av * av / (2.0 * maxf(float(E.brk) * 0.6, 0.4)) + 80.0
	var d := 10.0
	while d < look:
		var sa: float = g.s + g.dir * d
		var sv := safe_v(sa)
		if sv < av * 0.95 and sv < float(E.vmax) * 0.98:
			# the start of this curve: don't warn about the same one twice
			if absf(sa - warned) > 250.0 and warn_t <= 0.0:
				warned = sa
				warn_t = 6.0
				LR.hud.toast("Sharp curve ahead: slow to %d km/h" % int(floor(sv * 3.6 / 5.0) * 5.0))
			break
		d += 10.0

## the train came off the rails
func derail(kind: String, v: float, lim: float, at := 0.0) -> void:
	var g := LR.game
	var side := -signf(kappa(at)) if kind == "curve" else (1.0 if randf() < 0.5 else -1.0)
	if side == 0.0:
		side = 1.0
	var j := LR.jobs
	saved = [j.obj, j.tgt, j.slow]
	off = {"t": 0.0, "kind": kind, "kmh": v * 3.6, "lim": lim * 3.6, "side": side, "shown": false, "k": 0.0,
		"v0": v, "seed": randi()}
	g.lock = true
	g.thr = 0.0
	g.brk_hold = false
	LR.hud.set_lever(0)
	LR.sfx.play("crash", 1.0)
	LR.sfx.horn_off()
	shake = 1.0

func _step(dt: float) -> void:
	var g := LR.game
	off.t += dt
	g.lock = true
	# the train grinds to a stop in the ballast
	g.v = move_toward(g.v, 0.0, dt * (9.0 if off.kind != "buffer" else 30.0))
	off.k = minf(1.0, off.k + dt * (1.2 + absf(float(off.v0)) * 0.05))
	shake = maxf(0.0, shake - dt * 1.2)
	_slew()
	if absf(g.v) > 0.5 and randf() < 0.8:
		var v: Train.Veh = g.train.vehs[randi() % g.train.vehs.size()]
		g.spawn_p(v.global_position + Vector3(randf_range(-1.5, 1.5), 0.3, randf_range(-3, 3)), Vector3(randf_range(-1, 1), 1.2 + randf(), randf_range(-1, 1)),
			{"life": 2.4, "s0": 1.0, "s1": 4.5, "sh": 0.55, "a": 0.5, "g": 0.0, "tint": 0.0})
	if off.t > 2.2 and not off.shown:
		off.shown = true
		var why := ""
		match String(off.kind):
			"curve": why = "Derailed! You took the curve at %d km/h: the limit there is %d km/h." % [int(off.kmh), int(floor(off.lim / 5.0) * 5.0)]
			"points": why = "Derailed! You ran over the points at %d km/h: keep to %d km/h in the yard." % [int(off.kmh), int(off.lim)]
			_: why = "Derailed! You hit the buffer stop at %d km/h." % int(off.kmh)
		LR.jobs.set_obj(why, null)
		LR.hud.show_mission(30)
		LR.jobs.show_action("Put the train back on the rails", func(): LR.hud.fade("Re-railing the train…", rerail))

## after physics has placed the train on the rails: slew the vehicles off them. The front ones run out furthest to
## the outside of the curve; further back they jack-knife, alternately, less and less
func _slew() -> void:
	var g := LR.game
	var k: float = off.k
	var e := k * k * (3.0 - 2.0 * k)
	var vs: Array = g.train.vehs
	var rng := RandomNumberGenerator.new()
	rng.seed = int(off.seed)
	var n := vs.size()
	for i in n:
		var v: Train.Veh = vs[i]
		var fall: float = 1.0 if off.kind != "buffer" else (1.0 if i == 0 else 0.0)
		var depth := maxf(0.0, 1.0 - float(i) / maxf(4.0, n * 0.8)) * fall
		if depth <= 0.0:
			continue
		var sgn: float = off.side * (1.0 if i % 2 == 0 or i < 2 else -0.6)
		var b := v.global_transform.basis
		var lat := b.x * sgn * (1.6 + rng.randf() * 1.4) * depth * e
		var yaw: float = sgn * (0.12 + rng.randf() * 0.22) * depth * e * (1.0 if i % 2 == 0 else -1.0)
		var roll: float = -sgn * (0.06 + rng.randf() * 0.12) * depth * e
		var t := v.global_transform
		var piv := t.origin
		var rb := Basis(Vector3.UP, yaw) * Basis(b.z.normalized(), roll)
		v.global_transform = Transform3D(rb * t.basis, piv + lat + Vector3(0, -0.35 * depth * e, 0))

## the camera's jolt
func shake_cam(cam: Camera3D) -> void:
	if shake <= 0.0:
		return
	var q := shake * shake * 0.3
	cam.global_position += Vector3(randf_range(-q, q), randf_range(-q, q) * 0.6, randf_range(-q, q))

## back on the line, stopped a little way short of where it came off
func rerail() -> void:
	var g := LR.game
	var j := LR.jobs
	var back: float = 60.0 if off != null and off.kind != "buffer" else 6.0
	off = null
	shake = 0.0
	over_t = 0.0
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
	LR.hud.toast("Back on the rails. Mind the speed!")
