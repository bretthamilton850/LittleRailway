extends Node
## Time of day that moves with the journey. On the Highlands line (the one route with it now) a run either leaves
## Fort William in the morning and reaches Mallaig after sunset, or is the night sleeper: away in the evening, through
## the night, arriving at dawn. Which one is picked at random; the run back after turning the engine is the other
## (a day run out comes back overnight, and the sleeper's engine works the day train home).
## The hour follows the train's place on the line, so the same place always shows the same light on a leg.

static var mode := ""        # "day" or "night"; "" = no day cycle on this line
static var route_id := ""
static var force := ""        # tests can pin it
static var night_now := 0.0   # 0 by day .. 1 at night, for the headlights
static var clock := 12.0      # "clock" lines: the hour now
static var hour_now := 12.0   # the hour now on any line with a day cycle
static var ret := false       # the Rathole and the Jingpeng Pass: the train is on its way home

const ROUTES: Array[String] = ["highlands", "rathole", "coal", "limiteds", "overland"]
## lines where the whole run, out and back, is one day or one night (the Rathole): progress runs 0 at the yard to
## 1 at Chattanooga, then on to 2 back at the yard; 70% of runs leave at dawn (Chattanooga at dusk, home in the dark), the rest
## at dusk (through the night, the port at dawn, home in the morning). The lamps follow the sun.
const TRIP := ["rathole", "coal", "overland"]
## lines with day and night legs whose overnight run sets out and arrives in daylight: the lamps go by the sun
const LAMPS := ["limiteds"]
## lines on a running clock (the cable car goes round and round, no legs): a run starts at a random hour (morning,
## midday, afternoon, golden hour, dusk or night) and the clock runs on at CLOCK_RATE times real time
const CLOCK := ["sanfrancisco", "lisboa", "london", "gotthard", "chicago", "cologne"]
const CLOCK_RATE := 12.0
const CLOCK_STARTS := [[7.4, 1.0], [10.0, 1.2], [13.0, 1.2], [15.5, 1.2], [17.9, 1.0], [19.4, 0.8], [21.5, 0.8]]
## a line's own timetable of start hours (hour, weight): the London commuter line runs from the first train before dawn
## through the rush hours to the last train after midnight
const CLOCK_STARTS_BY := {"cologne": [[6.6, 0.9], [8.4, 1.2], [10.4, 1.1], [12.4, 1.1], [14.4, 1.1], [16.4, 1.1], [17.9, 1.1], [20.2, 0.7], [22.0, 0.5]], "chicago": [[6.8, 0.8], [8.6, 1.1], [11.0, 1.1], [14.0, 1.1], [16.6, 1.1], [18.3, 1.2], [20.0, 1.0], [22.3, 0.9], [0.3, 0.4]], "gotthard": [[7.2, 1.0], [9.2, 1.1], [11.2, 1.1], [13.2, 1.1], [15.2, 1.1], [17.2, 1.0], [18.4, 0.7], [20.6, 0.4]], "london": [[5.6, 0.7], [7.8, 1.2], [10.5, 0.9], [13.5, 0.9], [16.0, 0.9], [17.8, 1.2], [19.6, 1.0], [21.4, 1.0], [23.2, 0.8], [0.4, 0.5]]}
const Weather := preload("res://scripts/weather.gd")
# progress along the leg (0 at the first station, 1 at the last) -> hour of day (past 24 = next morning)
const KEYS := {
	"highlands": {
		"day": [[0.0, 10.25], [0.5, 13.5], [0.8, 17.6], [1.0, 19.9]],   # the Jacobite: away at a quarter past ten
		"night": [[0.0, 19.6], [0.15, 20.8], [0.4, 24.0], [0.75, 28.2], [1.0, 30.25]],
	},
	# out of Chicago: by day, in after dark; or overnight as in 1938, away in the afternoon and in the next morning
	"limiteds": {
		"day": [[0.0, 7.6], [0.4, 12.5], [0.7, 17.0], [0.86, 18.9], [1.0, 20.6]],
		"night": [[0.0, 15.75], [0.17, 18.8], [0.3, 20.5], [0.62, 28.6], [0.7, 30.0], [1.0, 32.4]],
	},
	# Daban, over the pass to the mine and back: out in the morning and home at sunset, or out at dusk and home after sunrise
	"coal": {
		"day": [[0.0, 7.2], [0.08, 7.8], [0.5, 10.5], [1.0, 13.5], [1.5, 16.6], [1.9, 18.6], [2.0, 19.4]],
		"night": [[0.0, 17.7], [0.08, 18.4], [0.5, 21.5], [1.0, 26.0], [1.5, 29.6], [1.75, 30.6], [2.0, 32.0]],
	},
	# out of Cheyenne at breakfast, Ogden at sunset, home through the night; or away at dusk, Ogden at breakfast, home by noon
	"overland": {
		"day": [[0.0, 7.2], [0.06, 7.8], [0.5, 12.5], [0.8, 16.4], [1.0, 18.4], [1.3, 20.2], [2.0, 22.5]],
		"night": [[0.0, 17.5], [0.06, 18.0], [0.2, 19.2], [0.5, 24.5], [0.76, 30.2], [1.0, 32.5], [2.0, 36.0]],
	},
	"rathole": {
		"day": [[0.0, 7.0], [0.07, 7.6], [0.5, 12.5], [1.0, 18.3], [1.5, 20.4], [2.0, 22.2]],
		"night": [[0.0, 17.6], [0.07, 18.3], [0.5, 24.5], [1.0, 30.6], [1.5, 32.0], [2.0, 33.4]],
	},
}
## lines that keep a timetable over several days (the Indian Pacific): [stations passed (1.5 = halfway from the second to
## the third), hour] along the leg, "day" the run out and "night" the run back; hours past 24 are the next day. The clock
## stands still at a station and runs with the train between them; the nights go by quicker than the days.
const TIMETABLE := {
	"indianpacific": {
		"day": [[0.0, 7.2], [1.0, 12.0], [2.0, 18.45], [2.12, 20.0], [2.5, 29.4], [3.0, 35.0], [4.0, 42.5], [4.1, 44.0], [4.34, 53.7], [4.5, 54.4], [5.0, 55.4]],
		"night": [[0.0, 14.8], [0.45, 18.4], [0.88, 29.6], [1.0, 30.7], [2.0, 39.2], [2.5, 42.7], [2.9, 53.6], [3.0, 54.7], [4.0, 60.5], [5.0, 65.2]],
	},
	# the Super Chief, about 1950: away from Chicago at seven in the evening, in at Los Angeles on the second morning
	"superchief": {
		"day": [[0.0, 19.0], [0.3, 21.5], [1.0, 26.1], [1.14, 29.6], [1.3, 31.5], [1.58, 36.2], [2.0, 41.0], [2.2, 42.7], [2.36, 43.4], [2.46, 45.5], [2.58, 53.0], [2.75, 54.8], [3.0, 56.5]],
		"night": [[0.0, 19.0], [0.12, 21.0], [0.36, 28.0], [0.46, 30.4], [0.7, 33.0], [1.0, 36.0], [1.42, 41.0], [1.7, 43.2], [2.0, 51.0], [2.3, 54.0], [2.5, 55.5], [3.0, 61.5]],
	},
	# the Central Pacific in the 1870s: over the Sierra by daylight, the desert by night, along the Great Salt Lake in the
	# afternoon; and back the same way about, two days either way
	"pacific": {
		"day": [[0.0, 7.0], [1.0, 10.5], [1.55, 14.0], [2.0, 16.25], [3.0, 18.5], [3.12, 20.2], [3.5, 29.2], [4.0, 33.0], [4.6, 38.5], [5.0, 41.6]],
		"night": [[0.0, 7.25], [0.4, 10.0], [1.0, 14.5], [1.5, 18.2], [1.62, 20.2], [1.88, 29.0], [2.0, 30.5], [3.0, 33.0], [3.5, 36.0], [4.0, 38.75], [5.0, 42.0]],
	},
	# Hayabusa 5, the 8:18 from Tokyo, as JR East's timetable has it; and the evening train back, in after dark
	"tohoku": {
		"day": [[0.0, 8.3], [1.0, 9.8], [2.0, 10.47], [3.0, 11.27], [4.0, 12.25]],
		"night": [[0.0, 17.42], [1.0, 18.39], [2.0, 19.22], [3.0, 19.88], [4.0, 21.38]],
	},
	# the ten o'clock from King's Cross, and from Edinburgh the other way
	"scotsman": {
		"day": [[0.0, 10.0], [1.0, 12.75], [2.0, 14.5], [3.0, 17.0]],
		"night": [[0.0, 10.0], [1.0, 12.5], [2.0, 14.25], [3.0, 17.0]],
	},
	# the Rocky Mountaineer, travelling by daylight: these leave out the night in Kamloops (SLEEP)
	"mountain": {
		"day": [[0.0, 8.0], [1.0, 18.25], [2.0, 26.0], [3.0, 28.25]],
		"night": [[0.0, 8.0], [1.0, 9.75], [2.0, 18.25], [3.0, 28.5]],
	},
}
## a line whose passengers spend a night in a hotel on the way: the station, and the hours the clock runs on while the
## train stands there (SLEEP_T seconds, from the last passenger off to the first one on)
const SLEEP := {"mountain": [1, 12.75]}
const SLEEP_T := 9.0
static var slept := 0.0       # 0 before the night in the hotel .. 1 the next morning
static var asleep := false    # the night is passing
## timetable lines under the southern sky (the sun in the north at noon)
const SOUTH := ["indianpacific"]
## timetable lines laid out running west along +x (z is north): the sun goes round the other way, and the HUD turns the map
const WEST := ["superchief", "coal", "overland"]
## clock lines laid out running south along +x (z is west)
const SOUTHWARD := ["gotthard", "rathole"]
## timetable lines laid out running north along +x (z is east)
const NORTHWARD := ["tohoku"]
static var stns: Array = []       # a timetable line's stations as [middle, how far past it the train's front stops]
static var stops: Array = []      # where the train's front stops at each, on this leg
static var table: Array = []      # the leg's timetable as [progress 0..1, hour]
## lines whose nights are lifted (0..1): brighter ambient, moon and fill, a lighter night sky
const NIGHT_LIFT := {"tohoku": 1.4, "cologne": 1.3, "lisboa": 0.8, "chicago": 0.9, "london": 1.0, "rathole": 1.7, "overland": 1.6, "coal": 1.4, "sanfrancisco": 0.3, "indianpacific": 1.0, "mountain": 1.0, "highlands": 2.0, "limiteds": 1.4, "superchief": 1.4, "pacific": 1.5, "gotthard": 1.4}
const RISE := 6.0
const SET := 19.0
const SET_BY := {"superchief": 20.3}   # high summer: the evening train sets out in golden light

