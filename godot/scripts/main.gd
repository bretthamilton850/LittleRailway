extends Node
## Little Railway: menu -> load a route -> drive. Builds everything in code.

var ui: Control
var menu: Menu
var hud: Hud
var game: GameCtl
var jobs: Jobs
var loading: Control
var load_l: Label

func _ready() -> void:
	Settings.load_all()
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
	hud.apply_theme(LR.eng.id)
	hud.build_mini()
	jobs.start(job)
	hud.set_lever(0)
	menu.visible = false
	hud.visible = true
	loading.visible = false
	get_tree().create_timer(2.5).timeout.connect(func(): if hud.visible: hud.toast("Push the lever up to get going!"))

func _clear() -> void:
	LR.sfx.stop_all()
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

func to_menu() -> void:
	_clear()
	hud.visible = false
	hud.hide_action()
	menu.visible = true
	menu.step = 0
	menu.render()

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_WM_GO_BACK_REQUEST:
		if game and game.running and not game.paused:
			hud.open_pause()
