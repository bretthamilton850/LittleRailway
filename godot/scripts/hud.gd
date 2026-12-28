class_name Hud
extends Control
## Driving HUD. The gauges, lever, brake and pull-cord artwork were captured from the web version
## (data/ui/*.pngd) and are placed using the same layout (data/ui/layout.json, measured on a 915x412 screen).

const REF := Vector2(915, 412)
var lay: Dictionary
var theme_id := "steam"
var tex := {}

var gauge: Control
var lever: Control
var grip_c: Control   # the cable car's grip lever: tap to grip the cable, tap again to let go
var grip_a := 0.0     # how far the drawn lever is pulled back (0 released, 1 gripped)
var brake_c: Control
var horn: Control
var mini: Control
var cams: Array = []
var dir_b: TextureRect
var pause_b: TextureRect
var mis_b: TextureRect
var pax: Label
var mbox: PanelContainer
var m_title: Label
var m_text: Label
var m_dist: Label
var toast_p: PanelContainer
var toast_l: Label
var act_b: Button
var uc_b: Button
var bat_c: Control   # the battery locomotive's charge, beside the speedometer
var pts_b: Button   # the coal yard's points: tap for the next road
var pts_icon: Control
var lamp_b: Button   # headlights switch
var wipe_b: Button   # wipers switch
var fade_r: ColorRect
var fade_l: Label
var pause_m: Control
var lim_c: Control   # the speed limit sign on the left: the speed that keeps the train on the rails
var sig: Control      # the signal: red when the train is at the right spot to stop, green when it's clear to go
var sig_red := false
var fps_b: Button
var fps_l: Label
var fps_t := 0.0
var dr_b: Button   # the derailing switch in the pause menu
var snd_b: Button
var q_b: Button
var pause_info: Label

var brake_on := false
var horn_pull := 0.0
var lever_drag := false
var mis_timer: SceneTreeTimer
var toast_tw: Tween
var mini_pts := PackedVector2Array()
var mini_map := {}
var mini_s := false  # a line laid out running south: turned a quarter, so north is up
var mini_k := 1.0   # -1 turns the map round for a line laid out running west
var mini_br := PackedVector2Array()   # a branch line on the map
var hud_t := 0

signal to_menu
signal restart

func _ready() -> void:
	LR.hud = self
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	lay = JSON.parse_string(FileAccess.get_file_as_string("res://data/ui/layout.json"))
	for k in ["cam0_on", "cam0_off", "cam1_on", "cam1_off", "cam2_on", "cam2_off", "cam3_on", "cam3_off", "dir_fwd", "dir_rev", "pause", "mission"]:
		tex[k] = LRData.ui_texture(k)
	for e in ["steam", "diesel", "electric"]:
		for k in ["gauge", "needle", "lever", "handle", "brake", "brake_on", "cord", "hornh"]:
			tex[k + "_" + e] = LRData.ui_texture(k + "_" + e)
	_build()

# ---------- layout helpers: anchor to the nearest screen edge, like the CSS did ----------
func _place(c: Control, r: Array, h := "", v := "") -> void:
	var x: float = r[0]
	var y: float = r[1]
	var w: float = r[2]
	var hh: float = r[3]
	if h == "":
		h = "L" if x + w / 2 < REF.x * 0.4 else ("R" if x + w / 2 > REF.x * 0.6 else "C")
	if v == "":
		v = "T" if y + hh / 2 < REF.y * 0.35 else ("B" if y + hh / 2 > REF.y * 0.65 else "M")
	var ax = {"L": 0.0, "C": 0.5, "R": 1.0}[h]
	var ay = {"T": 0.0, "M": 0.5, "B": 1.0}[v]
	c.anchor_left = ax
	c.anchor_right = ax
	c.anchor_top = ay
	c.anchor_bottom = ay
	c.offset_left = x - REF.x * ax
	c.offset_right = x + w - REF.x * ax
	c.offset_top = y - REF.y * ay
	c.offset_bottom = y + hh - REF.y * ay

func _rect(r: Array, base: Array) -> Rect2:
	return Rect2(r[0] - base[0], r[1] - base[1], r[2], r[3])

func _switch(r: Array, icon: Callable, toggle: Callable) -> Button:
	var b := Button.new()
	b.toggle_mode = true
	b.focus_mode = Control.FOCUS_NONE
	for st in ["normal", "hover", "focus", "disabled"]:
		b.add_theme_stylebox_override(st, _panel(Color(0.11, 0.14, 0.2, 0.82), 14))
	for st in ["pressed", "hover_pressed"]:
		b.add_theme_stylebox_override(st, _panel(Color("#f2b632"), 14))
	b.toggled.connect(func(_on): toggle.call())
	b.draw.connect(func(): icon.call(b))
	_place(b, r, "L", "B")
	add_child(b)
	return b

## a headlamp: a lens with beams fanning forward
func _draw_lamp(b: Button) -> void:
	var c := b.size / 2
	var k := b.size.x / 50.0
	var col := Color(0.12, 0.12, 0.14) if b.button_pressed else Color(0.93, 0.95, 1.0)
	b.draw_arc(c + Vector2(-7, 0) * k, 9 * k, PI * 0.5, PI * 1.5, 16, col, 3 * k)
	b.draw_line(c + Vector2(-7, -9) * k, c + Vector2(-7, 9) * k, col, 3 * k)
	for y in [-8, 0, 8]:
		b.draw_line(c + Vector2(-1, y * 0.9) * k, c + Vector2(13, y * 1.25) * k, col, 2.5 * k)

## a wiper: a windscreen with the arm and blade across it, and droplets
func _draw_wiper(b: Button) -> void:
	var k := b.size.x / 50.0
	var c := b.size / 2
	var col := Color(0.12, 0.12, 0.14) if b.button_pressed else Color(0.93, 0.95, 1.0)
	var pts := PackedVector2Array([c + Vector2(-15, -11) * k, c + Vector2(15, -11) * k, c + Vector2(12, 12) * k, c + Vector2(-12, 12) * k, c + Vector2(-15, -11) * k])
	b.draw_polyline(pts, col, 2.2 * k)
	var piv := c + Vector2(0, 10) * k
	var tip := piv + Vector2(-8, -17) * k
	b.draw_line(piv, tip, col, 2.2 * k)
	b.draw_line(tip + Vector2(3.5, 1.6) * k, tip - Vector2(3.5, 1.6) * k * 2.0, col, 3.2 * k)
	for d in [Vector2(6, -5), Vector2(9, 3), Vector2(3, 4)]:
		b.draw_circle(c + d * k, 1.4 * k, col)

func _panel(col: Color, radius: int) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = col
	sb.set_corner_radius_all(radius)
	sb.shadow_color = Color(0, 0, 0, 0.13)
	sb.shadow_offset = Vector2(0, 3)
	sb.shadow_size = 1
	return sb

func _label(sz: int, col: Color, bold := true) -> Label:
	var l := Label.new()
	l.add_theme_font_override("font", LR.font if bold else LR.font)
	l.add_theme_font_size_override("font_size", sz)
	l.add_theme_color_override("font_color", col)
	return l

