class_name Jobs
extends Node
## Gameplay for each job, ported from jobs.js.
##  freight: load at the camp/mine -> haul -> unload at the dock/port -> turntable -> haul back -> turntable -> load again
##  loop:    stop at every station round a loop, passengers step off and new ones board
##  metro:   Sydney Town Hall -> Hornsby stopping at every station, then switch to the train back

const TXT := {
	"logs": {"load": "Load the logs", "unload": "Unload the logs", "home": "the logging camp", "away": "the dock", "slow": "Slow down! The dock is coming up.",
		"slow_home": "Slow down for the camp turntable!", "loaded": "All loaded! Take the logs to the dock.", "done": "Logs delivered to the barge!"},
	"ore": {"load": "Load the ore", "unload": "Unload the ore", "home": "the mine", "away": "the port", "slow": "Slow down! The port is coming up.",
		"slow_home": "Slow down for the mine turntable!", "loaded": "Hoppers full! Take the ore to the port.", "done": "Ore is on its way to the ship!"}}

var job: Dictionary
var txt: Dictionary
var phase := ""
var obj := ""
var tgt = null
var slow = null
var warned := false
var count := 0
var pax := 0
var hint := 0.0
var act = null        # {label, fn}
var turn = null       # {tt, t, n, gap, fading}
var board = null      # {st, t, nb, na}
var ra = null         # run-around after the turntable: the engine leaves its wagons, goes round the loop line and backs on at the other end
var cut = null        # wagons the driver has uncoupled: {ws, off, cs, cv, o, ng, len_g, age} - they roll on by themselves
var loops := {}       # turntable end -> loop line route {R, Q, a3, side}
## which side of the main line the run-around loop is on, at the home and far ends (+ = track right)
const LOOP_SIDE := {"logging": [1, -1], "mining": [-1, -1]}
const LOOP_OFF := 6.5
var next := 0

var g: GameCtl:
	get: return LR.game
var w: World:
	get: return LR.world
var tr: Track:
	get: return LR.track

func wagons() -> Array:
	return g.train.wagons()

func n_turn() -> int:
	return 2 if LR.is_steam() else 1

func is_stopped() -> bool:
	return absf(g.v) < 0.15 and g.auto == null

func wagons_off() -> float:
	var ws := wagons()
	return (g.train.offset_of(ws[0]) + g.train.offset_of(ws[ws.size() - 1])) / 2

func zone_front(z: Dictionary) -> float:
	return z.c + g.dir * wagons_off()

func wagons_in(z: Dictionary) -> bool:
	# a long train (the Big Boy's eight wagons) can't fit the yard's marked zone: then it just has to stand centred on it
	var lw := 0.0
	for v in wagons():
		lw += v.len + 0.5
	var half: float = maxf(z.half, lw / 2.0 + 6.0)
	for v in wagons():
		if absf(v.sc - z.c) > half - v.len / 2 + 3:
			return false
	return true

func wagons_center() -> float:
	var ws := wagons()
	var a := 0.0
	for v in ws:
		a += v.sc
	return a / ws.size()

func on_tt():
	for t in w.turntables():
		if absf(g.s - t.end) < 3.5 and g.dir == (1 if t.end > 0 else -1):
			return t
	return null

func alongside(st: Dictionary) -> bool:
	var L := g.train.length
	var a := minf(g.s, g.s - g.dir * L)
	var b := maxf(g.s, g.s - g.dir * L)
	var ps: float = st.ps
	if tr.closed:   # unwrap the train around the platform
		var off := fposmod(a - ps + tr.L / 2, tr.L) - tr.L / 2
		a = ps + off
		b = a + L
	var overlap := minf(b, ps + st.PL) - maxf(a, ps)
	return overlap >= 0.55 * minf(L, st.PL)

func st_front(st: Dictionary) -> float:
	return st.ps + st.PL - 4 if g.dir > 0 else st.ps + 4

func show_action(label: String, fn: Callable) -> void:
	act = {"label": label, "fn": fn}
	LR.hud.show_action(label)

func hide_action() -> void:
	act = null
	LR.hud.hide_action()

func press_action() -> void:
	if act == null:
		return
	var f: Callable = act.fn
	hide_action()
	f.call()

func set_obj(text: String, target, slow_msg = null) -> void:
	obj = text
	tgt = target
	slow = slow_msg
	warned = false
	LR.hud.update_hud(true)
	LR.hud.show_mission(6)

func remaining():
	if tgt == null:
		return null
	return tr.s_dist(g.s, tgt) if tr.closed else (tgt - g.s) * g.dir

# ---------- start ----------
func start(j: Dictionary) -> void:
	job = j
	phase = ""
	obj = ""
	tgt = null
	count = 0
	pax = 0
	hint = 0
	act = null
	turn = null
	board = null
	ra = null
	cut = null
	loops = {}
	hide_action()
	g.reset_state()
	if job.kind == "freight":
		txt = TXT[job.cargo]
		tr.ext0 = 0.0
		g.train.set_propel(false)
		if LR.is_steam():   # the Scotsman pushes its wagons home onto a short siding beyond the camp turntable
			var lw := 0.0
			for v in wagons():
				lw += v.len + 0.5
			tr.ext0 = lw + 1.0   # the buffer stop leaves the engine standing on the turntable
			_stub_mesh()
		else:
			for t in w.turntables():
				loops[t.end] = _make_loop(t)
		g.s = w.sites.load.c + wagons_off()
		phase = "toLoad"
		set_obj('Welcome to %s! Press "%s" to fill the wagons.' % [txt.home, txt.load], null)
	else:
		var st: Dictionary = w.stations[0]
		g.s = st.ps + st.PL - 4
		next = 0
		phase = "run"
		set_obj("Passengers are boarding at " + st.name, null)
	g.place()
	g.snap = true
	g.ts = null

