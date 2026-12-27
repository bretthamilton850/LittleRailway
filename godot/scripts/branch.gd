class_name Branch
extends Node
## The Melbourne trams' branch line (melbourne.js `melBranch`, SITES.branch): points on La Trobe St just short of the
## Spring St corner send the tram up Nicholson St to the Nicholson St Depot, round the balloon loop through its car
## shed, and back down Nicholson St straight across La Trobe St onto Spring St, rejoining the City Circle.
## The driver sets the points with the HUD's Points button. On the branch the train keeps one s (Track.BR): the
## branch is sp..sp+Lb, and once the whole train is back on the City Circle its s is shifted back by D.
## The job there: park the tram in the shed (stand still wholly inside it), then drive on back to the City Circle.
## A branch can also be a dead end with a station of its own (`dead`, no `park`: the TGV line's run down to Lyon);
## then the passenger job carries on along it (jobs.gd branch_enter/branch_leave) and its buffer stop ends the line.

var tr: Track
var B: Dictionary
var prev_hi := -1e9
var phase := ""        # "" off the branch, "up" on the way to the depot, "parked", "down" on the way back
var told := 0.0
var parked_nodes: Array = []

func setup(d: Dictionary) -> void:
	LR.branch = self
	B = d
	tr = LR.track
	var P := PackedVector3Array()
	var a: Array = d.pts
	for k in range(0, a.size(), 3):
		P.append(Vector3(a[k], a[k + 1], a[k + 2]))
	var cum := PackedFloat32Array([0.0])
	for k in range(1, P.size()):
		cum.append(cum[k - 1] + P[k].distance_to(P[k - 1]))
	var Lb: float = cum[cum.size() - 1]
	tr.br = {"sp": float(d.sp), "sm": float(d.sm), "Lb": Lb, "D": Lb - (float(d.sm) - float(d.sp)), "P": P, "cum": cum, "dead": d.get("dead", false)}
	tr.route = 0
	_park_trams()

## the depot's own trams, standing in the shed's spare roads
func _park_trams() -> void:
	var pk := LR.veh_pack
	var V: Dictionary = pk.meta.vehicles
	for q in B.get("parked", []):
		var f := Vector3(q.f[0], 0, q.f[1]).normalized()
		var p := Vector3(q.p[0], q.p[1], q.p[2])
		var off := 0.0
		for key in q.k:
			if not V.has(key):
				continue
			var v := Train.Veh.new(pk, V[key])
			v.blob.visible = false
			add_child(v)
			v.top_level = true
			var c := p - f * (off + v.len / 2)
			v.global_transform = Transform3D(Basis.looking_at(-f, Vector3.UP), c)
			off += v.len + 0.35
			parked_nodes.append(v)

func sp() -> float:
	return float(tr.br.sp)

func Lb() -> float:
	return float(tr.br.Lb)

func on_branch() -> bool:
	return LR.game != null and LR.game.train.route == Track.BR

## the ends of the train: [lowest s, highest s]
func _span() -> Vector2:
	var g := LR.game
	var a: float = g.s + g.dir * g.train.ahead
	var b: float = g.s - g.dir * g.train.behind()
	return Vector2(minf(a, b), maxf(a, b))

## each step, before the train is placed: onto the branch through the points, off it at either end
func step(dt: float) -> void:
	var g := LR.game
	var sp_ := sp()
	var sn := _span()
	told -= dt
	if g.train.route != Track.BR:
		# the leading end comes through the points (in the direction of the branch) with them set for it
		if tr.route == Track.BR and prev_hi <= sp_ and sn.y > sp_ and sn.y < sp_ + 15.0:
			g.train.route = Track.BR
			_enter()
	else:
		if sn.x > sp_ + Lb():
			# the whole train is back on the City Circle beyond the branch's end
			g.s -= float(tr.br.D)
			g.train.route = 0
			sn = _span()
			_leave(true)
		elif sn.y <= sp_:
			# backed out through the points onto La Trobe St again
			g.train.route = 0
			_leave(false)
	prev_hi = sn.y
	# a dead-end branch on a passenger line: a word to the driver before the points
	if not on_branch() and not B.has("park") and g.dir > 0 and told <= 0.0 and g.s > sp_ - float(B.get("near", 300)) and g.s < sp_ - 150.0:
		told = 1e9
		LR.hud.toast("Points ahead: carry on to %s, or tap Points for %s" % [B.labels[0], B.labels[1]] if B.has("labels") else "Points ahead")
	if g.s < sp_ - float(B.get("near", 300)) - 200.0 and told > 1e8:
		told = 0.0
	if on_branch() and B.has("park"):
		_job(dt)