func _tex_button(k: String, r: Array, cb: Callable) -> TextureRect:
	var t := TextureRect.new()
	t.texture = tex[k]
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode = TextureRect.STRETCH_SCALE
	t.mouse_filter = Control.MOUSE_FILTER_STOP
	_place(t, r)
	t.gui_input.connect(func(e):
		if (e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT):
			cb.call())
	add_child(t)
	return t

func _build() -> void:
	# camera buttons, direction, pause, mission
	var cl: Array = lay.cam.duplicate()
	cl.append([cl[2][0], cl[2][1] + 56, cl[2][2], cl[2][3]])   # "Lean out": the steam engine only
	for k in 4:
		cams.append(_tex_button("cam%d_off" % k, cl[k], set_cam.bind(k)))
	dir_b = _tex_button("dir_fwd", lay.dirB, toggle_dir)
	pause_b = _tex_button("pause", lay.pause, open_pause)
	mis_b = _tex_button("mission", lay.misB, show_mission.bind(5))
	pax = _label(12, Color("#1c2433"))
	var pp := PanelContainer.new()
	var sb := _panel(Color(1, 1, 1, 0.85), 12)
	sb.content_margin_left = 10
	sb.content_margin_right = 10
	pp.add_theme_stylebox_override("panel", sb)
	pp.add_child(pax)
	pp.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_place(pp, [lay.pax[0], lay.pax[1], lay.pax[2] - 22, lay.pax[3]], "L", "T")
	add_child(pp)
	# map
	mini = Control.new()
	mini.mouse_filter = Control.MOUSE_FILTER_IGNORE
	mini.draw.connect(_draw_mini)
	_place(mini, lay.mini, "R", "M")
	add_child(mini)
	# gauge, lever, brake, horn (rebuilt per engine theme)
	gauge = Control.new()
	gauge.mouse_filter = Control.MOUSE_FILTER_IGNORE
	gauge.draw.connect(_draw_gauge)
	add_child(gauge)
	bat_c = Control.new()
	bat_c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bat_c.draw.connect(_draw_battery)
	add_child(bat_c)
	lever = Control.new()
	lever.mouse_filter = Control.MOUSE_FILTER_STOP
	lever.draw.connect(_draw_lever)
	lever.gui_input.connect(_lever_input)
	add_child(lever)
	grip_c = Control.new()
	grip_c.mouse_filter = Control.MOUSE_FILTER_STOP
	grip_c.draw.connect(_draw_grip)
	grip_c.gui_input.connect(func(e):
		e = _touch_as_mouse(e)
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT and e.pressed:
			toggle_grip())
	grip_c.visible = false
	_place(grip_c, [712, 196, 196, 210], "R", "B")
	add_child(grip_c)
	brake_c = Control.new()
	brake_c.mouse_filter = Control.MOUSE_FILTER_STOP
	brake_c.draw.connect(func(): brake_c.draw_texture_rect(tex[("brake_on_" if brake_on else "brake_") + theme_id], Rect2(Vector2(0, 3 if brake_on else 0), brake_c.size), false))
	brake_c.gui_input.connect(func(e):
		e = _touch_as_mouse(e)
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
			brake(e.pressed))
	add_child(brake_c)
	horn = Control.new()
	horn.mouse_filter = Control.MOUSE_FILTER_STOP
	horn.draw.connect(_draw_horn)
	horn.gui_input.connect(_horn_input)
	add_child(horn)
	# the signal: a black signal head with a red lamp over a green one, on a short post
	sig = Control.new()
	sig.mouse_filter = Control.MOUSE_FILTER_IGNORE
	sig.draw.connect(func():
		var W := sig.size.x
		var H := sig.size.y
		sig.draw_rect(Rect2(W / 2 - 3, H * 0.8, 6, H * 0.2), Color("#3a3d42"))   # the post
		var head := StyleBoxFlat.new()
		head.bg_color = Color("#15171a")
		head.set_corner_radius_all(int(W * 0.32))
		head.border_color = Color("#3a3d42")
		head.set_border_width_all(2)
		sig.draw_style_box(head, Rect2(0, 0, W, H * 0.82))
		var r := W * 0.3
		for k in 2:
			var c := Vector2(W / 2, H * (0.23 + 0.37 * k))
			var red := k == 0
			var lit := sig_red == red
			var col := Color("#ff2a1f") if red else Color("#22e07a")
			if lit:
				sig.draw_circle(c, r * 1.5, Color(col, 0.22))   # glow
				sig.draw_circle(c, r, col)
				sig.draw_circle(c - Vector2(r * 0.3, r * 0.3), r * 0.35, Color(1, 1, 1, 0.45))
			else:
				sig.draw_circle(c, r, col.darkened(0.82))
			sig.draw_arc(c, r + 2, PI * 1.05, PI * 1.95, 12, Color("#2a2d31"), 3))   # the hood over each lamp
	_place(sig, [752, 96, 44, 112], "R", "T")   # beside the map, clear of the mission panel and toasts
	sig.visible = false
	add_child(sig)
	# mission panel
	mbox = PanelContainer.new()
	var ms := _panel(Color(1, 1, 1, 0.88), 12)
	ms.content_margin_left = 12
	ms.content_margin_right = 12
	ms.content_margin_top = 3
	ms.content_margin_bottom = 4
	mbox.add_theme_stylebox_override("panel", ms)
	mbox.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 0)
	m_title = _label(11, Color("#2a6aa8"))
	m_text = _label(13, Color("#1c2433"))
	m_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	m_dist = _label(14, Color("#1c2433"))
	for l in [m_title, m_text, m_dist]:
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		vb.add_child(l)
	mbox.add_child(vb)
	_place(mbox, [REF.x / 2 - 150, 6, 300, 50], "C", "T")
	mbox.modulate.a = 0
	add_child(mbox)
	# speed limit sign
	lim_c = Control.new()
	lim_c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	lim_c.draw.connect(_draw_limit)
	_place(lim_c, [12, 60, 56, 62], "L", "T")
	add_child(lim_c)
	# toast
	toast_p = PanelContainer.new()
	var ts := _panel(Color("#1c2433c8"), 12)
	ts.content_margin_left = 12
	ts.content_margin_right = 12
	ts.content_margin_top = 4
	ts.content_margin_bottom = 5
	toast_p.add_theme_stylebox_override("panel", ts)
	toast_p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	toast_l = _label(14, Color.WHITE)
	toast_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	toast_l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	toast_p.add_child(toast_l)
	toast_p.modulate.a = 0
	add_child(toast_p)
	# action button
	act_b = Button.new()
	act_b.add_theme_font_override("font", LR.font)
	act_b.add_theme_font_size_override("font_size", 22)
	for st in ["normal", "hover", "pressed", "focus"]:
		var b := _panel(Color("#ffc23a") if st != "pressed" else Color("#f5a623"), 22)
		b.shadow_color = Color("#b86e00")
		b.shadow_size = 0
		b.shadow_offset = Vector2(0, 5 if st != "pressed" else 1)
		b.border_width_bottom = 0
		b.content_margin_left = 30
		b.content_margin_right = 30
		b.content_margin_top = 12
		b.content_margin_bottom = 14
		act_b.add_theme_stylebox_override(st, b)
	for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		act_b.add_theme_color_override(c, Color("#3a2400"))
	act_b.pressed.connect(func(): LR.jobs.press_action())
	act_b.visible = false
	add_child(act_b)
	# uncouple the wagons (freight jobs): works standing or on the move
	uc_b = Button.new()
	uc_b.add_theme_font_override("font", LR.font)
	uc_b.add_theme_font_size_override("font_size", 17)
	for st in ["normal", "hover", "pressed", "focus", "disabled"]:
		var b := _panel(Color("#c0392b") if st in ["normal", "hover", "focus"] else (Color("#962d22") if st == "pressed" else Color(0.35, 0.38, 0.44, 0.75)), 14)
		b.shadow_color = Color(0, 0, 0, 0.25)
		b.shadow_offset = Vector2(0, 3 if st != "pressed" else 1)
		b.content_margin_left = 8
		b.content_margin_right = 8
		uc_b.add_theme_stylebox_override(st, b)
	for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		uc_b.add_theme_color_override(c, Color.WHITE)
	uc_b.add_theme_color_override("font_disabled_color", Color(1, 1, 1, 0.8))
	uc_b.focus_mode = Control.FOCUS_NONE
	uc_b.text = "Uncouple"
	uc_b.pressed.connect(func(): LR.jobs.uncouple())
	uc_b.visible = false
	_place(uc_b, [190, 354, 112, 50], "L", "B")
	add_child(uc_b)
	# the points (the coal yard): blue, beside the uncouple button
	pts_b = Button.new()
	pts_b.add_theme_font_override("font", LR.font)
	pts_b.add_theme_font_size_override("font_size", 15)
	for st in ["normal", "hover", "pressed", "focus", "disabled"]:
		var b := _panel(Color("#2a6aa8") if st in ["normal", "hover", "focus"] else (Color("#1f4f7e") if st == "pressed" else Color(0.35, 0.38, 0.44, 0.75)), 14)
		b.shadow_color = Color(0, 0, 0, 0.25)
		b.shadow_offset = Vector2(0, 3 if st != "pressed" else 1)
		b.content_margin_left = 8
		b.content_margin_right = 8
		pts_b.add_theme_stylebox_override(st, b)
	for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		pts_b.add_theme_color_override(c, Color.WHITE)
	pts_b.focus_mode = Control.FOCUS_NONE
	pts_b.pressed.connect(func(): LR.jobs.switch_points())
	pts_b.visible = false
	pts_b.alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_place(pts_b, [308, 354, 210, 50], "L", "B")
	add_child(pts_b)
	# a little track plan on the button: the road the points are set for drawn bright green
	pts_icon = Control.new()
	pts_icon.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pts_icon.position = Vector2(8, 7)
	pts_icon.size = Vector2(68, 36)
	pts_icon.draw.connect(_draw_pts)
	pts_b.add_child(pts_icon)
	# headlight and wiper switches, lit amber while on
	lamp_b = _switch([78, 354, 50, 50], _draw_lamp, func(): Headlights.on = not Headlights.on)
	wipe_b = _switch([134, 354, 50, 50], _draw_wiper, func(): WiperRig.on = not WiperRig.on)
	# fade
	fade_r = ColorRect.new()
	fade_r.color = Color("#0b1320")
	fade_r.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	fade_r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fade_r.modulate.a = 0
	fade_l = _label(22, Color.WHITE)
	fade_l.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	fade_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	fade_l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	fade_l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	fade_r.add_child(fade_l)
	add_child(fade_r)
	_build_pause()