static func roll(route: String) -> void:
	mode = ""
	route_id = route
	table = []
	slept = 0.0
	asleep = false
	if TIMETABLE.has(route):
		mode = "day"
		hour_now = TIMETABLE[route].day[0][1]
		return
	if route in CLOCK:
		mode = "clock"
		if force.begins_with("h"):   # tests: "h17.5" starts at half past five
			clock = force.substr(1).to_float()
			return
		var starts: Array = CLOCK_STARTS_BY.get(route, CLOCK_STARTS)
		var tot := 0.0
		for c in starts:
			tot += float(c[1])
		var r := randf() * tot
		for c in starts:
			r -= float(c[1])
			if r <= 0.0:
				clock = fposmod(float(c[0]) + randf_range(-0.3, 0.3), 24.0)
				break
		return
	if not route in ROUTES:
		return
	var k: Dictionary = KEYS[route]
	ret = false
	mode = force if k.has(force) else ("day" if randf() < (0.7 if route in TRIP else 0.5) else "night")

static func active() -> bool:
	return mode != ""

static func is_night_leg() -> bool:
	return mode == "night"

## is it dark now (headlights on)?
static func dark() -> bool:
	if trip() or timed() or route_id in LAMPS:
		return _elev(hour_now) < 0.03
	return mode == "night" or (mode == "clock" and _elev(clock) < 0.03)

