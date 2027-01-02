class_name Props
## Moving props ported from props.js: turntables, cranes, the log barge and the ore conveyor + ship, and the Rathole's
## gantry cranes and river barge (rathole.js).

static func make(pack: Dictionary, a: Dictionary) -> Node3D:
	match a.type:
		"tt": return Turntable.new(pack, a)
		"crane": return Crane.new(pack, a)
		"barge": return Barge.new(pack, a)
		"conveyor": return Conveyor.new(pack, a)
		"gantry": return Gantry.new(pack, a)
		"ship": return Ship.new(pack, a)
		"freight": return Freight.new(pack, a)
	return Node3D.new()

static func mi(pack: Dictionary, id: int) -> GeometryInstance3D:
	var n := LRData.node(pack, id)
	return n if n else MeshInstance3D.new()


class Turntable extends Node3D:
	var s := 0.0
	var end := 0.0
	var C := Vector3.ZERO
	var F: Transform3D
	var ang := 0.0
	var deck: GeometryInstance3D

	func _init(pack: Dictionary, a: Dictionary) -> void:
		s = a.s
		end = a.end
		C = LR.v3(a.C)
		F = LR.xform(a.F.R, a.F.at)
		deck = Props.mi(pack, int(a.deck))
		add_child(deck)
		upd(0)

	func upd(_dt: float) -> void:
		deck.transform = Transform3D(F.basis * Basis(Vector3.UP, ang), C)


class Crane extends Node3D:
	var s := 0.0
	var lat := 0.0
	var th := 0.0
	var Ht := 0.0
	var Rch := 0.0
	var sg := 1.0
	var hook_y := 0.0
	var carry := false
	var tasks: Array = []
	var nb: GeometryInstance3D
	var nh: GeometryInstance3D
	var ng: GeometryInstance3D
	var nl: GeometryInstance3D
	var nr: GeometryInstance3D

	func _init(pack: Dictionary, a: Dictionary) -> void:
		s = a.s
		lat = a.lat
		th = a.th
		Ht = a.Ht
		Rch = a.Rch
		sg = a.sg
		hook_y = a.hookY
		nb = Props.mi(pack, int(a.mb))
		nh = Props.mi(pack, int(a.mh))
		ng = Props.mi(pack, int(a.mg))
		nl = Props.mi(pack, int(a.ml))
		nr = Props.mi(pack, int(a.rope))
		for n in [nb, nh, ng, nl, nr]:
			add_child(n)
		rest = [s, th, hook_y]
		upd(0)

	var rest: Array = []

	## back to where it stands idle, with nothing to do
	func reset() -> void:
		tasks.clear()
		carry = false
		s = rest[0]
		th = rest[1]
		hook_y = rest[2]
		upd(0)

	func F() -> Transform3D:
		# on the ground, or on the wharf deck (level with the line) where the ground falls away under the water
		var f := LR.track.fr_s(s, lat, 0)
		var g := LR.track.on_ground(f)
		return g if g.origin.y > f.origin.y - 1.0 else Transform3D(f.basis, f.origin + Vector3(0, 0.05, 0))

	func phi() -> float:
		return atan2(cos(th) * sg, sin(th))

	func tip() -> Vector3:
		var p := phi()
		return F() * Vector3(sin(p) * Rch, Ht, cos(p) * Rch)

	## where to stand on the rails and how far to slew so the hook hangs over the point P (straight rails)
	func aim(P: Vector3) -> Vector2:
		var f := LR.track.fr_s(s, lat, 0)
		var l := f.affine_inverse() * P
		var sp := clampf(l.x / Rch, -1.0, 1.0)
		var cp := -sqrt(1.0 - sp * sp) if l.z < 0.0 else sqrt(1.0 - sp * sp)
		var s2 := s + (l.z - cp * Rch)
		return Vector2(s2, atan2(cp, sg * sp))

	func q(t: Dictionary) -> Crane:
		tasks.append(t)
		return self

	func busy() -> bool:
		return not tasks.is_empty()

	func upd(dt: float) -> void:
		if not tasks.is_empty():
			var t: Dictionary = tasks[0]
			var done := false
			var spd := {"move": 11.0, "swing": 2.6, "hook": 7.5}
			if spd.has(t.t):
				var key: String = {"move": "s", "swing": "th", "hook": "y"}[t.t]
				var cur: float = s if t.t == "move" else (th if t.t == "swing" else hook_y)
				if not t.has("from"):
					t.from = cur
					t.k = 0.0
					t.dur = maxf(0.4, absf(float(t[key]) - cur) / spd[t.t] * 1.25)
				t.k = minf(1.0, t.k + dt / t.dur)
				var e: float = t.k * t.k * (3.0 - 2.0 * t.k)
				var v: float = lerpf(t.from, float(t[key]), e)
				if t.t == "move": s = v
				elif t.t == "swing": th = v
				else: hook_y = v
				done = t.k >= 1.0
			elif t.t == "wait":
				t.w = t.get("w", 0.0) + dt
				done = t.w >= t.d
			else:
				if t.has("fn"):
					t.fn.call()
				done = true
			if done:
				tasks.pop_front()
		var f := F()
		nb.transform = f
		nh.transform = Transform3D(f.basis * Basis(Vector3.UP, phi()), f.origin)
		var tp := tip()
		var hk := Vector3(tp.x, hook_y, tp.z)
		ng.transform = Transform3D(f.basis, hk)
		nl.visible = carry
		nl.transform = Transform3D(f.basis, hk - Vector3(0, 1.35, 0))
		var len := tp.y - hk.y
		nr.visible = len > 0.1
		if nr.visible:
			nr.transform = Transform3D(Basis(Vector3(1, 0, 0), Vector3(0, 0, -1), Vector3(0, len, 0)), Vector3(tp.x, (tp.y + hk.y) / 2, tp.z))


