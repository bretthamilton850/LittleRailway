class_name Menu
extends Control
## Two screens: the kind of train (steam, long distance, high speed, commuter, freight, trams), then its engines, one full-screen picture at a time. An
## engine with more than one line (the freight engines) has them as little pictures over the Start button.

signal start_job(id: String, eng: String)

const BG := Color("#0d1117")
const TXT := Color("#f3f5f8")
const MUT := Color("#9aa5b4")
const ACC := Color("#f0b429")
const LINE := Color(1, 1, 1, 0.09)

## the first screen: the menu's groups in this order, each with an icon and the picture behind it. Freight and trams are
## categories of their own (`cat`); the passenger trains are divided further (group_of)
const CATS := {"steam": "Steam", "long": "Long distance", "highspeed": "High speed", "commuter": "Commuter", "freight": "Freight", "tram": "Trams"}
const CAT_ORDER := ["steam", "long", "highspeed", "commuter", "freight", "tram"]
const CAT_ICON := {"steam": "steam", "long": "gp40", "highspeed": "shinkansen", "commuter": "electric", "freight": "logging", "tram": "wclass"}
const CAT_PIC := {"steam": "steam", "long": "gp40", "highspeed": "shinkansen", "commuter": "electric", "freight": "bigboy", "tram": "wclass"}
const GROUP := {"re460": "long"}   # an engine that belongs elsewhere than its `fit` says (it only shares the commuter lines' platforms)
## the order the lines are listed in (any not named here goes on the end); the engines come in the order of their lines
const ORDER := ["logging", "mining", "coal", "rathole", "overland", "scotsman", "mountain", "highlands", "limiteds", "superchief", "pacific", "indianpacific", "sydney", "london", "chicago", "gotthard", "shinkansen", "tohoku", "tgvalpes", "cologne", "melbourne", "sanfrancisco", "lisboa"]
const SHORT := {"tohoku": "Hayabusa: Tokyo to Hokkaido", "cologne": "ICE Cologne to Frankfurt", "chicago": "Chicago L", "gotthard": "The Gotthard Line", "logging": "Vancouver Island Log Run", "mining": "Pilbara Iron Ore", "coal": "Jingpeng Pass", "rathole": "The Rathole", "overland": "The Overland Route", "scotsman": "The Flying Scotsman", "mountain": "Rocky Mountaineer", "highlands": "The Jacobite", "limiteds": "The Chicago Limiteds", "superchief": "Super Chief", "pacific": "The Pacific Railroad", "indianpacific": "Indian Pacific", "sydney": "T1 North Shore Line", "london": "London Commuter Line", "shinkansen": "Tōkaidō Shinkansen", "tgvalpes": "TGV Paris to the Alps", "melbourne": "Melbourne City Circle", "sanfrancisco": "Powell-Hyde Cable Car", "lisboa": "Lisbon Tram 28"}
const WHERE := {"tohoku": "Tokyo → Morioka → under the sea → Hokkaido", "cologne": "Köln → the Rhine → Frankfurt", "chicago": "Kimball → round the Loop → Kimball · day or night", "gotthard": "Zürich → Wassen → Lugano", "logging": "Forest yard → Nanaimo dock", "mining": "Pilbara mine → Port Hedland", "coal": "Daban → Simingyi → Jingpeng", "rathole": "Cincinnati → Chattanooga", "overland": "Cheyenne → Sherman Hill → Ogden", "scotsman": "London King's Cross → York → Edinburgh",
	"mountain": "Vancouver → Kamloops → Banff · two days", "highlands": "Fort William → Mallaig · steam by day, or the sleeper", "limiteds": "Chicago → Washington, or New York · 1938", "superchief": "Chicago → Albuquerque → Los Angeles · 1950, two nights", "pacific": "Sacramento → the Sierra Nevada → Promontory · 1870s", "indianpacific": "Perth → Nullarbor → Sydney · two nights", "london": "Liverpool Street → Chingford · day or night", "sydney": "Town Hall → Hornsby · 11 stations", "tgvalpes": "Paris → the snowy Alps, or Lyon", "shinkansen": "Tokyo → Kyoto → Shin-Osaka", "melbourne": "Flinders St → Docklands → La Trobe St → Parliament", "sanfrancisco": "Union Square → Nob Hill → Fisherman's Wharf", "lisboa": "Martim Moniz → Alfama → Chiado → Prazeres · day or night"}