## the lamps go on and off with the sun on this line (a running clock, or the Rathole)
static func lamps_follow() -> bool:
	return mode == "clock" or trip() or timed() or (route_id in LAMPS and mode != "")

static func timed() -> bool:
	return TIMETABLE.has(route_id) and mode != ""

## the leg's timetable, from station numbers to progress along the line
static func _lay_table() -> void:
	table = []
	stops = []
	for q in stns:
		stops.append(float(q[0]) + (float(q[1]) if mode == "day" else -float(q[1])))
	var n := stops.size()
	var a: float = stops[0]
	var span: float = float(stops[n - 1]) - a
	for k in TIMETABLE[route_id][mode]:
		var u: float = k[0] if mode == "day" else n - 1 - float(k[0])
		var i := clampi(int(u), 0, n - 2)
		var f: float = (lerpf(stops[i], stops[i + 1], u - i) - a) / span
		table.append([f if mode == "day" else 1.0 - f, k[1]])

## when the train is due at station i on this leg: "Day 2, 11:00 am", or "12:45 pm" on a line that takes one day
static func due(i: int) -> String:
	if stops.is_empty() or not (timed() or KEYS.has(route_id)):
		return ""
	var a: float = stops[0]
	var f: float = (float(stops[i]) - a) / (float(stops[stops.size() - 1]) - a)
	var out := mode == "day"
	if KEYS.has(route_id) and LR.game != null and LR.jobs != null:   # its day and night legs run either way: from the end the train set out from, to where its front stops
		out = LR.game.dir > 0
		f = clampf((float(LR.jobs.st_front(LR.world.stations[i])) - a) / (float(stops[stops.size() - 1]) - a), 0.0, 1.0)
	var h := _hour_at(f if out else 1.0 - f)
	if SLEEP.has(route_id):   # after the night in the hotel
		var k: int = SLEEP[route_id][0]
		if (i > k and mode == "day") or (i < k and mode == "night"):
			h += float(SLEEP[route_id][1])
	return clock_text(h)