# ---------- per frame ----------
func update(dt: float) -> void:
	hint -= dt
	g.t += dt
	var r = remaining()
	if slow != null and not warned and r != null:
		var v := absf(g.v)
		var a: float = LR.eng.brk / (1 + 0.03 * g.train.vehs.size()) * 0.8
		var need := v * v / (2 * a)
		if v > 4 and r > 0 and r < need * 1.25 + v * 2.5 + 25:
			LR.hud.toast(slow)
			warned = true
			LR.sfx.play("bell")
			LR.hud.show_mission(4)
	if turn != null:
		turn.t += dt
		turn.gap = minf(4, turn.t * 2)
		var k := clampf((turn.t - 1.5) / 7, 0, 1)
		turn.tt.ang = (k * k * (3 - 2 * k)) * turn.ang_t
		if turn.t > 9 and not turn.fading:
			turn.fading = true
			finish_turn()
		return
	if ra != null:
		ra_update(dt)
		return
	if job.kind == "freight":
		freight_update()
	else:
		passenger_update(dt)

# ---------- freight ----------
func freight_update() -> void:
	var P := phase
	if P == "toLoad" or P == "readyLoad":
		var ok := is_stopped() and g.dir == 1 and cut == null and not g.train.propel and wagons_in(w.sites.load)
		if ok and P == "toLoad":
			phase = "readyLoad"
			show_action(txt.load, start_load)
		elif not ok and P == "readyLoad":
			phase = "toLoad"
			hide_action()
		elif not ok and is_stopped() and hint <= 0 and cut != null and absf(wagons_center() - w.sites.load.c) < 120:
			LR.hud.toast("Couple up to the wagons first: back on gently")
			hint = 5
		elif not ok and is_stopped() and hint <= 0 and g.dir == 1 and absf(wagons_center() - w.sites.load.c) < 120 and tgt != null:
			LR.hud.toast("Drive forward a little more" if wagons_center() < w.sites.load.c else "Back up a little")
			hint = 4
	elif P == "toUnload" or P == "readyUnload":
		var ok := is_stopped() and cut == null and not g.train.propel and wagons_in(w.sites.unload)
		if ok and P == "toUnload":
			phase = "readyUnload"
			show_action(txt.unload, start_unload)
		elif not ok and P == "readyUnload":
			phase = "toUnload"
			hide_action()
		elif not ok and is_stopped() and hint <= 0 and cut != null and absf(wagons_center() - w.sites.unload.c) < 120:
			LR.hud.toast("Couple up to the wagons first: back on gently")
			hint = 5
		elif not ok and is_stopped() and hint <= 0 and absf(wagons_center() - w.sites.unload.c) < 120:
			LR.hud.toast("Drive forward a little more" if (wagons_center() - w.sites.unload.c) * g.dir < 0 else "Too far! Back up a little")
			hint = 4
	elif P == "toTT" or P == "readyTT":
		var t = on_tt()
		var why := _tt_block(t) if t else ""
		if t and why == "" and P == "toTT":
			phase = "readyTT"
			show_action("Turn around", func(): start_turn(t))
		elif (not t or why != "") and P == "readyTT":
			phase = "toTT"
			hide_action()
		if t and why != "" and is_stopped() and hint <= 0:
			LR.hud.toast(why)
			LR.hud.show_mission(4)
			hint = 5

## why the engine can't be turned yet ("" when it can): the driver must have uncoupled and left the wagons where the move can work
func _tt_block(t) -> String:
	if cut == null:
		return "Uncouple the wagons before you turn the engine"
	if absf(cut.cv) > 0.05:
		return "Wait for the wagons to stop rolling"
	var out: int = g.dir
	var d_f: float = absf(t.end - t.s)
	var near := 1e9
	var far := -1e9
	for v in cut.ws:
		var a: float = (t.s - v.sc) * out
		near = minf(near, a - v.len / 2)
		far = maxf(far, a + v.len / 2)
	var beyond := far < 0.0   # all the wagons are past the turntable, on the siding beyond it
	if LR.is_steam():
		if t.end <= 0 and not beyond:
			return "Push the wagons over the turntable onto the siding, then uncouple"
		if beyond and t.end > 0:
			return "Leave the wagons behind the engine, then drive onto the turntable"
		return ""
	if beyond or near < -0.5:
		return "Leave the wagons behind the engine, then drive onto the turntable"
	var shift := maxf(0.0, d_f + 0.8 - near)
	if far + shift > loops[t.end].a2 - 1.0:
		return "Uncouple nearer the turntable, so the loop line can get round the wagons"
	return ""

func _hold(cargo_yaw: float, d: float) -> void:
	g.lock = true
	LR.hud.set_lever(0)
	LR.hud.set_cam(0)
	g.yaw = cargo_yaw
	g.cdist = maxf(g.cdist, d)

