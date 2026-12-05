class_name Props
## Moving props ported from props.js: turntables, cranes, the log barge and the ore conveyor + ship.

static func make(pack: Dictionary, a: Dictionary) -> Node3D:
	match a.type:
		"tt": return Turntable.new(pack, a)
		"crane": return Crane.new(pack, a)
		"barge": return Barge.new(pack, a)
		"conveyor": return Conveyor.new(pack, a)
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