class Barge extends Node3D:
	var F: Transform3D
	var s0 := 0.0
	var hull: GeometryInstance3D
	var bundles: Array = []
	var stacks: Array = []
	var pack: Dictionary
	var ml := 0

	func _init(p: Dictionary, a: Dictionary) -> void:
		pack = p
		F = LR.xform(a.F.R, a.F.at)
		s0 = a.s0
		ml = int(a.ml)
		hull = Props.mi(pack, int(a.mesh))
		add_child(hull)
		upd(0)

	## the bundles lie in two rows across the deck (the crane can't reach the far side), three lengths along
	## (clear of the wheelhouse at the stern) and three layers high; then the barge is towed away and an empty one
	## takes her place
	const ALONG := [-14.5, -2.0, 9.5]
	const CAP := 18

	func slot(n: int, toward: float) -> Vector3:
		var k := n % CAP
		var col := k % 2
		var row := (k / 2) % 3
		var lay := k / 6
		return Vector3(toward * (1.7 * col - 0.3), 1.15 + lay * 1.2, ALONG[row])

	func world(local: Vector3) -> Vector3:
		return F * local

	## a bundle put down where the hook left it (in the barge's frame)
	func put(p_world: Vector3) -> void:
		if stacks.size() >= CAP:
			stacks.clear()
		var l := F.affine_inverse() * p_world
		stacks.append(Vector3(l.x, l.y - 1.15, l.z))
		while bundles.size() < stacks.size():
			var b := Props.mi(pack, ml)
			add_child(b)
			bundles.append(b)
		upd(0)

	func add(s2: float) -> void:
		var z := clampf(LR.track.s_dist(s0, s2), -16, 16)
		var n := stacks.size()
		stacks.append(Vector3(((n % 3) - 1) * 2.1, floor(n / 3.0) * 1.2, z))
		if stacks.size() > 12:
			stacks = stacks.slice(3)
		while bundles.size() < stacks.size():
			var b := Props.mi(pack, ml)
			add_child(b)
			bundles.append(b)
		upd(0)

	func upd(_dt: float) -> void:
		var f2 := F
		f2.origin.y += sin(LR.game.time * 0.8) * 0.12 if LR.game else 0.0
		hull.transform = f2
		for k in bundles.size():
			bundles[k].visible = k < stacks.size()
			if k < stacks.size():
				var st: Vector3 = stacks[k]
				bundles[k].transform = Transform3D(F.basis, f2 * Vector3(st.x, 1.15 + st.y, st.z))