## the passengers go to their hotel here (and the night hasn't passed yet)
static func sleeps_at(i: int) -> bool:
	return SLEEP.has(route_id) and SLEEP[route_id][0] == i and slept == 0.0 and not asleep

static func clock_text(h: float) -> String:
	var m := int(round(h * 12.0)) * 5   # to the nearest five minutes
	var hh := (m / 60) % 24
	var t := "%d:%02d %s" % [12 if hh % 12 == 0 else hh % 12, m % 60, "am" if hh < 12 else "pm"]
	return "Day %d, %s" % [m / 1440 + 1, t] if route_id in ["indianpacific", "mountain", "superchief", "pacific"] else t

static func trip() -> bool:
	return route_id in TRIP and mode != ""

## the clock lines' clock runs on with the game
static func tick(dt: float) -> void:
	if mode == "clock":
		clock = fmod(clock + dt * CLOCK_RATE / 3600.0, 24.0)
	if asleep:
		slept = minf(slept + dt / SLEEP_T, 1.0)
		if slept >= 1.0:
			asleep = false

var base := {}   # the route's own fine-day colours
var hour := 12.0
var p0 := 0.0
var p1 := 1.0

func setup(world: Node) -> void:
	RenderingServer.global_shader_parameter_set("night_k", 0.0)
	if not active():
		return
	var s: Dictionary = world.sc.sky
	base = {"top": LRData.lin(s.top), "hor": LRData.lin(s.hor), "gnd": LRData.lin(s.gnd), "sunC": LRData.lin(s.sunC),
		"sun_e": world.sun_energy, "fill_e": world.fill_energy, "amb": world.amb_base, "fog": world.fog_col}
	var st: Array = world.stations
	if trip():   # from the yard to the port's cranes
		p0 = 0.0
		p1 = maxf(float(world.sites.load.c), float(world.sites.unload.c))   # the far end: the wharf, or the mine
	elif st.size() >= 2:
		p0 = float(st[0].s)
		p1 = float(st[st.size() - 1].s)
	stns = []
	stops = []
	for q in st:
		stns.append([float(q.s), float(q.PL) / 2.0 - 4.0])
	if not timed():
		for q in st:
			stops.append(float(q.s))
	else:
		_lay_table()
		p0 = stops[0]
		p1 = stops[stops.size() - 1]
	apply(world, p0)

