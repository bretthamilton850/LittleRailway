class_name Menu
extends Control
## Pick a train, then its job (the electric train goes straight to Sydney).

signal start_job(id: String)

var step := 0
var eng_i := 0
var job_id := "logging"
var steps_box: HBoxContainer
var title: Label
var cards: HBoxContainer
var back_b: Button
var next_b: Button
var sum_l: Label
var tex := {}

const YEL := Color("#ffc93c")
const INK := Color("#1c2433")
const MUT := Color("#4a6a8a")

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var bg := TextureRect.new()
	var gt := GradientTexture2D.new()
	var gr := Gradient.new()
	gr.offsets = PackedFloat32Array([0, 0.5, 1])
	gr.colors = PackedColorArray([Color("#4f9fe6"), Color("#9fd0f5"), Color("#e6f5ff")])
	gt.gradient = gr
	gt.fill_from = Vector2(0, 0)
	gt.fill_to = Vector2(0, 1)
	bg.texture = gt
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	bg.stretch_mode = TextureRect.STRETCH_SCALE
	bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	add_child(bg)
	for e in LR.engines:
		tex[e.id] = LRData.ui_texture("thumb_" + e.id)
	for j in LR.job_list:
		tex[j.id] = LRData.ui_texture("job_" + j.id)
	var root := VBoxContainer.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.add_theme_constant_override("separation", 4)
	add_child(root)
	var head := HBoxContainer.new()
	var hm := MarginContainer.new()
	for m in ["margin_left", "margin_right"]:
		hm.add_theme_constant_override(m, 20)
	hm.add_theme_constant_override("margin_top", 8)
	hm.add_child(head)
	root.add_child(hm)
	var logo := Label.new()
	logo.text = "Little Railway"
	logo.add_theme_font_size_override("font_size", 38)
	logo.add_theme_color_override("font_color", Color.WHITE)
	logo.add_theme_color_override("font_shadow_color", Color(0.1, 0.25, 0.45, 0.5))
	logo.add_theme_constant_override("shadow_offset_y", 3)
	logo.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head.add_child(logo)
	steps_box = HBoxContainer.new()
	steps_box.add_theme_constant_override("separation", 8)
	head.add_child(steps_box)
	var bm := MarginContainer.new()
	for m in ["margin_left", "margin_right"]:
		bm.add_theme_constant_override(m, 18)
	bm.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root.add_child(bm)
	var body := VBoxContainer.new()
	bm.add_child(body)
	title = Label.new()
	title.add_theme_font_size_override("font_size", 24)
	title.add_theme_color_override("font_color", Color("#16324f"))
	body.add_child(title)
	var sc := ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	body.add_child(sc)
	cards = HBoxContainer.new()
	cards.add_theme_constant_override("separation", 14)
	cards.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sc.add_child(cards)
	var foot := PanelContainer.new()
	var fs := StyleBoxFlat.new()
	fs.bg_color = Color(1, 1, 1, 0.92)
	fs.content_margin_left = 18
	fs.content_margin_right = 18
	fs.content_margin_top = 8
	fs.content_margin_bottom = 8
	foot.add_theme_stylebox_override("panel", fs)
	root.add_child(foot)
	var fh := HBoxContainer.new()
	fh.add_theme_constant_override("separation", 14)
	foot.add_child(fh)
	back_b = _button("Back", Color("#ffffff"), INK)
	back_b.pressed.connect(func():
		if step > 0:
			step -= 1
			render())
	fh.add_child(back_b)
	sum_l = Label.new()
	sum_l.add_theme_font_size_override("font_size", 15)
	sum_l.add_theme_color_override("font_color", MUT)
	sum_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sum_l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	fh.add_child(sum_l)
	next_b = _button("Next", Color("#e5392b"), Color.WHITE)
	next_b.pressed.connect(_next)
	fh.add_child(next_b)
	render()

func _button(t: String, bg: Color, fg: Color) -> Button:
	var b := Button.new()
	b.text = t
	b.custom_minimum_size = Vector2(120, 48)
	b.add_theme_font_size_override("font_size", 20)
	for st in ["normal", "hover", "pressed", "focus", "disabled"]:
		var s := StyleBoxFlat.new()
		s.bg_color = bg.darkened(0.08) if st == "pressed" else bg
		s.set_corner_radius_all(16)
		s.shadow_color = Color(0, 0, 0, 0.18)
		s.shadow_offset = Vector2(0, 4)
		s.shadow_size = 1
		b.add_theme_stylebox_override(st, s)
	for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		b.add_theme_color_override(c, fg)
	return b

func jobs_for(e: Dictionary) -> Array:
	return LR.job_list.filter(func(j): return j.eng == e.id)