## where a train goes when its engine has a road of its own on the line
const WHERE_ENG := {"ea": "Chicago → Pittsburgh → Washington · 1938", "hudson": "Chicago → Albany → New York · 1938"}

var step := 0              # 0: the kind of line, 1: the engines
var cat_id := "steam"
var job_id := "scotsman"
var eng_id := "steam"
var seen := {}             # the engine last looked at in each category
var hero_id := ""   # whose picture fills the screen (only that one is kept: all of them together take 140 MB)
var icons := {}
var hero: TextureRect
var hero_prev: TextureRect
var shade0: Control
var shade1: Control
var root: MarginContainer
var page0: VBoxContainer
var page1: VBoxContainer
var list: GridContainer    # the category tiles
var count: Label
var dots: HBoxContainer
var d_name: Label
var d_meta: Label
var d_blurb: Label
var d_stats: VBoxContainer
var lines: HBoxContainer   # the lines to choose from
var line_l: Label
var back_b: Button
var go_b: Button
var press_x := INF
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
	var bg := ColorRect.new()
	bg.color = BG
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	hero_prev = _hero_rect()
	hero = _hero_rect()
	# shade: dark all over behind the tiles; only the top and the bottom behind an engine's picture
	shade0 = _grad(Vector2(0, 0), Vector2(0, 1), [0.0, 0.5, 1.0], [Color(BG, 0.78), Color(BG, 0.6), Color(BG, 0.85)])
	add_child(shade0)
	shade1 = _grad(Vector2(0, 0), Vector2(0, 1), [0.0, 0.2, 0.55, 0.8, 1.0], [Color(BG, 0.6), Color(BG, 0.0), Color(BG, 0.0), Color(BG, 0.8), Color(BG, 0.95)])
	add_child(shade1)
	root = MarginContainer.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(root)
	_build_page0()
	_build_page1()
	get_viewport().size_changed.connect(_fit)
	render()

func _gap(h: float) -> Control:
	var c := Control.new()
	c.custom_minimum_size = Vector2(0, h)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return c

func _spring() -> Control:
	var c := Control.new()
	c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	c.size_flags_vertical = Control.SIZE_EXPAND_FILL
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return c

## the first screen: a tile for each group, three to a row
func _build_page0() -> void:
	page0 = VBoxContainer.new()
	page0.alignment = BoxContainer.ALIGNMENT_CENTER
	page0.add_theme_constant_override("separation", 0)
	root.add_child(page0)
	var brand := HBoxContainer.new()
	brand.alignment = BoxContainer.ALIGNMENT_CENTER
	brand.add_theme_constant_override("separation", 10)
	page0.add_child(brand)
	var mark := Panel.new()
	mark.custom_minimum_size = Vector2(16, 16)
	mark.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	mark.add_theme_stylebox_override("panel", _box(ACC, 4))
	brand.add_child(mark)
	brand.add_child(_label("TRAINS", f_caps, 13, TXT))
	page0.add_child(_gap(12))
	var t := _label("What would you like to drive?", f_bold, 28, TXT)
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	page0.add_child(t)
	page0.add_child(_gap(20))
	list = GridContainer.new()
	list.columns = 3
	list.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	list.add_theme_constant_override("h_separation", 14)
	list.add_theme_constant_override("v_separation", 14)
	page0.add_child(list)

