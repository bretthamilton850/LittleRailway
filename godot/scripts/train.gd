class_name Train
extends Node3D
## The engine and its wagons, placed along the track each frame (placeTrain / partMatrix in the web version).

class Veh extends Node3D:
	var len := 10.0
	var bh := 3.0
	var cab = null        # Vector3 or null
	var smoke = null      # Vector3 or null
	var rod := {}
	var vkind := ""
	var parts: Array = [] # {n, kind, x,y,z, r, side, a}
	var inter: GeometryInstance3D
	var load := 0.0
	var car := ""         # what kind of car (flat, box, hop, stock...)
	var ck := 0           # a flatcar's kind of load (rathole.js rhLoad)
	var wa := 0.0
	var sc := 0.0
	var is_eng := false
	var cabin: Node3D       # driver's cab interior (cab view only)
	var cab_back := false   # the Waratah's rear cab looks backwards
	var shell: Array = []
	var lamps: Array = []   # headlamps: [x, y, z, radius]   # the outside of the vehicle, hidden from inside a closed cab
	var blob: MeshInstance3D
	var fine: GeometryInstance3D   # small parts drawn on Medium and High
	static var _blob_mat: ShaderMaterial
	static func blob_mat() -> ShaderMaterial:
		if _blob_mat == null:
			var sh := Shader.new()
			sh.code = """shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
void fragment(){ vec2 q = abs(UV - .5) * 2.; ALBEDO = vec3(0.); ALPHA = .5 * (1. - smoothstep(.45, 1., q.x)) * (1. - smoothstep(.8, 1., q.y)); }"""
			_blob_mat = ShaderMaterial.new()
			_blob_mat.shader = sh
		return _blob_mat

	func _init(pack: Dictionary, d: Dictionary) -> void:
		len = d.len
		bh = d.bh
		if d.cab != null:
			cab = LR.v3(d.cab)
		if d.smoke != null:
			smoke = LR.v3(d.smoke)
		lamps = d.get("lamps", [])
		rod = d.rod if d.rod != null else {}
		vkind = d.kind
		for k in ["body", "dec", "glass"]:
			var n := LRData.node(pack, int(d[k]))
			if n:
				add_child(n)
				shell.append(n)
		# the fine detail (pipes, rivets, valve gear brackets...): Medium and High only
		var fi := LRData.node(pack, int(d.get("fine", -1)))
		if fi:
			fine = fi
			add_child(fi)
			shell.append(fi)
			fi.visible = LR.quality >= 1
		inter = null   # replaced by the cab interiors in cabs.gd
		# a soft shadow on the ballast, used when the sun's shadows are switched off (Low and Medium)
		blob = MeshInstance3D.new()
		var pm := PlaneMesh.new()
		pm.size = Vector2(3.3, len + 0.6)
		blob.mesh = pm
		blob.material_override = Veh.blob_mat()
		blob.position = Vector3(0, -0.08, 0)
		blob.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(blob)
		for p in d.parts:
			var n := LRData.node(pack, int(p.m))
			add_child(n)
			parts.append({"n": n, "kind": p.kind, "x": p.get("x", 0.0), "y": p.get("y", 0.0), "z": p.get("z", 0.0), "r": p.get("r", 1.0), "side": p.get("side", 1), "a": 0.0,
				"dz": p.get("dz", 0.0), "ph": p.get("ph", 0.0)})
		update_parts()

	func seg(a: Vector3, b: Vector3) -> Transform3D:
		var d := b - a
		var L := d.length()
		var s := d.y / L
		var c := d.z / L
		return Transform3D(Basis(Vector3(1, 0, 0), Vector3(0, c, -s), Vector3(0, s * L, c * L)), (a + b) / 2)

	func update_parts() -> void:
		for p in parts:
			var n: Node3D = p.n
			match p.kind:
				"wheel":
					n.transform = Transform3D(Basis(Vector3(1, 0, 0), p.a), Vector3(p.x, p.y, p.z))
				"load":
					if vkind == "ore":
						n.visible = load > 0.02
						n.position = Vector3(p.x, p.y - 2.0 * (1.0 - load), p.z)
					else:
						n.visible = load >= 1.0
						n.position = Vector3(p.x, p.y, p.z)
				"door":   # a boxcar's sliding door: open until the car is loaded
					n.position = Vector3(p.x, p.y, p.z + p.r * (1.0 - load))
				_:
					if rod.is_empty():
						continue
					var sx: float = p.side
					var R := rod
					var dz: float = p.dz   # the Big Boy's front engine unit: the same motion moved forward, a little out of step
					var a: float = wa + p.ph + (0.0 if sx > 0 else PI / 2)
					var rc: float = R.rc
					var wy: float = R.wy
					var pin := Vector3(sx * R.px, wy + rc * cos(a), R.wz + dz + rc * sin(a))
					if p.kind == "crod":
						n.transform = Transform3D(Basis(), Vector3(sx * R.px, pin.y, R.wmid + dz + rc * sin(a)))
					elif p.kind == "ecc":
						var e := Vector3(sx * R.ex, wy + R.erc * cos(a + PI / 2), R.wz + dz + R.erc * sin(a + PI / 2))
						n.transform = seg(e, Vector3(sx * R.ex, R.link[1], R.link[0] + dz))
					else:
						var dy: float = pin.y - R.cy
						var cz: float = pin.z + sqrt(maxf(R.lr * R.lr - dy * dy, 0.0))
						if p.kind == "conrod":
							n.transform = seg(Vector3(sx * R.cx2, pin.y, pin.z), Vector3(sx * R.cx2, R.cy, cz))
						else:
							n.transform = Transform3D(Basis(), Vector3(sx * R.cx, R.cy, cz))