class Conveyor extends Node3D:
	var path: PackedVector3Array
	var seg_l: Array = []
	var tot := 0.0
	var ship: GeometryInstance3D
	var hold: GeometryInstance3D
	var ship_x: Transform3D
	var lumps: MultiMeshInstance3D
	var u: Array = []
	var on: Array = []
	var run := 0.0
	var feed := 0.0
	var fill := 0.0
	var hold_at := Vector3(0, 7.5, -4)

	func _init(pack: Dictionary, a: Dictionary) -> void:
		if a.has("holdAt"):
			hold_at = LR.v3(a.holdAt)
		for p in a.path:
			path.append(LR.v3(p))
		for k in path.size() - 1:
			var l := path[k].distance_to(path[k + 1])
			seg_l.append(l)
			tot += l
		ship_x = LR.m4(a.shipM)
		ship = Props.mi(pack, int(a.ship))
		ship.transform = ship_x
		add_child(ship)
		hold = Props.mi(pack, int(a.hold))
		add_child(hold)
		lumps = Props.mi(pack, int(a.lumps))
		lumps.custom_aabb = AABB(Vector3(-1e5, -1e3, -1e5), Vector3(2e5, 2e3, 2e5))
		add_child(lumps)
		var n: int = lumps.multimesh.instance_count
		for k in n:
			u.append(k / float(n) * tot)
			on.append(false)
		upd(0)

	func reset() -> void:
		run = 0.0
		feed = 0.0

	func upd(dt: float) -> void:
		run = maxf(0, run - dt)
		hold.visible = fill > 0
		var sx := ship_x * Transform3D(Basis(), Vector3(0, -1.4 * fill, 0))   # she settles as she fills
		ship.transform = sx
		hold.transform = sx * Transform3D(Basis.from_scale(Vector3(1, maxf(fill, 0.001), 1)), hold_at)
		var mm := lumps.multimesh
		for k in mm.instance_count:
			if run > 0:
				u[k] += dt * 6.0
				if u[k] > tot:
					u[k] -= tot
					on[k] = feed > 0
					if on[k]:
						feed -= 1
						LR.game.spawn_p(path[path.size() - 1], Vector3(randf() - 0.5, -2, randf() - 0.5), {"sh": 0.35, "tint": 1.0, "s0": 0.6, "s1": 1.1, "life": 1.5})
						fill = minf(1, fill + 0.006)
			var d: float = u[k]
			var j := 0
			while j < seg_l.size() - 1 and d > seg_l[j]:
				d -= seg_l[j]
				j += 1
			var p := path[j].lerp(path[j + 1], clampf(d / seg_l[j], 0, 1))
			var sc := 1.0 if on[k] else 0.0001
			mm.set_instance_transform(k, Transform3D(Basis.from_scale(Vector3(sc, sc, sc)), p + Vector3(0, 0.9, 0)))