## the second screen: the engine's picture fills it, an arrow at each side, what it is and Start along the bottom
func _build_page1() -> void:
	page1 = VBoxContainer.new()
	page1.add_theme_constant_override("separation", 0)
	root.add_child(page1)
	var top := HBoxContainer.new()
	page1.add_child(top)
	back_b = _button("←  Back", false)
	back_b.custom_minimum_size = Vector2(120, 40)
	back_b.pressed.connect(func():
		step = 0
		render())
	for st in ["normal", "hover", "pressed", "focus"]:
		back_b.add_theme_stylebox_override(st, _box(Color(BG, 0.8 if st == "pressed" else 0.6), 10, Color(1, 1, 1, 0.22), 14))
	top.add_child(back_b)
	top.add_child(_spring())
	dots = HBoxContainer.new()
	dots.alignment = BoxContainer.ALIGNMENT_CENTER
	dots.add_theme_constant_override("separation", 7)
	dots.mouse_filter = Control.MOUSE_FILTER_IGNORE
	top.add_child(dots)
	top.add_child(_spring())
	count = _label("", f_caps, 12, TXT)
	count.custom_minimum_size = Vector2(120, 0)   # near enough as wide as Back, to keep the dots in the middle
	count.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	top.add_child(count)
	var mid := HBoxContainer.new()
	mid.size_flags_vertical = Control.SIZE_EXPAND_FILL
	page1.add_child(mid)
	mid.add_child(_arrow("‹", -1))
	mid.add_child(_spring())
	mid.add_child(_arrow("›", 1))
	var bot := HBoxContainer.new()
	bot.add_theme_constant_override("separation", 30)
	page1.add_child(bot)
	var info := VBoxContainer.new()
	info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	info.size_flags_vertical = Control.SIZE_SHRINK_END
	info.add_theme_constant_override("separation", 3)
	bot.add_child(info)
	d_meta = _label("", f_caps, 11, ACC)
	info.add_child(d_meta)
	d_name = _label("", f_bold, 24, TXT)
	info.add_child(d_name)
	d_blurb = _label("", f_reg, 13, Color("#c3cbd6"))
	d_blurb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	d_blurb.custom_minimum_size = Vector2(420, 56)
	d_blurb.max_lines_visible = 3
	info.add_child(d_blurb)
	var act := VBoxContainer.new()
	act.custom_minimum_size = Vector2(230, 0)
	act.alignment = BoxContainer.ALIGNMENT_END
	act.add_theme_constant_override("separation", 6)
	bot.custom_minimum_size = Vector2(0, 184)   # one height for every engine, so the arrows stay where they are
	var card := PanelContainer.new()
	card.size_flags_vertical = Control.SIZE_SHRINK_END
	card.mouse_filter = Control.MOUSE_FILTER_PASS
	card.add_theme_stylebox_override("panel", _box(Color(BG, 0.78), 14, Color(1, 1, 1, 0.12), 12))
	card.add_child(act)
	bot.add_child(card)
	line_l = _label("", f_semi, 12, TXT)
	act.add_child(line_l)
	lines = HBoxContainer.new()
	lines.add_theme_constant_override("separation", 6)
	act.add_child(lines)
	d_stats = VBoxContainer.new()
	d_stats.add_theme_constant_override("separation", 4)
	act.add_child(d_stats)
	go_b = _button("Start  →", true)
	go_b.pressed.connect(_next)
	act.add_child(go_b)

func _arrow(t: String, d: int) -> Button:
	var b := _button(t, false)
	b.custom_minimum_size = Vector2(58, 76)
	b.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	b.add_theme_font_size_override("font_size", 38)
	for st in ["normal", "hover", "pressed", "focus"]:
		b.add_theme_stylebox_override(st, _box(Color(BG, 0.75 if st == "pressed" else 0.5), 14, Color(1, 1, 1, 0.22), 6))
	b.pressed.connect(cycle.bind(d))
	return b