func start_load() -> void:
	phase = "loading"
	_hold(-1.2 if job.cargo == "logs" else -0.9, 34)
	var done := func():
		g.lock = false
		phase = "toUnload"
		LR.hud.toast(txt.loaded)
		LR.sfx.horn_soon()
		set_obj("Take the %s to %s" % [job.cargo, txt.away], zone_front(w.sites.unload), txt.slow)
	if job.cargo == "logs":
		var C: Props.Crane = w.anim("loader")
		var base := C.F().origin.y
		for v in wagons():
			var pile := tr.fr_s(v.sc, -17, 0).origin
			C.q({"t": "move", "s": v.sc}).q({"t": "swing", "th": PI}).q({"t": "hook", "y": tr.height_at(pile.x, pile.z) + 3.1})
			C.q({"t": "call", "fn": _grab.bind(C)}).q({"t": "hook", "y": base + C.Ht - 1.5}).q({"t": "swing", "th": 0.0})
			C.q({"t": "hook", "y": v.global_position.y + 1.55 + 1.4}).q({"t": "call", "fn": _drop_on_wagon.bind(C, v)})
			C.q({"t": "hook", "y": base + C.Ht - 1.5})
		C.q({"t": "call", "fn": done}).q({"t": "move", "s": w.sites.load.c - 40})
	else:
		var list := []
		var chute := LR.v3(w.sites.chute)
		for v in wagons():
			list.append({"front": w.sites.load.c + g.train.offset_of(v), "pause": 1.4, "on_pause": func(dt):
				v.load = minf(1, v.load + dt / 1.2)
				v.update_parts()
				for k in 2:
					g.spawn_p(chute + Vector3((randf() - 0.5) * 0.8, 0, (randf() - 0.5) * 0.8), Vector3(0, -1, 0), {"sh": 0.32, "tint": 1.0, "s0": 0.5, "s1": 0.9, "life": 0.9})
				LR.sfx.pour(dt)})
		list.sort_custom(func(a, b): return a.front < b.front)
		g.auto = {"list": list, "done": done}

func _grab(C) -> void:
	C.carry = true
	LR.sfx.play("pour")

func _drop_on_wagon(C, v) -> void:
	C.carry = false
	v.load = 1.0
	v.update_parts()
	LR.sfx.play("bump", 0.5)

func _take_from_wagon(C, v) -> void:
	C.carry = true
	v.load = 0.0
	v.update_parts()

func _drop_on_barge(C, B) -> void:
	C.carry = false
	B.add(C.s)
	LR.sfx.play("bump", 0.5)

func start_unload() -> void:
	phase = "unloading"
	_hold(1.3 if job.cargo == "logs" else 1.0, 38)
	var done := func():
		g.lock = false
		count += 1
		phase = "toTT"
		LR.hud.toast(txt.done)
		LR.sfx.play("chime")
		set_obj("Uncouple the wagons and drive the engine onto the turntable", tr.L - 0.5 if g.dir > 0 else 0.5, null)
	if job.cargo == "logs":
		var C: Props.Crane = w.anim("crane")
		var B: Props.Barge = w.anim("barge")
		var base := C.F().origin.y
		for v in wagons():
			C.q({"t": "move", "s": v.sc}).q({"t": "swing", "th": 0.0}).q({"t": "hook", "y": v.global_position.y + 1.55 + 1.4})
			C.q({"t": "call", "fn": _take_from_wagon.bind(C, v)}).q({"t": "hook", "y": base + C.Ht - 1.5}).q({"t": "swing", "th": PI})
			C.q({"t": "hook", "y": w.water_y + 1.4 + 1.35 + floor(B.stacks.size() / 3.0) * 1.2})
			C.q({"t": "call", "fn": _drop_on_barge.bind(C, B)}).q({"t": "hook", "y": base + C.Ht - 1.5})
		C.q({"t": "call", "fn": done}).q({"t": "swing", "th": 0.0})
	else:
		var list := []
		var conv: Props.Conveyor = w.anim("conveyor")
		for v in wagons():
			list.append({"front": w.sites.unload.c + g.train.offset_of(v), "pause": 1.4, "on_pause": func(dt):
				v.load = maxf(0, v.load - dt / 1.2)
				v.update_parts()
				var p: Vector3 = v.global_transform * Vector3(0, 0.8, 0)
				for k in 2:
					g.spawn_p(p + Vector3((randf() - 0.5) * 1.5, 0, (randf() - 0.5) * 2), Vector3(0, -1, 0), {"sh": 0.32, "tint": 1.0, "s0": 0.5, "s1": 0.9, "life": 0.6})
				if conv:
					conv.run = 4.0
					conv.feed += dt * 8
				LR.sfx.pour(dt)})
		list.sort_custom(func(a, b): return a.front < b.front)
		g.auto = {"list": list, "done": done}

