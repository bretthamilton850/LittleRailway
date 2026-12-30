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
var duck := 1.0   # the steam sounds' level under a whistle
var horn_held := false
var horn_fade := 0.0
var tap_left := 0.0
var pv := 0.0
var zr_notch := -1
var rpm := 275.0
var joint := -1
var pending: Array = []   # [time, volume] rail-joint clicks still to play
var axles: Array = []    # distance of each axle behind the front of the train, and how loud it is
var axle_train = null
var chuff_k := 0
const LEAD := 0.06
const CHUFF_ACCENT := [1.0, 0.78, 0.92, 0.72]
const MASTER := 0.7

func _ready() -> void:
	LR.sfx = self
	if AudioServer.get_bus_effect_count(0) == 0:   # the louder horn on top of everything must never clip
		var lim := AudioEffectHardLimiter.new()
		lim.ceiling_db = -0.5
		AudioServer.add_bus_effect(0, lim)
	var meta = JSON.parse_string(FileAccess.get_file_as_string("res://data/snd/sounds.json"))
	rate = int(meta.rate)
	for k in meta.clips:
		gains[k] = float(meta.clips[k].gain)
	for k in ["w_motor", "w_comp", "z_chop", "z_motor", "g_inv", "g_motor", "g_hvac", "tram_squeal", "wind", "hiss", "brake_rub", "squeal", "steam_work", "steam_hiss", "diesel_idle", "diesel_mid", "diesel_full", "dda_idle", "dda_mid", "dda_full", "ea_idle", "ea_mid", "ea_full", "zero_motor", "zero_blower", "airpump_hudson", "re460_hum", "re460_conv", "re460_motor", "re460_fan", "elec_motor", "elec_inverter", "rumble", "rain", "cc_cable", "cc_grip", "cc_roll", "cc_brake"]:
		var p := AudioStreamPlayer.new()
		p.stream = clip(k, true)
		p.volume_db = -80
		add_child(p)
		loops[k] = p
	for i in 24:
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

## the whistle/horn sits well above the running sounds
const HORN_K := 1.35
const RUN_K := 0.6
func vol(name: String, k: float) -> float:
	var b := HORN_K if name.begins_with("horn_") else (1.0 if name in ["ding", "chime", "bell", "guard", "guard2", "sad", "click", "notch", "thunder0", "thunder1", "crash", "derail"] else RUN_K)
	return linear_to_db(maxf(k * b * gains.get(name, 1.0) * MASTER, 0.00001))

## a steam train has no electronic warning tone or station chime: the guard blows his whistle instead
const STEAM_FOR := {"bell": "guard2", "ding": "guard", "chime": "guard"}

var plays := {}
func play(name: String, k := 1.0, pitch := 1.0, late := -1.0) -> void:
	if LR.is_steam():
		name = STEAM_FOR.get(name, name)
	plays[name] = plays.get(name, 0) + 1
	if not on:
		return
	for p in pool:
		if not p.playing:
			p.stream = clip(name)
			p.volume_db = vol(name, k)
			p.pitch_scale = pitch
			# beat sounds carry LEAD s of silence: starting late s into it keeps every beat exactly LEAD s behind its true time,
			# however the frames fall, so the rhythm stays even
			p.play(clampf(late, 0.0, LEAD - 0.001) if late >= 0.0 else 0.0)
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
	# the bullet train's horn is the others' sound, pitched; the Big Boy has its own deep chime
	var hid: String = {"bigboy": "bigboy", "shinkansen": "electric", "hst": "diesel", "gp9": "diesel", "f7": "diesel", "nrclass": "nrclass", "gp40": "gp40", "dda40x": "dda", "ea": "ea", "qj": "qj", "zero": "zero", "hudson": "hudson", "black5": "black5", "re460": "re460", "tgv": "re460", "ice3": "re460", "e5": "electric", "class710": "re460", "cta7000": "re460", "wclass": "wclass", "zclass": "zclass", "gclass": "gclass", "remodelado": "wclass"}.get(LR.eng.id, LR.eng.id)
	horn_p.stream = clip("horn_" + hid)
	horn_p.volume_db = vol("horn_" + hid, {"hudson": 1.6, "black5": 1.5, "qj": 1.6, "bigboy": 1.8}.get(hid, 0.85))
	horn_p.pitch_scale = {"shinkansen": 1.18, "hst": 1.12, "class710": 1.1, "cta7000": 0.86, "ice3": 0.94, "e5": 1.24}.get(LR.eng.id, 1.0)
	horn_fade = 0.0
	horn_p.play()