func _build_pause() -> void:
	pause_m = ColorRect.new()
	pause_m.color = Color(0.05, 0.1, 0.2, 0.55)
	pause_m.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	pause_m.visible = false
	var pc := PanelContainer.new()
	var ps := _panel(Color(1, 1, 1, 0.97), 24)
	for m in ["content_margin_left", "content_margin_right", "content_margin_top", "content_margin_bottom"]:
		ps.set(m, 22)
	pc.add_theme_stylebox_override("panel", ps)
	pc.set_anchors_preset(Control.PRESET_CENTER)
	pc.grow_horizontal = Control.GROW_DIRECTION_BOTH
	pc.grow_vertical = Control.GROW_DIRECTION_BOTH
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 8)
	var h := _label(26, Color("#1c2433"))
	h.text = "Paused"
	h.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(h)
	var info := _label(14, Color("#4a6a8a"))
	pause_info = info
	info.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(info)
	var mk := func(t: String, col: Color, cb: Callable, into: Container) -> Button:
		var b := Button.new()
		b.text = t
		b.custom_minimum_size = Vector2(250, 44) if into == vb else Vector2(200, 38)
		b.add_theme_font_override("font", LR.font)
		b.add_theme_font_size_override("font_size", 18 if into == vb else 15)
		for st in ["normal", "hover", "pressed", "focus"]:
			b.add_theme_stylebox_override(st, _panel(col.darkened(0.1 if st == "pressed" else 0.0), 14))
		for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
			b.add_theme_color_override(c, Color.WHITE if col.get_luminance() < 0.6 else Color("#1c2433"))
		b.pressed.connect(cb)
		if into != vb:
			b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		into.add_child(b)
		return b
	var on_restart := func():
		close_pause()
		restart.emit()
	var on_menu := func():
		close_pause()
		to_menu.emit()
	var on_snd := func():
		LR.sfx.set_on(not LR.sfx.on)
		snd_b.text = "Sound: " + ("on" if LR.sfx.on else "off")
	var on_q := func():
		LR.quality = (LR.quality + 2) % 3   # High -> Medium -> Low -> High
		Settings.apply(get_viewport())
		Settings.save()
		q_b.text = "Graphics: " + Settings.NAMES[LR.quality]
	var on_fps := func():
		Settings.show_fps = not Settings.show_fps
		Settings.save()
		fps_l.visible = Settings.show_fps
		fps_b.text = "Frame rate: " + ("shown" if Settings.show_fps else "hidden")
	var on_dr := func():
		Settings.derail = not Settings.derail
		Settings.save()
		dr_b.text = "Derailing: " + ("on" if Settings.derail else "off")
	mk.call("Keep driving", Color("#2c9c4a"), close_pause, vb)
	mk.call("Start again", Color("#2f7fd8"), on_restart, vb)
	# the settings: two by two, smaller
	var sg := GridContainer.new()
	sg.columns = 2
	sg.add_theme_constant_override("h_separation", 8)
	sg.add_theme_constant_override("v_separation", 8)
	vb.add_child(sg)
	snd_b = mk.call("Sound: on", Color("#e8edf3"), on_snd, sg)
	q_b = mk.call("Graphics: " + Settings.NAMES[LR.quality], Color("#e8edf3"), on_q, sg)
	fps_b = mk.call("Frame rate: " + ("shown" if Settings.show_fps else "hidden"), Color("#e8edf3"), on_fps, sg)
	dr_b = mk.call("Derailing: " + ("on" if Settings.derail else "off"), Color("#e8edf3"), on_dr, sg)
	mk.call("Choose another train", Color("#e5392b"), on_menu, vb)
	pc.add_child(vb)
	pause_m.add_child(pc)
	add_child(pause_m)
	fps_l = _label(13, Color.WHITE)
	fps_l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.8))
	fps_l.add_theme_constant_override("outline_size", 4)
	_place(fps_l, [REF.x - 230, 6, 120, 20], "R", "T")
	fps_l.visible = Settings.show_fps
	add_child(fps_l)

