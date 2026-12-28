class_name Battery
## The battery locomotive's charge (Fortescue 601). Worked out from the train itself: pulling away, climbing and holding
## speed draw on it; braking and running downhill put some of it back, as the real one's dynamic brake does. The numbers
## are the train's own (tonnes, metres, seconds) against a battery scaled to this short line, so a run one way
## uses a bit under half of it. A charger stands at each end of the line.

const CAP := 6.5e5        # the battery, kJ on this line's scale (the real one: 14.5 MWh)
const LOCO := 265.0       # tonnes
const EMPTY := 24.0       # a wagon, and the ore in it
const ORE := 118.0
const PULL_EFF := 0.9     # how much of what the battery gives reaches the wheels
const REGEN := 0.6        # how much of the braking comes back
const LOW := 0.12         # under this the locomotive saves itself: less pull
const PLUG := 0.014       # a charger's gain, a share of the battery a second
const NEAR_END := 260.0   # the chargers' reach from the line's ends, m

static var q := 1.0       # the charge, 0..1
static var flow := 0.0    # -1 pulling hard .. +1 charging hard, smoothed for the gauge
static var plugged := false
static var told_low := false

static func fitted() -> bool:
	return LR.eng != null and LR.eng.get("id", "") == "fortescue"

static func reset() -> void:
	q = 0.9
	flow = 0.0
	plugged = false
	told_low = false

## how much of its pull the locomotive gives: all of it, or a gentle share once the battery is nearly flat (never none)
static func pull_k() -> float:
	return lerpf(0.4, 1.0, smoothstep(0.02, LOW, q)) if fitted() else 1.0

## g the game, v0 the speed before this step's physics
static func step(g, v0: float, dt: float) -> void:
	if dt <= 0.0 or LR.track == null or g.train == null:
		return
	var tr: Track = LR.track
	var m := LOCO
	var cut = LR.jobs.cut if LR.jobs else null
	var n := 0
	for w in g.train.vehs:
		if n > 0 and (cut == null or n < int(cut.ng)):
			m += EMPTY + ORE * float(w.load)
		n += 1
	var av: float = absf(g.v)
	var mid: float = clampf(g.s - g.dir * g.train.length * 0.5, 30.0, tr.L - 30.0)
	var slope: float = (tr.at(mid + 25.0).y - tr.at(mid - 25.0).y) / 50.0 * g.dir * signf(g.v)
	var f: float = m * ((av - absf(v0)) / dt + 9.81 * slope + (0.02 if av > 0.05 else 0.0))   # kN at the wheels
	var p := f * av            # kW: + out of the battery, - back into it
	var want := 0.0
	if p > 0.0:
		q -= p / PULL_EFF * dt / CAP
		want = -clampf(p / 9000.0, 0.0, 1.0)
	elif av > 0.6:
		q += minf(-p, 16000.0) * REGEN * dt / CAP
		want = clampf(-p / 9000.0, 0.0, 1.0)
	plugged = av < 0.05 and (g.s < NEAR_END or g.s > tr.L - NEAR_END)
	if plugged and q < 0.999:
		q += PLUG * dt
		want = 0.6
	q = clampf(q, 0.0, 1.0)
	flow = lerpf(flow, want, minf(1.0, dt * 4.0))
	if q < LOW and not told_low and LR.hud:
		told_low = true
		LR.hud.toast("Battery low! Coast and brake to charge it up")
	elif q > LOW + 0.1:
		told_low = false
