class_name Gates
extends Node3D
## Level crossings (SITES.gates, chicago.js chGates): red and white arms that come down, red lamps flashing by turns and a
## bell, when the train is near. `s`: the stretches of line that cross the street (a two-track line passes it twice).

const NEAR := 170.0
var list: Array = []
var t := 0.0
var bell := 0.0

func setup(l: Array) -> void:
	for q in l:
		var gt := {"s": q.s, "k": 0.0, "arms": [], "lamps": []}
		for a in q.arms:
			var root := Node3D.new()
			root.transform = Transform3D(Basis(Vector3.UP, float(a.yaw)), Vector3(a.p[0], a.p[1], a.p[2]))
			add_child(root)
			_box(root, Vector3(0, 1.4, 0), Vector3(0.16, 2.8, 0.16), Color(0.75, 0.77, 0.78))
			_box(root, Vector3(0, 0.55, 0), Vector3(0.5, 1.1, 0.5), Color(0.62, 0.64, 0.65))
			_box(root, Vector3(0, 2.35, -0.06), Vector3(1.0, 0.16, 0.1), Color(0.05, 0.05, 0.06))
			for s in [-1, 1]:   # the crossbuck
				var b := _box(root, Vector3(0, 3.1, -0.05), Vector3(1.5, 0.2, 0.05), Color(0.92, 0.92, 0.9))
				b.rotation.z = s * 0.6
			var ls := []
			for s in [-1, 1]:
				var m := StandardMaterial3D.new()
				m.albedo_color = Color(0.25, 0.02, 0.02)
				var sp := SphereMesh.new()
				sp.radius = 0.15
				sp.height = 0.3
				sp.material = m
				var mi := MeshInstance3D.new()
				mi.mesh = sp
				mi.position = Vector3(s * 0.38, 2.35, -0.12)
				root.add_child(mi)
				ls.append(m)
			gt.lamps.append(ls)
			var arm := Node3D.new()   # pivots at the post, reaching along +x over the street
			arm.position = Vector3(0, 1.1, -0.2)
			root.add_child(arm)
			var n := 8
			for k in n:
				_box(arm, Vector3((k + 0.5) * float(a.len) / n + 0.2, 0, 0), Vector3(float(a.len) / n, 0.14, 0.06), Color(0.85, 0.1, 0.08) if k % 2 == 0 else Color(0.95, 0.95, 0.93))
			gt.arms.append(arm)
		list.append(gt)

func _box(p: Node3D, c: Vector3, sz: Vector3, col: Color) -> MeshInstance3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = 0.6
	var b := BoxMesh.new()
	b.size = sz
	b.material = m
	var mi := MeshInstance3D.new()
	mi.mesh = b
	mi.position = c
	p.add_child(mi)
	return mi

func _wanted(gt: Dictionary) -> bool:
	var g := LR.game
	var L := LR.track.L
	for r in gt.s:
		var ahead := fposmod(float(r[0]) - g.s, L)              # from the train's front to the crossing
		var over := fposmod(g.s - float(r[0]), L)               # how far the front is past its near edge
		if ahead < NEAR and absf(g.v) > 0.5 or over < g.train.length + float(r[1]) - float(r[0]) + 4.0:
			return true
	return false

func tick(dt: float) -> void:
	t += dt
	bell -= dt
	var cam := LR.game.cam.global_position if LR.game.cam else Vector3.ZERO
	for gt in list:
		var down := _wanted(gt)
		gt.k = move_toward(gt.k, 1.0 if down else 0.0, dt / 4.0)
		var a: float = lerpf(1.42, 0.0, smoothstep(0.0, 1.0, gt.k))
		for arm in gt.arms:
			arm.rotation.z = a
		var f := int(t * 1.8) % 2
		for ls in gt.lamps:
			for i in 2:
				ls[i].emission_enabled = down and i == f
				ls[i].emission = Color(1.0, 0.08, 0.04)
				ls[i].emission_energy_multiplier = 3.0
		if down and bell <= 0.0 and gt.arms[0].global_position.distance_to(cam) < 130.0:
			bell = 0.55
			LR.sfx.play("ding", 0.22, 1.25)
