class_name Jobs
extends Node
## Gameplay for each job, ported from jobs.js.
##  freight: load at the camp/mine -> haul -> unload at the dock/port -> turntable -> haul back -> turntable -> load again
##  loop:    stop at every station round a loop, passengers step off and new ones board
##  metro:   Sydney Town Hall -> Hornsby stopping at every station, then switch to the train back
##  terminus: Fort William -> Mallaig stopping at every station; at the end everyone gets off, the steam engine is
##           uncoupled, turned on the turntable and runs round its coaches (others change ends), and the train goes
##           back the other way as the other kind of run (day or night sleeper)

const TXT := {
	"logs": {"load": "Load the logs", "unload": "Unload the logs", "home": "the yard", "away": "the dock at Nanaimo", "slow": "Slow down! The dock is coming up.", "slow_load": "Slow down! The logging camp is coming up.",
		"slow_home": "Slow down! The yard and its points are coming up.", "loaded": "All loaded! Take the logs to the dock.", "done": "Logs delivered to the barge!"},
	"ore": {"load": "Load the ore", "unload": "Unload the ore", "home": "the mine", "away": "the port", "slow": "Slow down! The port is coming up.",
		"slow_home": "Slow down for the mine turntable!", "loaded": "Hoppers full! Take the ore to the port.", "done": "Ore is on its way to the ship!"},
	"coal": {"load": "Load the coal", "unload": "Unload the coal", "home": "Daban yard", "away": "the mine", "slow": "Slow down! The mine is coming up.",
		"slow_home": "Slow down! Daban yard and its points are coming up.", "loaded": "Wagons full of coal!", "done": "All the coal is on its way to the power station!"},
	"goods": {"load": "Load the freight", "unload": "Unload onto the barge", "home": "Ludlow yard", "away": "Chattanooga", "slow": "Slow down! The freight house is coming up.",
		"slow_home": "Slow down! Ludlow yard and its points are coming up.", "loaded": "All the freight is on!", "done": "All the freight is on the barge!",
		"slow_port": "Slow down! Chattanooga is coming up."},
	"mixed": {"load": "Load the freight", "unload": "Unload the train", "home": "Cheyenne yard", "away": "Ogden", "slow": "Slow down! The freight town is coming up.",
		"slow_home": "Slow down! Cheyenne yard and its points are coming up.", "loaded": "Everything is aboard!", "done": "The whole train is unloaded!",
		"slow_port": "Slow down! Ogden is coming up."}}
## what each town on the Overland Route puts on the train
const MIXED := [["Load the machinery and the crates", "machinery and crates", ["flat", "box"]], ["Load the coal", "coal", ["hop"]], ["Load the cattle and sheep", "livestock", ["stock"]]]

var job: Dictionary
var txt: Dictionary
var phase := ""
var obj := ""
var tgt = null
var slow = null
var warned := false
var count := 0
var pax := 0          # passengers aboard now
var served := 0       # everyone who has boarded this run
var cap := 0          # what the train holds (seated, plus standing on commuter trains and trams)
## passengers per coach and for the engine's own cars (multiple units, driving trailers), from the real stock
const PAX_CAR := {"steam": 56, "hst": 76, "ea": 56, "f7": 44, "nrclass": 24, "black5": 60, "jupiter": 32, "gp40": 56, "tgv": 46, "ice3": 58, "e5": 92, "hudson": 36, "electric": 180, "re460": 72, "class710": 175, "cta7000": 90, "shinkansen": 85, "zero": 100,
	"wclass": 0, "zclass": 0, "gclass": 0, "remodelado": 0}
const PAX_OWN := {"electric": 300, "re460": 60, "ice3": 92, "e5": 58, "class710": 330, "cta7000": 180, "shinkansen": 53, "zero": 75, "wclass": 90, "zclass": 136, "gclass": 210, "remodelado": 58}
const TAIL_CAP := 165   # what the train coupled behind holds (the E6's four cars)
var hint := 0.0
var act = null        # {label, fn}
var turn = null       # {tt, t, n, gap, fading}
var board = null      # {st, t, nb, na}
var ra = null         # run-around after the turntable: the engine leaves its wagons, goes round the loop line and backs on at the other end
var cut = null        # wagons the driver has uncoupled: {ws, off, cs, cv, o, ng, len_g, age} - they roll on by themselves
var loops := {}       # turntable end -> loop line route {R, Q, a3, side}
var yard_told := 0.0  # the coal yard: when the last "set the points" reminder was given
const ROAD_NAMES := ["Hopper road", "Wagon siding", "Engine siding"]
const ROAD_NAMES_SHED := ["Main line", "Wagon siding", "Engine shed"]   # a yard with an engine house
var cut2 := {}        # a yard with a third road (the log run): the rest of the empties, on it, until the first cut is coupled up
var mix := {}         # the Overland Route's mixed freight: where each kind of car stands in the train's first order (_mix_off)
var mix_order := []   # and that order
var un_i := 0         # which part of it is being unloaded (_un_groups)
var yard_all := []    # every vehicle of the train, while some of them stand apart on that road
var stop_i := 0       # the Rathole: which freight town is next (SITES.loads)
## which side of the main line the run-around loop is on, at the home and far ends (+ = track right)
const LOOP_SIDE := {"logging": [1, -1], "mining": [-1, -1], "coal": [1, 1], "highlands": [-1, -1], "rathole": [1, -1], "overland": [1, -1], "indianpacific": [-1, -1], "scotsman": [-1, -1], "mountain": [-1, -1], "limiteds": [-1, -1], "superchief": [-1, -1], "pacific": [-1, -1]}
const LOOP_OFF := 6.5
var next := 0
var leg_start := false   # terminus: the train stands at the start of a leg; its first stop is for boarding only
var arr_i := -1          # terminus: the station the last leg ended at
var turns: Array = []     # loop lines that turn back on themselves at a turntable (the cable car): [{name, c, end}]
const DayCycle := preload("res://scripts/daycycle.gd")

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

## where the train loads next: the town it is heading for on the Rathole, else the one loading place
func load_site() -> Dictionary:
	if job.get("shed", false) and w.sites.has("loads"):
		var z: Dictionary = w.sites.loads[clampi(stop_i, 0, w.sites.loads.size() - 1)]
		return _mix_site(z, MIXED[stop_i][2][0]) if job.cargo == "mixed" and stop_i < MIXED.size() else z
	return w.sites.load

## where the train unloads. The mixed freight in the other order (far siding first) does it in two goes: the cars at its
## head stop at their own docks first, then it draws forward for the rest
func unload_site() -> Dictionary:
	var z: Dictionary = w.sites.unload
	return _mix_site(z, _un_groups()[un_i][0]) if job.get("cargo", "") == "mixed" and not mix.is_empty() else z

func _un_groups() -> Array:
	if absf(_mix_shift("flat") - _mix_shift("hop")) < 1.0:
		return [["flat", "box", "hop", "stock"]]
	return [["hop", "stock"], ["flat", "box"]]

func _mix_site(z: Dictionary, kind: String) -> Dictionary:
	if mix.is_empty():
		return z
	var q := z.duplicate()
	q.c = float(z.c) + _mix_shift(kind)
	return q

## the docks, chutes and ramps are built for the train in its first order (overland.js ovOff): how much further on the
## train must stop for its cars of this kind to stand at them in the order it was coupled up in
func _mix_shift(kind: String) -> float:
	var a = _mix_off(kind, wagons())
	return float(mix[kind]) - a if a != null and mix.has(kind) else 0.0

## how far ahead of the middle of the train the first car of a kind stands
func _mix_off(kind: String, ws: Array):
	var o := 0.0
	var first = null
	var mids := []
	for v in ws:
		if first == null and v.car == kind:
			first = o + v.len / 2
		mids.append(o + v.len / 2)
		o += v.len + 0.5
	return null if first == null else (mids[0] + mids[mids.size() - 1]) / 2 - first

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

## the HUD's signal: red once the train is in the right place to stop (a load or unload spot, or the next station)
## and while it works there; green again when it is clear to go
func signal_red() -> bool:
	if g == null:
		return false
	if board != null:
		return true
	if LR.traffic != null and LR.traffic.red_ahead():   # the tram: a red traffic light ahead
		return true
	if LR.branch and LR.branch.on_branch() and LR.branch.B.has("park"):
		return LR.branch.signal_red()
	if job.kind == "freight":
		if phase in ["loading", "unloading", "readyLoad", "readyUnload"]:
			return true
		if cut != null or g.train.propel or ra != null or turn != null:
			return false
		if phase == "toLoad":
			return g.dir == 1 and wagons_in(load_site())
		if phase == "toUnload":
			return wagons_in(unload_site())
		return false
	if job.kind == "terminus" and phase in ["toTT", "readyTT", "turning", "switch"]:
		return false
	if phase == "toTurn" or phase == "turning":
		return false
	if next < 0 or next >= w.stations.size():
		return false
	return alongside(w.stations[next])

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
	if LR.derail and LR.derail.off_rails() and not text.begins_with("Derailed"):
		LR.derail.saved = [text, target, slow_msg]   # shown once the train is back on the rails
		return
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
	served = 0
	var nc := 0
	for c in j.get("cars", []):
		if c == "coach":
			nc += 1
	cap = int(PAX_CAR.get(j.eng, 60)) * nc + int(PAX_OWN.get(j.eng, 0))
	hint = 0
	act = null
	turn = null
	board = null
	ra = null
	cut = null
	loops = {}
	stop_i = 0
	un_i = 0
	delivered = 0
	if not yard_all.is_empty() and yard_all[0] == g.train.vehs[0]:   # started again with cars still on the far siding
		g.train.vehs = yard_all.duplicate()
	yard_all = []
	cut2 = {}
	DayCycle.ret = false
	for a in w.anims:   # started again in the middle of loading: the cranes and the men drop what they were doing
		if a.has_method("reset"):
			a.reset()
	g.train.arrange(true)
	if not g.train.tail.is_empty():
		cap += TAIL_CAP
	hide_action()
	g.reset_state()
	if job.kind == "freight":
		txt = TXT[job.cargo]
		tr.ext0 = 0.0
		g.train.set_propel(false)
		for t in w.turntables():   # every engine, steam or diesel, turns and runs round on the loop line
			loops[t.end] = _make_loop(t)
		tr.yard = {}
		tr.route = 0
		g.train.route = 0
		if job.get("yard", false) and w.sites.has("yard"):
			_yard_start()
		else:
			g.s = w.sites.load.c + wagons_off()
			phase = "toLoad"
			set_obj('Welcome to %s! Press "%s" to fill the wagons.' % [txt.home, txt.load], null)
	else:
		Train.coach_cut = job.kind == "terminus"
		if job.kind == "terminus":
			g.train.set_propel(false)
			tr.ext0 = 0.0
			if LR.is_steam():   # the steam engine turns at each end and runs round its coaches on the loop line
				for t in w.turntables():
					loops[t.end] = _make_loop(t)
		_setup_turns()
		var i0 := 0   # where the run starts (job.first: a station's name; the first otherwise)
		for i in w.stations.size():
			if w.stations[i].name == String(job.get("first", "")):
				i0 = i
		var st: Dictionary = w.stations[i0]
		g.s = st.ps + st.PL - 4
		next = i0
		phase = "run"
		leg_start = job.kind == "terminus"
		if job.kind == "terminus":
			set_obj("Passengers are boarding at %s for %s" % [st.name, _leg_name()], null)
		else:
			set_obj("Passengers are boarding at " + st.name, null)
	g.place()
	g.snap = true
	g.ts = null
	if phase == "yardOut" and job.get("shed", false):   # seen from in front: the shed's roof would hide the engine from behind
		g.yaw = 2.55
		g.pitch = 0.16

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
	elif job.kind == "terminus" and phase in ["toTT", "readyTT"]:
		_tt_phase()
	elif phase == "toTurn":
		_turn_phase()
	else:
		passenger_update(dt)

