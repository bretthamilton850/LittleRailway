extends Node
## Trains: menu -> load a route -> drive. Builds everything in code.

var ui: Control
var menu: Menu
var hud: Hud
var game: GameCtl
var jobs: Jobs
var loading: Control
var load_l: Label

func _ready() -> void:
	Mats.register_noise()
	Settings.load_all()
	Settings.apply(get_viewport())
	var fv := FontVariation.new()
	LR.ui_font_base = load("res://fonts/Inter.ttf")
	fv.base_font = LR.ui_font_base
	fv.variation_opentype = {TextServerManager.get_primary_interface().name_to_tag("wght"): 600}
	LR.font = fv
	LR.mono = load("res://fonts/ShareTechMono.ttf")
	LR.veh_pack = LRData.load_pack("vehicles")
	LR.engines = LR.veh_pack.meta.engines
	LR.job_list = LR.veh_pack.meta.jobs
	add_child(Sfx.new())
	var layer := CanvasLayer.new()
	add_child(layer)
	ui = Control.new()
	ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ui.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var th := Theme.new()
	th.default_font = LR.font
	th.default_font_size = 16
	ui.theme = th
	layer.add_child(ui)
	hud = Hud.new()
	hud.visible = false
	hud.to_menu.connect(to_menu)
	hud.restart.connect(func(): start(LR.job.id, LR.job.eng))
	ui.add_child(hud)
	menu = Menu.new()
	menu.start_job.connect(start)
	ui.add_child(menu)
	_loading()
	get_tree().root.size_changed.connect(func(): if hud.visible: hud.queue_redraw_all())
	var args := OS.get_cmdline_user_args()
	for a in args:
		if a.begins_with("test="):
			var t := preload("res://scripts/test.gd").new()
			add_child(t)
			t.run(self, a.substr(5))

func _loading() -> void:
	loading = ColorRect.new()
	loading.color = Color("#0d1117")
	loading.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	load_l = Label.new()
	load_l.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	load_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	load_l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	load_l.add_theme_font_size_override("font_size", 20)
	load_l.add_theme_color_override("font_color", Color("#f3f5f8"))
	loading.add_child(load_l)
	loading.visible = false
	ui.add_child(loading)

func start(job_id: String, eng_id := "") -> void:
	var job: Dictionary = LR.job_list.filter(func(j): return j.id == job_id)[0].duplicate()
	if eng_id != "":
		job.eng = eng_id
	if job.has("names"):   # each engine works its own train on this line (the Chicago limiteds)
		job.name = job.names[job.eng]
	# the engine sets how many wagons: the route sets what kind (coaches, log cars, ore hoppers)
	var E: Dictionary = LR.engines.filter(func(e): return e.id == job.eng)[0]
	job.cars = []
	var last := -1
	if job.car == "mixed":   # the Overland Route: machinery on flatcars, two boxcars, coal hoppers, cattle and sheep (overland.js OV_CARS)
		var loads := [0, 1, 2, 3, 4, 5]
		loads.shuffle()
		job.cars = ["flat|%d" % loads[0], "flat|%d" % loads[1], "flat|%d" % loads[2], "box|0", "box|1", "hop", "hop", "hop", "stock|0", "stock|1"]
	for k in (0 if job.car == "mixed" else int(E.wagons)):
		if job.car == "flat":   # the Rathole's flatcars: a different load on each, no two alike side by side
			var c := randi() % 6
			while c == last:
				c = randi() % 6
			last = c
			job.cars.append("flat|%d" % c)
		else:
			job.cars.append(job.car)
	load_l.text = "%s\nLaying the tracks…" % job.name
	loading.visible = true
	await get_tree().process_frame
	await get_tree().process_frame
	_clear()
	await get_tree().process_frame
	LR.job = job
	LR.eng = LR.engines.filter(func(e): return e.id == job.eng)[0]
	game = GameCtl.new()
	add_child(game)
	jobs = Jobs.new()
	LR.jobs = jobs
	add_child(jobs)
	game.start(job)
	hud.apply_theme({"shinkansen": "electric", "tgv": "electric", "ice3": "electric", "e5": "electric", "bigboy": "steam", "hst": "diesel", "dda40x": "diesel", "gp9": "diesel", "f7": "diesel", "nrclass": "diesel", "gp40": "diesel", "ea": "diesel", "qj": "steam", "hudson": "steam", "black5": "steam", "jupiter": "steam", "zero": "electric", "re460": "electric", "fortescue": "electric", "class710": "electric", "cta7000": "electric", "wclass": "electric", "zclass": "electric", "gclass": "electric", "cablecar": "diesel", "remodelado": "electric"}.get(LR.eng.id, LR.eng.id))
	hud.build_mini()
	jobs.start(job)
	hud.set_lever(0)
	menu.put_away()
	load_l.text = "%s\nGetting up steam…" % job.name
	await _prewarm()
	hud.visible = true
	var W := preload("res://scripts/weather.gd")
	if W.is_bad():
		hud.toast("%s at the moment: visibility is reduced" % W.NAMES[W.kind])
	loading.visible = false
	get_tree().create_timer(2.5).timeout.connect(func(): if hud.visible: hud.toast("Push the lever up to get going!"))

