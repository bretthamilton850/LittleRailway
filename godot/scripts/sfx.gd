class_name Sfx
extends Node
## Sounds: the web version synthesised them live with WebAudio; the exporter recorded them to clips.

var rate := 32000
var clips := {}
var gains := {}
var loops := {}
var pool: Array = []
var on := true
var horn_p: AudioStreamPlayer
var horn_held := false
var horn_fade := 0.0
var pv := 0.0
const MASTER := 0.7

func _ready() -> void:
	LR.sfx = self
	var meta = JSON.parse_string(FileAccess.get_file_as_string("res://data/snd/sounds.json"))
	rate = int(meta.rate)
	for k in meta.clips:
		gains[k] = float(meta.clips[k].gain)
	for k in ["wind", "hiss", "brake_rub", "diesel_a", "diesel_b", "elec_a", "elec_b", "squeal"]:
		var p := AudioStreamPlayer.new()
		p.stream = clip(k, true)
		p.volume_db = -80
		add_child(p)
		loops[k] = p
	for i in 10:
		var p := AudioStreamPlayer.new()
		add_child(p)
		pool.append(p)
	horn_p = AudioStreamPlayer.new()
	add_child(horn_p)

func clip(name: String, loop := false) -> AudioStreamWAV:
	var key := name + ("|L" if loop else "")
	if clips.has(key):
		return clips[key]
	var w := AudioStreamWAV.new()
	w.format = AudioStreamWAV.FORMAT_16_BITS
	w.mix_rate = rate
	w.stereo = false
	w.data = FileAccess.get_file_as_bytes("res://data/snd/%s.pcm" % name)
	var frames := w.data.size() / 2
	if loop:
		w.loop_mode = AudioStreamWAV.LOOP_FORWARD
		w.loop_begin = 0
		w.loop_end = frames
	elif name.begins_with("horn_"):
		w.loop_mode = AudioStreamWAV.LOOP_FORWARD
		w.loop_begin = int(rate * 1.0)
		w.loop_end = int(rate * 3.9)
	clips[key] = w
	return w

func vol(name: String, k: float) -> float:
	return linear_to_db(maxf(k * gains.get(name, 1.0) * MASTER, 0.00001))

func play(name: String, k := 1.0, pitch := 1.0) -> void:
	if not on:
		return
	for p in pool:
		if not p.playing:
			p.stream = clip(name)
			p.volume_db = vol(name, k)
			p.pitch_scale = pitch
			p.play()
			return

func set_on(v: bool) -> void:
	on = v
	AudioServer.set_bus_mute(0, not v)

func _loop(name: String, k: float, pitch := 1.0) -> void:
	var p: AudioStreamPlayer = loops[name]
	if k < 0.0005:
		if p.playing:
			p.stop()
		return
	if not p.playing:
		p.play()
	p.volume_db = lerpf(p.volume_db, vol(name, k), 0.2)
	p.pitch_scale = clampf(pitch, 0.05, 8)

func horn_on() -> void:
	if horn_held or not on:
		return
	horn_held = true
	horn_p.stream = clip("horn_" + LR.eng.id)
	horn_p.volume_db = vol("horn_" + LR.eng.id, 1.0)
	horn_p.play()

func horn_off() -> void:
	horn_held = false
	horn_fade = 0.35 if LR.eng.id == "steam" else 0.2

func horn_tap() -> void:
	horn_on()
	get_tree().create_timer(0.9).timeout.connect(horn_off)

func horn_soon() -> void:
	get_tree().create_timer(0.9).timeout.connect(horn_tap)

func bump(v: float) -> void:
	play("bump", minf(1, v / 7.5))

func pour(_dt: float) -> void:
	if randf() < 0.25:
		play("pour", 0.25, 0.8 + randf() * 0.4)

func notch() -> void:
	play("notch")

func brake_apply() -> void:
	play("brake_on_" + LR.eng.id)

func brake_release() -> void:
	play("brake_off_" + LR.eng.id)

func stop_all() -> void:
	for k in loops:
		loops[k].stop()
	horn_p.stop()
	horn_held = false

func update(dt: float) -> void:
	var g := LR.game
	if g == null:
		return
	if horn_fade > 0 and not horn_held:
		horn_fade -= dt
		horn_p.volume_db -= dt * 120
		if horn_fade <= 0:
			horn_p.stop()
	var av := absf(g.v)
	var e: String = LR.eng.id
	var t := g.time
	_loop("wind", minf(0.22, pow(av / 45, 2) * 0.22))
	var dg := (0.07 + 0.09 * g.thr) if e == "diesel" else 0.0
	_loop("diesel_a", dg, (34 + g.thr * 26 + av / LR.eng.vmax * 12) / 47.0)
	_loop("diesel_b", dg, (68 + g.thr * 52) / 94.0)
	var eg := (0.012 + 0.035 * minf(1, av / 8) * (0.5 + g.thr * 0.5)) if e == "electric" else 0.0
	_loop("elec_a", eg, (120 + av * 9) / 120.0)
	_loop("elec_b", eg, (240 + av * 14) / 240.0)
	_loop("hiss", (0.012 + 0.02 * g.brk) if e == "steam" else 0.008 * g.brk)
	_loop("brake_rub", g.brk * minf(1, av / 12) * 0.2)
	var sq := exp(-pow((av - 2.2) / 2.0, 2)) * g.brk * (0.6 + 0.4 * sin(t * 2.3 + sin(t * 5.1))) if av > 0.2 else 0.0
	_loop("squeal", sq * 0.05, (2800 + 380 * sin(t * 1.7) + av * 60) / 3000.0)
	if pv > 0.35 and av < 0.05 and g.brk > 0.2:
		play("stop_thud")
	pv = av
	if e == "steam" and (g.thr > 0 or av > 0.5):
		g.chuff += dt * (maxf(av, g.thr * 1.5) / (TAU * 0.82)) * 4
		if g.chuff >= 1:
			g.chuff = fmod(g.chuff, 1.0)
			play("chuff", (0.08 + 0.18 * g.thr) / 0.5, 0.86 + randf() * 0.28)
	g.clack += av * dt
	if g.clack > 18 and av > 1:
		g.clack = 0
		var vv := minf(0.12, av / 40 * 0.12) / 0.5
		play("click", vv)
		var gap := 2.4 / av
		if gap < 0.5:
			get_tree().create_timer(gap).timeout.connect(play.bind("click", vv * 0.8))