static func _hour_at(f: float) -> float:
	if mode == "clock":
		return clock
	var k: Array = table if timed() else KEYS[route_id][mode]
	f = clampf(f, 0.0, 2.0 if trip() else 1.0)
	for i in k.size() - 1:
		if f <= k[i + 1][0]:
			var t: float = (f - k[i][0]) / (k[i + 1][0] - k[i][0])
			return lerpf(k[i][1], k[i + 1][1], t)
	return k[k.size() - 1][1]

## the sun's height: 1 at noon, 0 on the horizon, negative at night
static func _elev(h: float) -> float:
	h = fmod(h, 24.0)
	var dusk_h: float = SET_BY.get(route_id, SET)
	if h >= RISE and h <= dusk_h:
		return sin(PI * (h - RISE) / (dusk_h - RISE))
	var n := (h - dusk_h) if h > dusk_h else (h + 24.0 - dusk_h)
	return -sin(PI * n / (24.0 - (dusk_h - RISE)))

## the next leg, back the other way: the other kind of run, the clock running from the other end of the line
func next_leg(world: Node, s: float) -> void:
	if not active():
		return
	mode = "night" if mode == "day" else "day"
	var t := p0
	p0 = p1
	p1 = t
	slept = 0.0
	asleep = false
	if timed():
		_lay_table()
		p0 = stops[0] if mode == "day" else stops[stops.size() - 1]
		p1 = stops[stops.size() - 1] if mode == "day" else stops[0]
	apply(world, s)