# ---------- freight ----------
func freight_update() -> void:
	var P := phase
	if P == "toLoad" or P == "readyLoad":
		var ok := is_stopped() and g.dir == 1 and cut == null and not g.train.propel and wagons_in(load_site())
		if ok and P == "toLoad":
			phase = "readyLoad"
			show_action(MIXED[stop_i][0] if job.cargo == "mixed" else txt.load, start_load)
		elif not ok and P == "readyLoad":
			phase = "toLoad"
			hide_action()
		elif not ok and is_stopped() and hint <= 0 and cut != null and absf(wagons_center() - load_site().c) < 120:
			LR.hud.toast("Couple up to the wagons first: back on gently")
			hint = 5
		elif not ok and is_stopped() and hint <= 0 and g.dir == 1 and absf(wagons_center() - load_site().c) < 120 and tgt != null:
			LR.hud.toast("Drive forward a little more" if wagons_center() < load_site().c else "Back up a little")
			hint = 4
	elif P == "toUnload" or P == "readyUnload":
		var ok := is_stopped() and cut == null and not g.train.propel and wagons_in(unload_site())
		if ok and P == "toUnload":
			phase = "readyUnload"
			show_action(txt.unload, start_unload)
		elif not ok and P == "readyUnload":
			phase = "toUnload"
			hide_action()
		elif not ok and is_stopped() and hint <= 0 and cut != null and absf(wagons_center() - unload_site().c) < 120:
			LR.hud.toast("Couple up to the wagons first: back on gently")
			hint = 5
		elif not ok and is_stopped() and hint <= 0 and absf(wagons_center() - unload_site().c) < 120:
			LR.hud.toast("Drive forward a little more" if (wagons_center() - unload_site().c) * g.dir < 0 else "Too far! Back up a little")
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
		return "Uncouple the %s before you turn the engine" % _cars()
	if absf(cut.cv) > 0.05:
		return "Wait for the %s to stop rolling" % _cars()
	var out: int = g.dir
	var d_f: float = absf(t.end - t.s)
	var near := 1e9
	var far := -1e9
	for v in cut.ws:
		var a: float = (t.s - v.sc) * out
		near = minf(near, a - v.len / 2)
		far = maxf(far, a + v.len / 2)
	var beyond := far < 0.0   # all the wagons are past the turntable, on the siding beyond it
	if beyond or near < -0.5:
		return "Leave the %s behind the engine, then drive onto the turntable" % _cars()
	var shift := maxf(0.0, d_f + 0.8 - near)
	if far + shift > loops[t.end].a2 - 1.0:
		return "Uncouple nearer the turntable, so the loop line can get round the %s" % _cars()
	return ""

func _hold(cargo_yaw: float, d: float) -> void:
	g.lock = true
	LR.hud.set_lever(0)
	LR.hud.set_cam(0)
	g.yaw = cargo_yaw
	g.cdist = maxf(g.cdist, d)

func start_load() -> void:
	phase = "loading"
	if job.cargo == "goods":
		_load_goods()
		return
	if job.cargo == "mixed":
		_load_mixed()
		return
	_hold(-1.2 if job.cargo == "logs" else -0.9, 34)
	var done := func():
		g.lock = false
		LR.hud.toast(txt.loaded)
		LR.sfx.horn_soon()
		if job.get("loadFar", false):   # the colliery is at the far end: turn the engine there before heading home
			phase = "toTT"
			set_obj("Uncouple the wagons and drive the engine onto the turntable", tr.L - 0.5 if g.dir > 0 else 0.5, null)
		else:
			phase = "toUnload"
			set_obj("Take the %s to %s" % [job.cargo, txt.away], zone_front(unload_site()), txt.slow)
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
			list.append({"front": w.sites.load.c + g.dir * g.train.offset_of(v), "pause": 1.4, "on_pause": func(dt):
				v.load = minf(1, v.load + dt / 1.2)
				v.update_parts()
				for k in 2:
					g.spawn_p(chute + Vector3((randf() - 0.5) * 0.8, 0, (randf() - 0.5) * 0.8), Vector3(0, -1, 0), {"sh": 0.32, "tint": 1.0, "s0": 0.5, "s1": 0.9, "life": 0.9})
				LR.sfx.pour(dt)})
		list.sort_custom(func(a, b): return a.front * g.dir < b.front * g.dir)   # in the order the train meets them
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
	var tp: Vector3 = C.tip()
	B.put(Vector3(tp.x, C.hook_y - 1.35, tp.z))
	LR.sfx.play("bump", 0.5)

func start_unload() -> void:
	phase = "unloading"
	if job.cargo == "goods":
		_unload_goods()
		return
	if job.cargo == "mixed":
		_unload_mixed()
		return
	_hold(1.3 if job.cargo == "logs" else 1.0, 38)
	var done := func():
		g.lock = false
		count += 1
		DayCycle.ret = job.get("shed", false)
		phase = "toTT"
		LR.hud.toast(txt.done)
		LR.sfx.play("chime")
		set_obj("Uncouple the wagons and drive the engine onto the turntable", tr.L - 0.5 if g.dir > 0 else 0.5, null)
	if job.cargo == "logs":
		var C: Props.Crane = w.anim("crane")
		var B: Props.Barge = w.anim("barge")
		var base := C.F().origin.y
		# which side of the barge faces the crane
		var toward := -1.0 if (B.F.affine_inverse() * C.F().origin).x < 0.0 else 1.0
		var n0: int = B.stacks.size() if B.stacks.size() + wagons().size() <= B.CAP else 0
		if n0 == 0:
			B.stacks.clear()
		var i := 0
		for v in wagons():
			var sl: Vector3 = B.slot(n0 + i, toward)
			var P: Vector3 = B.world(sl)
			var a: Vector2 = Vector2(0, 0)
			var keep_s: float = C.s
			C.s = B.s0 + sl.z   # aim from beside the slot
			a = C.aim(P)
			C.s = keep_s
			C.q({"t": "move", "s": v.sc}).q({"t": "swing", "th": 0.0}).q({"t": "hook", "y": v.global_position.y + 1.55 + 1.4})
			C.q({"t": "call", "fn": _take_from_wagon.bind(C, v)}).q({"t": "hook", "y": base + C.Ht - 1.5})
			C.q({"t": "move", "s": a.x}).q({"t": "swing", "th": a.y})
			C.q({"t": "hook", "y": P.y + 1.35})
			C.q({"t": "call", "fn": _drop_on_barge.bind(C, B)}).q({"t": "hook", "y": base + C.Ht - 1.5}).q({"t": "swing", "th": 0.0})
			i += 1
		C.q({"t": "call", "fn": done}).q({"t": "swing", "th": 0.0})
	else:
		var list := []
		var conv: Props.Conveyor = w.anim("conveyor")
		for v in wagons():
			list.append({"front": unload_site().c + g.dir * g.train.offset_of(v), "pause": 1.4, "on_pause": func(dt):
				v.load = maxf(0, v.load - dt / 1.2)
				v.update_parts()
				var p: Vector3 = v.global_transform * Vector3(0, 0.8, 0)
				for k in 2:
					g.spawn_p(p + Vector3((randf() - 0.5) * 1.5, 0, (randf() - 0.5) * 2), Vector3(0, -1, 0), {"sh": 0.32, "tint": 1.0, "s0": 0.5, "s1": 0.9, "life": 0.6})
				if conv:
					conv.run = 4.0
					conv.feed += dt * 8
				LR.sfx.pour(dt)})
		list.sort_custom(func(a, b): return a.front * g.dir < b.front * g.dir)   # in the order the train meets them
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
	ra.stage = "loop"
	g.lock = ra.auto
	g.v = 0
	g.gear = 1
	LR.hud.set_lever(0)
	LR.hud.update_hud(true)
	if ra.auto:
		set_obj("The engine runs round its wagons on the loop line…", null)
	elif manual_loop():
		set_obj("Set the points for the loop line, then drive round past the wagons", null)
		LR.hud.toast("Tap Points to set them for the loop line")
	else:
		set_obj("Drive forward along the loop line, past the %s, onto the main line" % _cars(), null)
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
	var Lp := {"R": R, "Q": Q, "a2": a2, "a3": a3, "q_start": d_f + 0.3, "side": side, "pts": 0}
	Lp.q3 = route_q(Lp, a3)
	_loop_mesh(Lp, t)
	if manual_loop():   # the driver works these points: green strips and a lamp board show which way they lie
		var on_main := func(a: float) -> Vector3: return _main_pt(t.s - out * a, 0)
		Lp.glow = [[_glow_strip(on_main, a3 - GLOW_LEN, a3 + 10.0)],
			[_glow_strip(func(q): return route_at(Lp, q), Lp.q3 - GLOW_LEN, Lp.q3), _glow_strip(on_main, a3, a3 + 10.0)]]
		var Fb := tr.fr_s(t.s - out * (a3 + 7.0), -side * 3.4, 0)
		Lp.lamps = _lamp_board(Fb, [0.0, side * LOOP_OFF], out)
		_loop_pts_show(Lp)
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
					LR.track.vroute = 0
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
	if manual_loop() and int(R.lp.pts) != 1 and R.q > R.lp.q3 - LOOP_STOP:   # the points are set against the loop line
		R.q = R.lp.q3 - LOOP_STOP
		if absf(g.v) > 1.5:
			LR.sfx.bump(2.0)
		g.v = 0
		if R.told <= 0:
			LR.hud.toast("Stop! Set the points for the loop line")
			LR.sfx.play("bell")
			R.told = 5.0
	# the whole engine is past the points: it is back on the main line, on the far side of its wagons
	if R.q - R.len_g > R.lp.q3 + 1.0:
		var t = R.tt
		var a: float = R.lp.a3 + (R.q - R.lp.q3)
		R.stage = "main"
		g.s = t.s - R.out * a
		g.dir = -R.out
		g.train.length = R.len_g
		if manual_loop():
			set_obj("Stop, set the points for the main line, then reverse onto the wagons", null)
			LR.hud.toast("Clear of the points! Stop and set them for the main line")
		elif not R.auto:
			set_obj("Now stop, change to reverse and back gently onto the wagons", null)
			LR.hud.toast("Points changed! Stop, then reverse back onto the wagons")
			LR.sfx.play("notch")

