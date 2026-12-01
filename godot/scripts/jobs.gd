class_name Jobs
extends Node
## Gameplay for each job, ported from jobs.js.
##  freight: load at the camp/mine -> haul -> unload at the dock/port -> turntable -> haul back -> turntable -> load again
##  loop:    stop at every station round a loop, passengers step off and new ones board
##  metro:   Sydney Central -> Hornsby stopping at every station, then switch to the train back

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
	return 2 if LR.eng.id == "steam" else 1

func is_stopped() -> bool:
	return absf(g.v) < 0.15 and g.auto == null

func wagons_off() -> float:
	var ws := wagons()
	return (g.train.offset_of(ws[0]) + g.train.offset_of(ws[ws.size() - 1])) / 2

func zone_front(z: Dictionary) -> float:
	return z.c + g.dir * wagons_off()

func wagons_in(z: Dictionary) -> bool:
	for v in wagons():
		if absf(v.sc - z.c) > z.half - v.len / 2 + 3:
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
	if tr.closed:
		return tr.s_dist(st.ps - 10, g.s - L) <= st.PL + 20 - L
	var a := minf(g.s, g.s - g.dir * L)
	var b := maxf(g.s, g.s - g.dir * L)
	return a >= st.ps - 10 and b <= st.ps + st.PL + 10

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
	hide_action()
	g.reset_state()
	if job.kind == "freight":
		txt = TXT[job.cargo]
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
		turn.tt.ang = (k * k * (3 - 2 * k)) * PI
		if turn.t > 9 and not turn.fading:
			turn.fading = true
			LR.hud.fade("The engine runs around to the other end of the train…", finish_turn)
		return
	if job.kind == "freight":
		freight_update()
	else:
		passenger_update(dt)

# ---------- freight ----------
func freight_update() -> void:
	var P := phase
	if P == "toLoad" or P == "readyLoad":
		var ok := is_stopped() and g.dir == 1 and wagons_in(w.sites.load)
		if ok and P == "toLoad":
			phase = "readyLoad"
			show_action(txt.load, start_load)
		elif not ok and P == "readyLoad":
			phase = "toLoad"
			hide_action()
		elif not ok and is_stopped() and hint <= 0 and g.dir == 1 and absf(wagons_center() - w.sites.load.c) < 120 and tgt != null:
			LR.hud.toast("Drive forward a little more" if wagons_center() < w.sites.load.c else "Back up a little")
			hint = 4
	elif P == "toUnload" or P == "readyUnload":
		var ok := is_stopped() and wagons_in(w.sites.unload)
		if ok and P == "toUnload":
			phase = "readyUnload"
			show_action(txt.unload, start_unload)
		elif not ok and P == "readyUnload":
			phase = "toUnload"
			hide_action()
		elif not ok and is_stopped() and hint <= 0 and absf(wagons_center() - w.sites.unload.c) < 120:
			LR.hud.toast("Drive forward a little more" if (wagons_center() - w.sites.unload.c) * g.dir < 0 else "Too far! Back up a little")
			hint = 4
	elif P == "toTT" or P == "readyTT":
		var t = on_tt()
		if t and P == "toTT":
			phase = "readyTT"
			show_action("Turn around", func(): start_turn(t))
		elif not t and P == "readyTT":
			phase = "toTT"
			hide_action()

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
		C.q({"t": "move", "s": w.sites.load.c - 40}).q({"t": "call", "fn": done})
	else:
		var list := []
		var chute := LR.v3(w.sites.chute)
		for v in wagons():
			list.append({"front": w.sites.load.c + g.train.offset_of(v), "pause": 2.6, "on_pause": func(dt):
				v.load = minf(1, v.load + dt / 2.3)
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
		set_obj("Drive on to the turntable at the end of the line", tr.L - 0.5 if g.dir > 0 else 0.5, null)
	if job.cargo == "logs":
		var C: Props.Crane = w.anim("crane")
		var B: Props.Barge = w.anim("barge")
		var base := C.F().origin.y
		for v in wagons():
			C.q({"t": "move", "s": v.sc}).q({"t": "swing", "th": 0.0}).q({"t": "hook", "y": v.global_position.y + 1.55 + 1.4})
			C.q({"t": "call", "fn": _take_from_wagon.bind(C, v)}).q({"t": "hook", "y": base + C.Ht - 1.5}).q({"t": "swing", "th": PI})
			C.q({"t": "hook", "y": w.water_y + 1.4 + 1.35 + floor(B.stacks.size() / 3.0) * 1.2})
			C.q({"t": "call", "fn": _drop_on_barge.bind(C, B)}).q({"t": "hook", "y": base + C.Ht - 1.5})
		C.q({"t": "swing", "th": 0.0}).q({"t": "call", "fn": done})
	else:
		var list := []
		var conv: Props.Conveyor = w.anim("conveyor")
		for v in wagons():
			list.append({"front": w.sites.unload.c + g.train.offset_of(v), "pause": 2.8, "on_pause": func(dt):
				v.load = maxf(0, v.load - dt / 2.3)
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
	turn = {"tt": t, "t": 0.0, "n": n_turn(), "gap": 0.0, "fading": false}

func finish_turn() -> void:
	var T: Dictionary = turn
	var d := g.dir
	var rear := g.s - d * g.train.length
	g.dir = -d
	g.s = rear - d * 2
	T.tt.ang = 0.0
	T.tt.upd(0)
	turn = null
	g.lock = false
	g.v = 0
	g.place()
	g.snap = true
	if T.tt.end > 0:
		phase = "toTT"
		set_obj("Head back to %s and drive onto the turntable" % txt.home, 0.5, txt.slow_home)
	else:
		phase = "toLoad"
		set_obj("Drive forward and stop with the wagons beside the %s" % ("log loader" if job.cargo == "logs" else "loading bin"), zone_front(w.sites.load), null)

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
	if absf(g.v) > 2 and past > 40 and past < 400:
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
			var label := "Switch to the train back to Central" if g.dir > 0 else "Switch to the train to Hornsby"
			show_action(label, func():
				LR.hud.fade("Changing to the platform for Central…" if g.dir > 0 else "Changing to the platform for Hornsby…", func():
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
		t = "Round and round goes the turntable!"
	elif act != null:
		d = "Here!"
	elif r != null:
		var a := absf(r)
		d = "Here!" if a < 15 else ("%.1f km" % (a / 1000.0) if a > 1000 else "%d m" % (int(round(a / 10.0)) * 10))
		if r < -15 and job.kind != "loop":
			d += " behind"
	return [t, d]