func start_turn(t) -> void:
	phase = "turning"
	g.lock = true
	LR.hud.set_lever(0)
	LR.hud.set_cam(0)
	g.yaw = -0.9
	g.pitch = 0.45
	g.cdist = maxf(g.cdist, 36)
	LR.sfx.play("stop_thud")
	var T: Train = g.train
	var wl := wagons()
	wl.sort_custom(func(a, b): return absf(a.sc - t.s) < absf(b.sc - t.s))
	T.vehs = T.vehs.slice(0, T.vehs.size() - wl.size()) + wl
	cut = null
	if LR.is_steam():
		_steam_turn(t)
		return
	var lp: Dictionary = loops[t.end]
	var ng := n_turn()
	var grp: Array = g.train.vehs.slice(0, ng)
	var len_g := 0.0
	for v in grp:
		len_g += v.len
	len_g += (ng - 1) * 0.5
	var out: int = g.dir
	var ws := wagons()
	var last: Train.Veh = ws[ws.size() - 1]
	# the engine uncouples: the wagons stay where they are, the deck turns the engine to face the loop line
	var first: Train.Veh = ws[0]
	var a_wout: float = (t.s - (first.sc + out * first.len / 2)) * out
	var shift := maxf(0.0, absf(t.end - t.s) + 0.8 - a_wout)   # a short engine leaves its wagons on the deck: roll them off first
	var wsc := []
	for v in ws:
		wsc.append(v.sc)
	ra = {"tt": t, "lp": lp, "out": out, "grp": grp, "ng": ng, "len_g": len_g, "stage": "turn",
		"q": (g.s - t.s) * out, "a_win": (t.s - (last.sc - out * last.len / 2)) * out + shift,
		"auto": false, "deck_back": false, "told": 0.0, "shift": shift, "wsc": wsc, "ws": ws, "kind": "loop"}
	var I := (_main_pt(t.s - out * 2.0, 0) - _main_pt(t.s, 0))
	var D: Vector3 = lp.R[8] - lp.R[0]
	I.y = 0
	D.y = 0
	turn = {"tt": t, "t": 0.0, "n": ng, "gap": 0.0, "fading": false, "ang_t": PI + I.signed_angle_to(D, Vector3.UP)}
	LR.hud.toast("Round she goes! The turntable swings the engine to the loop line")

func finish_turn() -> void:
	turn = null
	if ra.kind == "steam":
		_steam_turned()
		return
	ra.stage = "loop"
	g.lock = ra.auto
	g.v = 0
	g.gear = 1
	LR.hud.set_lever(0)
	LR.hud.update_hud(true)
	if ra.auto:
		set_obj("The Flying Scotsman runs round its wagons on the loop line…", null)
	else:
		set_obj("Drive forward along the loop line, past the wagons, onto the main line", null)
		LR.hud.toast("Drive forward round the loop line")

## a point beside the main line: lat metres to the track's right
func _main_pt(s: float, lat: float) -> Vector3:
	var f := tr.wrap_s(s) / tr.ds
	var i := int(floor(f))
	var r := tr.Rt[tr.idx(i)].lerp(tr.Rt[tr.idx(i + 1)], f - i)
	r.y = 0
	return tr.at(s) + r.normalized() * lat

## the loop line at one turntable: straight off the turned deck, an S-curve out to LOOP_OFF metres from the main line,
## along beside the parked wagons, and back into the main line through a set of points beyond them
func _make_loop(t) -> Dictionary:
	var out := 1 if t.end > 0 else -1
	var sides: Array = LOOP_SIDE.get(job.id, [1, -1])
	var side: float = sides[1] if t.end > 0 else sides[0]
	var d_f: float = absf(t.end - t.s)
	var len_g := 0.0
	var ng := n_turn()
	for k in ng:
		len_g += g.train.vehs[k].len
	len_g += (ng - 1) * 0.5
	var lw := 0.0
	for v in wagons():
		lw += v.len + 0.5
	var d_r := len_g - d_f
	var wo := maxf(d_r + 0.5, d_f + 0.8)   # where the wagons' near end ends up (rolled clear of the deck if the engine is short)
	var k := clampf(3.8 / maxf(wo, 1.0), 0.3, 0.5)
	var a0 := maxf(d_r + 1.5, d_f + 0.5)
	var a1 := a0 + 22.0
	var a2 := maxf(wo + lw + 7.0, a1 + 4.0)
	var a3 := a2 + 26.0
	var a_end := a3 + len_g + 90.0
	if not tr.closed:
		a_end = minf(a_end, absf(t.s - (tr.L - 5.0 if out < 0 else 5.0)))
	var lat := func(a: float) -> float:
		if a <= a0:
			return k * a
		if a <= a1:   # cubic Hermite from (a0, k*a0) heading k to (a1, OFF) heading straight
			var h := a1 - a0
			var u := (a - a0) / h
			var p0 := k * a0
			return (2*u*u*u - 3*u*u + 1) * p0 + (u*u*u - 2*u*u + u) * h * k + (-2*u*u*u + 3*u*u) * LOOP_OFF
		if a <= a2:
			return LOOP_OFF
		if a <= a3:
			var u := (a - a2) / (a3 - a2)
			return LOOP_OFF * (1 - u * u * (3 - 2 * u))
		return 0.0
	var R := PackedVector3Array()
	var Q := PackedFloat32Array()
	var q := 0.0
	var a := 0.0
	while a <= a_end:
		var p := _main_pt(t.s - out * a, side * lat.call(a))
		if R.size() > 0:
			q += R[R.size() - 1].distance_to(p)
		R.append(p)
		Q.append(q)
		a += 0.5
	var Lp := {"R": R, "Q": Q, "a2": a2, "a3": a3, "q_start": d_f + 0.3, "side": side}
	Lp.q3 = route_q(Lp, a3)
	_loop_mesh(Lp, t)
	return Lp

## distance along the route at a given distance from the turntable along the main line (points are every 0.5 m of main line)
func route_q(Lp: Dictionary, a: float) -> float:
	var i := clampi(int(a / 0.5), 0, Lp.Q.size() - 1)
	return Lp.Q[i]

func route_at(Lp: Dictionary, q: float) -> Vector3:
	var Q: PackedFloat32Array = Lp.Q
	var i := clampi(Q.bsearch(q) - 1, 0, Q.size() - 2)
	var f := clampf((q - Q[i]) / maxf(Q[i + 1] - Q[i], 1e-4), 0, 1)
	return Lp.R[i].lerp(Lp.R[i + 1], f)