## Draw one tiny copy of every kind of mesh and material in front of the camera while the loading screen is up,
## so their shaders are compiled now rather than with a stall the first time they come into view on the line.
func _prewarm() -> void:
	var cam := get_viewport().get_camera_3d()
	if cam == null or game == null:
		return
	var holder := Node3D.new()
	add_child(holder)
	var seen := {}
	var stack: Array = [game]
	var k := 0
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		for c in n.get_children():
			stack.append(c)
		var copy: GeometryInstance3D = null
		if n is MeshInstance3D and n.mesh:
			var key := "m"
			for i in n.mesh.get_surface_count():
				var mat: Material = n.get_active_material(i)
				key += "|%d:%d" % [mat.get_instance_id() if mat else 0, n.mesh.surface_get_format(i) if n.mesh is ArrayMesh else -1]
			key += "|%d" % n.cast_shadow
			if seen.has(key):
				continue
			seen[key] = true
			var mi := MeshInstance3D.new()
			mi.mesh = n.mesh
			mi.material_override = n.material_override
			for i in n.mesh.get_surface_count():
				if n.get_surface_override_material(i):
					mi.set_surface_override_material(i, n.get_surface_override_material(i))
			copy = mi
		elif n is MultiMeshInstance3D and n.multimesh and n.multimesh.mesh:
			var mm: MultiMesh = n.multimesh
			var key := "mm"
			for i in mm.mesh.get_surface_count():
				var mat: Material = n.material_override if n.material_override else mm.mesh.surface_get_material(i)
				key += "|%d:%d" % [mat.get_instance_id() if mat else 0, mm.mesh.surface_get_format(i) if mm.mesh is ArrayMesh else -1]
			key += "|%d|%d" % [n.cast_shadow, int(mm.use_colors)]
			if seen.has(key):
				continue
			seen[key] = true
			var m2 := MultiMesh.new()
			m2.transform_format = mm.transform_format
			m2.use_colors = mm.use_colors
			m2.use_custom_data = mm.use_custom_data
			m2.mesh = mm.mesh
			m2.instance_count = 1
			m2.set_instance_transform(0, Transform3D.IDENTITY)
			var mmi := MultiMeshInstance3D.new()
			mmi.multimesh = m2
			mmi.material_override = n.material_override
			copy = mmi
		if copy:
			copy.cast_shadow = n.cast_shadow
			var p := Vector3((k % 9 - 4) * 0.25, (k / 9 % 6 - 3) * 0.2, -4.0)
			copy.transform = cam.global_transform * Transform3D(Basis().scaled(Vector3.ONE * 0.02), p)
			holder.add_child(copy)
			k += 1
	for i in 3:
		await RenderingServer.frame_post_draw
	holder.queue_free()

func _clear() -> void:
	LR.sfx.stop_all()
	LR.traffic = null
	LR.derail = null
	LR.branch = null
	if game:
		game.running = false
		game.queue_free()
		game = null
		LR.game = null
	if jobs:
		jobs.queue_free()
		jobs = null
		LR.jobs = null
	Mats.cache.clear()
	# the last train's paintwork: 20 MB a picture, and each train has its own. Kept, they add up from train to train
	# until the phone runs out of memory and closes the game
	LR.veh_pack.tex.clear()
	LR.veh_pack.erase("inst_mesh")

func to_menu() -> void:
	_clear()
	hud.visible = false
	hud.hide_action()
	menu.visible = true
	menu.step = 0
	menu.cat_id = menu.group_of(menu.eng_id)
	menu.render()

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_WM_GO_BACK_REQUEST:
		if game and game.running and not game.paused:
			hud.open_pause()
		elif what == NOTIFICATION_WM_GO_BACK_REQUEST and menu and menu.visible and menu.step == 1:   # the phone's back gesture: back to the kinds of line
			menu.step = 0
			menu.render()