func open_pause() -> void:
	if LR.game == null:
		return
	LR.game.paused = true
	var j := LR.jobs
	pause_info.text = "%s · %s" % [LR.job.name, LR.eng.name] + (" · %d loads delivered" % j.count if LR.job.kind == "freight" else " · %d passengers carried" % j.served)
	pause_m.visible = true

func close_pause() -> void:
	pause_m.visible = false
	if LR.game:
		LR.game.paused = false

# ---------- per-engine theme ----------
func apply_theme(id: String) -> void:
	theme_id = id
	var L: Dictionary = lay[id]
	_place(gauge, L.gauge, "C", "B")
	_place(bat_c, [572, 318, 128, 84], "C", "B")
	bat_c.visible = Battery.fitted()
	_place(lever, L.lever, "R", "B")
	_place(brake_c, L.brake, "R", "B")
	_place(horn, [L.hornW[0] - 10, 0, L.hornW[2] + 20, L.hornW[3] + 30], "R", "T")
	var g: Array = L.gauge
	_place(act_b, [REF.x / 2 - 150, g[1] - 70, 300, 56], "C", "B")
	act_b.grow_horizontal = Control.GROW_DIRECTION_BOTH
	cams[3].visible = id == "steam"
	# the cable car has no power lever, brake or reverser: only the grip lever, its own little speedometer and the bell
	var cc := LR.is_cable()
	grip_c.visible = cc
	lever.visible = not cc
	brake_c.visible = not cc
	dir_b.visible = not cc
	if cc:
		_place(gauge, [552, 276, 124, 124], "R", "B")
	set_cam(0)
	queue_redraw_all()

func queue_redraw_all() -> void:
	for c in [gauge, lever, brake_c, horn, mini, grip_c]:
		c.queue_redraw()

# ---------- gauge ----------
func _ga(v: float, mx: float) -> float:
	return -135.0 + 270.0 * clampf(v / mx, 0, 1.03)

func _draw_gauge() -> void:
	if LR.game == null:
		return
	if LR.is_cable():
		_draw_cable_gauge()
		return
	var g := LR.game
	var kmh := absf(g.v) * 3.6
	var mx: float = LR.eng.dial
	var L: Dictionary = lay[theme_id]
	var base: Array = L.gauge
	var sz := gauge.size
	var face := "gauge_%s_%d" % [theme_id, int(mx)]   # the face numbered for this engine's dial, if there is one
	if not tex.has(face):
		tex[face] = LRData.ui_texture(face)
	gauge.draw_texture_rect(tex[face] if tex[face] != null else tex["gauge_" + theme_id], Rect2(Vector2.ZERO, sz), false)
	if theme_id == "electric":
		var f := LR.mono
		var nr := _rect(L.num, base)
		var num := str(int(round(kmh)))
		var fs := 49
		var w := f.get_string_size(num, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
		gauge.draw_string(f, Vector2(nr.position.x + nr.size.x - w, nr.position.y + nr.size.y * 0.5 + fs * 0.36), num, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color("#7dffb0"))
		if L.has("lim"):   # this engine's own top speed
			var lr := _rect(L.lim, base)
			gauge.draw_string(f, Vector2(lr.position.x, lr.position.y + lr.size.y * 0.82), "LIMIT %d" % int(round(LR.eng.vmax * 3.6)), HORIZONTAL_ALIGNMENT_RIGHT, lr.size.x, int(lr.size.y * 0.78), Color("#8fa0ad"))
		var on := int(round(clampf(kmh / mx, 0, 1) * 32))
		var lim: float = LR.eng.vmax * 3.6 / mx * 32
		var bars: Array = L.bars
		for k in bars.size():
			var r := _rect(bars[k], base)
			gauge.draw_rect(r, (Color("#ffc93c") if k >= lim else Color("#3dff8a")) if k < on else Color("#1f2a24"))
		var foot := [[L.dir, "F" if g.gear > 0 else "R", Color("#7dffb0")], [L.pw, ("P%d" % int(round(g.thr * 4))) if g.thr > 0 else "0", Color("#7dffb0")],
			[L.br, ("B%d" % maxi(1, int(round(g.brk * 7)))) if g.brk > 0.05 else "0", Color("#ff6a5c")]]
		for e in foot:
			var r := _rect(e[0], base)
			gauge.draw_string(f, Vector2(r.position.x, r.position.y + r.size.y * 0.8), e[1], HORIZONTAL_ALIGNMENT_LEFT, -1, 13, e[2])
		return
	if theme_id == "steam" and L.dirtext != null:
		var r := _rect(L.dirtext, base)
		gauge.draw_string(LR.font, Vector2(r.position.x + r.size.x / 2 - 9, r.position.y + r.size.y), "FWD" if g.gear > 0 else "REV", HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color("#f1d48a"))
	if theme_id == "diesel":
		var rf := _rect(L.lampF, base)
		var rr := _rect(L.lampR, base)
		gauge.draw_circle(rf.get_center(), rf.size.x / 2, Color("#7dff6a") if g.gear > 0 else Color("#2a3a20"))
		gauge.draw_circle(rr.get_center(), rr.size.x / 2, Color("#ff5a3c") if g.gear < 0 else Color("#3a2020"))
	gauge.draw_set_transform(sz / 2, deg_to_rad(_ga(kmh, mx)), Vector2.ONE)
	gauge.draw_texture_rect(tex["needle_" + theme_id], Rect2(-sz / 2, sz), false)
	gauge.draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)