## A gantry crane straddling the line (rathole.js rhGantry): a freight town's gantry or a dock
## crane on the quay. It runs along the line (s), its trolley across it (x: metres right of the line, at height Ht)
## and the spreader up and down (hook_y, world height of the spreader's foot = the top of the box it holds).
## A warehouse crane has boxes waiting on the stack for the train (picks: [s, lat, y, colour]).
class Gantry extends Node3D:
	var s := 0.0
	var x := 0.0
	var Ht := 0.0
	var hook_y := 0.0
	var carry := false
	var ck := 0            # the colour of the box on the spreader
	var tasks: Array = []
	var nb: GeometryInstance3D
	var nt: GeometryInstance3D
	var ng: GeometryInstance3D
	var nr: GeometryInstance3D
	var nl: Array = []
	var picks: Array = []   # {s, lat, y, k, n (the box), used}
	var pack: Dictionary
	var ml: Array = []
	const BOX_H := 2.59

	func _init(p: Dictionary, a: Dictionary) -> void:
		pack = p
		s = a.s
		x = a.x
		Ht = a.Ht
		hook_y = a.hookY
		nb = Props.mi(pack, int(a.mb))
		nt = Props.mi(pack, int(a.mt))
		ng = Props.mi(pack, int(a.mg))
		nr = Props.mi(pack, int(a.rope))
		for n in [nb, nt, ng, nr]:
			add_child(n)
		ml = a.ml
		for id in ml:
			var n := Props.mi(pack, int(id))
			n.visible = false
			add_child(n)
			nl.append(n)
		for pk in a.get("picks", []):
			var b := Props.mi(pack, int(ml[int(pk[3])]))
			add_child(b)
			var f := LR.track.fr_s(float(pk[0]), float(pk[1]), 0)
			b.transform = Transform3D(f.basis, Vector3(f.origin.x, float(pk[2]), f.origin.z))
			picks.append({"s": float(pk[0]), "lat": float(pk[1]), "y": float(pk[2]), "k": int(pk[3]), "n": b, "used": false})
		rest = [s, x, hook_y]
		upd(0)

	var rest: Array = []

	## back to where it stands idle, with nothing to do and everything on its stack
	func reset() -> void:
		tasks.clear()
		carry = false
		s = rest[0]
		x = rest[1]
		hook_y = rest[2]
		for p in picks:
			p.used = false
			p.n.visible = true
		upd(0)

	## the frame on the line at s (placed smoothly between the track's points)
	func F() -> Transform3D:
		var f := LR.track.fr_s(s, 0, 0)
		f.origin = LR.track.at(s)
		return f

	func top() -> Vector3:
		return F() * Vector3(-x, Ht, 0)

	func hook() -> Vector3:
		var t := top()
		return Vector3(t.x, hook_y, t.z)

	## where to run to and how far out to put the trolley so the spreader hangs over P (the quay is straight)
	func aim(P: Vector3) -> Vector2:
		var l := F().affine_inverse() * P
		return Vector2(s + l.z, -l.x)

	## the nearest waiting box of colour k on the stack (and mark it taken); null when there's none left
	func pick_for(k: int, near: float):
		var best = null
		for tries in 2:
			for p in picks:
				if not p.used and p.k == k and (best == null or absf(p.s - near) < absf(best.s - near)):
					best = p
			if best != null:
				break
			for p in picks:   # all used: the stack is restocked
				p.used = false
				p.n.visible = true
		if best != null:
			best.used = true
		return best

	func q(t: Dictionary) -> Gantry:
		tasks.append(t)
		return self

	func busy() -> bool:
		return not tasks.is_empty()

	func upd(dt: float) -> void:
		if not tasks.is_empty():
			var t: Dictionary = tasks[0]
			var done := false
			var spd := {"move": 7.0, "trolley": 9.0, "hook": 11.0}
			if t.t == "go":   # run along the line and move the trolley across together
				if not t.has("from"):
					t.from = Vector2(s, x)
					t.k = 0.0
					t.dur = maxf(0.35, maxf(absf(float(t.s) - s) / spd.move, absf(float(t.x) - x) / spd.trolley) * 1.3)
				t.k = minf(1.0, t.k + dt / t.dur)
				var e: float = t.k * t.k * (3.0 - 2.0 * t.k)
				s = lerpf(t.from.x, float(t.s), e)
				x = lerpf(t.from.y, float(t.x), e)
				done = t.k >= 1.0
			elif spd.has(t.t):
				var key: String = {"move": "s", "trolley": "x", "hook": "y"}[t.t]
				var cur: float = s if t.t == "move" else (x if t.t == "trolley" else hook_y)
				if not t.has("from"):
					t.from = cur
					t.k = 0.0
					t.dur = maxf(0.35, absf(float(t[key]) - cur) / spd[t.t] * 1.3)
				t.k = minf(1.0, t.k + dt / t.dur)
				var e: float = t.k * t.k * (3.0 - 2.0 * t.k)
				var v: float = lerpf(t.from, float(t[key]), e)
				if t.t == "move": s = v
				elif t.t == "trolley": x = v
				else: hook_y = v
				done = t.k >= 1.0
			elif t.t == "wait":
				t.w = t.get("w", 0.0) + dt
				done = t.w >= t.d
			else:
				if t.has("fn"):
					t.fn.call()
				done = true
			if done:
				tasks.pop_front()
		var f := F()
		nb.transform = f
		var tp := top()
		nt.transform = Transform3D(f.basis, tp)
		var hk := Vector3(tp.x, hook_y, tp.z)
		ng.transform = Transform3D(f.basis, hk)
		for k in nl.size():
			nl[k].visible = carry and k == ck
		if carry and ck < nl.size():
			nl[ck].transform = Transform3D(f.basis, hk - Vector3(0, BOX_H, 0))
		var len := (tp.y - 0.3) - (hk.y + 1.2)
		nr.visible = len > 0.1
		if nr.visible:
			nr.transform = Transform3D(Basis(f.basis.x, Vector3(0, len, 0), f.basis.z), Vector3(hk.x, hk.y + 1.2 + len / 2, hk.z))


## The river barge at the wharf: the train's boxes go on top of the cargo already in the bays beside the train,
## quay side first (bays: [local z, s along the line]; rows: each bay's row x, quay side first; y0: the tier's foot).
class Ship extends Node3D:
	var F: Transform3D
	var hull: GeometryInstance3D
	var pack: Dictionary
	var ml: Array = []
	var bays: Array = []
	var rows: Array = []
	var y0 := 0.0
	var cap := 120
	var used := {}    # bay -> how many boxes it has had from trains
	var boxes: Array = []

	func _init(p: Dictionary, a: Dictionary) -> void:
		pack = p
		F = LR.xform(a.F.R, a.F.at)
		hull = Props.mi(pack, int(a.mesh))
		hull.transform = F
		add_child(hull)
		ml = a.ml
		bays = a.bays
		rows = a.rows
		y0 = a.y0
		cap = int(a.get("cap", 120))

	## the next free place in bay b (local): along its rows, then a tier higher
	func slot(b: int) -> Vector3:
		var n: int = used.get(b, 0)
		used[b] = n + 1
		var rs: Array = rows[b]
		var tier: int = (n / rs.size()) % 3
		return Vector3(float(rs[n % rs.size()]), y0 + tier * 2.59, float(bays[b][0]))

	func bay_s(b: int) -> float:
		return float(bays[b][1])

	func world(l: Vector3) -> Vector3:
		return F * l

	func put(p_world: Vector3, k: int) -> void:
		if boxes.size() >= cap:   # she sails, and an empty berth's worth starts again
			for n in boxes:
				n.queue_free()
			boxes.clear()
			used.clear()
		var n := Props.mi(pack, int(ml[k]))
		add_child(n)
		n.transform = Transform3D(F.basis, p_world)
		boxes.append(n)

	func upd(_dt: float) -> void:
		pass


