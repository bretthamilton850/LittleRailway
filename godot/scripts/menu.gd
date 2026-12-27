class_name Menu
extends Control
## Choose a job, then the engine for it. A full-screen render of the selection sits behind a dark list panel.

signal start_job(id: String, eng: String)

const BG := Color("#0d1117")
const TXT := Color("#f3f5f8")
const MUT := Color("#9aa5b4")
const ACC := Color("#f0b429")
const LINE := Color(1, 1, 1, 0.09)

## the order jobs are listed in (any job not named here goes on the end)
const CATS := {"passenger": "Passenger", "freight": "Freight", "commuter": "Commuter", "highspeed": "High-Speed", "tram": "Tram"}
## the first menu: the kinds of job, in this order, each shown by the picture of one of its engines
const CAT_ORDER := ["freight", "passenger", "commuter", "highspeed", "tram"]
const CAT_PIC := {"freight": "bigboy", "passenger": "steam", "commuter": "re460", "highspeed": "shinkansen", "tram": "wclass"}
const CAT_BLURB := {"freight": "Haul logs, iron ore, coal and containers. Load up, turn the engine on the turntable, run round the wagons and bring the load home.",
	"passenger": "Express trains through the countryside and over the mountains. Stop at each platform, let the passengers on and keep to time.",
	"commuter": "Electric commuter and InterCity trains under the wires: city stations, tunnels and the Harbour Bridge.",
	"highspeed": "Japan's Shinkansen at up to 300 km/h, stopping at the big city stations.",
	"tram": "Melbourne's trams and San Francisco's cable cars in the street with the traffic: ring the bell, stop at the red lights and pick up passengers round the city."}
const ORDER := ["logging", "mining", "coal", "container", "scotsman", "mountain", "highlands", "limiteds", "indianpacific", "sydney", "london", "shinkansen", "tgvalpes", "melbourne", "sanfrancisco"]
const SHORT := {"logging": "Pacific Northwest Logging", "mining": "Pilbara Iron Ore", "coal": "Hunter Valley Coal", "container": "LA Container Run", "scotsman": "The Flying Scotsman", "mountain": "Rocky Mountaineer", "highlands": "The Jacobite", "limiteds": "The Chicago Limiteds", "indianpacific": "Indian Pacific", "sydney": "T1 North Shore Line", "london": "London Commuter Line", "shinkansen": "Tōkaidō Shinkansen", "tgvalpes": "TGV Paris to the Alps", "melbourne": "Melbourne City Circle", "sanfrancisco": "Powell-Hyde Cable Car"}
const WHERE := {"logging": "Cascade foothills → Puget Sound dock", "mining": "Pilbara mine → Port Hedland", "coal": "Newcastle yard → Hunter Valley colliery", "container": "Hobart Yard → Port of Long Beach · dawn or dusk", "scotsman": "London King's Cross → York → Edinburgh",
	"mountain": "Vancouver → Kamloops → Banff · two days", "highlands": "Fort William → Mallaig · steam by day, or the sleeper", "limiteds": "Chicago → Washington, or New York · 1938", "indianpacific": "Perth → Nullarbor → Sydney · two nights", "london": "Liverpool Street → Chingford · day or night", "sydney": "Town Hall → Hornsby · 11 stations", "tgvalpes": "Paris → the snowy Alps, or Lyon", "shinkansen": "Tokyo → Kyoto → Shin-Osaka", "melbourne": "Flinders St → Docklands → La Trobe St → Parliament", "sanfrancisco": "Union Square → Nob Hill → Fisherman's Wharf"}

var step := 0
var cat_id := "freight"
var job_id := "logging"
var eng_id := "steam"
var tex := {}
var icons := {}
var hero: TextureRect
var hero_prev: TextureRect
var crumbs: HBoxContainer
var title: Label
var sub: Label
var list: GridContainer
var d_name: Label
var d_meta: Label
var d_blurb: Label
var d_stats: VBoxContainer
var back_b: Button
var go_b: Button
var root: MarginContainer
var cols: HBoxContainer
var f_bold: FontVariation
var f_semi: FontVariation
var f_reg: FontVariation
var f_caps: FontVariation

func _font(w: int, spacing := 0) -> FontVariation:
	var f := FontVariation.new()
	f.base_font = LR.ui_font_base
	f.variation_opentype = {TextServerManager.get_primary_interface().name_to_tag("wght"): w}
	f.spacing_glyph = spacing
	return f