func _loop_mesh(Lp: Dictionary, t) -> void:
	_rail_mesh(func(q): return route_at(Lp, q), Lp.q_start, Lp.q3 + 4.0)

## the siding past the home turntable, ending at a buffer stop
func _stub_mesh() -> void:
	var mb: Cabs.MB = _rail_mesh(func(q): return tr.at(-q), -0.2, tr.ext0 + 1.0, false)
	var e := tr.at(-tr.ext0 - 0.6)
	var z := -tr.T[0]
	z.y = 0
	z = z.normalized()
	var x := Vector3.UP.cross(z).normalized()
	var B := Basis(x, Vector3.UP, z)
	mb.box(e + Vector3(0, 0.45, 0), Vector3(2.6, 0.5, 0.35), 0xb8352a, 0.7, 0, 0, 0, B)      # buffer beam
	for r in [-1, 1]:
		mb.box(e + x * (r * 0.75) + Vector3(0, 0.45, -0.25 if false else 0) - z * 0.35, Vector3(0.3, 0.3, 0.4), 0x2a2a2a, 0.5, 0, 0, 0.6, B)
		mb.box(e + x * (r * 0.75) + z * 0.6 + Vector3(0, 0.1, 0), Vector3(0.18, 0.9, 1.5), 0x3a3a3a, 0.6, 0, 0, 0.5, B)
	_mesh_out(mb)

func _mesh_out(mb) -> void:
	var n := MeshInstance3D.new()
	n.mesh = mb.mesh()
	n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	w.add_child(n)

func _rail_mesh(at_q: Callable, q0: float, qe: float, emit := true):
	var mb := Cabs.MB.new()
	var q: float = q0
	var gauge := 0.7175
	while q < qe:
		var p0: Vector3 = at_q.call(q)
		var p1: Vector3 = at_q.call(minf(q + 1.0, qe))
		var z := (p1 - p0)
		var L := z.length()
		if L < 0.01:
			break
		z /= L
		var x := Vector3.UP.cross(z).normalized()
		var y := z.cross(x)
		var B := Basis(x, y, z)
		var m := (p0 + p1) / 2
		var gy := tr.height_at(m.x, m.z)
		var top := m.y - 0.16
		var bot := minf(gy - 0.3, top - 0.3)
		var bh := top - bot
		mb.box(Vector3(m.x, bot + bh / 2, m.z), Vector3(3.6, bh, L + 0.05), 0x8e8c86, 0.95, 0, 0, 0, B)   # ballast
		for r in [-1, 1]:
			mb.box(m + x * (r * gauge) + Vector3(0, 0.02, 0), Vector3(0.07, 0.15, L + 0.02), 0x6e6a66, 0.35, 0, 0, 0.8, B)
		var sq := 0.0
		while sq < L:
			var c := p0.lerp(p1, (sq + 0.3) / L)
			mb.box(c + Vector3(0, -0.1, 0), Vector3(2.5, 0.12, 0.24), 0x5a4632, 0.9, 0, 0, 0, B)
			sq += 0.65
		q += 1.0
	if emit:
		_mesh_out(mb)
	return mb

## the engine group's place on the loop route (q = its front, facing along the route)
func ra_place() -> void:
	var T: Train = g.train
	var R: Dictionary = ra
	match R.stage:
		"turn":
			T.place_group(g.s, g.dir, R.ng)
			if R.shift > 0 and turn:
				var f := clampf(turn.t / 1.5, 0, 1)
				var sh: float = -R.out * R.shift * f * f * (3 - 2 * f)
				for i in R.ws.size():
					var v: Train.Veh = R.ws[i]
					var c: float = R.wsc[i] + sh
					v.transform = LR.track.veh_xform(c + R.out * v.bh, c - R.out * v.bh)
					v.sc = c
			if turn:
				var rot := Basis(Vector3.UP, turn.tt.ang)
				for k in R.ng:
					var v: Train.Veh = T.vehs[k]
					var tf: Transform3D = v.transform
					v.transform = Transform3D(rot * tf.basis, turn.tt.C + rot * (tf.origin - turn.tt.C))
		"loop":
			var off := 0.0
			for k in R.ng:
				var v: Train.Veh = T.vehs[k]
				var c: float = R.q - off - v.len / 2
				var pf := route_at(R.lp, c + v.bh)
				var pr := route_at(R.lp, c - v.bh)
				var z := (pf - pr).normalized()
				var x := Vector3.UP.cross(z).normalized()
				var m := pf.lerp(pr, 0.5)
				v.transform = Transform3D(Basis(x, z.cross(x), z), Vector3(m.x, m.y + 0.12, m.z))
				off += v.len + 0.5
		_:
			T.place_group(g.s, g.dir, R.ng)

## moving along the loop line (called from the physics step instead of moving along the main line)
func ra_move(dv: float) -> void:
	var R: Dictionary = ra
	var lo: float = R.lp.q_start - 0.3 + (R.len_g if R.deck_back else 0.0)
	var hi: float = R.lp.Q[R.lp.Q.size() - 1] - 1.0
	R.q = R.q + dv
	if R.q < lo or R.q > hi:
		R.q = clampf(R.q, lo, hi)
		g.v = 0
	# the whole engine is past the points: it is back on the main line, on the far side of its wagons
	if R.q - R.len_g > R.lp.q3 + 1.0:
		var t = R.tt
		var a: float = R.lp.a3 + (R.q - R.lp.q3)
		R.stage = "main"
		g.s = t.s - R.out * a
		g.dir = -R.out
		g.train.length = R.len_g
		if not R.auto:
			set_obj("Now stop, change to reverse and back gently onto the wagons", null)
			LR.hud.toast("Points changed! Stop, then reverse back onto the wagons")
			LR.sfx.play("notch")