func ra_update(dt: float) -> void:
	var R: Dictionary = ra
	var t = R.tt
	if R.stage == "loop":
		R.told -= dt
	if manual_loop() and R.stage == "main" and int(R.lp.pts) != 0:
		var rear: float = (t.s - g.s) * R.out - R.len_g   # the engine's back end, nearest the points and the wagons
		if rear < R.lp.a3 + 1.5:
			g.s = t.s - R.out * (R.lp.a3 + 1.5 + R.len_g)
			if absf(g.v) > 1.5:
				LR.sfx.bump(2.0)
			g.v = 0
			R.told -= dt
			if R.told <= 0:
				LR.hud.toast("Stop! Set the points for the main line")
				LR.sfx.play("bell")
				R.told = 5.0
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
			if not R.auto and absf(g.v) < 0.1 and g.gear > 0 and R.told <= 0 and a_front - R.len_g > R.lp.a3 + 2 and not (manual_loop() and int(R.lp.pts) != 0):
				LR.hud.toast("Change to reverse (the R button) and back onto the %s" % _cars())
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
	if job.kind == "terminus":
		_next_leg(w.stations[arr_i])
		return
	if job.get("shed", false) and not (t.end > 0 and job.get("loadFar", false)):
		if t.end > 0:
			phase = "toTT"
			set_obj("Head home to %s. Set the points for the main line on the way in, then uncouple by the turntable" % txt.home, 0.5, txt.slow_home)
		else:   # turned at home: the engine is at the top end of its flatcars
			phase = "yardIn"
			set_obj("Pull the %s up the yard, past the points" % _wag(), float(tr.yard.sp) + g.train.length + 10.0, null)
		return
	if t.end > 0 and job.get("loadFar", false):
		phase = "toUnload"
		DayCycle.ret = true   # over the pass again with the coal
		set_obj("Take the coal back over the pass to %s. Set the points for the main line on the way in" % txt.home, zone_front(unload_site()), txt.slow_home)
	elif t.end > 0:
		phase = "toTT"
		set_obj("Head back to %s, uncouple and drive onto the turntable" % txt.home, 0.5, txt.slow_home)
	else:
		phase = "toLoad"
		set_obj("Drive forward and stop with the wagons beside the %s" % ("log loader" if job.cargo == "logs" else "loading bin"), zone_front(w.sites.load), txt.slow if job.get("loadFar", false) else null)


# ---------- the coal yard: sidings, points and the start among the wagons ----------
## The engine starts alone on the engine siding, its empty wagons beside it on the wagon siding. Drive forward over
## the points, set them for the wagon siding, back onto the empties; later, coming home loaded, set them for the
## hopper road. The points can only be changed while nothing stands on them.
func _yard_start() -> void:
	tr.yard = w.sites.yard
	var Y: Dictionary = tr.yard
	var sp: float = Y.sp
	var tl: float = Y.tl
	_yard_mesh()
	var T: Train = g.train
	if job.cargo == "mixed":   # each run starts with the cars on the same sidings, however the last one was coupled up
		if mix_order.is_empty() or not mix_order[0] in T.vehs:
			mix_order = wagons().duplicate()
			mix = {}
			for k in ["flat", "box", "hop", "stock"]:
				mix[k] = _mix_off(k, mix_order)
		T.vehs = T.vehs.slice(0, T.vehs.size() - mix_order.size()) + mix_order
	var ws := wagons()
	var ng := T.vehs.size() - ws.size()
	var len_g := 0.0
	for k in ng:
		len_g += T.vehs[k].len
	len_g += (ng - 1) * 0.5
	# with a third road (the log run) the empties stand on two sidings, to be collected one after the other
	if Y.sid.size() > 2 and ws.size() > 1:
		yard_all = T.vehs.duplicate()
		var n1 := (ws.size() + 1) / 2
		cut2 = _park(ws.slice(n1), 3, sp - tl - 6.0)
		ws = ws.slice(0, n1)
		T.vehs = T.vehs.slice(0, ng) + ws
	# the empties on the wagon siding, their top end a little short of the points
	var c: float = sp - tl - 6.0 - ws[0].len / 2
	var off := []
	for i in ws.size():
		var v: Train.Veh = ws[i]
		if i > 0:
			c -= ws[i - 1].len / 2 + 0.5 + v.len / 2
		v.sc = c
		v.load = 0.0
		v.update_parts()
		off.append(c - ws[0].sc)
	cut = {"ws": ws, "off": off, "cs": ws[0].sc, "cv": 0.0, "o": 1, "ng": ng, "len_g": len_g, "age": 5.0, "route": 1}
	T.length = len_g
	# the engine on the engine siding, facing the points
	tr.route = 2
	T.route = 2
	_points_show()
	g.dir = 1
	g.s = sp - tl - 4.0
	phase = "yardOut"
	if job.get("shed", false):
		set_obj("Drive out, past the points", sp + 4.0 + len_g, null)
		LR.hud.toast("Good %s! Your empty %s are on two sidings" % ["evening" if DayCycle.is_night_leg() else "morning", _wag()])
	else:
		set_obj("Drive forward out of the engine siding, over the points onto the main line", sp + 4.0 + len_g, null)
		LR.hud.toast("Welcome to the coal yard! Your empty wagons are on the next siding")

## stand wagons on a yard road with their top end at `top`; returns them as a cut waiting to be collected
func _park(ws: Array, r: int, top: float) -> Dictionary:
	var c: float = top - ws[0].len / 2
	var off := []
	for i in ws.size():
		var v: Train.Veh = ws[i]
		if i > 0:
			c -= ws[i - 1].len / 2 + 0.5 + v.len / 2
		v.sc = c
		v.load = 0.0
		v.update_parts()
		off.append(c - ws[0].sc)
	var C := {"ws": ws, "off": off, "cs": ws[0].sc, "cv": 0.0, "o": 1, "ng": 0, "len_g": 0.0, "age": 5.0, "route": r}
	tr.vroute = r
	for v in ws:
		v.transform = tr.veh_xform(v.sc + v.bh, v.sc - v.bh)
	tr.vroute = 0
	return C

## is any vehicle on the points (the turnout) right now?
func points_fouled() -> bool:
	if tr.yard.is_empty():
		return false
	var a: float = float(tr.yard.sp) - float(tr.yard.tl) - 2.0
	var b: float = float(tr.yard.sp) + 2.0
	var lo := minf(g.s, g.s - g.dir * g.train.length)
	var hi := maxf(g.s, g.s - g.dir * g.train.length)
	if hi > a and lo < b:
		return true
	if cut != null:
		var sp := _cut_span()
		if sp.y > a and sp.x < b:
			return true
	return false

## the points button: next road
func switch_points() -> void:
	if LR.branch and tr.yard.is_empty():
		LR.branch.switch()
		return
	if _loop_pts_active():
		var R: Dictionary = ra
		var fouled: bool = (R.stage == "loop" and R.q > R.lp.q3 - LOOP_STOP + 1.0) or \
			(R.stage == "main" and (t_of(R) - g.s) * R.out - R.len_g < R.lp.a3 + 1.0)
		if fouled:
			LR.hud.toast("Wait until the engine is clear of the points")
			return
		R.lp.pts = 1 - int(R.lp.pts)
		LR.sfx.play("notch")
		LR.sfx.play("click")
		LR.hud.toast("Points set for the " + ("loop line" if R.lp.pts == 1 else "main line"))
		_loop_pts_show(R.lp)
		if R.stage == "main" and R.lp.pts == 0:
			set_obj("Change to reverse and back gently onto the wagons", null)
		elif R.stage == "loop" and R.lp.pts == 1:
			set_obj("Drive forward along the loop line, past the wagons, onto the main line", null)
		LR.hud.update_hud(true)
		return
	if tr.yard.is_empty():
		return
	if points_fouled():
		LR.hud.toast("Wait until the train is clear of the points")
		return
	tr.route = (tr.route + 1) % (tr.yard.sid.size() + 1)
	LR.sfx.play("notch")
	LR.sfx.play("click")
	LR.hud.toast("Points set for the " + road_name(tr.route).to_lower())
	_points_show()
	LR.hud.update_hud(true)

func road_name(r: int) -> String:
	if r > 0 and tr.yard.sid.size() > 2:
		return String(tr.yard.sid[r - 1].name)
	return (ROAD_NAMES_SHED if job.get("shed", false) else ROAD_NAMES)[r]

func points_label() -> String:
	if LR.branch and tr.yard.is_empty():
		return LR.branch.label()
	if _loop_pts_active():
		return "Loop line" if int(ra.lp.pts) == 1 else "Main line"
	return road_name(tr.route)

## should the points button pulse (the points are set against where the train must go next)?
func points_urge() -> bool:
	if LR.branch and tr.yard.is_empty():
		return false
	if _loop_pts_active():
		return (ra.stage == "loop" and int(ra.lp.pts) != 1) or (ra.stage == "main" and int(ra.lp.pts) != 0)
	if job.get("shed", false):
		return phase in ["yardSwitch", "yardSwitchB", "yardSet", "yardSet2"] or ((phase in ["toTT", "readyTT"] or (phase == "toUnload" and job.get("loadFar", false))) and DayCycle.ret and tr.route != 0 and g.s > float(tr.yard.sp))
	return phase == "yardSwitch" or (phase == "toUnload" and tr.route != 0)