func _next() -> void:
	var one := jobs_for(LR.engines[eng_i]).size() == 1
	if step == 0 and not one:
		step = 1
		render()
	else:
		start_job.emit(job_id)

func _card(sel: bool, pic: Texture2D, tag: String, name: String, blurb: String, stats: Array, cb: Callable) -> Control:
	var p := PanelContainer.new()
	var s := StyleBoxFlat.new()
	s.bg_color = Color.WHITE
	s.set_corner_radius_all(20)
	s.set_border_width_all(4)
	s.border_color = YEL if sel else Color(1, 1, 1, 0)
	s.content_margin_left = 9
	s.content_margin_right = 9
	s.content_margin_top = 9
	s.content_margin_bottom = 9
	s.shadow_color = Color(0.1, 0.24, 0.42, 0.16)
	s.shadow_size = 8
	s.shadow_offset = Vector2(0, 5)
	p.add_theme_stylebox_override("panel", s)
	p.custom_minimum_size = Vector2(270, 0)
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 2)
	vb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_child(vb)
	var tr := TextureRect.new()
	tr.texture = pic
	tr.custom_minimum_size = Vector2(252, 157)
	tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
	vb.add_child(tr)
	if tag != "":
		var tl := Label.new()
		tl.text = tag
		tl.add_theme_font_size_override("font_size", 13)
		tl.add_theme_color_override("font_color", Color("#2a6aa8"))
		vb.add_child(tl)
	var h := Label.new()
	h.text = name
	h.add_theme_font_size_override("font_size", 20)
	h.add_theme_color_override("font_color", INK)
	vb.add_child(h)
	var bl := Label.new()
	bl.text = blurb
	bl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	bl.custom_minimum_size = Vector2(252, 0)
	bl.add_theme_font_size_override("font_size", 14)
	bl.add_theme_color_override("font_color", MUT)
	vb.add_child(bl)
	for st in stats:
		var row := HBoxContainer.new()
		var l := Label.new()
		l.text = st[0]
		l.custom_minimum_size = Vector2(50, 0)
		l.add_theme_font_size_override("font_size", 13)
		l.add_theme_color_override("font_color", MUT)
		row.add_child(l)
		var bar := ProgressBar.new()
		bar.show_percentage = false
		bar.value = st[1]
		bar.custom_minimum_size = Vector2(0, 9)
		bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		bar.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		var bgs := StyleBoxFlat.new()
		bgs.bg_color = Color("#e8edf3")
		bgs.set_corner_radius_all(5)
		var fgs := StyleBoxFlat.new()
		fgs.bg_color = Color("#2c9c4a")
		fgs.set_corner_radius_all(5)
		bar.add_theme_stylebox_override("background", bgs)
		bar.add_theme_stylebox_override("fill", fgs)
		row.add_child(bar)
		row.mouse_filter = Control.MOUSE_FILTER_IGNORE
		vb.add_child(row)
	p.gui_input.connect(func(e):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			cb.call())
	return p

func render() -> void:
	var E: Dictionary = LR.engines[eng_i]
	var js := jobs_for(E)
	if not js.any(func(j): return j.id == job_id):
		job_id = js[0].id
	var one := js.size() == 1
	for c in steps_box.get_children():
		c.queue_free()
	for i in 2:
		var b := _button("%d. %s" % [i + 1, ["Train", "Job"][i]], Color.WHITE if i == step else Color(1, 1, 1, 0.45), INK)
		b.custom_minimum_size = Vector2(90, 34)
		b.add_theme_font_size_override("font_size", 15)
		b.disabled = i == 1 and one
		b.pressed.connect(func():
			step = i
			render())
		steps_box.add_child(b)
	for c in cards.get_children():
		c.queue_free()
	if step == 0:
		title.text = "Pick your train"
		for i in LR.engines.size():
			var e: Dictionary = LR.engines[i]
			cards.add_child(_card(i == eng_i, tex[e.id], e.type, e.name, e.blurb, [["Speed", e.sp], ["Power", e.pw]], func():
				eng_i = i
				job_id = jobs_for(LR.engines[i])[0].id
				render()))
	else:
		title.text = "What job shall %s do today?" % E.name
		for j in js:
			cards.add_child(_card(j.id == job_id, tex[j.id], "", j.name, j.blurb, [], func():
				job_id = j.id
				render()))
	back_b.modulate.a = 1.0 if step > 0 else 0.0
	back_b.disabled = step == 0
	next_b.text = "Next" if step == 0 and not one else "All aboard!"
	var J0: Dictionary = LR.job_list.filter(func(j): return j.id == job_id)[0]
	sum_l.text = "%s the %s · %s" % [E.name, String(E.type).to_lower(), J0.name]