var vehs: Array = []
var length := 0.0
var route := 0        # the road the train is on in a yard (Track.yard); 0 the main line
var propel := false   # the engine is pushing: its wagons go ahead of it instead of behind
var ahead := 0.0      # how far the consist reaches in front of the engine's front (pushed wagons)

## behind the engine's front (everything when pulling, the engine and tender when pushing)
func behind() -> float:
	return length - ahead

func set_propel(on: bool) -> void:
	propel = on
	ahead = 0.0
	if on:
		for v in wagons():
			ahead += v.len + 0.5

## trains with a driving cab at the far end too: a power car, a second end car or the Re 460's Bt driving trailer
const PUSH_PULL := ["shinkansen", "hst", "zero", "re460", "tgv", "class710", "cta7000", "ice3", "e5"]

var grip: Node3D = null   # the cable car's grip lever (Cabs.cc_grip)

func build(job: Dictionary) -> void:
	var pk := LR.veh_pack
	var V: Dictionary = pk.meta.vehicles
	var id: String = job.eng
	var keys := [id]
	if id == "steam":
		keys.append("tender")
	elif id == "bigboy":
		keys.append("tender_bigboy")
	elif id == "qj":
		keys.append("tender_qj")
	elif id == "hudson":
		keys.append("tender_hudson")
	elif id == "black5":
		keys.append("tender_black5")
	elif id == "jupiter":
		keys.append("tender_jupiter")
	elif id == "ea":
		keys.append("booster_ea")
	elif id == "gclass":   # the G class: its middle section and the cab section at the far end
		keys.append("gmid_gclass")
		keys.append("rearcab_gclass")
	var ci := 0
	for c in job.cars:
		if c == "coach":
			keys.append("coach|%s|%d" % [id, mini(ci, 1) if id == "jupiter" else (int(ci == 0 or ci == job.cars.size() - 1) if id == "ice3" else (int(ci == 1) if id == "e5" else ci % 2))])   # the Jupiter: a baggage car, then coaches; the ICE 3: a pantograph on the second car from each end
			ci += 1
		else:
			keys.append(c)
	if id == "electric":
		keys.append("rearcab")
	elif id in PUSH_PULL:
		keys.append("rearcab_" + id)
	var n_main := keys.size()
	if job.has("tail"):   # a second train coupled on behind (the E6 behind the E5): a cab at each end of it too
		var t: String = job.tail
		keys.append_array([t, "coach|%s|1" % t, "coach|%s|0" % t, "rearcab_" + t])
	for k in keys:
		var v := Veh.new(pk, V[k])
		if k.begins_with("flat|"):   # a flatcar: the kind of load it carries
			v.ck = int(k.get_slice("|", 1))
		v.car = k.get_slice("|", 0)
		add_child(v)
		vehs.append(v)
	main = vehs.slice(0, n_main)
	tail = vehs.slice(n_main)
	vehs[0].is_eng = true
	var e: Veh = vehs[0]
	if e.cab != null:
		e.cabin = Cabs.build(id, e.cab)
		e.cabin.visible = false
		e.add_child(e.cabin)
	if id == "cablecar":   # the grip lever moves, so it is drawn here rather than in the exported model
		grip = Cabs.cc_grip()
		e.add_child(grip)
	if id == "electric" or id in PUSH_PULL:   # the cab at the other end, used after changing direction at Hornsby
		var r: Veh = main[main.size() - 1]
		# the same distance in from its end as the engine's cab: the far car may be longer (the Re 460's Bt)
		var dl: float = (r.len - e.len) / 2
		r.cab = Vector3(-e.cab.x, e.cab.y, -e.cab.z - dl)
		r.cab_back = true
		r.cabin = Cabs.build(id, e.cab)
		r.cabin.transform = Transform3D(Basis(Vector3.UP, PI), Vector3(0, 0, -dl))
		r.cabin.visible = false
		r.add_child(r.cabin)
	if not e.lamps.is_empty():   # headlights at the leading end, and at the far end of a train with a cab at each end
		var hl := Headlights.new()
		hl.setup(e, e.lamps)
		if id == "electric" or id in PUSH_PULL:
			var hr := Headlights.new()
			hl.end_dir = 1
			hr.end_dir = -1
			var rv: Veh = main[main.size() - 1]
			hr.setup(rv, e.lamps)
			hr.transform = Transform3D(Basis(Vector3.UP, PI), Vector3(0, 0, -(rv.len - e.len) / 2))
	if not tail.is_empty():   # its leading cab, for when it leads; lamps at both its ends
		var te: Veh = tail[0]
		te.cabin = Cabs.build(job.tail, te.cab)
		te.cabin.visible = false
		te.add_child(te.cabin)
		for q in [[te, 1], [tail[tail.size() - 1], -1]]:
			var hl := Headlights.new()
			hl.end_dir = q[1]
			hl.setup(q[0], te.lamps)
			if q[1] < 0:
				hl.transform = Transform3D(Basis(Vector3.UP, PI), Vector3.ZERO)
	for v in vehs:
		v.blob.visible = LR.quality < 2
	_measure()