## a little track plan for the points button, for drivers who don't read: each road a line (x 0..1 toward the
## points on the right, y 0..1 top to bottom), the one the points are set for drawn bright
func points_diagram() -> Dictionary:
	if LR.branch and tr.yard.is_empty():
		return LR.branch.diagram()
	if _loop_pts_active():
		var main := [Vector2(0, 0.78), Vector2(1, 0.78)]
		var loop := [Vector2(0, 0.22), Vector2(0.55, 0.22), Vector2(0.8, 0.78), Vector2(1, 0.78)]
		return {"roads": [main, loop], "sel": int(ra.lp.pts)}
	if tr.yard.sid.size() > 2:   # the log run's four roads, laid out as they lie side by side
		var order := range(tr.yard.sid.size())
		order.sort_custom(func(a, b): return absf(tr.yard.sid[a].off) < absf(tr.yard.sid[b].off))
		var roads := [[Vector2(0, 0.14), Vector2(1, 0.14)]]
		roads.resize(tr.yard.sid.size() + 1)
		for k in order.size():
			var y: float = 0.14 + 0.74 * (k + 1) / order.size()
			roads[order[k] + 1] = [Vector2(0, y), Vector2(0.45 - 0.08 * k, y), Vector2(0.78, 0.14), Vector2(1, 0.14)]
		return {"roads": roads, "sel": tr.route}
	var r0 := [Vector2(0, 0.18), Vector2(1, 0.18)]
	var r1 := [Vector2(0, 0.52), Vector2(0.45, 0.52), Vector2(0.75, 0.18), Vector2(1, 0.18)]
	var r2 := [Vector2(0, 0.86), Vector2(0.3, 0.86), Vector2(0.75, 0.18), Vector2(1, 0.18)]
	return {"roads": [r0, r1, r2], "sel": tr.route}

func _loop_pts_active() -> bool:
	return manual_loop() and ra != null and ra.get("kind", "") == "loop" and ra.stage in ["loop", "main"] and ra.lp.has("glow")

func t_of(R: Dictionary) -> float:
	return float(R.tt.s)

## on the freight lines the driver works the run-round loop's points too
func manual_loop() -> bool:
	return job.get("kind", "") == "freight"

## is the points button wanted now (the train is near the yard)?
func points_near() -> bool:
	if LR.branch and tr.yard.is_empty():
		return LR.branch.near()
	if _loop_pts_active():
		return true
	if tr.yard.is_empty() or ra != null or turn != null or g.auto != null:
		return false
	return absf(g.s - float(tr.yard.sp)) < 600.0 or phase.begins_with("yard")

## once the whole train is out on the main line it follows the points again; prompts on the way
func yard_step(dt: float) -> void:
	if not g.train.tail.is_empty() and not g.train.tail_on:
		_tail_step(dt)
	if tr.yard.is_empty():
		return
	var sp: float = tr.yard.sp
	var lo := minf(g.s, g.s - g.dir * g.train.length)
	if lo > sp + 0.5 and g.train.route != tr.route:
		g.train.route = tr.route
	yard_told -= dt
	if ra != null or turn != null or g.auto != null:
		return
	var stopped := is_stopped()
	if job.get("shed", false) and _shed_step(stopped, sp, lo):
		return
	_pick_siding()
	var both := not cut2.is_empty()   # wagons on two sidings: the driver takes either first
	var rd: int = int(cut.route) if cut != null else 1
	var where: String = "%s or the %s" % [road_name(1).to_lower(), road_name(3).to_lower()] if both else road_name(rd).to_lower()
	match phase:
		"yardOut":
			if lo > sp + 2.0 and cut != null:
				phase = "yardSwitch"
				set_obj("Stop, then set the points for the %s" % where + (": your choice" if both else ""), null)
				LR.hud.toast("Clear of the points! Stop, then pick a siding: either one first" if both else "Clear of the points! Stop and set them for the %s" % where)
		"yardOutB":   # the first empties are on: pull them clear, then back onto the rest
			if lo > sp + 2.0:
				phase = "yardSwitchB"
				set_obj("Stop, then set the points for the %s" % where, null)
				LR.hud.toast("Clear of the points! Stop and set them for the %s" % where)
		"yardSwitchB":
			if tr.route == rd:
				phase = "yardBackB"
				set_obj("Back gently onto the other %s" % _wag(), cut.cs if cut != null else null)
				LR.hud.toast("Points set! Change to reverse, gently")
			elif stopped and yard_told <= 0:
				LR.hud.toast("Tap the Points button until it shows the %s" % where)
				yard_told = 6.0
		"yardSwitch":
			if tr.route == rd:
				phase = "yardBack"
				set_obj("Change to reverse and back gently onto the %s on the %s" % [_wag(), road_name(rd).to_lower()] if both else "Change to reverse and back gently onto the empty wagons", cut.cs if cut != null else null)
				LR.hud.toast("Points set! Now back onto the wagons (under 5 km/h)")
			elif stopped and yard_told <= 0:
				LR.hud.toast("Tap the Points button until it shows the %s" % where)
				yard_told = 6.0
		"yardBack", "yardBackB":
			if tr.route != rd and g.train.route != rd and yard_told <= 0:
				LR.hud.toast("The points must be set for the %s" % where)
				yard_told = 6.0
		"toUnload", "readyUnload":
			# coming home loaded: the points must be set for the hopper road before the train reaches them
			var front := g.s
			var ahead := front - sp   # how far the front is from the points (the train heads down toward s = 0)
			if g.dir < 0 and tr.route != 0 and lo > sp and ahead < 500 and yard_told <= 0:
				LR.hud.toast("Set the points for the hopper road!")
				LR.hud.show_mission(4)
				LR.sfx.play("bell")
				yard_told = 8.0
			if g.train.route != 0 and front < sp - 10 and stopped and yard_told <= 0:
				LR.hud.toast("Wrong road! Back out past the points, then set them for the hopper road")
				yard_told = 6.0

## wagons waiting on two sidings: the ones on the road the points are set for are the ones to couple up to first
func _pick_siding() -> void:
	if cut == null or cut2.is_empty() or not phase in ["yardOut", "yardSwitch", "yardBack"]:
		return
	if tr.route != int(cut2.route) or g.train.route != tr.route:
		return
	var o: Dictionary = cut
	cut = cut2
	cut2 = o
	cut.ng = o.ng
	cut.len_g = o.len_g
	cut.age = 5.0
	if phase == "yardBack":
		phase = "yardSwitch"   # said again, for the other siding

## the sidings' rails, their buffer stops, and the points lever (thrown to show the road)
var _lever: Node3D
func _yard_mesh() -> void:
	var Y: Dictionary = tr.yard
	for k in Y.sid.size():
		var r: int = k + 1
		var e: float = Y.sid[k].end
		var mb: Cabs.MB = _rail_mesh(func(q): return tr.at_r(q, r), e - 1.5, float(Y.sp) + 1.0, false)
		var p := tr.at_r(e - 0.6, r)
		var z := (tr.at_r(e + 2.0, r) - p)
		z.y = 0
		z = -z.normalized()
		var x := Vector3.UP.cross(z).normalized()
		var B := Basis(x, Vector3.UP, z)
		mb.box(p + Vector3(0, 0.75, 0), Vector3(2.6, 0.45, 0.35), 0xb8352a, 0.7, 0, 0, 0, B)      # the buffer stop
		for sx in [-1, 1]:
			mb.box(p + x * (sx * 0.75) + Vector3(0, 0.75, 0) - z * 0.35, Vector3(0.3, 0.3, 0.4), 0x2a2a2a, 0.5, 0, 0, 0.6, B)
			mb.box(p + x * (sx * 0.75) + z * 0.6 + Vector3(0, 0.3, 0), Vector3(0.18, 0.9, 1.5), 0x3a3a3a, 0.6, 0, 0, 0.5, B)
		_mesh_out(mb)
	# a ground frame by the points on the right: a white post with the lever
	var F := tr.fr_s(float(Y.sp) - 6.0, 3.0, 0)
	var mb2 := Cabs.MB.new()
	var b := F.origin
	b.y = tr.at(float(Y.sp) - 6.0).y
	mb2.box(b + Vector3(0, 0.35, 0), Vector3(0.6, 0.7, 1.2), 0x3a3c3e, 0.6, 0, 0, 0.4, F.basis)
	mb2.box(b + Vector3(0, 1.4, 0.0) + F.basis.x * 0.6, Vector3(0.12, 2.8, 0.12), 0xeeeeea, 0.6, 0, 0, 0, F.basis)
	_mesh_out(mb2)
	_lever = Node3D.new()
	_lever.transform = Transform3D(F.basis, b + Vector3(0, 0.7, 0))
	var lm := MeshInstance3D.new()
	var mb3 := Cabs.MB.new()
	mb3.box(Vector3(0, 0.55, 0), Vector3(0.08, 1.1, 0.08), 0xd8d4c8, 0.5, 0, 0, 0.3)
	mb3.box(Vector3(0, 1.12, 0), Vector3(0.16, 0.2, 0.16), 0xc8102e, 0.5)
	lm.mesh = mb3.mesh()
	_lever.add_child(lm)
	w.add_child(_lever)
	# green strips on the road the points are set for, and a lamp board with a lamp for each road
	_yglow = []
	for r in Y.sid.size() + 1:
		_yglow.append([_glow_strip(func(q): return tr.at_r(q, r), float(Y.sp) - GLOW_LEN, float(Y.sp) - 1.0)])
	var lats := [0.0]
	for sd in Y.sid:
		lats.append(float(sd.off))
	_ylamps = _lamp_board(tr.fr_s(float(Y.sp) + 6.0, 3.6, 0), lats, 1)
	_points_show()

func _points_show() -> void:
	if _lever != null and is_instance_valid(_lever):
		var lm: Node3D = _lever.get_child(0)
		lm.rotation = Vector3(-0.6 + 0.6 * tr.route, 0, 0)
	_show_sel(_yglow, _ylamps, tr.route)

func _loop_pts_show(Lp: Dictionary) -> void:
	_show_sel(Lp.glow, Lp.lamps, int(Lp.pts))

func _show_sel(glows: Array, lamps: Array, sel: int) -> void:
	for k in glows.size():
		for n in glows[k]:
			n.visible = k == sel
	for k in lamps.size():
		lamps[k][0].visible = k == sel
		lamps[k][1].visible = k != sel

# ---------- showing which way the points lie, without words ----------
const GLOW_LEN := 45.0
const LOOP_STOP := 14.0   # how far short of the loop's points (along the loop) the engine must stop when they're against it
var _yglow := []
var _ylamps := []