## A freight town's other work on the Overland Route (overland.js ovFreight): animals and men with hand trucks walking
## between the shore and the cars' doors (walks: {p: the way from the shore to the car, k: which walker, n: how many}),
## and coal running down the chutes (chutes: where it falls from). Things to do run side by side: do(seconds, step(k), done).
class Freight extends Node3D:
	const PACE := [1.7, 1.6, 1.9]     # m/s: a cow, a sheep, a man with a crate
	const GAP := [2.6, 1.35, 3.0]     # m between one and the next
	var pack: Dictionary
	var ml: Array = []
	var walks: Array = []
	var chutes: Array = []
	var jobs: Array = []
	var pool: Array = [[], [], []]   # those not walking just now
	var every: Array = []            # [kind, walker], all of them

	func _init(p: Dictionary, a: Dictionary) -> void:
		pack = p
		ml = a.ml
		for w in a.walks:
			var pts := PackedVector3Array()
			for q in w.p:
				pts.append(LR.v3(q))
			walks.append({"p": pts, "k": int(w.k), "n": int(w.n)})
		for q in a.chutes:
			chutes.append(LR.v3(q))

	func do(dur: float, step: Callable, done: Callable, wait := 0.0) -> void:
		jobs.append({"t": -wait, "dur": dur, "step": step, "done": done})

	## walker i's file goes along its way (out: from the car to the shore); each(k) as each one arrives, the share so far
	func walk(i: int, out: bool, each: Callable, done: Callable, wait := 0.0) -> void:
		var W: Dictionary = walks[i]
		var pts: PackedVector3Array = W.p.duplicate()
		if out:
			pts.reverse()
		var L := 0.0
		for q in pts.size() - 1:
			L += pts[q].distance_to(pts[q + 1])
		var pace: float = PACE[W.k]
		var gap: float = GAP[W.k]
		var ns := []
		for q in W.n:
			var n: Node3D = pool[W.k].pop_back() if not pool[W.k].is_empty() else null
			if n == null:
				n = Props.mi(pack, int(ml[W.k]))
				add_child(n)
				every.append([W.k, n])
			n.visible = false
			ns.append(n)
		var got := [0]
		var step := func(t: float):
			for q in ns.size():
				var d := t * pace - q * gap
				var on: bool = d > 0.0 and d < L
				ns[q].visible = on
				if d >= L and got[0] <= q:
					got[0] = q + 1
					each.call(float(got[0]) / ns.size())
				if not on:
					continue
				var e := 0
				while e < pts.size() - 2 and d > pts[e].distance_to(pts[e + 1]):
					d -= pts[e].distance_to(pts[e + 1])
					e += 1
				var u := (pts[e + 1] - pts[e]).normalized()
				var bob := absf(sin((t * pace + q * 0.37) * (3.2 if W.k != 1 else 5.0))) * 0.05
				var side := Vector3(u.z, 0, -u.x) * (0.28 * sin(q * 2.4) if W.k != 2 else 0.0)
				ns[q].transform = Transform3D(Basis.looking_at(-u, Vector3.UP), pts[e] + u * d + side + Vector3(0, bob, 0))
		var fin := func():
			for n in ns:
				n.visible = false
				pool[W.k].append(n)
			done.call()
		jobs.append({"t": -wait, "dur": (L + gap * (ns.size() - 1)) / pace + 0.1, "step": step, "done": fin, "secs": true})

	func reset() -> void:
		jobs.clear()
		pool = [[], [], []]
		for e in every:
			e[1].visible = false
			pool[e[0]].append(e[1])

	func upd(dt: float) -> void:
		for J in jobs.duplicate():
			J.t += dt
			if J.t < 0.0:
				continue
			J.step.call(J.t if J.get("secs", false) else minf(1.0, J.t / J.dur))
			if J.t >= J.dur:
				for i in jobs.size():
					if is_same(jobs[i], J):
						jobs.remove_at(i)
						break
				J.done.call()