func horn_off() -> void:
	horn_held = false
	horn_fade = 0.4 if LR.is_steam() else (0.7 if LR.is_cable() else 0.25)   # the cable car's bell rings on a moment

func horn_tap() -> void:
	horn_on()
	tap_left = 0.9

func horn_soon() -> void:
	get_tree().create_timer(0.9).timeout.connect(horn_tap)

func bump(v: float) -> void:
	play("bump", minf(1, v / 7.5))

func pour(_dt: float) -> void:
	if randf() < 0.25:
		play("pour", 0.25, 0.8 + randf() * 0.4)

func notch() -> void:
	play("notch")

## the cable car's grip lever: pulled back onto the cable, or thrown forward to let go (the brakes then drop on)
func grip(on: bool) -> void:
	play("cc_grip_on" if on else "cc_grip_off", 0.9)

## the brake valve sounds come in three kinds: steam, diesel and electric
func _brake_kind() -> String:
	return {"bigboy": "steam", "qj": "steam", "hudson": "steam", "black5": "steam", "jupiter": "steam", "hst": "diesel", "gp9": "diesel", "f7": "diesel", "nrclass": "diesel", "gp40": "diesel", "fortescue": "diesel", "dda40x": "diesel", "ea": "diesel", "shinkansen": "electric", "zero": "electric", "tgv": "electric", "ice3": "electric", "e5": "electric", "re460": "electric", "class710": "electric", "cta7000": "electric", "wclass": "electric", "zclass": "electric", "gclass": "electric", "remodelado": "electric"}.get(LR.eng.id, LR.eng.id)

func brake_apply() -> void:
	play("brake_on_" + _brake_kind())

func brake_release() -> void:
	play("brake_off_" + _brake_kind())

func stop_all() -> void:
	for k in loops:
		loops[k].stop()
	horn_p.stop()
	horn_held = false

func _axles(tr: Train) -> void:
	axles.clear()
	var off := 0.0
	for k in mini(3, tr.vehs.size()):
		var v: Train.Veh = tr.vehs[k]
		var loud: float = [1.0, 0.7, 0.45][k]
		for b in [v.len / 2 - v.bh, v.len / 2 + v.bh]:
			for a in [-1.25, 1.25]:
				axles.append([off + b + a, loud])
		off += v.len + 0.5
	axles.sort_custom(func(x, y): return x[0] < y[0])
	axle_train = tr

func _mix(name: String, k: float, pitch := 1.0) -> void:
	_loop(name, k, pitch)