## the next engine along, round and round
func cycle(d: int) -> void:
	var ok := engines_in(cat_id)
	_select_eng(ok[posmod(ok.find(eng_id) + d, ok.size())])

## a swipe across the picture turns to the next one
func _gui_input(ev: InputEvent) -> void:
	if step != 1 or not (ev is InputEventMouseButton and ev.button_index == MOUSE_BUTTON_LEFT):
		return
	if ev.pressed:
		press_x = ev.global_position.x
	elif press_x != INF:
		var dx: float = ev.global_position.x - press_x
		press_x = INF
		if absf(dx) > 50.0:
			cycle(-1 if dx > 0 else 1)

func _unhandled_key_input(ev: InputEvent) -> void:
	if visible and step == 1 and ev.is_pressed():
		if ev.is_action("ui_left"):
			cycle(-1)
		elif ev.is_action("ui_right"):
			cycle(1)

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
	var need := (page0 if step == 0 else page1).get_combined_minimum_size()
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

## the engines that work a line: every engine of its category, or only those in its own list (`engs`)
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

## the lines an engine works
func jobs_of(eng: String) -> Array:
	var js := jobs_in(_eng(eng).cat).filter(func(id): return engines_for(id).has(eng))
	for id in js:   # the engine's own line first
		if _job(id).eng == eng:
			js.erase(id)
			js.push_front(id)
			break
	return js

## the menu's group an engine is in: freight and trams by category; passenger ones by their `fit`, then steam or not
func group_of(eng: String) -> String:
	var E := _eng(eng)
	if E.cat != "passenger":
		return E.cat
	return GROUP.get(eng, E.get("fit", "steam" if LR.is_steam(eng) else "long"))

## the engines of a group that have a line to run on, in the order of their lines
func engines_in(group: String) -> Array:
	var o: Array = []
	for j in _order():
		var es := engines_for(j)
		var first: String = _job(j).eng   # the line's own engine first
		if es.has(first):
			es.erase(first)
			es.push_front(first)
		for e in es:
			if not o.has(e) and group_of(e) == group:
				o.append(e)
	return o

func _next() -> void:
	if jobs_of(eng_id).has(job_id):   # never start a line with an engine that doesn't work it
		start_job.emit(job_id, eng_id)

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

func _tile_style(b: Button, sel: bool, r := 18) -> void:
	for st in ["normal", "hover", "pressed", "focus"]:
		var c := Color(1, 1, 1, 0.2) if st == "pressed" else (Color(1, 1, 1, 0.13) if sel or st == "hover" else Color(1, 1, 1, 0.07))
		var sb := _box(c, r, Color(ACC, 0.95) if sel or st == "pressed" else Color(1, 1, 1, 0.2), 4)
		if sel:
			sb.set_border_width_all(2)
		b.add_theme_stylebox_override(st, sb)

## a group: its icon and name; a tap opens its engines
func _cat_tile(id: String) -> Button:
	var b := Button.new()
	b.custom_minimum_size = Vector2(238, 106)
	b.focus_mode = Control.FOCUS_NONE
	b.set_meta("id", id)
	_tile_style(b, false)
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 10)
	h.mouse_filter = Control.MOUSE_FILTER_IGNORE
	h.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 12)
	b.add_child(h)
	h.add_child(_icon(CAT_ICON[id], 74))
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 2)
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	h.add_child(v)
	v.add_child(_label(CATS[id], f_bold, 18, TXT))
	v.add_child(_label("%d %s" % [engines_in(id).size(), "trams" if id == "tram" else "trains"], f_reg, 13, MUT))
	b.pressed.connect(_select_cat.bind(id), CONNECT_DEFERRED)   # (deferred: the tiles are laid out afresh)
	return b