func _label(t: String, f: Font, size: int, col: Color) -> Label:
	var l := Label.new()
	l.text = t
	l.add_theme_font_override("font", f)
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _box(bg: Color, r := 10, border := Color(0, 0, 0, 0), pad := 0) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.set_corner_radius_all(r)
	if border.a > 0:
		s.set_border_width_all(1)
		s.border_color = border
	s.content_margin_left = pad
	s.content_margin_right = pad
	s.content_margin_top = pad * 0.6
	s.content_margin_bottom = pad * 0.6
	return s

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	f_bold = _font(720)
	f_semi = _font(580)
	f_reg = _font(420)
	f_caps = _font(700, 2)
	for k in _order() + LR.engines.map(func(e): return e.id):
		icons[k] = LRData.ui_texture("icon_" + k)
	for e in LR.engines:
		tex[e.id] = LRData.ui_texture("hero_" + e.id)
		if tex[e.id] == null:
			tex[e.id] = LRData.ui_texture("thumb_" + e.id)
	for j in LR.job_list:
		tex[j.id] = LRData.ui_texture("hero_" + j.id)
		if tex[j.id] == null:
			tex[j.id] = LRData.ui_texture("job_" + j.id)
	var bg := ColorRect.new()
	bg.color = BG
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	hero_prev = _hero_rect()
	hero = _hero_rect()
	# shade: dark on the left behind the list, a soft fade at the bottom behind the details
	add_child(_grad(Vector2(0, 0), Vector2(1, 0), [0.0, 0.34, 0.62, 1.0], [Color(BG, 0.97), Color(BG, 0.9), Color(BG, 0.25), Color(BG, 0.05)]))
	add_child(_grad(Vector2(0, 0), Vector2(0, 1), [0.0, 0.6, 1.0], [Color(BG, 0.35), Color(BG, 0.0), Color(BG, 0.75)]))

	root = MarginContainer.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for m in ["margin_left", "margin_right"]:
		root.add_theme_constant_override(m, 26)
	root.add_theme_constant_override("margin_top", 16)
	root.add_theme_constant_override("margin_bottom", 16)
	add_child(root)
	cols = HBoxContainer.new()
	cols.add_theme_constant_override("separation", 24)
	root.add_child(cols)

	# left: brand, steps, title, the list
	var left := VBoxContainer.new()
	left.custom_minimum_size = Vector2(330, 0)
	left.add_theme_constant_override("separation", 0)
	cols.add_child(left)
	var brand := HBoxContainer.new()
	brand.add_theme_constant_override("separation", 10)
	left.add_child(brand)
	var mark := Panel.new()
	mark.custom_minimum_size = Vector2(16, 16)
	mark.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	mark.add_theme_stylebox_override("panel", _box(ACC, 4))
	brand.add_child(mark)
	brand.add_child(_label("TRAINS", f_caps, 13, TXT))
	var sp1 := Control.new()
	sp1.custom_minimum_size = Vector2(0, 14)
	left.add_child(sp1)
	crumbs = HBoxContainer.new()
	crumbs.add_theme_constant_override("separation", 8)
	left.add_child(crumbs)
	var sp2 := Control.new()
	sp2.custom_minimum_size = Vector2(0, 6)
	left.add_child(sp2)
	title = _label("", f_bold, 26, TXT)
	left.add_child(title)
	sub = _label("", f_reg, 13, MUT)
	left.add_child(sub)
	var sp3 := Control.new()
	sp3.custom_minimum_size = Vector2(0, 10)
	left.add_child(sp3)
	list = GridContainer.new()
	list.columns = 3
	list.add_theme_constant_override("h_separation", 8)
	list.add_theme_constant_override("v_separation", 8)
	left.add_child(list)

	# right: details card pinned to the bottom
	var right := VBoxContainer.new()
	right.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	cols.add_child(right)
	var push := Control.new()
	push.size_flags_vertical = Control.SIZE_EXPAND_FILL
	right.add_child(push)
	var card := PanelContainer.new()
	card.size_flags_horizontal = Control.SIZE_SHRINK_END
	card.custom_minimum_size = Vector2(350, 0)
	var cs := _box(Color(0.06, 0.08, 0.11, 0.82), 14, Color(1, 1, 1, 0.1), 18)
	card.add_theme_stylebox_override("panel", cs)
	right.add_child(card)
	var cv := VBoxContainer.new()
	cv.add_theme_constant_override("separation", 4)
	card.add_child(cv)
	d_meta = _label("", f_caps, 11, ACC)
	cv.add_child(d_meta)
	d_name = _label("", f_bold, 20, TXT)
	cv.add_child(d_name)
	d_blurb = _label("", f_reg, 13, MUT)
	d_blurb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	d_blurb.custom_minimum_size = Vector2(314, 0)
	cv.add_child(d_blurb)
	d_stats = VBoxContainer.new()
	d_stats.add_theme_constant_override("separation", 4)
	cv.add_child(d_stats)
	var sp4 := Control.new()
	sp4.custom_minimum_size = Vector2(0, 8)
	cv.add_child(sp4)
	var btns := HBoxContainer.new()
	btns.add_theme_constant_override("separation", 10)
	btns.alignment = BoxContainer.ALIGNMENT_END
	cv.add_child(btns)
	back_b = _button("Back", false)
	back_b.pressed.connect(func():
		step = maxi(step - 1, 0)
		render())
	btns.add_child(back_b)
	go_b = _button("", true)
	go_b.pressed.connect(_next)
	btns.add_child(go_b)
	d_blurb.max_lines_visible = 4
	get_viewport().size_changed.connect(_fit)
	render()