## a dashed green strip between the rails along a road (at_q gives the road's centre at q)
func _glow_strip(at_q: Callable, q0: float, q1: float) -> MeshInstance3D:
	var mb := Cabs.MB.new()
	var q := q0
	while q < q1:
		var p0: Vector3 = at_q.call(q)
		var p1: Vector3 = at_q.call(minf(q + 1.6, q1))
		var z := p1 - p0
		var L := z.length()
		if L < 0.01:
			break
		z /= L
		var x := Vector3.UP.cross(z).normalized()
		var B := Basis(x, z.cross(x), z)
		mb.box((p0 + p1) / 2 + Vector3(0, -0.01, 0), Vector3(0.95, 0.04, L * 0.62), 0x35e86a, 0.6, 0, 2.4, 0.0, B)
		q += 1.6
	var n := MeshInstance3D.new()
	n.mesh = mb.mesh()
	n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	w.add_child(n)
	return n

## a route indicator: a black board high on a white post, one lamp for each road laid out as the roads lie side by side
## (lats: each road's place to the right of the main line); the lamp of the road the points are set for shines green
func _lamp_board(F: Transform3D, lats: Array, face: int) -> Array:
	var b := F.origin
	b.y = tr.height_at(b.x, b.z)
	var X := F.basis.x
	var mb := Cabs.MB.new()
	var lo := 0.0
	var hi := 0.0
	for l in lats:
		lo = minf(lo, l)
		hi = maxf(hi, l)
	var k := 0.14
	var c := b + Vector3(0, 4.2, 0) + X * ((lo + hi) / 2 * k)
	mb.box(b + Vector3(0, 2.1, 0), Vector3(0.16, 4.2, 0.16), 0xeeeeea, 0.6, 0, 0, 0, F.basis)
	mb.box(c, Vector3((hi - lo) * k + 0.8, 0.7, 0.14), 0x141516, 0.6, 0, 0, 0, F.basis)
	_mesh_out(mb)
	var out := []
	for l in lats:
		var p: Vector3 = b + Vector3(0, 4.2, 0) + X * (l * k)
		var lit := Cabs.MB.new()
		lit.box(p, Vector3(0.42, 0.42, 0.26), 0x46ff7a, 0.4, 0, 4.0, 0.0, F.basis)
		var dark := Cabs.MB.new()
		dark.box(p, Vector3(0.42, 0.42, 0.26), 0x2a2d2f, 0.5, 0, 0, 0.3, F.basis)
		var pair := []
		for m in [lit, dark]:
			var n := MeshInstance3D.new()
			n.mesh = m.mesh()
			n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			w.add_child(n)
			pair.append(n)
		out.append(pair)
	return out

# ---------- uncoupling: the driver can leave the wagons anywhere, even on the move ----------
func can_uncouple() -> bool:
	if phase == "split":
		return true
	var k: String = job.get("kind", "")
	return (k == "freight" or (k == "terminus" and phase in ["toTT", "readyTT"])) and cut == null and ra == null and turn == null and g.auto == null \
		and not phase in ["loading", "unloading", "turning"]

func uncouple() -> void:
	if not can_uncouple():
		return
	if phase == "split":
		hide_action()
		_split()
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
	cut = {"ws": ws, "off": off, "cs": ws[0].sc, "cv": g.v * g.dir, "o": g.dir, "ng": ng, "len_g": len_g, "age": 0.0, "route": T.route}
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
	var lo := tr.s_min(int(C.get("route", 0))) + 0.3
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
	if int(C.get("route", 0)) != g.train.route and not tr.yard.is_empty():
		# different roads: they only meet beyond the points, on the main line
		var ysp := float(tr.yard.sp)
		if sp.y < ysp or e_hi < ysp:
			e_lo = -1e9
			e_hi = -1e9
		else:
			sp.x = maxf(sp.x, ysp)
			e_lo = maxf(e_lo, ysp)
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
		elif closing > 0.0005 and C.age > 2.0:   # really pushing: standing against them just after uncoupling must not couple up again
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
	tr.vroute = int(cut.get("route", 0))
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
	var more: Dictionary = {}
	if phase == "yardBack" and not cut2.is_empty():   # half the empties are on; the rest wait on the far siding
		more = cut2
		cut2 = {}
		phase = "yardOutB"
	elif phase == "yardBackB" and w.sites.has("loads"):
		yard_all = []
		phase = "toLoad"
		stop_i = 0
	elif phase in ["yardBack", "yardBackB"] and job.get("shed", false) and not w.sites.has("loads"):
		yard_all = []
		phase = "toLoad"
		if job.cargo == "coal":
			set_obj("Take the empty wagons over the pass to the mine", zone_front(w.sites.load), txt.slow)
		else:
			set_obj("Drive out of the yard and up to the logging camp", zone_front(w.sites.load), txt.slow_load)
	elif job.get("yard", false) and phase == "yardBack" and job.get("shed", false):   # the empty flatcars are on
		phase = "toLoad"
		stop_i = 0
		set_obj("Drive out of the yard and down to %s" % load_site().name, zone_front(load_site()), txt.slow)
	elif job.get("yard", false) and phase == "yardBack":   # the empties are on: off up to the colliery
		phase = "toLoad"
		set_obj("Drive forward out of the siding to %s" % txt.away, zone_front(w.sites.load), txt.slow)
	ws.sort_custom(func(a, b): return absf(a.sc - e_mid) < absf(b.sc - e_mid))
	var ahead: bool = (ws[0].sc - g.s) * g.dir > 0   # the wagons are at the engine's front: it pushes them
	T.vehs = T.vehs.slice(0, C.ng) + ws
	T.length = 0.0
	for v in T.vehs:
		T.length += v.len
	T.length += (T.vehs.size() - 1) * 0.5
	cut = null
	T.set_propel(ahead)
	if not more.is_empty():
		cut = more
		cut.ng = T.vehs.size()
		cut.len_g = T.length
		set_obj("That's the first half! Drive forward again, over the points", float(tr.yard.sp) + 4.0 + T.length, null)
	g.place()
	LR.sfx.play("stop_thud")
	LR.sfx.play("chime")
	LR.hud.toast("Coupled up!")
	if phase == "toLoad" and w.sites.has("loads"):
		set_obj("Drive out of the yard and down to %s" % load_site().name, zone_front(load_site()), txt.slow)
	elif phase == "toLoad" and job.cargo == "logs" and job.get("yard", false):
		set_obj("Drive out of the yard and up to the logging camp", zone_front(w.sites.load), txt.slow_load)
	elif phase == "toLoad" and job.cargo == "coal" and job.get("yard", false):   # (now the whole train is on, its middle is known)
		set_obj("Take the empty wagons over the pass to the mine", zone_front(w.sites.load), txt.slow)
	LR.hud.update_hud(true)

# ---------- passengers ----------
## how many get off and on: a share of those aboard step off (everyone at a terminus), and the platform's crowd,
## a share of the train's size, gets on as far as there is room
func pax_swap() -> Dictionary:
	var term: bool = job.kind in ["metro", "terminus"] and (next == 0 or next == w.stations.size() - 1 or (_br_i() >= 0 and _is_end(next))) and pax > 0 and not leg_start
	var na := pax if term else int(round(pax * randf_range(0.2, 0.5)))
	var room := cap - (pax - na)
	var nb := int(round(cap * (randf_range(0.45, 0.8) if pax == 0 else randf_range(0.15, 0.45))))
	if job.kind == "terminus" and not leg_start and next == (w.stations.size() - 1 if g.dir > 0 else 0):
		return {"na": pax, "nb": 0}   # the end of the line: everyone off, nobody on until the train goes back
	if job.kind == "terminus" and leg_start:
		nb = int(round(cap * randf_range(0.55, 0.85)))
	if _turn_of(next) != null:
		return {"na": pax, "nb": 0}   # the cable car's last stop before the turntable: everyone off
	return {"na": na, "nb": clampi(nb, 0, room)}

func passenger_update(dt: float) -> void:
	if LR.branch and LR.branch.on_branch() and LR.branch.B.has("park"):   # up to the depot and back: the branch runs its own job
		return
	if board != null:
		board.t += dt
		if board.has("sleep"):   # the night in the hotel goes by at the platform
			if DayCycle.asleep:
				return
			LR.hud.toast("Good morning! It's Day 2, and everyone's back on board")
			LR.sfx.play("chime")
			board.t = 5.0
		if board.t > 4.5:
			var st: Dictionary = board.st
			pax = clampi(pax - board.na + board.nb, 0, cap)
			served += board.nb
			board = null
			g.lock = false
			after_stop(st)
		return
	if phase in ["switch", "turning", "split", "join"] or _tail_ahead():
		return
	if next < 0 or next >= w.stations.size():
		return
	var st: Dictionary = w.stations[next]
	if is_stopped() and alongside(st):
		w.swap_passengers(st, pax > 0)   # the figures on the platform
		var r := pax_swap()
		if DayCycle.sleeps_at(next):
			r = {"na": pax, "nb": maxi(pax, 1)}   # off to the hotel, and all back on in the morning
			board = {"st": st, "t": 0.0, "nb": r.nb, "na": r.na, "sleep": true}
			DayCycle.asleep = true
			g.lock = true
			LR.hud.set_lever(0)
			LR.sfx.play("ding")
			LR.hud.toast("Good night! Everyone's off to the hotel in %s" % st.name)
			return
		board = {"st": st, "t": 0.0, "nb": r.nb, "na": r.na}
		g.lock = true
		LR.hud.set_lever(0)
		LR.sfx.play("ding")
		LR.hud.toast("%d off, %d on at %s" % [r.na, r.nb, st.name] if r.na > 0 else "All aboard at %s!" % st.name)
		return
	var past: float = tr.s_dist(st.ps + st.PL, g.s) if tr.closed else (g.s - st_front(st)) * g.dir
	if absf(g.v) > 2 and past > 60 and past < 400:
		LR.hud.toast("Oops, you missed %s!" % st.name)
		if DayCycle.sleeps_at(next):
			DayCycle.asleep = true   # a night on the train, then
		if _turn_of(next) != null:   # the passengers get down at the turntable instead
			pax = 0
			_to_turn(st)
			return
		advance()

func advance() -> void:
	var n := w.stations.size()
	if job.kind == "metro" or job.kind == "terminus":
		next = clampi(next + g.dir, 0, n - 1)
	else:
		next = (next + 1) % n
	next_obj()