## a little picture of a line to choose
func _line_tile(id: String) -> Button:
	var b := Button.new()
	b.custom_minimum_size = Vector2(53, 50)
	b.focus_mode = Control.FOCUS_NONE
	b.tooltip_text = SHORT.get(id, _job(id).name)
	b.set_meta("id", id)
	_tile_style(b, id == job_id, 10)
	var ic := _icon(id, 40, 1.0 if id == job_id else 0.75)
	ic.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 5)
	b.add_child(ic)
	b.pressed.connect(_select_job.bind(id), CONNECT_DEFERRED)
	return b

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

func _set_hero(id: String) -> void:
	if hero_id == id:
		return
	hero_id = id
	hero_prev.texture = hero.texture
	hero_prev.modulate.a = 1.0
	hero.texture = LRData.ui_texture("hero_" + id)
	hero.modulate.a = 0.0
	if hero_tw:
		hero_tw.kill()
	hero_tw = create_tween()
	hero_tw.tween_property(hero, "modulate:a", 1.0, 0.35)
	hero_tw.tween_callback(func(): hero_prev.texture = null)

var hero_tw: Tween

## a train is setting off: let the pictures go, the line needs the memory (render() fetches one again)
func put_away() -> void:
	visible = false
	if hero_tw:
		hero_tw.kill()
	hero_id = ""
	hero.texture = null
	hero_prev.texture = null


func _select_cat(id: String) -> void:
	cat_id = id
	step = 1
	render()

func _select_job(id: String) -> void:
	job_id = id
	_details()

func _select_eng(id: String) -> void:
	eng_id = id
	seen[cat_id] = id
	job_id = ""   # its own line first
	_details()

func render() -> void:
	page0.visible = step == 0
	shade0.visible = step == 0
	page1.visible = step == 1
	shade1.visible = step == 1
	press_x = INF
	if step == 0:
		for c in list.get_children():
			list.remove_child(c)
			c.queue_free()
		for id in CAT_ORDER:
			if not engines_in(id).is_empty():
				list.add_child(_cat_tile(id))
		_set_hero(CAT_PIC[cat_id])
		call_deferred("_fit")
		return
	var ok := engines_in(cat_id)
	if not ok.has(eng_id):
		eng_id = seen.get(cat_id, ok[0])
	_details()

## the engine being looked at
func _details() -> void:
	for box in [d_stats, lines, dots]:
		for c in box.get_children():
			box.remove_child(c)
			c.queue_free()
	var ok := engines_in(cat_id)
	var js := jobs_of(eng_id)
	if not js.has(job_id):
		job_id = js[0]
	var E := _eng(eng_id)
	var J := _job(job_id)
	_set_hero(eng_id)
	count.text = ("%s  ·  %d of %d" % [CATS[cat_id], ok.find(eng_id) + 1, ok.size()]).to_upper()
	for id in ok:
		var p := Panel.new()
		p.custom_minimum_size = Vector2(18 if id == eng_id else 7, 7)
		p.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		p.mouse_filter = Control.MOUSE_FILTER_IGNORE
		p.add_theme_stylebox_override("panel", _box(ACC if id == eng_id else Color(1, 1, 1, 0.45), 4))
		dots.add_child(p)
	var short: String = J.names[eng_id] if J.has("names") else String(SHORT.get(job_id, J.name))
	d_meta.text = E.type.to_upper() + ("  ·  %d %s" % [E.wagons, "COACHES" if J.car == "coach" else "WAGONS"] if int(E.wagons) > 0 else "")
	d_name.text = E.name
	d_blurb.text = E.blurb
	line_l.text = short
	lines.visible = js.size() > 1
	if js.size() > 1:
		for id in js:
			lines.add_child(_line_tile(id))
	else:
		var w := _label(WHERE_ENG.get(eng_id, WHERE.get(job_id, "")), f_reg, 12, Color("#c3cbd6"))
		w.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		w.custom_minimum_size = Vector2(230, 0)
		d_stats.add_child(w)
	d_stats.add_child(_stat("Speed", E.sp))
	d_stats.add_child(_stat("Power", E.pw))
	call_deferred("_fit")