## fit the whole menu on the screen: keep clear of the phone's rounded corners, cut-out and gesture bar (the safe
## area), and scale it all down when the screen is too short for it
func _fit() -> void:
	var vp := get_viewport_rect().size
	var win := Vector2(DisplayServer.window_get_size())
	var sa := DisplayServer.get_display_safe_area()
	var k := vp.x / maxf(win.x, 1.0)
	var ml := 26.0
	var mr := 26.0
	var mt := 16.0
	var mb := 22.0
	if sa.size.x > 0 and win.x > 0:
		ml = maxf(ml, sa.position.x * k + 8)
		mr = maxf(mr, (win.x - sa.end.x) * k + 8)
		mt = maxf(mt, sa.position.y * k + 6)
		mb = maxf(mb, (win.y - sa.end.y) * k + 8)
	var need := cols.get_combined_minimum_size()
	var sc := minf(1.0, minf((vp.y - mt - mb) / maxf(need.y, 1.0), (vp.x - ml - mr) / maxf(need.x, 1.0)))
	root.scale = Vector2(sc, sc)
	root.position = Vector2.ZERO
	root.size = vp / sc
	root.add_theme_constant_override("margin_left", int(ml / sc))
	root.add_theme_constant_override("margin_right", int(mr / sc))
	root.add_theme_constant_override("margin_top", int(mt / sc))
	root.add_theme_constant_override("margin_bottom", int(mb / sc))

func _hero_rect() -> TextureRect:
	var t := TextureRect.new()
	t.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(t)
	return t

func _grad(from: Vector2, to: Vector2, offs: Array, cols: Array) -> TextureRect:
	var t := TextureRect.new()
	var gt := GradientTexture2D.new()
	var gr := Gradient.new()
	gr.offsets = PackedFloat32Array(offs)
	gr.colors = PackedColorArray(cols)
	gt.gradient = gr
	gt.fill_from = from
	gt.fill_to = to
	gt.width = 256
	gt.height = 256
	t.texture = gt
	t.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode = TextureRect.STRETCH_SCALE
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return t

func _button(t: String, primary: bool) -> Button:
	var b := Button.new()
	b.text = t
	b.custom_minimum_size = Vector2(96 if not primary else 150, 40)
	b.focus_mode = Control.FOCUS_NONE
	b.add_theme_font_override("font", f_semi)
	b.add_theme_font_size_override("font_size", 15)
	var bg := ACC if primary else Color(1, 1, 1, 0.06)
	var bd := Color(0, 0, 0, 0) if primary else Color(1, 1, 1, 0.16)
	for st in ["normal", "hover", "pressed", "focus", "disabled"]:
		var c := bg
		if st == "hover":
			c = bg.lightened(0.08) if primary else Color(1, 1, 1, 0.1)
		elif st == "pressed":
			c = bg.darkened(0.12) if primary else Color(1, 1, 1, 0.14)
		var s := _box(c, 10, bd, 16)
		b.add_theme_stylebox_override(st, s)
	var fg := Color("#16130a") if primary else TXT
	for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		b.add_theme_color_override(c, fg)
	return b

## the engines that work a job: every engine of the job's category (passenger, freight, commuter, high-speed, tram)
func engines_for(id: String) -> Array:
	var J := _job(id)
	var cat: String = J.cat
	var only: Array = J.get("engs", [])   # a line with its own list of engines (the cable cars) takes only those
	if J.has("engs"):
		return LR.engines.filter(func(e): return e.cat == cat and only.has(e.id)).map(func(e): return e.id)
	return LR.engines.filter(func(e): return e.cat == cat).map(func(e): return e.id)