func next_obj() -> void:
	var st: Dictionary = w.stations[next]
	var t = "Next stop: " + st.name
	if job.kind == "metro":
		var e: Dictionary = w.stations[w.stations.size() - 1] if g.dir > 0 else w.stations[0]
		t = "Next stop: %s  ·  to %s" % [st.name, e.name]
		var b := _br_i()
		if b >= 0 and g.dir > 0:   # a line with a branch: where this train is going
			var to: String = w.stations[b].name if (g.train.route == Track.BR or next == b) else (w.stations[b - 1].name if next > _junction_i() else "%s or %s" % [w.stations[b - 1].name, w.stations[b].name])
			t = "Next stop: %s  ·  to %s" % [st.name, to]
	elif job.kind == "terminus":
		t = ("Next stop: %s  ·  %s" if st.name.length() < 16 else "Next: %s  ·  %s") % [st.name, _leg_name() if DayCycle.due(next) == "" or (job.id in ["highlands", "limiteds"] and next == (0 if g.dir > 0 else w.stations.size() - 1)) else DayCycle.due(next)]
	if _tail_ahead():
		set_obj("%s: ease up to the waiting E6 to couple on" % st.name, _tail_span().y + 0.5, "Slow down for %s! The E6 is standing in the platform" % st.name)
		return
	set_obj(t, st_front(st), "Slow down for %s!" % st.name)

func after_stop(st: Dictionary) -> void:
	if LR.traffic != null:
		LR.traffic.last = _st_i(st)
	if _splits_at(_st_i(st)) and g.train.tail_on and g.dir > 0:   # Morioka: the train behind stays here
		phase = "split"
		g.lock = true
		set_obj("Uncouple the red E6: it stays at %s, and you go on north" % st.name, null)
		show_action("Uncouple the E6", _split)
		return
	if job.kind == "terminus":
		if leg_start:   # everyone is aboard: away down the line
			leg_start = false
			LR.hud.toast("Doors closed: right away!")
			LR.sfx.horn_soon()
			advance()
			return
		var last := w.stations.size() - 1 if g.dir > 0 else 0
		if _st_i(st) == last:
			_terminus_arrive(st)
			return
	if _turn_of(_st_i(st)) != null:
		_to_turn(st)
		return
	if job.kind == "metro":
		var last := w.stations.size() - 1 if g.dir > 0 else 0
		if _st_i(st) == last or (_br_i() >= 0 and _is_end(_st_i(st))):
			phase = "switch"
			set_obj("End of the line at %s." % st.name, null)
			var other: String = (w.stations[0] if g.dir > 0 else w.stations[w.stations.size() - 1]).name
			var tram: bool = job.cat == "tram"   # (the tram itself turns back; a train is changed for the one across the platform)
			show_action(("Change ends for " if tram else "Switch to the train to ") + other, func():
				LR.hud.fade("Walking to the other end of the tram…" if tram else "Changing to the platform for %s…" % other, func():
					g.dir = -g.dir
					g.s = st_front(st)
					g.v = 0
					g.place()
					g.snap = true
					phase = "run"
					next = _st_i(st) + g.dir
					if _br_i() >= 0 and _st_i(st) == _br_i():   # back from the branch's end: the main line's stations before the points
						next = _junction_i()
					next_obj()
					LR.hud.toast("Doors closing, please stand clear")))
			return
	advance()

# ---------- the Highlands line: the end of a leg ----------
## "the day train to Mallaig" / "the night sleeper to Fort William"
func _leg_name() -> String:
	var e: Dictionary = w.stations[w.stations.size() - 1] if g.dir > 0 else w.stations[0]
	if DayCycle.timed():
		return "%s to %s" % [job.name if job.name.begins_with("The ") else "the " + job.name, e.name]
	if job.has("names"):   # the Chicago limiteds: each engine has its own train
		return "the %s to %s" % [job.name, e.name]
	if DayCycle.is_night_leg():
		return "the night sleeper to " + e.name
	return "the Jacobite to " + e.name

func _cars() -> String:
	return "coaches" if job.get("kind", "") == "terminus" else "wagons"

## everyone is off at the end of the line: turn the steam engine and run it round, or change ends
func _terminus_arrive(st: Dictionary) -> void:
	arr_i = _st_i(st)
	LR.sfx.play("chime")
	var when := "at dawn" if DayCycle.is_night_leg() else "after dark"
	if DayCycle.lamps_follow():
		var h := fmod(DayCycle.hour_now, 24.0)
		when = "in the morning" if h < 12.0 else ("in the afternoon" if h < 17.5 else ("in the evening" if h < 19.5 or DayCycle.timed() else "after dark"))
	if LR.is_steam() and not loops.is_empty():
		phase = "toTT"
		set_obj("Everyone's off at %s %s! Pull forward to the turntable, uncouple the coaches and drive the engine onto it" % [st.name, when],
			tr.L - 0.5 if g.dir > 0 else 0.5, null)
		return
	phase = "switch"
	set_obj("End of the line at %s %s." % [st.name, when], null)
	show_action("Change ends", func():
		LR.hud.fade("Walking to the cab at the other end…", func():
			g.dir = -g.dir
			g.s = st_front(st)
			g.v = 0
			if not g.train.tail.is_empty():   # the cab at this end leads now: the E5's or, with the E6 on, the other train's
				_lead(g.train.tail_on, g.dir < 0)
			g.place()
			g.snap = true
			_next_leg(st)))

# ---------- two trains in one (job.tail: the E5 with the E6 behind it as far as Morioka) ----------
const SPLIT_AT := {"tohoku": 2}   # the station where they part, and meet again on the way back

func _splits_at(i: int) -> bool:
	return SPLIT_AT.get(job.id, -1) == i and not g.train.tail.is_empty()

## put the train together: with or without the other one, and which of them leads
func _lead(with_tail: bool, tail_first: bool) -> void:
	g.train.arrange(with_tail, tail_first)
	g.set_cam(g.cam_mode)   # (the cab view: into the cab that leads now)

func _split() -> void:
	var T: Train = g.train
	T.arrange(false)
	var off := int(round(pax * float(TAIL_CAP) / cap))
	pax -= off
	cap -= TAIL_CAP
	g.lock = false
	phase = "run"
	LR.sfx.play("notch")
	LR.sfx.play("bump", 0.4)
	LR.hud.toast("Uncoupled! %d are going on to Akita" % off)
	LR.sfx.horn_soon()
	advance()

## where the train left behind stands: its two ends along the line
func _tail_span() -> Vector2:
	var t: Array = g.train.tail
	var a: Train.Veh = t[0]
	var b: Train.Veh = t[t.size() - 1]
	return Vector2(minf(a.sc - a.len / 2, b.sc - b.len / 2), maxf(a.sc + a.len / 2, b.sc + b.len / 2))

## on the way back, it stands in the platform the train is coming to
func _tail_ahead() -> bool:
	return g.dir < 0 and not g.train.tail.is_empty() and not g.train.tail_on and _splits_at(next)

## coming up to it: the signalling (ATC) holds the train to a speed it can stop from, down to a walking pace for the last few
## metres, and it couples up as they touch. Going north, it can't be backed into.
func _tail_step(dt: float) -> void:
	var sp := _tail_span()
	if g.dir > 0:
		var back := g.s - g.train.length
		if back < sp.y + 0.5:
			g.s += sp.y + 0.5 - back
			g.v = maxf(g.v, 0.0)
		return
	var gap: float = g.s - sp.y - 0.5
	if gap < -20.0:   # (already past it: it was left standing far back up the line)
		return
	var most := sqrt(2.0 * 1.2 * maxf(gap, 0.0)) + 1.2
	if g.v > most:
		if g.v > most + 0.3 and hint <= 0:
			LR.hud.toast("The ATC is braking for the train ahead")
			hint = 9
		g.v = maxf(most, g.v - 4.0 * dt)
	if gap <= 0.0 and phase != "join":
		g.s = sp.y + 0.5
		g.v = 0.0
		phase = "join"
		g.lock = true
		LR.hud.set_lever(0)
		LR.sfx.play("stop_thud")
		LR.sfx.play("chime")
		LR.hud.toast("Coupled up!")
		set_obj("Coupled up! The E6 leads from here", null)
		LR.hud.fade("Walking through to the cab of the E6…", func():
			if phase != "join":   # (the run was started again meanwhile)
				return
			_lead(true, true)
			g.s = sp.x
			cap += TAIL_CAP
			pax += int(round(TAIL_CAP * randf_range(0.4, 0.8)))
			g.place()
			g.snap = true
			g.lock = false
			phase = "run"
			var st: Dictionary = w.stations[next]
			set_obj("Pull into the platform at %s" % st.name, st_front(st), null))

## the next leg: the other kind of run (day or sleeper) back the other way, boarding first at this station
func _next_leg(st: Dictionary) -> void:
	if w.daycycle:
		w.daycycle.next_leg(w, g.s)
	Headlights.on = DayCycle.dark() if DayCycle.lamps_follow() else DayCycle.is_night_leg()
	phase = "run"
	next = _st_i(st)
	leg_start = true
	set_obj("Pull into the platform at %s: passengers are waiting for %s" % [st.name, _leg_name()], st_front(st), null)

## the turntable at the end of the Highlands line (the freight lines' toTT, for the coaches)
func _tt_phase() -> void:
	var P := phase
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

## objective text for the HUD panel and distance readout
func hud_text() -> Array:
	var d := ""
	var t := obj
	var r = remaining()
	if board != null:
		t = "Overnight in %s: everyone's asleep at the hotel" % board.st.name if board.has("sleep") else "Passengers are getting on and off…"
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

# ---------- the cable car: turning on the turntables at the ends of the line ----------
## The Powell-Hyde line is one closed loop that turns back on itself over each turntable (SITES.turns, `c` the far
## edge of the table). The car may not run past that edge; it stops on the table, the crew push it round, and it
## stands on the same spot facing back down the other track: s is mirrored about c.
func _setup_turns() -> void:
	turns = []
	if job.kind != "loop" or not tr.closed:
		return
	for t in w.sites.get("turns", []):
		var c := float(t.c)
		# the last stop before the table: everyone gets off there
		var best := -1
		var bd := 1e9
		for i in w.stations.size():
			var d := tr.s_dist(float(w.stations[i].ps) + float(w.stations[i].PL), c)
			if d < bd:
				bd = d
				best = i
		if best >= 0 and bd < 250:
			turns.append({"name": String(t.name), "c": c, "end": best, "ends": bool(t.get("ends", false))})

func _turn_of(i: int):
	for t in turns:
		if int(t.end) == i:
			return t
	return null