func _measure() -> void:
	length = 0.0
	for v in vehs:
		length += v.len
	length += (vehs.size() - 1) * 0.5

var main: Array = []       # the engine's own train
var tail: Array = []       # and the one coupled to it (job.tail)
var tail_on := true        # it is coupled up; else it stands by itself where it was left (Jobs.left)

## the train as it stands: the engine's own cars alone, or with the other train behind them or (tail_first) ahead of them
func arrange(with_tail: bool, tail_first := false) -> void:
	tail_on = with_tail and not tail.is_empty()
	vehs = (tail + main if tail_first else main + tail) if tail_on else main.duplicate()
	_measure()

func tail_leads() -> bool:
	return tail_on and vehs[0] == tail[0]

## G.s is always the front of the engine; dir is which way along the track it faces.
func place(s: float, dir: int, turn = null) -> void:
	var tr := LR.track
	tr.vroute = route
	var off := 0.0
	if propel:
		var fo := 0.5
		for v in vehs:
			if _cut_kind(v):
				var c: float = s + dir * (fo + v.len / 2)
				v.transform = tr.veh_xform(c + dir * v.bh, c - dir * v.bh)
				v.sc = c
				fo += v.len + 0.5
	for k in vehs.size():
		var v: Veh = vehs[k]
		if propel and _cut_kind(v):
			continue
		if turn and k == turn.n:
			off += turn.gap
		var c := s - dir * (off + v.len / 2)
		v.transform = tr.veh_xform(c + dir * v.bh, c - dir * v.bh)
		v.sc = c
		off += v.len + 0.5
	if turn:
		var rot := Basis(Vector3.UP, turn.tt.ang)
		for k in turn.n:
			var v: Veh = vehs[k]
			var t: Transform3D = v.transform
			v.transform = Transform3D(rot * t.basis, turn.tt.C + rot * (t.origin - turn.tt.C))

## only the first n vehicles (the engine, uncoupled from its wagons)
func place_group(s: float, dir: int, n: int) -> void:
	var tr := LR.track
	tr.vroute = route
	var off := 0.0
	for k in n:
		var v: Veh = vehs[k]
		var c := s - dir * (off + v.len / 2)
		v.transform = tr.veh_xform(c + dir * v.bh, c - dir * v.bh)
		v.sc = c
		off += v.len + 0.5

func spin(dv: float, n := -1) -> void:
	for v in (vehs if n < 0 else vehs.slice(0, n)):
		for p in v.parts:
			if p.kind == "wheel":
				p.a += dv / p.r
		v.update_parts()
	var e: Veh = vehs[0]
	e.wa += dv / (e.rod.wy if not e.rod.is_empty() else 0.82)

func offset_of(v) -> float:
	var off := 0.0
	for q in vehs:
		if q == v:
			return off + q.len / 2
		off += q.len + 0.5
	return 0.0

static var coach_cut := false   # a passenger train whose coaches are uncoupled at the end of the line (the Highlands)

func wagons() -> Array:
	return vehs.filter(func(v): return _cut_kind(v))

func _cut_kind(v) -> bool:
	return v.vkind == "logcar" or v.vkind == "ore" or v.vkind == "flat" or (coach_cut and v.vkind == "coach")