func _order() -> Array:
	var o: Array = ORDER.filter(func(id): return LR.job_list.any(func(j): return j.id == id))
	for j in LR.job_list:
		if not o.has(j.id):
			o.append(j.id)
	return o

func _job(id: String) -> Dictionary:
	return LR.job_list.filter(func(j): return j.id == id)[0]

func _eng(id: String) -> Dictionary:
	return LR.engines.filter(func(e): return e.id == id)[0]

func jobs_in(cat: String) -> Array:
	# a line whose own engines aren't built yet (an empty `engs`) isn't offered
	return _order().filter(func(id): return _job(id).cat == cat and not engines_for(id).is_empty())

func _next() -> void:
	if step == 0:
		if _job(job_id).cat != cat_id:
			job_id = jobs_in(cat_id)[0]
		step = 1
		render()
	elif step == 1:
		var ok: Array = engines_for(job_id)
		if ok.is_empty():
			return
		if not ok.has(eng_id):
			eng_id = ok[0]
		step = 2
		render()
	else:
		if not engines_for(job_id).has(eng_id):   # never start a job with an engine that doesn't work it
			eng_id = engines_for(job_id)[0]
		start_job.emit(job_id, eng_id)

## one row of the list: a flat button with a name, a quiet detail on the right, an accent bar when selected
func _icon(name: String, sz: float, alpha := 1.0) -> TextureRect:
	var t := TextureRect.new()
	t.texture = icons.get(name)
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	t.custom_minimum_size = Vector2(sz, sz)
	t.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	t.modulate.a = alpha
	return t

## a tile with a big picture of the job or engine and, for jobs, little pictures of the engines that can work it
func _row(id: String, name: String, small: Array, cb: Callable, pic := "", cap := "") -> Control:
	var b := Button.new()
	b.custom_minimum_size = Vector2(104, 96)
	b.focus_mode = Control.FOCUS_NONE
	b.tooltip_text = name
	b.set_meta("id", id)
	var v := VBoxContainer.new()
	v.name = "V"
	v.add_theme_constant_override("separation", 2)
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	b.add_child(v)
	var big := _icon(pic if pic != "" else id, 62)
	big.name = "Big"
	big.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	v.add_child(big)
	var h := HBoxContainer.new()
	h.alignment = BoxContainer.ALIGNMENT_CENTER
	h.add_theme_constant_override("separation", 4)
	h.mouse_filter = Control.MOUSE_FILTER_IGNORE
	h.custom_minimum_size = Vector2(0, 20)
	for e in small:
		h.add_child(_icon(e, 20, 0.7))
	if cap != "":
		var l := _label(cap, f_semi, 11, TXT)
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		h.add_child(l)
	if small.size() > 0 or cap != "":
		v.add_child(h)
	b.pressed.connect(cb)
	return b

func _style_rows(sel_id: String) -> void:
	for b in list.get_children():
		var sel: bool = b.get_meta("id") == sel_id
		for st in ["normal", "hover", "pressed", "focus"]:
			var c := Color(1, 1, 1, 0.1) if sel else Color(1, 1, 1, 0.035)
			if st == "pressed":
				c = Color(1, 1, 1, 0.16)
			elif st == "hover" and not sel:
				c = Color(1, 1, 1, 0.06)
			var sb := _box(c, 12, Color(ACC, 0.95) if sel else LINE, 6)
			if sel:
				sb.set_border_width_all(2)
			b.add_theme_stylebox_override(st, sb)
		b.get_node("V/Big").modulate = Color(1, 1, 1, 1.0 if sel else 0.8)

func _crumb(n: int, t: String, on: bool, done: bool) -> Control:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 6)
	var c := PanelContainer.new()
	var s := _box(ACC if on else (Color(ACC, 0.25) if done else Color(1, 1, 1, 0.08)), 9)
	c.add_theme_stylebox_override("panel", s)
	c.custom_minimum_size = Vector2(18, 18)
	var l := _label(str(n), f_bold, 11, Color("#16130a") if on else TXT)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	c.add_child(l)
	h.add_child(c)
	h.add_child(_label(t, f_semi, 12, TXT if on else MUT))
	return h