func _to_turn(st: Dictionary) -> void:
	var t = _turn_of(_st_i(st))
	if t.get("ends", false):   # the L at Kimball: the line folds back at the buffers, and the driver changes ends
		phase = "switch"
		set_obj("End of the line at %s." % t.name, null)
		show_action("Change ends", _do_turn.bind(t))
		return
	phase = "toTurn"
	set_obj("Everyone off! Run on to the %s turntable" % t.name, float(t.c) - 1.0, "Slow down for the turntable!")

## how far the car's front is short of the turntable's edge (negative once on it)
func _turn_gap(t) -> float:
	return wrapf(float(t.c) - g.s, -tr.L / 2, tr.L / 2)

func _turn_phase() -> void:
	var t = _turn_of(next)
	if t == null:
		phase = "run"
		return
	var on := is_stopped() and _turn_gap(t) < 7.0 and _turn_gap(t) > -1.0
	if on and act == null:
		show_action("Turn the cable car", _do_turn.bind(t))
	elif not on and act != null:
		hide_action()

func _do_turn(t) -> void:
	phase = "turning"
	hide_action()
	var ends: bool = t.get("ends", false)
	LR.hud.fade("Walking to the cab at the other end…" if ends else "The crew push the car round on the turntable…", func():
		var c := float(t.c)
		g.s = fposmod(2.0 * c - g.s + g.train.length, tr.L)   # the same spot, facing back down the other track
		g.v = 0
		g.place()
		g.snap = true
		phase = "run"
		hide_action()
		next = (int(t.end) + 1) % w.stations.size()
		LR.hud.toast("Ready for the next run to the Loop" if ends else "Turned! Ding ding: next stop %s" % w.stations[next].name)
		next_obj())

## the car may not straddle a turntable's edge: it stops there (game.gd physics)
func cusp_fix(s: float, v: float, L: float) -> float:
	for t in turns:
		var df := wrapf(s - float(t.c), -tr.L / 2, tr.L / 2)
		var db := df - L
		if df > 0.05 and db < -0.05:
			return -df if v >= 0 else -db
	return 0.0

## a station's index (by name and place: comparing the station dictionaries deeply walks their whole crowds)
func _st_i(st: Dictionary) -> int:
	for i in w.stations.size():
		var o: Dictionary = w.stations[i]
		if o.name == st.name and is_equal_approx(float(o.ps), float(st.ps)):
			return i
	return -1

# ---------- the Rathole (rathole.js): three freight towns, the wharf, and home to the engine house ----------
var delivered := 0   # loads put on the barge this run

func _eng_len() -> float:
	var T: Train = g.train
	var n := T.vehs.size() - wagons().size()
	var l := 0.0
	for k in n:
		l += T.vehs[k].len
	return l + (n - 1) * 0.5

## the warehouse's gantry lifts its share of the boxes (a third of the train, from the engine end) off the stack
## onto the flatcars, each box onto the flatcar of its colour
func _load_goods() -> void:
	var C = w.anim("rmg%d" % stop_i)
	_hold(-1.1, 36)   # from the depot side: the freight house stands on the other
	g.pitch = 0.4
	var ws := wagons()
	var n := ws.size()
	var mine := []
	for i in n:
		if int(i * 3 / n) == stop_i:
			mine.append(ws[i])
	var done := func():
		g.lock = false
		stop_i += 1
		LR.sfx.horn_soon()
		if stop_i < w.sites.loads.size():
			phase = "toLoad"
			LR.hud.toast("Loaded! On to %s" % load_site().name)
			set_obj("Drive on to the freight house at %s" % load_site().name, zone_front(load_site()), txt.slow)
		else:
			phase = "toUnload"
			LR.hud.toast(txt.loaded)
			set_obj("Take the freight to %s" % txt.away, zone_front(unload_site()), txt.slow_port)
	if C == null or mine.is_empty():
		done.call()
		return
	var safe: float = C.F().origin.y + C.Ht - 3.0
	mine.sort_custom(func(a, b): return a.sc < b.sc)
	for v in mine:
		var p = C.pick_for(v.ck, v.sc)
		if p == null:
			continue
		C.q({"t": "hook", "y": safe}).q({"t": "go", "s": p.s, "x": p.lat})
		C.q({"t": "hook", "y": p.y + 2.59}).q({"t": "call", "fn": _c_grab.bind(C, p)}).q({"t": "hook", "y": safe})
		C.q({"t": "go", "s": v.sc, "x": 0.0}).q({"t": "hook", "y": v.global_position.y + 1.55 + 2.59})
		C.q({"t": "call", "fn": _c_on_wagon.bind(C, v)})
	C.q({"t": "hook", "y": safe}).q({"t": "go", "s": C.s, "x": 6.0}).q({"t": "call", "fn": done})

func _c_grab(C, p) -> void:
	C.carry = true
	C.ck = p.k
	p.n.visible = false
	LR.sfx.play("bump", 0.4)

func _c_on_wagon(C, v) -> void:
	C.carry = false
	v.load = 1.0
	v.update_parts()
	LR.sfx.play("bump", 0.6)

func _c_off_wagon(C, v) -> void:
	C.carry = true
	C.ck = v.ck
	v.load = 0.0
	v.update_parts()
	LR.sfx.play("bump", 0.4)

func _c_on_ship(C, SH, P: Vector3, k: int) -> void:
	C.carry = false
	SH.put(P, k)
	delivered += 1
	LR.sfx.play("bump", 0.6)

## the two ship-to-shore cranes each take the boxes off their half of the train, from the middle outward, and put
## them in the bays beside them, quay side first
func _unload_goods() -> void:
	var c: float = unload_site().c
	var CA = w.anim("sts0")
	var CB = w.anim("sts1")
	var SH = w.anim("ship")
	_hold(1.3, 78)
	var left := [2]
	var done := func():
		g.lock = false
		count += 1
		DayCycle.ret = true
		phase = "toTT"
		LR.hud.toast(txt.done)
		LR.sfx.play("chime")
		LR.sfx.horn_soon()
		set_obj("Uncouple the flatcars and drive the engine onto the turntable", tr.L - 0.5 if g.dir > 0 else 0.5, null)
	var fin := func():
		left[0] -= 1
		if left[0] == 0:
			done.call()
	var hi := []
	var lo := []
	for v in wagons():
		(hi if v.sc >= c - 0.1 else lo).append(v)
	hi.sort_custom(func(a, b): return a.sc < b.sc)
	lo.sort_custom(func(a, b): return a.sc > b.sc)
	var bh := []
	var bl := []
	for b in SH.bays.size():
		(bh if SH.bay_s(b) >= c else bl).append(b)
	bh.sort_custom(func(a, b): return SH.bay_s(a) < SH.bay_s(b))
	bl.sort_custom(func(a, b): return SH.bay_s(a) > SH.bay_s(b))
	for pr in [[CA, hi, bh], [CB, lo, bl]]:
		var C = pr[0]
		var bays: Array = pr[2]
		var safe: float = C.F().origin.y + C.Ht - 4.0
		var home: float = C.s
		var i := 0
		for v in pr[1]:
			var b: int = bays[mini(i, bays.size() - 1)]
			i += 1
			var P: Vector3 = SH.world(SH.slot(b))
			var a: Vector2 = C.aim(P)
			C.q({"t": "hook", "y": safe}).q({"t": "go", "s": v.sc, "x": 0.0}).q({"t": "hook", "y": v.global_position.y + 1.55 + 2.59})
			C.q({"t": "call", "fn": _c_off_wagon.bind(C, v)}).q({"t": "hook", "y": safe})
			C.q({"t": "go", "s": a.x, "x": a.y}).q({"t": "hook", "y": P.y + 2.59})
			C.q({"t": "call", "fn": _c_on_ship.bind(C, SH, P, v.ck)})
		C.q({"t": "hook", "y": safe}).q({"t": "go", "s": home, "x": 4.0}).q({"t": "call", "fn": fin})

## ---------- the Overland Route (overland.js): machinery and crates, coal, livestock, each at its own town ----------
## the train creeps to exactly where the cars stand by their chutes, ramps and docks, then do_it
func _creep(site: Dictionary, do_it: Callable) -> void:
	g.auto = {"list": [{"front": zone_front(site), "pause": 0.4}], "done": do_it}

func _of(kinds: Array) -> Array:
	return wagons().filter(func(v): return v.car in kinds)

func _set_load(v, k: float) -> void:
	v.load = k
	v.update_parts()

func _load_mixed() -> void:
	_hold([-1.1, -0.75, 0.95][stop_i], [40, 34, 34][stop_i])
	g.pitch = 0.42
	_creep(load_site(), _do_load_mixed)

func _do_load_mixed() -> void:
	g.lock = true
	var A: Props.Freight = w.anim("fr%d" % stop_i)
	var left := [0]
	var done := func():
		g.lock = false
		stop_i += 1
		LR.sfx.horn_soon()
		if stop_i < w.sites.loads.size():
			phase = "toLoad"
			LR.hud.toast("Loaded! Next stop %s, for the %s" % [load_site().name, MIXED[stop_i][1]])
			set_obj("Drive on to %s for the %s" % [load_site().name, MIXED[stop_i][1]], zone_front(load_site()), txt.slow)
		else:
			phase = "toUnload"
			LR.hud.toast(txt.loaded)
			set_obj("Take the freight down the canyons to Ogden", zone_front(unload_site()), txt.slow_port)
	var fin := func():
		left[0] -= 1
		if left[0] == 0:
			done.call()
	if stop_i == 0:
		left[0] = 3   # the crane, and the two boxcars
		var C: Props.Gantry = w.anim("rmg0")
		var safe: float = C.F().origin.y + C.Ht - 3.0
		var fl := _of(["flat"])
		fl.sort_custom(func(a, b): return a.sc < b.sc)
		for v in fl:
			var p = C.pick_for(v.ck, v.sc)
			C.q({"t": "hook", "y": safe}).q({"t": "go", "s": p.s, "x": p.lat})
			C.q({"t": "hook", "y": p.y + 2.59}).q({"t": "call", "fn": _c_grab.bind(C, p)}).q({"t": "hook", "y": safe})
			C.q({"t": "go", "s": v.sc, "x": 0.0}).q({"t": "hook", "y": v.global_position.y + 1.55 + 2.59})
			C.q({"t": "call", "fn": _c_on_wagon.bind(C, v)})
		C.q({"t": "hook", "y": safe}).q({"t": "go", "s": C.s, "x": 6.0}).q({"t": "call", "fn": fin})
		var bx := _of(["box"])
		for i in bx.size():
			_fill_box(A, i, bx[i], fin)
	elif stop_i == 1:
		var hs := _of(["hop"])
		left[0] = hs.size()
		for i in hs.size():
			A.do(6.0, _pour.bind(A.chutes[i], hs[i], true), fin, i * 2.2)
	else:
		var ss := _of(["stock"])
		left[0] = ss.size()
		for i in ss.size():
			var v = ss[i]
			A.walk(i, false, func(k): if k >= 1.0: _set_load(v, 1.0), fin, i * 1.5)