# ---------- the battery locomotive's charge ----------
## a battery drawn plainly for drivers who don't read: ten cells, green, then amber, then red as they run down; a bolt on
## it while it charges, the cells filling in a ripple; under it a bar that swings left as the motors draw on the battery
## and right as braking (or the charger) fills it
func _draw_battery() -> void:
	var c := bat_c
	var w := c.size.x
	var h := c.size.y
	var k := h / 84.0
	var panel := StyleBoxFlat.new()
	panel.bg_color = Color("#14181c")
	panel.set_corner_radius_all(int(9 * k))
	panel.border_color = Color("#5a636b")
	panel.set_border_width_all(maxi(1, int(2 * k)))
	c.draw_style_box(panel, Rect2(0, 0, w, h))
	var q := Battery.q
	var fl := Battery.flow
	var chg := fl > 0.04
	var col := Color("#3dff8a") if q > 0.4 else (Color("#ffc93c") if q > 0.18 else Color("#ff5a4a"))
	var r := Rect2(10 * k, 10 * k, w - 58 * k, 36 * k)
	var line := Color("#dfe6ea")
	c.draw_rect(r, line, false, 2.5 * k)
	c.draw_rect(Rect2(r.end.x + 1 * k, r.position.y + 11 * k, 5 * k, 14 * k), line)
	var n := 8
	var cw := (r.size.x - 8 * k) / n
	var rip := fmod(LR.game.time * 7.0, n + 4.0) if LR.game else 0.0
	for i in n:
		var full := clampf(q * n - i, 0.0, 1.0)
		var a := Rect2(r.position.x + 4 * k + i * cw + 1 * k, r.position.y + 5 * k, cw - 2 * k, r.size.y - 10 * k)
		c.draw_rect(a, Color("#222a2e"))
		if full > 0.02:
			var cc := col
			if chg:
				cc = col.lerp(Color.WHITE, 0.55 * maxf(0.0, 1.0 - absf(i - rip)))
			c.draw_rect(Rect2(a.position, Vector2(a.size.x * full, a.size.y)), cc)
	var t := "%d%%" % int(round(q * 100))
	c.draw_string(LR.mono, Vector2(w - 41 * k, 34 * k), t, HORIZONTAL_ALIGNMENT_CENTER, 38 * k, int(15 * k), col)
	if chg:   # the bolt
		var o := r.get_center()
		var pts := PackedVector2Array()
		for p in [[3, -15], [-8, 2], [-1, 2], [-4, 15], [8, -3], [1, -3]]:
			pts.append(o + Vector2(p[0], p[1]) * k)
		c.draw_colored_polygon(pts, Color("#14181c"))
		var inner := PackedVector2Array()
		for p in pts:
			inner.append(o + (p - o) * 0.78)
		c.draw_colored_polygon(inner, Color("#fff3b0"))
	# the flow bar
	var b := Rect2(10 * k, 56 * k, w - 20 * k, 9 * k)
	c.draw_rect(b, Color("#222a2e"))
	var m := b.get_center().x
	var x := fl * b.size.x * 0.5
	c.draw_rect(Rect2(minf(m, m + x), b.position.y, absf(x), b.size.y), Color("#3dff8a") if fl > 0 else Color("#ff9a3c"))
	c.draw_rect(Rect2(m - 1 * k, b.position.y - 2 * k, 2 * k, b.size.y + 4 * k), line)
	c.draw_string(LR.font, Vector2(10 * k, 78 * k), "POWER", HORIZONTAL_ALIGNMENT_LEFT, -1, int(10 * k), Color("#ff9a3c") if fl < -0.04 else Color("#7c878f"))
	c.draw_string(LR.font, Vector2(10 * k, 78 * k), "PLUGGED IN" if Battery.plugged and chg else "CHARGE", HORIZONTAL_ALIGNMENT_RIGHT, w - 20 * k, int(10 * k), Color("#3dff8a") if chg else Color("#7c878f"))

# ---------- power lever ----------
func notches() -> int:
	return 20 if theme_id == "steam" else (8 if theme_id == "diesel" else 4)

func _lever_y(t: float) -> float:
	var H := lever.size.y
	var pad := 24.0
	return H - (pad + t * (H - 2 * pad))

func _draw_lever() -> void:
	lever.draw_texture_rect(tex["lever_" + theme_id], Rect2(Vector2.ZERO, lever.size), false)
	if LR.game == null:
		return
	var L: Dictionary = lay[theme_id]
	var hw: float = L.handle[2]
	var hh: float = L.handle[3]
	var y := _lever_y(LR.game.thr)
	lever.draw_texture_rect(tex["handle_" + theme_id], Rect2((lever.size.x - hw) / 2, y - hh / 2, hw, hh), false)

## extra fingers (index > 0) arrive as touch events; the first finger arrives as emulated mouse events
func _touch_as_mouse(e: InputEvent) -> InputEvent:
	if e is InputEventScreenTouch and e.index > 0:
		var m := InputEventMouseButton.new()
		m.button_index = MOUSE_BUTTON_LEFT
		m.pressed = e.pressed
		m.position = e.position
		return m
	if e is InputEventScreenDrag and e.index > 0:
		var m := InputEventMouseMotion.new()
		m.position = e.position
		return m
	return e

func is_over_control(p: Vector2) -> bool:
	if pause_m.visible or fade_r.modulate.a > 0.05:
		return true
	var list: Array = cams + [dir_b, pause_b, mis_b, lever, brake_c, horn, uc_b, lamp_b, wipe_b, grip_c]
	if act_b.visible:
		list.append(act_b)
	for c in list:
		if c.visible and c.get_global_rect().grow(6).has_point(p):
			return true
	return false

func busy() -> bool:
	return lever_drag or horn_held or brake_on

func _lever_input(e: InputEvent) -> void:
	e = _touch_as_mouse(e)
	if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
		lever_drag = e.pressed
	if (e is InputEventMouseButton and e.pressed) or (e is InputEventMouseMotion and lever_drag):
		var H := lever.size.y
		set_lever((H - 24.0 - e.position.y) / (H - 48.0))

func set_lever(val: float) -> void:
	var g := LR.game
	if g == null:
		return
	if LR.is_cable():
		set_grip(val > 0.5)
		return
	var n := notches()
	var t = round(clampf(val, 0, 1) * n) / n
	if t != g.thr:
		LR.sfx.notch()
	g.thr = t
	lever.queue_redraw()

# ---------- the cable car's grip ----------
## one tap grips the cable and the car moves off at the cable's speed; the next lets go, and the brakes come on by
## themselves until the car is stopped and held (there is no brake handle to work)
func toggle_grip() -> void:
	if LR.game:
		set_grip(LR.game.thr <= 0)

func set_grip(on: bool) -> void:
	var g := LR.game
	if g == null:
		return
	var was: bool = g.thr > 0
	g.thr = 1.0 if on else 0.0
	g.brk_hold = not on
	if on != was:
		LR.sfx.grip(on)
	grip_c.queue_redraw()