func _enter() -> void:
	if not B.has("park"):
		phase = "on"
		LR.hud.toast("Points set for %s: on to %s" % [B.labels[1] if B.has("labels") else "the branch", B.name])
		LR.jobs.branch_enter()
		return
	phase = "up"
	var p: Array = B.park
	LR.jobs.set_obj("Take the tram up Nicholson St to the depot and park it in the car shed", float(p[1]) - 1.0, "Slow down for the depot!")
	LR.hud.toast("Up Nicholson St to %s" % B.name)

func _leave(forward: bool) -> void:
	phase = ""
	var j := LR.jobs
	if not B.has("park"):
		tr.route = 0   # the points fall back for the main line
		j.branch_leave()
		return
	tr.route = 0   # the points fall back for the City Circle once the tram is off the branch
	if forward:
		LR.hud.toast("Back on the City Circle")
	if j.next >= 0 and j.next < LR.world.stations.size():
		j.next_obj()

## the depot job: stand wholly inside the shed to park; then the way back
func _job(_dt: float) -> void:
	var g := LR.game
	var p: Array = B.park
	var sn := _span()
	if phase == "up" and absf(g.v) < 0.2 and sn.x >= float(p[0]) and sn.y <= float(p[1]):
		phase = "parked"
		LR.sfx.play("ding")
		LR.hud.toast("Parked in the car shed. Well done!")
		LR.jobs.set_obj("Parked! When you're ready, drive on round the depot loop and back down Nicholson St to the City Circle", sp() + Lb() + g.train.length)
		LR.hud.show_mission(6)
	elif phase == "up" and sn.y > float(p[1]) + 8.0 and absf(g.v) > 0.5:
		phase = "down"
		LR.hud.toast("You drove through the shed without parking")
		LR.jobs.set_obj("Drive round the depot loop and back down Nicholson St to the City Circle", sp() + Lb() + g.train.length)

## the HUD signal: red while the tram is in the shed and not yet parked
func signal_red() -> bool:
	if not B.has("park"):
		return false
	var p: Array = B.park
	var sn := _span()
	return phase == "up" and sn.x >= float(p[0]) - 2.0 and sn.y <= float(p[1]) + 1.0

# ---------- the points (the HUD's Points button) ----------
func near() -> bool:
	var g := LR.game
	if g == null or g.auto != null:
		return false
	if on_branch():
		return g.s < sp() + 120.0
	var d := tr.s_dist(g.s, sp())   # ahead of the tram, round the loop
	return d < float(B.get("near", 300.0)) or tr.s_dist(sp(), g.s) < 60.0

func fouled() -> bool:
	var sn := _span()
	var sp_ := sp()
	if on_branch():
		return sn.x < sp_ + 40.0
	return sn.y > sp_ - 2.0 and sn.x < sp_ + 40.0 and absf(tr.s_dist(sn.x, sp_)) < 60.0

func switch() -> void:
	if fouled():
		LR.hud.toast("Wait until the tram is clear of the points")
		return
	tr.route = 0 if tr.route == Track.BR else Track.BR
	LR.sfx.play("notch")
	LR.sfx.play("click")
	if B.has("labels"):
		LR.hud.toast("Points set for " + str(B.labels[1 if tr.route == Track.BR else 0]))
	else:
		LR.hud.toast("Points set for " + ("Nicholson St and the depot" if tr.route == Track.BR else "the City Circle"))
	LR.hud.update_hud(true)

func label() -> String:
	if B.has("labels"):
		return str(B.labels[1 if tr.route == Track.BR else 0]).trim_prefix("the ").capitalize()
	return "Depot" if tr.route == Track.BR else "City Circle"

## the Points button's plan: the City Circle on round the corner (down), the branch up Nicholson St (up)
func diagram() -> Dictionary:
	var main := [Vector2(0, 0.5), Vector2(0.45, 0.5), Vector2(0.8, 0.9), Vector2(1, 0.92)]
	var brl := [Vector2(0, 0.5), Vector2(0.45, 0.5), Vector2(0.8, 0.1), Vector2(1, 0.08)]
	return {"roads": [main, brl], "sel": 1 if tr.route == Track.BR else 0}

func reset() -> void:
	tr.route = 0
	if LR.game:
		LR.game.train.route = 0
	phase = ""
	prev_hi = -1e9