func ra_update(dt: float) -> void:
	var R: Dictionary = ra
	if R.kind == "steam":
		_steam_update(dt)
		return
	var t = R.tt
	# once the engine is off the turntable the deck swings back to line up with the main line
	if not R.deck_back and R.stage != "turn" and R.q - R.len_g > R.lp.q_start + 1.0:
		R.deck_back = true
	if R.deck_back and t.ang != 0.0:
		t.ang = move_toward(t.ang, 0.0, dt * 0.45)
		t.upd(0)
	if R.stage == "loop":
		if R.auto:   # the Scotsman runs round by itself
			var rem: float = R.lp.q3 + R.len_g + 3.0 - R.q
			var want := clampf(sqrt(2 * 0.5 * maxf(rem, 0)), 0.8, 5.0)
			g.v = move_toward(g.v, want, dt * 1.2)
			g.thr = 0.35
	elif R.stage == "main":
		var a_front: float = (t.s - g.s) * R.out
		var gap: float = a_front - R.len_g - R.a_win
		if R.auto:
			var want := -clampf(sqrt(2 * 0.45 * maxf(gap - 0.5, 0)), 0.5, 3.0)
			g.v = move_toward(g.v, want, dt * 1.0)
			g.thr = 0.2
		if gap < 0.6:
			if absf(g.v) > 2.2:
				g.s = t.s - R.out * (R.a_win + 0.6 + R.len_g)
				g.v = 0
				LR.sfx.bump(3.0)
				LR.hud.toast("Bump! Back on slowly to couple up")
			else:
				_couple()
		else:
			R.told -= dt
			if not R.auto and absf(g.v) < 0.1 and g.gear > 0 and R.told <= 0 and a_front - R.len_g > R.lp.a3 + 2:
				LR.hud.toast("Change to reverse (the R button) and back onto the wagons")
				R.told = 6.0

func _couple() -> void:
	var R: Dictionary = ra
	var t = R.tt
	var ws := wagons()
	ws.reverse()
	var T: Train = g.train
	T.vehs = R.grp + ws
	T.length = 0.0
	for v in T.vehs:
		T.length += v.len
	T.length += (T.vehs.size() - 1) * 0.5
	g.dir = -R.out
	g.s = t.s - R.out * (R.a_win + 0.5 + R.len_g)
	g.v = 0
	g.thr = 0
	g.gear = 1
	g.lock = false
	t.ang = 0.0
	t.upd(0)
	ra = null
	g.place()
	LR.hud.set_lever(0)
	LR.sfx.play("stop_thud")
	LR.sfx.play("chime")
	LR.hud.toast("Coupled up! Ready to go")
	LR.hud.update_hud(true)
	if t.end > 0:
		phase = "toTT"
		set_obj("Head back to %s, uncouple and drive onto the turntable" % txt.home, 0.5, txt.slow_home)
	else:
		phase = "toLoad"
		set_obj("Drive forward and stop with the wagons beside the %s" % ("log loader" if job.cargo == "logs" else "loading bin"), zone_front(w.sites.load), null)


# ---------- uncoupling: the driver can leave the wagons anywhere, even on the move ----------
func can_uncouple() -> bool:
	return job.get("kind", "") == "freight" and cut == null and ra == null and turn == null and g.auto == null \
		and not phase in ["loading", "unloading", "turning"]

func uncouple() -> void:
	if not can_uncouple():
		return
	var T: Train = g.train
	var ws := wagons()
	var ng := T.vehs.size() - ws.size()
	var len_g := 0.0
	for k in ng:
		len_g += T.vehs[k].len
	len_g += (ng - 1) * 0.5
	var off := []
	for v in ws:
		off.append(v.sc - ws[0].sc)
	cut = {"ws": ws, "off": off, "cs": ws[0].sc, "cv": g.v * g.dir, "o": g.dir, "ng": ng, "len_g": len_g, "age": 0.0}
	T.set_propel(false)
	T.length = len_g
	if phase == "readyLoad" or phase == "readyUnload":
		phase = "toLoad" if phase == "readyLoad" else "toUnload"
		hide_action()
	LR.sfx.play("notch")
	LR.sfx.play("bump", 0.4)
	LR.hud.toast("Uncoupled!" if absf(g.v) < 0.3 else "Uncoupled! The wagons roll on by themselves")
	LR.hud.update_hud(true)

## the far ends of the cut along the track
func _cut_span() -> Vector2:
	var lo := 1e9
	var hi := -1e9
	for i in cut.ws.size():
		var v: Train.Veh = cut.ws[i]
		var c: float = cut.cs + cut.off[i]
		lo = minf(lo, c - v.len / 2)
		hi = maxf(hi, c + v.len / 2)
	return Vector2(lo, hi)