func update(dt: float) -> void:
	var g := LR.game
	if g == null:
		return
	# the horn only sounds while it's being pulled (or for a short toot)
	if tap_left > 0:
		tap_left -= dt
		if tap_left <= 0 and not (LR.hud and LR.hud.horn_held):
			horn_off()
	elif horn_held and not (LR.hud and LR.hud.horn_held):
		horn_off()
	if horn_fade > 0 and not horn_held:
		horn_fade -= dt
		horn_p.volume_db -= dt * 70
		if LR.is_steam():
			horn_p.pitch_scale = maxf(0.94, horn_p.pitch_scale - dt * 0.12)
		if horn_fade <= 0:
			horn_p.stop()
			horn_p.pitch_scale = 1.0
	var av := absf(g.v)
	# while a steam whistle blows, the exhaust and the hiss duck under it so it's heard over the engine
	duck = lerpf(duck, (0.3 if LR.eng.id == "bigboy" else 0.45) if (horn_p.playing and LR.is_steam()) else 1.0, minf(dt * 10.0, 1.0))
	var e: String = LR.eng.id
	var bb := e == "bigboy"
	var qj := e == "qj"   # the QJ: two big cylinders, 1.5 m drivers, a deep hard bark
	var hd := e == "hudson"   # the J-3a: two cylinders, 79-inch drivers, a crisp quick bark at speed
	var b5 := e == "black5"   # the Black Five: two cylinders, 6 ft drivers, a sharp dry bark
	var ju := e == "jupiter"   # the Jupiter: 5 ft drivers, two small cylinders, a light quick bark up the balloon stack
	if bb or qj or hd or b5 or ju:
		e = "steam"
	if e == "gp9" or e == "f7":   # the GP9 (a 16-567C) and the F7 (a 16-567B): the FT's engine family
		e = "diesel"
	if e == "class710" or e == "cta7000":   # the Chicago L, and the Aventra: AC motors and inverters, the Waratah's sounds
		e = "electric"
	var fb := e == "fortescue"   # the battery locomotive: no engine, only motors, inverters and the battery's cooling fans
	if fb:
		e = "electric"
	var hst := e == "hst"   # the HST's Paxman Valenta: the diesel sounds, revved up into its famous scream
	if hst:
		e = "diesel"
	var dd := e == "dda40x"   # the DDA40X: its own twin turbocharged engines, slower to rev
	var wn := e == "ea"       # the EA: two Winton V12s, 275-750 rpm
	var g40 := e == "gp40"   # the GP40: one turbocharged 645, the DDA40X's engine by itself
	if g40:
		e = "dda40x"
		dd = true
	var nr := e == "nrclass"   # the NR: a V16 GE 7FDL, a slow loping chug, 450-1050 rpm
	if dd or wn or nr:
		e = "diesel"
	var hs := e == "shinkansen" or e == "zero" or e == "tgv" or e == "ice3" or e == "e5"   # a bullet train: electric motors pitched for its top speed, a roar of wind, welded rail
	var zr := e == "zero"   # the 0 series: DC motors on resistance control, the notching relays clicking through
	if hs:
		e = "electric"
	var t := g.time
	var thr: float = 0.0 if g.lock else g.thr
	var ss := func(a: float, b: float, x: float) -> float: return smoothstep(a, b, x)
	# air and wheels
	_mix("wind", minf(0.45, pow(av / (62.0 if LR.eng.id == "zero" else 80.0), 2) * 0.45) if LR.eng.id in ["shinkansen", "zero", "tgv", "ice3", "e5"] else minf(0.22, pow(av / 45, 2) * 0.22))
	_mix("rumble", ss.call(0.5, 25.0, av) * 0.5, 0.7 + av / 50.0)
	# steam: an exhaust beat four times per turn of the 2 m driving wheels
	if e == "steam":
		if thr > 0 or av > 0.4:
			# beats per second: four per turn of the driving wheels (the Big Boy: two engines, smaller wheels, eight a turn)
			var rate := maxf(av, thr * 1.2) / (5.03 if bb else (4.71 if qj else (6.31 if hd else (5.74 if b5 else (4.79 if ju else 6.38))))) * (8.0 if bb else 4.0)
			g.chuff += dt * rate
			if g.chuff >= 1:
				g.chuff = fmod(g.chuff, 1.0)
				chuff_k = (chuff_k + 1) % 4
				var vol_c: float = (0.3 + 0.7 * thr) * (1.0 - 0.45 * ss.call(14.0, 30.0, av)) * 1.3 * CHUFF_ACCENT[chuff_k] * duck
				play("chuff%d" % chuff_k, vol_c * (1.15 if bb else (1.25 if qj else (0.82 if hd else (1.08 if b5 else (0.72 if ju else 1.0))))), (0.8 if bb else (0.84 if qj else (1.06 if hd else (1.02 if b5 else (1.16 if ju else 0.98))))) + randf() * 0.04, g.chuff / maxf(rate, 0.01))
		_mix("steam_work", thr * ss.call(9.0, 24.0, av) * 0.35 * duck, 0.9 + av / 80.0)
		_mix("steam_hiss", ((0.25 if thr > 0 and av < 3 else 0.0) + 0.03) * duck)
		_mix("airpump_hudson", (0.3 if av < 2.0 else 0.08 * (1.0 - ss.call(2.0, 12.0, av))) if hd else 0.0)
	else:
		_mix("steam_work", 0)
		_mix("steam_hiss", 0)
		_mix("airpump_hudson", 0)
	# diesel: the engine revs up and down with the power notch
	if e == "diesel":
		var top := 750.0 if wn else 800.0
		rpm = move_toward(rpm, 275.0 + (top - 275.0) * thr, dt * (110.0 if (dd or nr) else 160.0))
		var vol := (0.7 + 0.5 * thr) if (dd or nr) else (0.6 + 0.45 * thr)
		var mid := 500.0 if wn else 520.0
		var wi := clampf((mid - rpm) / (mid - 275.0), 0, 1)
		var wf := clampf((rpm - mid) / (top - mid), 0, 1)
		var wm := 1.0 - wi - wf
		var pk := 1.45 if hst else (0.84 if nr else 1.0)
		var on_p := "dda_" if (dd or nr) else ("ea_" if wn else "diesel_")
		_mix(on_p + "idle", vol * wi, rpm / 275.0 * pk)
		_mix(on_p + "mid", vol * wm, rpm / mid * pk)
		_mix(on_p + "full", vol * wf, rpm / top * pk)
		for p in ["diesel_", "dda_", "ea_"]:
			if p != on_p:
				for k in ["idle", "mid", "full"]:
					_mix(p + k, 0)
	else:
		for k in ["diesel_idle", "diesel_mid", "diesel_full", "dda_idle", "dda_mid", "dda_full", "ea_idle", "ea_mid", "ea_full"]:
			_mix(k, 0)
	# electric: traction motors whine with speed, the inverter sings in steps when pulling away
	if e == "electric" and zr:
		# DC traction motors: a deep gear growl and commutator buzz rising with speed, the resistor blowers under load;
		# the notching relays click as the controller steps up through the resistances when pulling away
		_mix("zero_motor", ss.call(0.3, 3.0, av) * (0.2 + 0.35 * thr), 0.3 + av / 61.0 * 1.6)
		_mix("zero_blower", thr * 0.18 * (0.6 + 0.4 * ss.call(5.0, 30.0, av)), 0.85 + av / 200.0)
		var nn := int(clampf(av / 2.6, 0, 12)) if thr > 0 else -1
		if nn != zr_notch:
			if nn > zr_notch and nn >= 0:
				play("notch", 0.35)
			zr_notch = nn
		_mix("elec_motor", 0)
		_mix("elec_inverter", 0)
	elif e == "electric":
		var pv_av := av * (0.42 if hs else 1.0)
		_mix("elec_motor", ss.call(0.3, 4.0, av) * (0.18 + 0.32 * thr), 0.35 + pv_av / 36.0 * 2.4)
		_mix("elec_inverter", (1.0 - ss.call(13.0, 22.0, pv_av)) * 0.22 * thr, 0.6 + floor(pv_av / 2.2) * 0.08)
	else:
		_mix("elec_motor", 0)
		_mix("elec_inverter", 0)
	if fb:   # deeper and heavier than a commuter train's, singing up again as the motors turn into generators
		var regen := maxf(Battery.flow, 0.0) if av > 0.6 else 0.0
		_mix("elec_motor", ss.call(0.2, 3.0, av) * (0.2 + 0.4 * maxf(thr, regen)), 0.3 + av / 22.2 * 1.15)
		_mix("elec_inverter", (1.0 - 0.7 * ss.call(8.0, 18.0, av)) * 0.26 * maxf(thr * ss.call(0.0, 0.4, av + thr), regen), 0.5 + floor(av / 1.6) * 0.07)
	if not zr:
		_mix("zero_motor", 0)
		_mix("zero_blower", 0)
	# the Re 460: the transformer hums whenever it's under the wire, the blowers roar with the load, the GTO converters
	# sing up in steps as it pulls away and fade into the motors' whine as the speed comes up
	if LR.eng.id == "re460":
		_mix("re460_hum", 0.14 + 0.12 * thr, 1.0)
		_mix("re460_fan", 0.07 + 0.2 * thr, 0.9 + 0.15 * thr)
		_mix("re460_motor", ss.call(0.3, 4.0, av) * (0.15 + 0.3 * thr), 0.3 + av / 55.0 * 2.2)
		var st := minf(floor(av / 2.8), 9.0)
		_mix("re460_conv", ((1.0 - ss.call(16.0, 32.0, av)) * 0.2 + 0.04) * thr, 0.7 + st * 0.09)
	else:
		for k in ["re460_hum", "re460_motor", "re460_conv"]:
			_mix(k, 0)
		_mix("re460_fan", (0.1 + 0.2 * maxf(thr, absf(Battery.flow))) if fb else 0.0, 0.72 + 0.12 * thr)
	# the trams: the W's DC motors and compressor, the Z3's chopper, the G's inverters and fans; flanges squealing round
	# the street corners
	# the cable car: no motor at all. The cable always whirs in its slot under the street; gripping it, the jaws rasp
	# and the splices thump through the car; the small wheels rumble on the street rails; letting go, the wheel brakes
	# and the wooden track-brake blocks groan the car to a stand
	if LR.is_cable():
		_mix("cc_cable", 0.32 + 0.08 * ss.call(0.5, 4.0, av), 1.0)
		_mix("cc_grip", thr * (0.25 + 0.25 * ss.call(0.0, 3.0, av)), 0.95 + av / 40.0)
		_mix("cc_roll", ss.call(0.2, 2.0, av) * 0.42, 0.8 + av / 4.17 * 0.35)
		_mix("cc_brake", g.brk * ss.call(0.1, 1.2, av) * 0.45, 0.9 + av / 20.0)
	else:
		for k in ["cc_cable", "cc_grip", "cc_roll", "cc_brake"]:
			_mix(k, 0)
	var tram: bool = LR.eng.cat == "tram"
	if tram:
		var id: String = LR.eng.id
		var pull: float = thr * ss.call(0.0, 1.5, av + thr)
		_mix("w_motor", (ss.call(0.3, 3.0, av) * (0.25 + 0.5 * thr)) if id in ["wclass", "remodelado"] else 0.0, (0.35 + av / 11.0 * 1.1) * (1.25 if id == "remodelado" else 1.0))
		_mix("w_comp", (0.28 if av < 0.5 else 0.0) if id in ["wclass", "remodelado"] else 0.0)
		if id in ["wclass", "remodelado"]:   # the controller's contactors clunk as it notches up through the resistances
			var nn := int(clampf(av / 1.2, 0, 8)) if thr > 0 else -1
			if nn != zr_notch:
				if nn > zr_notch and nn >= 0:
					play("notch", 0.45, 0.8)
				zr_notch = nn
		_mix("z_chop", pull * 0.32 * (1.0 - 0.6 * ss.call(14.0, 19.0, av)) if id == "zclass" else 0.0, 1.0)
		_mix("z_motor", (ss.call(0.3, 3.0, av) * (0.2 + 0.35 * thr)) if id == "zclass" else 0.0, 0.3 + av / 19.4 * 1.5)
		_mix("g_inv", pull * 0.3 * (1.0 - 0.5 * ss.call(12.0, 22.0, av)) if id == "gclass" else 0.0, 0.5 + av / 22.2 * 1.9 + floor(av / 3.0) * 0.04)
		_mix("g_motor", (ss.call(0.3, 3.0, av) * (0.15 + 0.3 * thr)) if id == "gclass" else 0.0, 0.3 + av / 22.2 * 1.6)
		_mix("g_hvac", 0.12 if id == "gclass" else (0.06 if id == "zclass" else 0.0), 1.0)
		var tr2 := LR.track
		var t0: Vector3 = tr2.T[tr2.s_i(g.s)]
		var t1: Vector3 = tr2.T[tr2.s_i(g.s + 8.0 * g.dir)]
		var bend := absf(t0.x * t1.z - t0.z * t1.x)
		_mix("tram_squeal", ss.call(0.05, 0.25, bend) * ss.call(0.8, 4.0, av) * (0.5 if id in ["wclass", "remodelado"] else 0.3) * (0.7 + 0.3 * sin(t * 3.1)), 0.9 + 0.1 * sin(t * 0.7))
	else:
		for k in ["w_motor", "w_comp", "z_chop", "z_motor", "g_inv", "g_motor", "g_hvac", "tram_squeal"]:
			_mix(k, 0)
	_mix("hiss", 0.0 if LR.is_cable() else 0.008 * g.brk)   # the cable car has no air brakes
	_mix("brake_rub", g.brk * minf(1, av / 12) * 0.2)
	var sq := exp(-pow((av - 2.2) / 2.0, 2)) * g.brk * (0.6 + 0.4 * sin(t * 2.3 + sin(t * 5.1))) if av > 0.2 else 0.0
	_mix("squeal", sq * 0.05, (2800 + 380 * sin(t * 1.7) + av * 60) / 3000.0)
	if pv > 0.35 and av < 0.05 and g.brk > 0.2:
		play("stop_thud")
	pv = av
	# rail joints every 18.3 m: each axle clicks over the joint in turn (di-dum ... di-dum)
	if axle_train != g.train:
		_axles(g.train)
		joint = int(g.dist / 18.3)
	var jn := int(g.dist / 18.3)
	if hs:
		joint = jn   # long welded rail: no joints to click over
	if jn != joint:
		joint = jn
		if av > 1.0:
			var base := minf(1.0, 0.35 + av / 14.0) * (0.45 if LR.eng.cat == "tram" else 0.95)
			for ax in axles:
				pending.append([ax[0] / av, base * ax[1]])
	var keep := []
	for p in pending:
		p[0] -= dt
		if p[0] <= 0:
			play("clack%d" % (randi() % 3), p[1], 0.97 + randf() * 0.06, -p[0])
		elif p[0] < 3.0:
			keep.append(p)
	pending = keep