func apply(world: Node, s: float) -> void:
	if not active():
		return
	var f := (s - p0) / (p1 - p0) if absf(p1 - p0) > 1.0 else 0.0   # (p1 < p0 on a leg run back down the line)
	if trip():
		f = clampf(2.0 - f, 1.0, 2.0) if ret else clampf(f, 0.0, 1.0)
	hour = clock if mode == "clock" else _hour_at(f)
	if SLEEP.has(route_id) and slept > 0.0:
		hour += float(SLEEP[route_id][1]) * smoothstep(0.0, 1.0, slept)
	hour_now = hour
	var e := _elev(hour)
	var morning := fmod(hour, 24.0) < 12.0
	# the low sun sits ahead of the train, to the right, whether rising or setting; it climbs high to the south by day
	var az := lerpf(0.55, 2.4, clampf(e, 0.0, 1.0)) * (1.0 if morning else 1.0)
	var el := maxf(e, -0.25) * 1.15
	var d := Vector3(cos(az) * cos(el), sin(el), -sin(az) * cos(el) * 0.6 + 0.35).normalized()
	if mode == "clock":   # the real sun: rising in the east, south at noon, setting in the west (x east, z south)
		var th := (fmod(hour, 24.0) - 6.0) / 12.0 * PI
		d = Vector3(cos(th) * cos(el), sin(el), sin(th) * cos(el) * 0.8 + 0.25).normalized()
		if route_id in SOUTHWARD:
			d = Vector3(d.z, d.y, -d.x)
	if timed():   # the same, north at noon under the southern sky
		var th := (fmod(hour, 24.0) - 6.0) / 13.0 * PI
		d = Vector3(cos(th) * cos(el), sin(el), (sin(th) * cos(el) * 0.8 + 0.25) * (-1.0 if route_id in SOUTH else 1.0)).normalized()
		if route_id in WEST:
			d = Vector3(-d.x, d.y, -d.z)
		elif route_id in NORTHWARD:
			d = Vector3(-d.z, d.y, d.x)
	# colours: day, golden hour, dusk, night
	var dull := maxf(float(Weather.cur.cloud), float(Weather.cur.fog))   # under cloud there's no golden hour, a dim grey dusk
	var gold := (clampf(1.0 - absf(e) / 0.28, 0.0, 1.0) if e > -0.05 else 0.0) * (1.0 - 0.85 * dull)
	var dusk := clampf(1.0 - absf(e + 0.06) / 0.14, 0.0, 1.0) * (1.0 - 0.5 * dull)
	var night := clampf((-e - 0.04) / 0.16, 0.0, 1.0)
	var city := route_id == "london" or route_id == "chicago"   # London's night sky glows orange with the streetlights below it
	var lift: float = NIGHT_LIFT.get(route_id, 0.0)   # how much a line's night is lifted so the scenery stays readable
	var top: Color = base.top.lerp(Color(0.18, 0.26, 0.48), gold * 0.6).lerp(Color(0.1, 0.12, 0.3), dusk).lerp(Color(0.09, 0.085, 0.12) if city else Color(0.012, 0.018, 0.045).lerp(Color(0.05, 0.07, 0.13), lift), night)
	var hor: Color = base.hor.lerp(Color(1.0, 0.55, 0.28), gold * 0.85).lerp(Color(0.55, 0.32, 0.4), dusk).lerp(Color(0.34, 0.22, 0.15) if city else Color(0.03, 0.045, 0.09).lerp(Color(0.1, 0.12, 0.18), lift), night)
	var sunc: Color = base.sunC.lerp(Color(1.0, 0.55, 0.25), gold).lerp(Color(1.0, 0.35, 0.2), dusk)
	var gnd: Color = base.gnd.lerp(Color(0.05, 0.05, 0.07), night)
	var sun_k := clampf(e / 0.12, 0.0, 1.0)
	var moon := night
	world.sun_dir_now = d if e > -0.02 else Vector3(-0.35, 0.75, 0.45).normalized()
	var ld: Vector3 = world.sun_dir_now
	world.sun.transform = Transform3D(Basis.looking_at(-ld, Vector3.UP if absf(ld.y) < 0.99 else Vector3.FORWARD), Vector3.ZERO)
	world.sun.light_color = sunc.linear_to_srgb() if e > -0.02 else Color(0.62, 0.7, 0.95)
	world.sun_energy = base.sun_e * (sun_k * (1.0 - 0.35 * gold) + moon * (0.12 + 0.2 * lift))
	world.fill_energy = base.fill_e * (1.0 - (0.75 - 0.4 * lift) * night)
	var glow: float = (0.3 if mode == "clock" else (0.34 if trip() else 0.0)) + 0.36 * lift   # a city's own light: the streets never go fully dark
	world.amb_base = base.amb * (1.0 - (0.72 - glow) * night - 0.2 * dusk)
	world.fog_col = (hor * lerpf(0.9, 1.0, dull)).linear_to_srgb()
	world.amb_col = (top * 0.55 + hor * 0.45).linear_to_srgb()
	world.set_tunnel(world.tunnel_k)   # pushes the energies, ambient and haze colour
	for m in [world.psm]:
		m.set_shader_parameter("top", Mats.v(top))
		m.set_shader_parameter("hor", Mats.v(hor))
		m.set_shader_parameter("gnd", Mats.v(gnd))
		m.set_shader_parameter("sun_dir", d)
		m.set_shader_parameter("sun_col", Mats.v(sunc) * 3.1 * (0.25 + 0.75 * sun_k) * (1.0 - 0.5 * dull))
		m.set_shader_parameter("night", night)
		m.set_shader_parameter("sun_vis", clampf((e + 0.03) / 0.05, 0.0, 1.0))
	var others: Array = Mats.water_mats.duplicate()
	if world.smoke_mat:
		others.append(world.smoke_mat)
	for m in others:
		if is_instance_valid(m):
			m.set_shader_parameter("sky_top", Mats.v(top))
			m.set_shader_parameter("sky_hor", Mats.v(hor))
			m.set_shader_parameter("sun_dir", d)
			m.set_shader_parameter("sun_col", Mats.v(sunc) * 3.1 * sun_k)
	Mats.set_env(Mats.v(top), Mats.v(hor), d, Mats.v(sunc) * 3.1 * sun_k)
	night_now = night
	RenderingServer.global_shader_parameter_set("night_k", night)