## the loose wagons roll on and slow down on their own; called from the physics step after the engine has moved
func cut_step(dt: float) -> void:
	var C: Dictionary = cut
	C.age += dt
	var cv: float = C.cv
	if cv != 0.0:
		var nv := cv - signf(cv) * (0.12 + 0.0004 * cv * cv) * dt
		cv = 0.0 if signf(nv) != signf(cv) else nv
	C.cs += cv * dt
	# the buffer stops at the ends of the line
	var sp := _cut_span()
	var lo := 0.3 - tr.ext0
	var hi := tr.L - 0.3
	var fix := 0.0
	if sp.x < lo:
		fix = lo - sp.x
	elif sp.y > hi:
		fix = hi - sp.y
	if fix != 0.0:
		C.cs += fix
		if absf(cv) > 1.0:
			LR.sfx.bump(absf(cv))
		cv = 0.0
		sp = _cut_span()
	C.cv = cv
	# meeting the engine
	var ev: float = g.v * g.dir
	var e_lo := minf(g.s, g.s - g.dir * C.len_g)
	var e_hi := maxf(g.s, g.s - g.dir * C.len_g)
	var up := (sp.x + sp.y) > (e_lo + e_hi)   # the wagons are on the high-s side of the engine
	var gap: float = sp.x - e_hi if up else e_lo - sp.y
	if gap < 0.5:
		var closing: float = (ev - cv) if up else (cv - ev)
		C.cs += (0.5 - gap) * (1.0 if up else -1.0)   # never overlap
		var me := 4.0 if LR.eng.id == "bigboy" else 3.2 if LR.eng.id == "qj" else (2.5 if LR.is_steam() else 2.0)
		var mw: float = C.ws.size() * 0.7
		var vc := (me * ev + mw * cv) / (me + mw)
		if closing > 1.5:   # too fast: the buffers bang and the wagons bounce away
			var rel := ev - cv
			ev = vc - 0.35 * mw / (me + mw) * rel
			C.cv = vc + 0.35 * me / (me + mw) * rel
			g.v = ev * g.dir
			LR.sfx.bump(closing)
			LR.hud.toast("Bump! Ease on gently (under 5 km/h) to couple up")
		elif closing > -0.05 and C.age > 2.0:
			g.v = vc * g.dir
			_recouple()
			return
		elif closing > 0.0:
			C.cv = vc
			g.v = vc * g.dir
	var ds: float = C.cv * dt * C.o
	for v in C.ws:
		for p in v.parts:
			if p.kind == "wheel":
				p.a += ds / p.r
		v.update_parts()

func cut_place() -> void:
	for i in cut.ws.size():
		var v: Train.Veh = cut.ws[i]
		var c: float = cut.cs + cut.off[i]
		v.transform = tr.veh_xform(c + cut.o * v.bh, c - cut.o * v.bh)
		v.sc = c

## the engine has buffered up gently: the couplings snap shut
func _recouple() -> void:
	var C: Dictionary = cut
	var T: Train = g.train
	var ws: Array = C.ws.duplicate()
	var e_mid: float = g.s - g.dir * C.len_g / 2
	ws.sort_custom(func(a, b): return absf(a.sc - e_mid) < absf(b.sc - e_mid))
	var ahead: bool = (ws[0].sc - g.s) * g.dir > 0   # the wagons are at the engine's front: it pushes them
	T.vehs = T.vehs.slice(0, C.ng) + ws
	T.length = 0.0
	for v in T.vehs:
		T.length += v.len
	T.length += (T.vehs.size() - 1) * 0.5
	cut = null
	T.set_propel(ahead)
	g.place()
	LR.sfx.play("stop_thud")
	LR.sfx.play("chime")
	LR.hud.toast("Coupled up!")
	LR.hud.update_hud(true)

# ---------- the Flying Scotsman's turn ----------
## dock/port: turn, then couple the smokebox end to the wagons and push them home.
## camp/mine: the wagons have been pushed past the turntable; turn, back the tender onto them and pull.
func _steam_turn(t) -> void:
	var ng := n_turn()
	var grp: Array = g.train.vehs.slice(0, ng)
	var len_g := 0.0
	for v in grp:
		len_g += v.len
	len_g += (ng - 1) * 0.5
	var out: int = g.dir
	var ws := wagons()
	var wsc := []
	for v in ws:
		wsc.append(v.sc)
	var pushed: bool = (ws[0].sc - t.s) * out > 0   # the wagons were pushed over the deck onto the siding beyond it
	var shift := 0.0
	if not pushed:   # wagons behind on the main line: roll them clear of the deck first
		var first: Train.Veh = ws[0]
		var a_wout: float = (t.s - (first.sc + out * first.len / 2)) * out
		shift = maxf(0.0, absf(t.end - t.s) + 0.8 - a_wout)
	ra = {"kind": "steam", "tt": t, "out": out, "grp": grp, "ng": ng, "len_g": len_g, "stage": "turn", "auto": true,
		"shift": shift, "wsc": wsc, "ws": ws, "pushed": pushed, "deck_back": false, "q": 0.0}
	g.train.set_propel(false)
	turn = {"tt": t, "t": 0.0, "n": ng, "gap": 0.0, "fading": false, "ang_t": PI}
	LR.hud.toast("Round she goes!")

func _steam_turned() -> void:
	var R: Dictionary = ra
	var t = R.tt
	R.tt.ang = 0.0    # the deck has turned a full half circle: lined up with the main line again
	R.tt.upd(0)
	g.s = 2.0 * t.s - g.s
	g.dir = -R.out
	g.v = 0
	g.thr = 0
	R.stage = "couple"
	g.train.length = R.len_g
	g.place()
	set_obj("Backing onto the wagons…" if R.pushed else "Buffering up to the wagons…", null)

