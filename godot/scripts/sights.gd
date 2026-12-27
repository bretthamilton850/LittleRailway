extends Node
## The places worth looking up for along the great journeys (`SITES.sights` in the route: a place on the line, a name and
## a line about it). Passing one, either way, a note says what it is; at some (`eye`) there's a photo stop: "Take a photo"
## shows the train from that place for a few seconds, framed like a print.

const SHOW := 4.0       # seconds the photo stays up
const REACH := 240.0    # how far past the place the offer stands
const APART := 7.0      # seconds between one note and the next

var list: Array = []
var was := -1.0
var wait := 0.0
var note = null         # a note waiting for its turn
var offer = null        # the photo stop we're at
var photo := 0.0        # seconds left of the photo
var seen := {}          # which have been told on this leg
var leg := 1
var old_cam := 0
var layer: CanvasLayer
var flash: ColorRect
var cap: Label

func setup(l: Array) -> void:
	list = l

func step(dt: float) -> void:
	var g := LR.game
	if photo > 0.0:
		photo -= dt
		flash.color.a = maxf(0.0, 1.0 - (SHOW - photo) * 2.2)
		g.free_cam[1] = g.free_cam[1].lerp(_aim(), clampf(dt * 2.0, 0, 1))
		if photo <= 0.0:
			_end()
		return
	wait -= dt
	if g.dir != leg:
		leg = g.dir
		seen = {}
		was = -1.0
	var s: float = g.s
	if was >= 0.0 and absf(s - was) < 60.0:
		for q in list:
			var c := float(q.s)
			if not seen.has(q.name) and (was - c) * (s - c) <= 0.0 and was != s:
				seen[q.name] = true
				note = q
				if q.has("eye"):
					offer = q
	was = s
	if note != null and wait <= 0.0:
		LR.hud.toast("%s: %s" % [note.name, note.text])
		note = null
		wait = APART
	if offer != null:
		var j = LR.jobs
		if absf(s - float(offer.s)) > REACH:
			if j.act != null and j.act.label == "Take a photo":
				j.hide_action()
			offer = null
		elif j.act == null and not g.lock:
			j.show_action("Take a photo", take)

func _aim() -> Vector3:
	var g := LR.game
	return LR.track.at(clampf(g.s - g.dir * minf(g.train.length * 0.3, 60.0), 0.0, LR.track.L)) + Vector3(0, 2, 0)

func take() -> void:
	if offer == null or photo > 0.0:
		return
	var g := LR.game
	var e: Array = offer.eye
	old_cam = g.cam_mode
	g.set_cam(0)   # the train's outside is hidden in the cab view
	g.free_cam = [Vector3(e[0], e[1], e[2]), _aim()]
	photo = SHOW
	LR.hud.visible = false
	LR.sfx.play("shutter")
	layer = CanvasLayer.new()
	layer.layer = 20
	add_child(layer)
	var vs := get_viewport().get_visible_rect().size
	var m := vs.y * 0.035
	var foot := vs.y * 0.13
	for r in [Rect2(0, 0, vs.x, m), Rect2(0, 0, m, vs.y), Rect2(vs.x - m, 0, m, vs.y), Rect2(0, vs.y - foot, vs.x, foot)]:
		var c := ColorRect.new()
		c.color = Color(0.97, 0.96, 0.92)
		c.position = r.position
		c.size = r.size
		c.mouse_filter = Control.MOUSE_FILTER_IGNORE
		layer.add_child(c)
	cap = Label.new()
	cap.text = offer.name
	cap.add_theme_font_override("font", LR.font)
	cap.add_theme_font_size_override("font_size", int(vs.y * 0.065))
	cap.add_theme_color_override("font_color", Color(0.17, 0.19, 0.24))
	cap.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	cap.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	cap.position = Vector2(0, vs.y - foot)
	cap.size = Vector2(vs.x, foot)
	layer.add_child(cap)
	flash = ColorRect.new()
	flash.color = Color.WHITE
	flash.size = vs
	flash.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(flash)

func _end() -> void:
	var g := LR.game
	g.free_cam = null
	g.set_cam(old_cam)
	LR.hud.visible = true
	layer.queue_free()
	layer = null
	offer = null
	photo = 0.0
	was = g.s