## the men wheel the crates in and the doors slide shut; the last of them says so (fin)
func _fill_box(A: Props.Freight, i: int, v, fin: Callable) -> void:
	A.walk(i, false, func(_k): LR.sfx.play("bump", 0.25), func(): A.do(1.6, func(k): _set_load(v, k), func():
		LR.sfx.play("bump", 0.5)
		fin.call()), i * 2.0)

## coal running into a hopper from the chute at P, or out of its foot into the pit; k 0..1
func _pour(k: float, P: Vector3, v, into: bool) -> void:
	_set_load(v, k if into else 1.0 - k)
	if k < 0.97:
		for q in 2:
			g.spawn_p(P + Vector3((randf() - 0.5) * 0.8, 0, (randf() - 0.5) * 0.8), Vector3(0, -1, 0), {"sh": 0.12, "tint": 1.0, "s0": 0.4, "s1": 0.8, "life": 0.7 if into else 0.35})
		LR.sfx.pour(0.016)

func _unload_mixed() -> void:
	_hold(1.0, 62)
	g.pitch = 0.42
	_creep(unload_site(), _do_unload_mixed.bind(_un_groups()[un_i]))

func _do_unload_mixed(kinds: Array) -> void:
	g.lock = true
	var A: Props.Freight = w.anim("fr3")
	var C: Props.Gantry = w.anim("sts0")
	var SH: Props.Ship = w.anim("ship")
	var fl := _of(["flat"]) if "flat" in kinds else []
	var bx := _of(["box"]) if "box" in kinds else []
	var hs := _of(["hop"]) if "hop" in kinds else []
	var ss := _of(["stock"]) if "stock" in kinds else []
	var left := [(1 if fl.size() > 0 else 0) + bx.size() + hs.size() + ss.size()]
	var fin := func():
		left[0] -= 1
		if left[0] > 0:
			return
		g.lock = false
		un_i += 1
		if un_i < _un_groups().size():   # the rest of the train stands at its docks further on
			phase = "toUnload"
			LR.hud.toast("Unloaded! Now draw forward for the machinery and the crates")
			set_obj("Draw forward to the crane and the freight house", zone_front(unload_site()), null)
			return
		un_i = 0
		count += 1
		DayCycle.ret = true
		phase = "toTT"
		LR.hud.toast(txt.done)
		LR.sfx.play("chime")
		LR.sfx.horn_soon()
		set_obj("Uncouple the freight cars and drive the engine onto the turntable", tr.L - 0.5 if g.dir > 0 else 0.5, null)
	var safe: float = C.F().origin.y + C.Ht - 3.0
	var home: float = C.s
	for i in fl.size():
		var v = fl[i]
		var P: Vector3 = SH.world(SH.slot(i))
		var a: Vector2 = C.aim(P)
		C.q({"t": "hook", "y": safe}).q({"t": "go", "s": v.sc, "x": 0.0}).q({"t": "hook", "y": v.global_position.y + 1.55 + 2.59})
		C.q({"t": "call", "fn": _c_off_wagon.bind(C, v)}).q({"t": "hook", "y": safe})
		C.q({"t": "go", "s": a.x, "x": a.y}).q({"t": "hook", "y": P.y + 2.59})
		C.q({"t": "call", "fn": _c_on_ship.bind(C, SH, P, v.ck)})
	if fl.size() > 0:
		C.q({"t": "hook", "y": safe}).q({"t": "go", "s": home, "x": 6.0}).q({"t": "call", "fn": fin})
	for i in bx.size():
		var v = bx[i]
		var out := func(): A.walk(i, true, func(_k): LR.sfx.play("bump", 0.25), fin)
		A.do(1.6, func(k): _set_load(v, 1.0 - k), out, i * 1.0)
	for i in hs.size():
		A.do(5.0, _pour.bind(A.chutes[i], hs[i], false), fin, 2.0 + i * 3.0)
	for i in ss.size():
		_set_load(ss[i], 0.0)
		A.walk(2 + i, true, func(_k): pass, fin, 1.0 + i * 1.5)

## the yard on the way home: the points for the main line; then, turned at home, the flatcars pushed back onto
## their siding and the engine backed into the shed. True while the yard's own phases are running.
func _shed_step(stopped: bool, sp: float, lo: float) -> bool:
	var tl := float(tr.yard.tl)
	match phase:
		"toUnload" when job.get("loadFar", false):   # coming home loaded: the unloading place is on the main line, in the yard
			if g.dir < 0 and tr.route != 0 and lo > sp and lo - sp < 500 and yard_told <= 0:
				LR.hud.toast("Set the points for the main line!")
				LR.hud.show_mission(4)
				LR.sfx.play("bell")
				yard_told = 8.0
			if g.train.route != 0 and g.s < sp - 10 and stopped and yard_told <= 0:
				LR.hud.toast("Wrong road! Back out past the points, then set them for the main line")
				yard_told = 6.0
			return true
		"toLoad", "readyLoad", "toUnload", "readyUnload", "loading", "unloading", "turning":
			return true
		"toTT", "readyTT":
			if not DayCycle.ret:
				return true
			var front := g.s
			if g.dir < 0 and tr.route != 0 and lo > sp and front - sp < 500 and yard_told <= 0:
				LR.hud.toast("Set the points for the main line!")
				LR.hud.show_mission(4)
				LR.sfx.play("bell")
				yard_told = 8.0
			if g.train.route != 0 and front < sp - 10 and stopped and yard_told <= 0:
				LR.hud.toast("Wrong road! Back out past the points, then set them for the main line")
				yard_told = 6.0
			return true
		"yardIn":
			if cut == null and lo > sp + 2.0:
				phase = "yardSet"
				set_obj("Stop, then set the points for the %s" % road_name(1).to_lower(), null)
				LR.hud.toast("Clear of the points! Stop and set them for the %s" % road_name(1).to_lower())
			return true
		"yardSet":
			if tr.route == 1:
				phase = "yardDrop"
				set_obj("Change to reverse and push the %s into the %s" % [_wag(), road_name(1).to_lower()], sp - tl + _eng_len() - 2.0, null)
				LR.hud.toast("Points set! Now back the %s into the siding (under 5 km/h)" % _wag())
			elif stopped and yard_told <= 0:
				LR.hud.toast("Tap the Points button until it shows the %s" % road_name(1).to_lower())
				yard_told = 6.0
			return true
		"yardDrop":
			if cut == null:
				var wtop := g.s - g.dir * _eng_len() - 0.5   # the flatcars' top end, behind the engine
				if g.train.route == 1 and wtop < sp - tl - 1.0 and stopped and yard_told <= 0:
					set_obj("Uncouple the %s" % _wag(), null)
					LR.hud.toast("All in the siding! Now uncouple the %s" % _wag())
					yard_told = 8.0
			else:
				var span := _cut_span()
				if int(cut.get("route", 0)) == 1 and span.y < sp - tl - 0.5 and absf(cut.cv) < 0.05:
					phase = "yardOut2"
					set_obj("Drive forward out of the siding, over the points", sp + 4.0 + float(cut.len_g), null)
					LR.hud.toast("The %s are home! Now put the engine away" % _wag())
				elif stopped and yard_told <= 0:
					LR.hud.toast("Back on and push the wagons right into the siding, clear of the points")
					yard_told = 6.0
			return true
		"yardOut2":
			if cut != null and lo > sp + 2.0:
				phase = "yardSet2"
				set_obj("Stop, then set the points for the engine shed", null)
				LR.hud.toast("Clear of the points! Stop and set them for the engine shed")
			return true
		"yardSet2":
			if tr.route == 2:
				phase = "yardShed"
				set_obj("Change to reverse and back gently into the engine shed", float(w.sites.shed[1]) - 2.0, null)
				g.yaw = 2.55
				g.pitch = 0.16
				LR.hud.toast("Points set! Back into the shed")
			elif stopped and yard_told <= 0:
				LR.hud.toast("Tap the Points button until it shows the engine shed")
				yard_told = 6.0
			return true
		"yardShed":
			var sh: Array = w.sites.shed
			var inside: bool = g.s <= float(sh[1]) - 0.3 and g.s - g.train.length >= float(sh[0]) + 0.5
			if g.train.route == 2 and stopped and inside:
				_home()
			elif g.train.route == 2 and stopped and yard_told <= 0 and g.s < sp:
				LR.hud.toast("Back in a little further: all of the engine inside the shed")
				yard_told = 5.0
			return true
		"home":
			return true
	return false

func _wag() -> String:
	return {"logs": "log cars", "coal": "wagons", "mixed": "freight cars"}.get(job.cargo, "flatcars")

func _home() -> void:
	phase = "home"
	LR.sfx.play("chime")
	LR.sfx.play("stop_thud")
	var when := "Good night!" if DayCycle.dark() else "Good morning!"
	set_obj("Home! The %s are on their siding and the engine is in the shed. %s" % [_wag(), when], null)
	LR.hud.toast("Job done! The freight is in Ogden and the engine is home" if job.cargo == "mixed" else "Job done! %d loads are on the barge" % delivered if job.cargo == "goods" else "Job done! The logs are on the barge and the engine is home")
	show_action("Run again", func(): LR.hud.restart.emit())

# ---------- a line with a branch of its own (the TGV's run to Lyon): its station is the last in the list ----------
func _br_i() -> int:
	for i in w.stations.size():
		if w.stations[i].get("br", false):
			return i
	return -1

## the main line's last station before the branch's points
func _junction_i() -> int:
	if tr.br.is_empty():
		return 0
	var k := 0
	for i in w.stations.size():
		if not w.stations[i].get("br", false) and float(w.stations[i].s) < float(tr.br.sp):
			k = i
	return k

## the ends of a line with a branch: the first station, the main line's last (just before the branch's), the branch's
func _is_end(i: int) -> bool:
	var b := _br_i()
	if g.dir < 0:
		return i == 0
	return i == b or i == b - 1

## onto the branch through its points: its station is next
func branch_enter() -> void:
	var b := _br_i()
	if b >= 0 and g.dir > 0 and job.kind == "metro" and next > _junction_i():
		next = b
		next_obj()

## backed out off the branch again: the main line's next station
func branch_leave() -> void:
	var b := _br_i()
	if b >= 0 and next == b:
		next = _junction_i() + 1
		next_obj()