## gap between the engine and the end of the wagons it is about to couple to
func _steam_gap() -> float:
	var R: Dictionary = ra
	var ws: Array = R.ws
	var w1: Train.Veh = ws[0]
	if R.pushed:   # camp: the tender end goes back onto the wagons beyond the turntable
		var rear: float = g.s - g.dir * R.len_g
		var w_end: float = w1.sc + g.dir * w1.len / 2
		return (rear - w_end) * g.dir
	var w_near: float = w1.sc - g.dir * w1.len / 2   # dock: the smokebox end buffers up to the first wagon
	return (w_near - g.s) * g.dir

func _steam_couple() -> void:
	var R: Dictionary = ra
	var t = R.tt
	var T: Train = g.train
	T.vehs = R.grp + R.ws
	T.length = 0.0
	for v in T.vehs:
		T.length += v.len
	T.length += (T.vehs.size() - 1) * 0.5
	var gap := _steam_gap()
	if R.pushed:
		g.s -= g.dir * (gap - 0.5)
		T.set_propel(false)
	else:
		g.s += g.dir * (gap - 0.5)
		T.set_propel(true)
	g.v = 0
	g.thr = 0
	g.gear = 1
	g.lock = false
	ra = null
	g.place()
	LR.hud.set_lever(0)
	LR.sfx.play("stop_thud")
	LR.sfx.play("chime")
	LR.hud.update_hud(true)
	if R.pushed:
		LR.hud.toast("Coupled up! Pull the wagons forward")
		phase = "toLoad"
		set_obj("Pull forward and stop with the wagons beside the %s" % ("log loader" if job.cargo == "logs" else "loading bin"), zone_front(w.sites.load), null)
	else:
		LR.hud.toast("Coupled up! Push the wagons home")
		phase = "toTT"
		set_obj("Push the wagons back to %s, over the turntable onto the siding, then uncouple" % txt.home, 0.6, txt.slow_home)

func _steam_update(dt: float) -> void:
	var R: Dictionary = ra
	if R.stage != "couple":
		return
	var gap := _steam_gap()
	var sg := -1.0 if R.pushed else 1.0   # reverse onto the wagons at camp, forward at the dock
	var want := sg * clampf(sqrt(2 * 0.45 * maxf(gap - 0.5, 0)), 0.4, 2.0)
	g.v = move_toward(g.v, want, dt * 1.0)
	g.thr = 0.15
	if gap < 0.6:
		_steam_couple()

# ---------- passengers ----------
func passenger_update(dt: float) -> void:
	if board != null:
		board.t += dt
		if board.t > 4.5:
			var st: Dictionary = board.st
			pax += board.nb
			board = null
			g.lock = false
			after_stop(st)
		return
	if phase == "switch":
		return
	if next < 0 or next >= w.stations.size():
		return
	var st: Dictionary = w.stations[next]
	if is_stopped() and alongside(st):
		var r := w.swap_passengers(st, pax > 0)
		board = {"st": st, "t": 0.0, "nb": r.nb, "na": r.na}
		g.lock = true
		LR.hud.set_lever(0)
		LR.sfx.play("ding")
		LR.hud.toast("%d off, %d on at %s" % [r.na, r.nb, st.name] if r.na > 0 else "All aboard at %s!" % st.name)
		return
	var past: float = tr.s_dist(st.ps + st.PL, g.s) if tr.closed else (g.s - st_front(st)) * g.dir
	if absf(g.v) > 2 and past > 60 and past < 400:
		LR.hud.toast("Oops, you missed %s!" % st.name)
		advance()

func advance() -> void:
	var n := w.stations.size()
	if job.kind == "metro":
		next = clampi(next + g.dir, 0, n - 1)
	else:
		next = (next + 1) % n
	next_obj()

func next_obj() -> void:
	var st: Dictionary = w.stations[next]
	var t = "Next stop: " + st.name
	if job.id == "mountain":
		t = "Take the passengers up into the mountains to Alpine Chalet" if st.name == "Alpine Chalet" else "Take everyone back down to Grand Central City"
	if job.kind == "metro":
		var e: Dictionary = w.stations[w.stations.size() - 1] if g.dir > 0 else w.stations[0]
		t = "Next stop: %s  ·  to %s" % [st.name, e.name]
	set_obj(t, st_front(st), "Slow down for %s!" % st.name)

func after_stop(st: Dictionary) -> void:
	if job.kind == "metro":
		var last := w.stations.size() - 1 if g.dir > 0 else 0
		if w.stations.find(st) == last:
			phase = "switch"
			set_obj("End of the line at %s." % st.name, null)
			var other: String = (w.stations[0] if g.dir > 0 else w.stations[w.stations.size() - 1]).name
			show_action("Switch to the train to " + other, func():
				LR.hud.fade("Changing to the platform for %s…" % other, func():
					g.dir = -g.dir
					g.s = st_front(st)
					g.v = 0
					g.place()
					g.snap = true
					phase = "run"
					next = w.stations.find(st) + g.dir
					next_obj()
					LR.hud.toast("Doors closing, please stand clear")))
			return
	advance()

## objective text for the HUD panel and distance readout
func hud_text() -> Array:
	var d := ""
	var t := obj
	var r = remaining()
	if board != null:
		t = "Passengers are getting on and off…"
	elif turn != null:
		t = "Round goes the turntable!"
	elif act != null:
		d = "Here!"
	elif r != null:
		var a := absf(r)
		d = "Here!" if a < 15 else ("%.1f km" % (a / 1000.0) if a > 1000 else "%d m" % (int(round(a / 10.0)) * 10))
		if r < -15 and job.kind != "loop":
			d += " behind"
	return [t, d]