func _stat(name: String, v: float) -> Control:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	var l := _label(name, f_reg, 12, MUT)
	l.custom_minimum_size = Vector2(52, 0)
	row.add_child(l)
	var bar := ProgressBar.new()
	bar.show_percentage = false
	bar.value = v
	bar.custom_minimum_size = Vector2(0, 4)
	bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bar.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	bar.add_theme_stylebox_override("background", _box(Color(1, 1, 1, 0.1), 2))
	bar.add_theme_stylebox_override("fill", _box(ACC, 2))
	row.add_child(bar)
	return row

func _set_hero(t: Texture2D) -> void:
	if hero.texture == t:
		return
	hero_prev.texture = hero.texture
	hero_prev.modulate.a = 1.0
	hero.texture = t
	hero.modulate.a = 0.0
	var tw := create_tween()
	tw.tween_property(hero, "modulate:a", 1.0, 0.35)


func _select_cat(id: String) -> void:
	cat_id = id
	_details()

func _select_job(id: String) -> void:
	job_id = id
	_details()

func _select_eng(id: String) -> void:
	eng_id = id
	_details()

func render() -> void:
	for c in crumbs.get_children():
		c.queue_free()
	crumbs.add_child(_crumb(1, "Type", step == 0, step > 0))
	crumbs.add_child(_label("—", f_reg, 12, Color(MUT, 0.5)))
	crumbs.add_child(_crumb(2, "Track", step == 1, step > 1))
	crumbs.add_child(_label("—", f_reg, 12, Color(MUT, 0.5)))
	crumbs.add_child(_crumb(3, "Engine", step == 2, false))
	for c in list.get_children():
		list.remove_child(c)
		c.queue_free()
	if step == 0:
		title.text = "Choose a job"
		sub.text = "What kind of train today?"
		for id in CAT_ORDER:
			if jobs_in(id).size() > 0:
				list.add_child(_row(id, CATS[id], [], _select_cat.bind(id), CAT_PIC[id], CATS[id]))
	elif step == 1:
		title.text = "Choose a track"
		sub.text = "%s lines" % String(CATS.get(cat_id, ""))
		if _job(job_id).cat != cat_id:
			job_id = jobs_in(cat_id)[0]
		for id in jobs_in(cat_id):
			list.add_child(_row(id, SHORT.get(id, _job(id).name), [], _select_job.bind(id)))
	else:
		title.text = "Choose an engine"
		var ok: Array = engines_for(job_id)
		var short: String = SHORT.get(job_id, _job(job_id).name)
		sub.text = ("Only the %s runs %s" % [_eng(ok[0]).name, short if short.begins_with("The ") else "the " + short]) if ok.size() == 1 else "%s engines for %s" % [String(CATS.get(_job(job_id).cat, "")), short if short.begins_with("The ") else "the " + short]
		if not ok.has(eng_id):
			eng_id = ok[0]
		for id in ok:
			var E := _eng(id)
			list.add_child(_row(id, E.name, [], _select_eng.bind(id)))
	_details()

## everything that changes when the selection changes (the list itself stays put)
func _details() -> void:
	call_deferred("_fit")
	for c in d_stats.get_children():
		c.queue_free()
	var J := _job(job_id)
	if step == 0:
		_style_rows(cat_id)
		_set_hero(tex[CAT_PIC[cat_id]])
		var n: int = jobs_in(cat_id).size()
		d_meta.text = ("%d %s  ·  %d %s" % [n, "track" if n == 1 else "tracks", LR.engines.filter(func(e): return e.cat == cat_id).size(), "engines"]).to_upper()
		d_name.text = String(CATS[cat_id])
		d_blurb.text = String(CAT_BLURB.get(cat_id, ""))
		back_b.visible = false
		go_b.text = "Choose track  →"
	elif step == 1:
		_style_rows(job_id)
		_set_hero(tex[job_id])
		d_meta.text = ("%s  ·  %s" % [CATS.get(J.cat, ""), WHERE.get(job_id, "")]).to_upper()
		d_name.text = J.name
		d_blurb.text = J.blurb
		back_b.visible = true
		go_b.text = "Choose engine  →"
	else:
		_style_rows(eng_id)
		var E := _eng(eng_id)
		_set_hero(tex[eng_id])
		d_meta.text = ("%s  ·  %d %s  ·  %s" % [E.type, E.wagons, "coaches" if J.car == "coach" else "wagons", SHORT.get(job_id, J.name)]).to_upper()
		d_name.text = E.name
		d_blurb.text = E.blurb
		d_stats.add_child(_stat("Speed", E.sp))
		d_stats.add_child(_stat("Power", E.pw))
		back_b.visible = true
		go_b.text = "Start  →"