## the grip lever seen from the side, the car heading right: let go it leans forward, gripping it is pulled back toward
## the gripman, its pawl in the toothed quadrant
func _draw_grip() -> void:
	var S := grip_c.size
	var bg := StyleBoxFlat.new()
	bg.bg_color = Color(0.09, 0.1, 0.12, 0.78)
	bg.set_corner_radius_all(18)
	grip_c.draw_style_box(bg, Rect2(Vector2.ZERO, S))
	var on: bool = LR.game != null and LR.game.thr > 0
	var piv := Vector2(S.x * 0.5, S.y * 0.86)
	var L := S.y * 0.66
	# the quadrant: a toothed arc on its plate, the slot in the floor
	grip_c.draw_rect(Rect2(S.x * 0.12, S.y * 0.86, S.x * 0.76, 8), Color("#4a3a2a"))
	grip_c.draw_rect(Rect2(S.x * 0.47, S.y * 0.86, S.x * 0.06, 8), Color("#0c0c0c"))
	var a0 := -PI / 2 - 0.55
	var a1 := -PI / 2 + 0.45
	grip_c.draw_arc(piv, L * 0.5, a0, a1, 24, Color("#2a2c2e"), 16)
	for k in 13:
		var a := lerpf(a0, a1, k / 12.0)
		var d := Vector2(cos(a), sin(a))
		grip_c.draw_line(piv + d * L * 0.43, piv + d * L * 0.5, Color("#8a8e90"), 2)
	# the lever: steel shaft, the latch rod beside it, a wooden handle
	var ang := lerpf(0.4, -0.5, grip_a)   # forward (right) when let go, back (left) when gripping
	var dir := Vector2(sin(ang), -cos(ang))
	var top := piv + dir * L
	grip_c.draw_line(piv, top, Color("#b9bec2"), 9)
	grip_c.draw_line(piv + dir * L * 0.1 + dir.orthogonal() * 7, top - dir * 20 + dir.orthogonal() * 7, Color("#6e7275"), 3)
	grip_c.draw_line(top - dir * 22, top + dir * 10, Color("#8a5a2c"), 16)
	grip_c.draw_circle(top + dir * 10, 8, Color("#8a5a2c"))
	grip_c.draw_circle(piv, 11, Color("#3a3c3e"))
	grip_c.draw_circle(piv, 5, Color("#8a8e90"))
	# the word for what it is doing
	var txt := "GRIP" if on else "RELEASED"
	var col := Color("#6dff9a") if on else Color("#ffd27a")
	var fs := 19
	var tw := LR.font.get_string_size(txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
	grip_c.draw_string(LR.font, Vector2((S.x - tw) / 2, 26), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, col)
	var hint := "tap to let go" if on else "tap to grip"
	var hs := 12
	var hw := LR.font.get_string_size(hint, HORIZONTAL_ALIGNMENT_LEFT, -1, hs).x
	grip_c.draw_string(LR.font, Vector2((S.x - hw) / 2, 44), hint, HORIZONTAL_ALIGNMENT_LEFT, -1, hs, Color(1, 1, 1, 0.6))

## a plain round speedometer for the cable car: brass rim, cream face, 0-20 km/h, the cable's speed marked in red
func _draw_cable_gauge() -> void:
	var S := gauge.size
	var c := S / 2
	var R := minf(S.x, S.y) / 2 - 2
	gauge.draw_circle(c, R, Color("#8a6a2a"))
	gauge.draw_circle(c, R - 5, Color("#c9a24a"))
	gauge.draw_circle(c, R - 9, Color("#f2ead2"))
	var mx := 20.0
	var at := func(v: float) -> float: return deg_to_rad(_ga(v, mx) - 90.0)
	gauge.draw_arc(c, R - 16, at.call(15.0), at.call(20.0), 12, Color("#c0392b"), 5)
	for k in 21:
		var a: float = at.call(float(k))
		var d := Vector2(cos(a), sin(a))
		var big := k % 5 == 0
		gauge.draw_line(c + d * (R - 12), c + d * (R - (24 if big else 18)), Color("#1c1c1c"), 2.5 if big else 1.5)
		if big:
			var s := str(k)
			var fs := 14
			var w := LR.font.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
			gauge.draw_string(LR.font, c + d * (R - 36) + Vector2(-w / 2, fs * 0.36), s, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color("#1c1c1c"))
	var u := "km/h"
	var uw := LR.font.get_string_size(u, HORIZONTAL_ALIGNMENT_LEFT, -1, 11).x
	gauge.draw_string(LR.font, c + Vector2(-uw / 2, R * 0.45), u, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color("#5a4a2a"))
	var kmh := absf(LR.game.v) * 3.6
	var na: float = at.call(minf(kmh, 20.6))
	var nd := Vector2(cos(na), sin(na))
	gauge.draw_line(c - nd * 10, c + nd * (R - 20), Color("#8a1a12"), 3.5)
	gauge.draw_circle(c, 7, Color("#2a2a2a"))

# ---------- brake ----------
func brake(on: bool) -> void:
	var g := LR.game
	if g == null or LR.is_cable():   # the cable car brakes by itself when the grip lets go
		return
	if on and not g.brk_hold:
		LR.sfx.brake_apply()
		if g.thr > 0:
			set_lever(0)
	if not on and g.brk_hold:
		LR.sfx.brake_release()
	g.brk_hold = on
	brake_on = on
	brake_c.queue_redraw()

# ---------- whistle / horn pull ----------
var horn_y0 := 0.0
var horn_held := false
var horn_finger := -1

func _draw_horn() -> void:
	var L: Dictionary = lay[theme_id]
	var W: Array = L.hornW
	var Hh: Array = L.hornH
	var ox := 10.0
	var hy: float = Hh[1] + horn_pull
	var cord: Texture2D = tex["cord_" + theme_id]
	horn.draw_texture_rect(cord, Rect2(ox, 0, W[2], hy + 4), false)
	horn.draw_texture_rect(tex["hornh_" + theme_id], Rect2(ox + Hh[0] - W[0], hy, Hh[2], Hh[3]), false)
	if LR.eng.get("cat", "") == "tram":   # a tram has a bell, not a horn: the same pull, relabelled
		var r := Rect2(ox + Hh[0] - W[0] + 3, hy + 3, Hh[2] - 6, Hh[3] - 6)
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color("#f0b429")
		sb.set_corner_radius_all(8)
		horn.draw_style_box(sb, r)
		var fs := 15
		var tw := LR.font.get_string_size("BELL", HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
		horn.draw_string(LR.font, Vector2(r.position.x + (r.size.x - tw) / 2, r.position.y + r.size.y / 2 + fs * 0.36), "BELL", HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color("#2a1e05"))

func _horn_input(e: InputEvent) -> void:
	var idx := 0
	if e is InputEventScreenTouch or e is InputEventScreenDrag:
		idx = e.index
		if idx == 0:
			return   # the first finger arrives as mouse events
	e = _touch_as_mouse(e)
	if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT and e.pressed and not horn_held:
		horn_held = true
		horn_finger = idx
		horn_y0 = e.position.y
		horn_pull = 26
		LR.sfx.horn_on()
		horn.queue_redraw()
	elif e is InputEventMouseMotion and horn_held:
		horn_pull = clampf(26 + e.position.y - horn_y0, 14, 44)
		horn.queue_redraw()

func release_horn() -> void:
	if horn_held:
		horn_held = false
		horn_finger = -1
		horn_pull = 0
		LR.sfx.horn_off()
		horn.queue_redraw()

## let go of the whistle whenever its finger lifts, wherever it is on the screen
func _input(e: InputEvent) -> void:
	if not horn_held:
		return
	if e is InputEventMouseButton and not e.pressed and e.button_index == MOUSE_BUTTON_LEFT and horn_finger == 0:
		release_horn()
	elif e is InputEventScreenTouch and not e.pressed and (e.index == horn_finger or (horn_finger == 0 and e.index == 0)):
		release_horn()

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT or what == NOTIFICATION_APPLICATION_PAUSED:
		release_horn()
		if brake_on:
			brake(false)

# ---------- cameras and direction ----------
func set_cam(m: int) -> void:
	if LR.game:
		LR.game.set_cam(m)
	for k in cams.size():
		cams[k].texture = tex["cam%d_%s" % [k, "on" if k == m else "off"]]

func toggle_dir() -> void:
	var g := LR.game
	if g == null:
		return
	if absf(g.v) > 0.4:
		toast("Stop the train first!")
		return
	g.gear *= -1
	LR.sfx.notch()
	toast("Going forwards" if g.gear > 0 else "Going backwards")
	update_hud(true)

# ---------- mission panel, toast, action, fade ----------
func show_mission(sec := 6.0) -> void:
	var tw := create_tween()
	tw.tween_property(mbox, "modulate:a", 1.0, 0.3)
	if mis_timer and mis_timer.timeout.is_connected(_hide_mission):
		mis_timer.timeout.disconnect(_hide_mission)
	mis_timer = get_tree().create_timer(sec)
	mis_timer.timeout.connect(_hide_mission)

func _hide_mission() -> void:
	create_tween().tween_property(mbox, "modulate:a", 0.0, 0.35)

func toast(t: String) -> void:
	toast_l.text = t
	var vs := get_viewport_rect().size
	var tw := LR.font.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x
	var fits := tw + 4 < vs.x * 0.42
	toast_l.autowrap_mode = TextServer.AUTOWRAP_OFF if fits else TextServer.AUTOWRAP_WORD_SMART
	toast_l.custom_minimum_size.x = 0.0 if fits else vs.x * 0.42
	toast_l.size = Vector2.ZERO
	toast_p.reset_size()
	toast_p.size = toast_p.get_combined_minimum_size()
	# just under the mission panel, out of the way of the view ahead
	var k := vs.y / REF.y
	toast_p.position = Vector2((vs.x - toast_p.size.x) / 2, 62.0 * k)
	if toast_tw:
		toast_tw.kill()
	toast_tw = create_tween()
	toast_tw.tween_property(toast_p, "modulate:a", 1.0, 0.2)
	toast_tw.tween_interval(2.6)
	toast_tw.tween_property(toast_p, "modulate:a", 0.0, 0.25)

func show_action(label: String) -> void:
	act_b.text = label
	act_b.visible = true
	act_b.pivot_offset = act_b.size / 2

func hide_action() -> void:
	act_b.visible = false

func fade(text: String, mid: Callable) -> void:
	fade_l.text = text
	fade_r.mouse_filter = Control.MOUSE_FILTER_STOP
	var tw := create_tween()
	tw.tween_property(fade_r, "modulate:a", 1.0, 0.8)
	tw.tween_interval(0.2)
	tw.tween_callback(mid)
	tw.tween_interval(0.4)
	tw.tween_property(fade_r, "modulate:a", 0.0, 0.8)
	tw.tween_callback(func(): fade_r.mouse_filter = Control.MOUSE_FILTER_IGNORE)

## the speed limit: a round sign, white with a red ring, with the most the train can take here (or, smaller
## underneath, how far ahead a lower limit starts). It flashes when the train is going faster.
func _draw_limit() -> void:
	if LR.derail == null or not Settings.derail:
		return
	var li: Array = LR.derail.limit_info()
	var kmh: int = li[0]
	var d: float = li[1]
	var over: bool = absf(LR.game.v) * 3.6 > kmh + 0.5
	var c := Vector2(lim_c.size.x / 2, 28)
	var r := 26.0
	var flash := over and int(Time.get_ticks_msec() / 250) % 2 == 0
	lim_c.draw_circle(c + Vector2(0, 2), r + 1, Color(0, 0, 0, 0.25))
	lim_c.draw_circle(c, r, Color("#ffd21a") if flash else Color.WHITE)
	lim_c.draw_arc(c, r - 3.5, 0, TAU, 40, Color("#d8261c"), 7.0, true)
	var t := str(kmh)
	var fs := 20 if kmh < 100 else 17
	var w := LR.font.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
	lim_c.draw_string(LR.font, c + Vector2(-w / 2, fs * 0.36), t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color("#111"))
	if d > 1.0:
		var dt := "in %d m" % int(round(d / 10.0) * 10.0)
		var dw := LR.font.get_string_size(dt, HORIZONTAL_ALIGNMENT_LEFT, -1, 11).x
		lim_c.draw_rect(Rect2(c.x - dw / 2 - 4, 55, dw + 8, 15), Color(0.11, 0.14, 0.2, 0.82))
		lim_c.draw_string(LR.font, Vector2(c.x - dw / 2, 66), dt, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color.WHITE)

func update_hud(force := false) -> void:
	lim_c.queue_redraw()
	gauge.queue_redraw()
	if bat_c.visible:
		bat_c.queue_redraw()
	lever.queue_redraw()
	if grip_c.visible and LR.game:
		var ga := move_toward(grip_a, 1.0 if LR.game.thr > 0 else 0.0, get_process_delta_time() * 5.0)
		if ga != grip_a:
			grip_a = ga
			grip_c.queue_redraw()
	if act_b.visible:
		act_b.scale = Vector2.ONE * (1.0 + 0.04 * sin(Time.get_ticks_msec() / 220.0))
	if LR.jobs and LR.job.get("kind", "") == "freight":
		var free: bool = LR.jobs.cut != null
		uc_b.visible = free or LR.jobs.can_uncouple()
		pts_b.visible = LR.jobs.points_near()
		if pts_b.visible:
			pts_b.text = LR.jobs.points_label()
			pts_icon.queue_redraw()
			var urge: bool = LR.jobs.points_urge()
			pts_b.scale = Vector2.ONE * ((1.0 + 0.05 * sin(Time.get_ticks_msec() / 200.0)) if urge else 1.0)
			pts_b.pivot_offset = pts_b.size / 2
		uc_b.disabled = free
		uc_b.text = "Uncoupled" if free else "Uncouple"
	else:
		uc_b.visible = false
		# the Melbourne trams' points for the Nicholson St branch
		pts_b.visible = LR.branch != null and LR.jobs != null and LR.jobs.points_near()
		if pts_b.visible:
			pts_b.text = LR.jobs.points_label()
			pts_icon.queue_redraw()
	# the switches follow the state (it can also change at the start of a run); steam engines have no wipers
	if lamp_b.button_pressed != Headlights.on:
		lamp_b.set_pressed_no_signal(Headlights.on)
		lamp_b.queue_redraw()
	if wipe_b.button_pressed != WiperRig.on:
		wipe_b.set_pressed_no_signal(WiperRig.on)
		wipe_b.queue_redraw()
	wipe_b.visible = not LR.open_cab()
	sig.visible = LR.jobs != null and LR.job.has("kind")
	var red: bool = LR.jobs != null and LR.jobs.signal_red()
	if red != sig_red:
		sig_red = red
		sig.queue_redraw()
		LR.sfx.play("click")
	hud_t -= 1
	if hud_t > 0 and not force:
		return
	hud_t = 6
	var g := LR.game
	var j := LR.jobs
	if g == null or j == null:
		return
	dir_b.texture = tex["dir_fwd" if g.gear > 0 else "dir_rev"]
	pax.text = ("Loads: %d" % j.count) if LR.job.kind == "freight" else ("%d aboard" % j.pax)
	m_title.text = LR.job.name
	var ht := j.hud_text()
	m_text.text = ht[0]
	m_dist.text = ht[1]
	m_dist.visible = ht[1] != ""
	mini.queue_redraw()

# ---------- track map ----------
func build_mini() -> void:
	var tr := LR.track
	var mn := Vector2(1e9, 1e9)
	var mx := Vector2(-1e9, -1e9)
	var all := tr.P.duplicate()
	if not tr.br.is_empty():
		all.append_array(tr.br.P)
	mini_s = preload("res://scripts/daycycle.gd").route_id in preload("res://scripts/daycycle.gd").SOUTHWARD
	mini_k = -1.0 if preload("res://scripts/daycycle.gd").route_id in preload("res://scripts/daycycle.gd").WEST else 1.0
	for q in all:
		var p: Vector3 = q * mini_k if not mini_s else Vector3(-q.z, q.y, q.x)
		mn = Vector2(minf(mn.x, p.x), minf(mn.y, p.z))
		mx = Vector2(maxf(mx.x, p.x), maxf(mx.y, p.z))
	mini_map = {"mn": mn, "sc": 196.0 / maxf(mx.x - mn.x, mx.y - mn.y), "off": Vector2((236 - (mx.x - mn.x) * 196.0 / maxf(mx.x - mn.x, mx.y - mn.y)) / 2, (236 - (mx.y - mn.y) * 196.0 / maxf(mx.x - mn.x, mx.y - mn.y)) / 2)}
	mini_pts = PackedVector2Array()
	var step := maxi(1, tr.N / 400)
	for k in range(0, tr.N, step):
		mini_pts.append(_mm(tr.P[k]))
	mini_pts.append(_mm(tr.P[tr.N - 1]))
	if tr.closed:
		mini_pts.append(mini_pts[0])
	mini_br = PackedVector2Array()
	if not tr.br.is_empty():
		var bp: PackedVector3Array = tr.br.P
		for k in range(0, bp.size(), 4):
			mini_br.append(_mm(bp[k]))
		mini_br.append(_mm(bp[bp.size() - 1]))
	mini.queue_redraw()

func _mm(p: Vector3) -> Vector2:
	var k: float = mini.size.x / 236.0
	return (mini_map.off + ((Vector2(-p.z, p.x) if mini_s else Vector2(p.x, p.z) * mini_k) - mini_map.mn) * mini_map.sc) * k

func _draw_mini() -> void:
	mini.draw_style_box(_panel(Color(1, 1, 1, 0.88), 16), Rect2(Vector2.ZERO, mini.size))
	if mini_pts.is_empty() or LR.game == null:
		return
	var k: float = mini.size.x / 236.0
	mini.draw_polyline(mini_pts, Color("#c9d3de"), 9 * k, true)
	mini.draw_polyline(mini_pts, Color("#5b6577"), 4 * k, true)
	if mini_br.size() > 1:   # a branch line (Melbourne's to the depot)
		mini.draw_polyline(mini_br, Color("#c9d3de"), 7 * k, true)
		mini.draw_polyline(mini_br, Color("#8a93a3"), 3 * k, true)
	var tr := LR.track
	var w := LR.world
	for zn in [["load", Color("#3cae4a")], ["unload", Color("#2f7fd8")]]:
		if w.sites.has(zn[0]):
			var z: Dictionary = w.sites[zn[0]]
			var pts := PackedVector2Array()
			var ss: float = z.c - z.half
			while ss <= z.c + z.half:
				pts.append(_mm(tr.at(ss)))
				ss += 6
			if pts.size() > 1:
				mini.draw_polyline(pts, zn[1], 9 * k)
	for t in w.turntables():
		mini.draw_circle(_mm(t.C), 7 * k, Color("#1c2433"))
	var j := LR.jobs
	var tg = w.stations[j.next] if LR.job.kind != "freight" and j.next >= 0 and j.next < w.stations.size() else null
	var r0 := 5.0 if w.stations.size() > 8 else 8.0
	for st in w.stations:
		var q := _mm(tr.at_r(st.ps + st.PL / 2, Track.BR) if st.get("br", false) else tr.at(st.ps + st.PL / 2))
		var on: bool = st == tg
		mini.draw_circle(q, (r0 + 4 + 2) * k if on else (r0 + 2) * k, Color.WHITE)
		mini.draw_circle(q, (r0 + 4) * k if on else r0 * k, Color("#ffc93c") if on else Color("#2f7fd8"))
	if LR.job.kind == "freight" and j.tgt != null:
		mini.draw_arc(_mm(tr.at(j.tgt)), 11 * k, 0, TAU, 24, Color("#ffc93c"), 4 * k)
	var g := LR.game
	if j.cut != null:   # the uncoupled wagons
		var cs: Vector2 = j._cut_span()
		var cq := _mm(tr.at((cs.x + cs.y) / 2))
		mini.draw_circle(cq, 9 * k, Color.WHITE)
		mini.draw_circle(cq, 7 * k, Color("#8a5a2b"))
	var q := _mm(tr.at_r(g.s - g.dir * g.train.length / 2, g.train.route))
	mini.draw_circle(q, 12 * k, Color.WHITE)
	mini.draw_circle(q, 10 * k, Color("#e5392b"))

func _process(dt: float) -> void:
	if fps_l and fps_l.visible:
		fps_t -= dt
		if fps_t <= 0:
			fps_t = 0.5
			fps_l.text = "%d fps · %s" % [Engine.get_frames_per_second(), Settings.NAMES[LR.quality]]

## the points button's track plan: grey roads, the selected one thick and green, a dot at the points
func _draw_pts() -> void:
	if LR.jobs == null:
		return
	var D: Dictionary = LR.jobs.points_diagram()
	var S := pts_icon.size
	var sel: int = D.sel
	for pass_k in 2:
		for k in D.roads.size():
			var on: bool = k == sel
			if (pass_k == 1) != on:
				continue
			var pts := PackedVector2Array()
			for p in D.roads[k]:
				pts.append(Vector2(p.x * S.x, p.y * S.y))
			pts_icon.draw_polyline(pts, Color("#5dff8a") if on else Color(1, 1, 1, 0.35), 5.0 if on else 2.5, true)
	pts_icon.draw_circle(Vector2(S.x * 0.75, S.y * D.roads[0][0].y), 3.0, Color.WHITE)
