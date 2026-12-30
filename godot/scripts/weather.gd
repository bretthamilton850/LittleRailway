extends Node
## Weather that changes while you drive. Each line has its own climate (CLIMATE): how often it is fine, wet, snowy,
## stormy, misty or in thick fog, and how long a spell lasts; some lines change along the way (ZONES: rain on the
## coast at Vancouver and snow up in the Rockies, snow round Sekigahara on the Tōkaidō). When a spell ends the next
## is picked from the climate and from what usually follows what (AFF: a storm grows out of rain or a hot fine day and
## dies back to rain, thick fog thickens out of mist and thins back to it), and the weather blends across to it over a
## minute or so: the sky greys, the sun dims, the drops thicken, the haze closes in.
## Everything that shows the weather reads `cur`, the blended mix: cloud, rain, snow, storm (thunder and a darker
## sky) and fog (.5 a mist of a couple of hundred metres, 1 thick fog of a few dozen).
## The drops and flakes are drawn entirely on the graphics chip: each one's place comes from the time and its own
## random seed, wrapped round the camera, so nothing is moved from script each frame.

# each kind of weather as a mix
const MIX := {
	"fine": {"cloud": 0.0, "rain": 0.0, "snow": 0.0, "storm": 0.0, "fog": 0.0},
	"rain": {"cloud": 1.0, "rain": 1.0, "snow": 0.0, "storm": 0.0, "fog": 0.15},
	"snow": {"cloud": 1.0, "rain": 0.0, "snow": 1.0, "storm": 0.0, "fog": 0.22},
	"storm": {"cloud": 1.0, "rain": 1.0, "snow": 0.0, "storm": 1.0, "fog": 0.1},
	"fog": {"cloud": 0.85, "rain": 0.0, "snow": 0.0, "storm": 0.0, "fog": 0.55},
	"thick": {"cloud": 1.0, "rain": 0.0, "snow": 0.0, "storm": 0.0, "fog": 1.0},
}
# how often each kind comes up on each line (relative), and how long a spell lasts (seconds)
const CLIMATE := {
	# Vancouver Island: grey and wet off the Pacific, sea fog in the valleys, now and then snow up in the forest
	"logging": {"w": {"fine": 0.33, "rain": 0.34, "storm": 0.03, "fog": 0.16, "thick": 0.08, "snow": 0.04}, "dur": [180, 420]},
	# Vancouver to Banff: coastal rain and fog at the start, snow once up in the mountains (ZONES)
	"mountain": {"w": {"fine": 0.5, "snow": 0.16, "rain": 0.18, "storm": 0.05, "fog": 0.09, "thick": 0.02}, "dur": [130, 300]},
	# London to Edinburgh: changeable, showers, haar (sea mist) along the coast (ZONES), a little snow
	"scotsman": {"w": {"fine": 0.52, "rain": 0.28, "fog": 0.1, "thick": 0.02, "snow": 0.04, "storm": 0.04}, "dur": [130, 300]},
	# the Pilbara: dry and clear for long spells, now and then a summer thunderstorm
	"mining": {"w": {"fine": 0.86, "storm": 0.08, "rain": 0.04, "fog": 0.02}, "dur": [300, 700]},
	# Inner Mongolia, late in the year: cold, dry and bright, snow over the pass
	"coal": {"w": {"fine": 0.66, "snow": 0.2, "rain": 0.04, "fog": 0.07, "storm": 0.0, "thick": 0.03}, "dur": [180, 420]},
	# the West Highlands: wet, mist down on the hills, thick fog, a little snow; mist more likely by night and at dawn
	"highlands": {"w": {"fine": 0.25, "rain": 0.36, "fog": 0.16, "thick": 0.1, "snow": 0.07, "storm": 0.04}, "dur": [160, 380], "night_fog": 1.8},
	# Chicago to Los Angeles: storms on the plains, snow on Raton and round Flagstaff, dry in the deserts, haze in California
	"superchief": {"w": {"fine": 0.7, "rain": 0.11, "storm": 0.08, "fog": 0.06, "thick": 0.01, "snow": 0.04}, "dur": [120, 280], "night_fog": 1.2},
	# Sacramento to Promontory: dry summers, snow on the Sierra, hardly a cloud over the Nevada desert, now and then thunder
	"pacific": {"w": {"fine": 0.72, "rain": 0.09, "storm": 0.05, "fog": 0.05, "thick": 0.01, "snow": 0.08}, "dur": [120, 280], "night_fog": 1.0},
	# Chicago to Washington or New York: changeable, summer storms on the plains, mist in the river valleys and the hills
	"limiteds": {"w": {"fine": 0.56, "rain": 0.2, "storm": 0.08, "fog": 0.09, "thick": 0.02, "snow": 0.05}, "dur": [140, 320], "night_fog": 1.4},
	# Sydney: mostly fine, summer storms, harbour fog some mornings
	"sydney": {"w": {"fine": 0.64, "rain": 0.17, "storm": 0.08, "fog": 0.07, "thick": 0.04}, "dur": [200, 460]},
	# the Tōkaidō: rain, summer storms; snow only round Sekigahara (ZONES)
	"shinkansen": {"w": {"fine": 0.55, "rain": 0.25, "storm": 0.06, "snow": 0.06, "fog": 0.05, "thick": 0.03}, "dur": [150, 330]},
	# Melbourne: four seasons in one day; short spells
	"melbourne": {"w": {"fine": 0.48, "rain": 0.28, "storm": 0.05, "fog": 0.12, "thick": 0.07}, "dur": [90, 240]},
	# San Francisco: the fog rolling in through the Golden Gate (mist and thick fog, likelier at night and in the
	# morning), winter rain, hardly ever a storm, never snow
	"sanfrancisco": {"w": {"fine": 0.42, "fog": 0.26, "thick": 0.16, "rain": 0.14, "storm": 0.02}, "dur": [150, 360], "night_fog": 1.7},
	# Lisbon: sunny, showers off the Atlantic in winter, mist on the Tagus some mornings; never snow
	"lisboa": {"w": {"fine": 0.72, "rain": 0.15, "storm": 0.03, "fog": 0.08, "thick": 0.02}, "dur": [160, 380], "night_fog": 1.4},
	# Los Angeles to Long Beach: dry and sunny, the marine layer rolling in off the harbour at night and in the morning
	# (mist and fog, thicker by the port), now and then winter rain, hardly ever a storm, never snow
	# London: changeable, showers and drizzle more often than not, mist in the river valley at night, a little snow in winter
	# Chicago: all four seasons' weather, snow off the lake, summer storms
	"chicago": {"w": {"fine": 0.52, "rain": 0.18, "snow": 0.14, "storm": 0.08, "fog": 0.06, "thick": 0.02}, "dur": [170, 400]},
	"london": {"w": {"fine": 0.42, "rain": 0.32, "fog": 0.12, "thick": 0.04, "storm": 0.05, "snow": 0.05}, "dur": [170, 400], "night_fog": 1.6},
	# Paris to the Alps: changeable over the farmland, snow in the mountains, valley mist in the mornings and at night
	# Zurich to Lugano: grey and wet north of the Alps, snow round the summit, sunny in Ticino
	"gotthard": {"w": {"fine": 0.55, "rain": 0.2, "fog": 0.09, "thick": 0.02, "storm": 0.05, "snow": 0.09}, "dur": [130, 300], "night_fog": 1.3},
	# Tokyo to Hokkaido in spring: fine and showery in the south, snow in the mountains and beyond the strait
	"tohoku": {"w": {"fine": 0.58, "rain": 0.17, "fog": 0.07, "thick": 0.02, "storm": 0.04, "snow": 0.12}, "dur": [140, 320], "night_fog": 1.2},
	"cologne": {"w": {"fine": 0.5, "rain": 0.27, "fog": 0.1, "thick": 0.02, "storm": 0.06, "snow": 0.05}, "dur": [150, 340], "night_fog": 1.4},
	"tgvalpes": {"w": {"fine": 0.5, "rain": 0.24, "fog": 0.1, "thick": 0.03, "storm": 0.05, "snow": 0.08}, "dur": [180, 420], "night_fog": 1.4},
	# Perth to Sydney: mostly fine and dry, winter rain at the ends, summer storms, mist in the mountains; never snow
	"indianpacific": {"w": {"fine": 0.8, "rain": 0.09, "storm": 0.04, "fog": 0.06, "thick": 0.01}, "dur": [110, 260], "night_fog": 1.2},
	# Ohio to Tennessee: summer showers and thunder, mist in the river valleys and the gorges, a little snow in winter
	# Wyoming and Utah: dry and windy, thunder on the plains in summer, snow on Sherman Hill and in the Wasatch, little fog
	"overland": {"w": {"fine": 0.62, "rain": 0.12, "fog": 0.04, "thick": 0.01, "storm": 0.08, "snow": 0.13}, "dur": [170, 400], "night_fog": 1.2},
	"rathole": {"w": {"fine": 0.52, "rain": 0.22, "fog": 0.11, "thick": 0.03, "storm": 0.08, "snow": 0.04}, "dur": [170, 400], "night_fog": 1.7},
}
# along some lines the climate changes: [from, to] as a share of the way along, and what to multiply the odds by
const ZONES := {
	"coal": [[0.0, 0.2, {"snow": 0.5}], [0.25, 0.7, {"snow": 1.8, "rain": 0.3}]],
	"mountain": [[0.0, 0.22, {"snow": 0.0, "rain": 2.0, "fog": 1.6}], [0.22, 0.5, {"snow": 0.0, "rain": 0.35, "fog": 0.2, "thick": 0.0, "fine": 1.4}], [0.5, 1.0, {"snow": 1.6, "rain": 0.5}]],
	"superchief": [[0.0, 0.42, {"snow": 0.0, "storm": 1.5}], [0.42, 0.54, {"snow": 2.0}], [0.54, 0.74, {"rain": 0.2, "fog": 0.0, "thick": 0.0, "snow": 0.0}], [0.74, 0.8, {"snow": 2.0}], [0.8, 0.9, {"rain": 0.1, "fog": 0.0, "thick": 0.0, "snow": 0.0, "storm": 0.3}], [0.9, 1.0, {"snow": 0.0, "storm": 0.2}]],
	"pacific": [[0.0, 0.28, {"snow": 0.0, "fog": 1.4}], [0.28, 0.5, {"snow": 3.0, "rain": 0.6}], [0.55, 0.86, {"rain": 0.3, "fog": 0.0, "thick": 0.0, "snow": 0.2}], [0.86, 1.0, {"fog": 0.6, "snow": 0.4}]],
	"limiteds": [[0.0, 0.4, {"storm": 1.8, "fog": 0.6}], [0.55, 0.85, {"fog": 1.8, "storm": 0.5}]],
	"scotsman": [[0.62, 0.9, {"fog": 2.0}], [0.0, 0.5, {"snow": 0.4}]],
	"shinkansen": [[0.0, 0.62, {"snow": 0.0}], [0.62, 0.82, {"snow": 5.0, "fog": 1.5}], [0.82, 1.0, {"snow": 0.0}]],
	"logging": [[0.0, 0.5, {"snow": 0.0}]],
	"london": [[0.38, 0.62, {"fog": 1.8, "thick": 2.0}]],
	"gotthard": [[0.0, 0.3, {"snow": 0.1}], [0.3, 0.6, {"snow": 2.5, "rain": 0.6}], [0.6, 1.0, {"snow": 0.0, "rain": 0.5, "fog": 0.3, "thick": 0.0}]],
	"tohoku": [[0.0, 0.3, {"snow": 0.0}], [0.3, 0.52, {"snow": 0.4}], [0.53, 0.72, {"snow": 5.0, "rain": 0.3, "storm": 0.0}], [0.72, 1.0, {"snow": 1.6, "storm": 0.3}]],
	"cologne": [[0.0, 0.18, {"snow": 0.1}], [0.2, 0.85, {"snow": 1.6, "fog": 1.4}], [0.87, 1.0, {"snow": 0.1}]],   # snow and mist on the hills, rarely down by the rivers
	"tgvalpes": [[0.0, 0.5, {"snow": 0.15}], [0.62, 1.0, {"snow": 5.0, "rain": 0.35, "fine": 0.8}]],
	"indianpacific": [[0.12, 0.5, {"rain": 0.15, "storm": 0.5, "fog": 0.0, "thick": 0.0}], [0.68, 0.84, {"rain": 0.3, "fog": 0.0, "thick": 0.0}], [0.84, 0.94, {"fog": 3.0, "rain": 1.6}]],
	"overland": [[0.12, 0.3, {"snow": 1.8, "storm": 1.4}], [0.36, 0.72, {"rain": 0.4, "snow": 0.3, "fog": 0.0, "thick": 0.0}], [0.78, 0.95, {"snow": 1.6, "fog": 1.8}]],
	"rathole": [[0.3, 0.42, {"fog": 1.8}], [0.66, 0.8, {"fog": 2.0}]],
}
# what tends to follow what
const AFF := {
	"fine": {"fine": 0.8, "rain": 1.0, "snow": 1.0, "storm": 0.7, "fog": 1.0, "thick": 0.0},
	"rain": {"fine": 1.0, "rain": 0.3, "snow": 0.6, "storm": 1.0, "fog": 0.7, "thick": 0.15},
	"snow": {"fine": 0.8, "rain": 0.5, "snow": 0.3, "storm": 0.0, "fog": 0.8, "thick": 0.3},
	"storm": {"fine": 0.6, "rain": 1.6, "snow": 0.0, "storm": 0.1, "fog": 0.2, "thick": 0.0},
	"fog": {"fine": 1.2, "rain": 0.6, "snow": 0.4, "storm": 0.0, "fog": 0.25, "thick": 1.6},
	"thick": {"fine": 0.3, "rain": 0.2, "snow": 0.2, "storm": 0.0, "fog": 2.2, "thick": 0.2},
}
const NAMES := {"fine": "Fine", "rain": "Rain", "snow": "Snow", "storm": "Thunderstorm", "fog": "Fog", "thick": "Thick fog"}
const NEWS := {
	"fine": "The weather is clearing",
	"rain": "Rain is setting in",
	"snow": "It's starting to snow",
	"storm": "A thunderstorm is building",
	"fog": "Mist is coming down",
	"thick": "Thick fog: watch the signals and stations",
}

static var kind := "fine"     # the weather it is heading for (or has reached)
static var force := ""        # tests can pin the weather (it then stays put)
static var route := ""
static var cur := {"cloud": 0.0, "rain": 0.0, "snow": 0.0, "storm": 0.0, "fog": 0.0}
static var wet_now := 0.0     # the ground and buildings: wet lingers after the rain, snow lies a while
static var snow_now := 0.0

static func _pick(from: String, f: float, night: float, first: bool) -> String:
	var c: Dictionary = CLIMATE.get(route, {"w": {"fine": 1.0}})
	var w: Dictionary = c.w.duplicate()
	for z in ZONES.get(route, []):
		if f >= float(z[0]) and f <= float(z[1]):
			for k in z[2]:
				w[k] = float(w.get(k, 0.0)) * float(z[2][k])
	if c.has("night_fog"):
		for k in ["fog", "thick"]:
			w[k] = float(w.get(k, 0.0)) * lerpf(1.0, float(c.night_fog), night)
	var tot := 0.0
	var ws := {}
	for k in w:
		var x := float(w[k]) * (1.0 if first else float(AFF[from].get(k, 0.0)))
		if first and k == "thick":
			x *= 0.5
		if x > 0.0:
			ws[k] = x
			tot += x
	if tot <= 0.0:
		return "fine"
	var r := randf() * tot
	for k in ws:
		r -= ws[k]
		if r <= 0.0:
			return k
	return ws.keys()[0]

static func _odds_here(k: String, f: float) -> float:
	var c: Dictionary = CLIMATE.get(route, {"w": {"fine": 1.0}})
	var x := float(c.w.get(k, 0.0)) if k != "fine" else 1.0
	for z in ZONES.get(route, []):
		if f >= float(z[0]) and f <= float(z[1]):
			x *= float(z[2].get(k, 1.0))
	return x

## the weather at the start of a run
static func roll(r: String) -> String:
	route = r
	kind = force if force != "" else _pick("fine", 0.0, 0.0, true)
	cur = MIX[kind].duplicate()
	wet_now = _wet_target()
	snow_now = cur.snow * 0.85
	return kind

static func is_bad() -> bool:
	return cur.cloud > 0.3 or cur.fog > 0.25

## how far you can see, as a share of a fine day
static func vis_k() -> float:
	var v := 1.0 - 0.5 * maxf(cur.rain, cur.snow)
	return minf(v, 1.0 - 0.82 * pow(cur.fog, 0.4))

## how dark it is under the weather, for the headlights
static func gloom() -> float:
	return clampf(0.25 * maxf(cur.rain, cur.snow) + 0.2 * cur.storm + 0.6 * pow(cur.fog, 1.3), 0.0, 0.7)

static func _wet_target() -> float:
	return maxf(cur.rain * (0.8 + 0.2 * cur.storm), cur.fog * 0.3)

static func _mix(a: int, b: int, t: float) -> int:
	var ca := LRData.col(a)
	var cb := LRData.col(b)
	var c := ca.lerp(cb, t)
	return (int(c.r8) << 16) | (int(c.g8) << 8) | int(c.b8)

## the weather laid over a fine day's light (linear colours and energies in, the same out)
static func tint(b: Dictionary) -> Dictionary:
	var o := b.duplicate()
	var greys := [
		[cur.rain * (1.0 - cur.storm), Color(0x6b737eff), Color(0xa3a9b0ff)],
		[cur.snow, Color(0x7d8794ff), Color(0xc4cad2ff)],
		[cur.storm, Color(0x4e5560ff), Color(0x7c838cff)],
		[cur.fog * (1.0 - smoothstep(0.55, 1.0, cur.fog)), Color(0xaeb3b8ff), Color(0xc9ccceff)],
		[cur.fog * smoothstep(0.55, 1.0, cur.fog), Color(0x9ea3a6ff), Color(0xb6b9bbff)],
		[cur.cloud * 0.3, Color(0x77808bff), Color(0xb0b6bcff)],
	]
	var wt := 0.0
	var gt := Color(0, 0, 0)
	var gh := Color(0, 0, 0)
	for e in greys:
		var x: float = e[0]
		if x > 0.0:
			wt += x
			gt += e[1].srgb_to_linear() * x
			gh += e[2].srgb_to_linear() * x
	if wt > 0.0:
		var amt := maxf(cur.cloud * 0.88, smoothstep(0.0, 0.5, cur.fog) * 0.95)
		o.top = b.top.lerp(gt / wt, amt)
		o.hor = b.hor.lerp(gh / wt, amt)
		o.sunC = b.sunC.lerp(Color(0xd8dce2ff).srgb_to_linear(), 0.7 * maxf(cur.cloud, cur.fog))
	var dull := maxf(cur.cloud, cur.fog)
	o.sun_e = b.sun_e * lerpf(1.0, 0.32, dull)
	o.amb = b.amb * (1.0 + 0.18 * cur.cloud + 0.12 * cur.storm + 0.22 * cur.fog)
	o.sat = b.sat * lerpf(1.0, 0.85, dull)
	o.exp = b.exp * lerpf(1.0, 1.12, dull)
	o.cloud = lerpf(b.cloud, 1.0, dull)
	# the haze: rain and snow thicken it; mist and thick fog close it right in
	var f0: float = b.fog * lerpf(1.0, 3.0, maxf(cur.rain, cur.snow))
	var ff := pow(cur.fog, 0.45)
	o.fog = exp(lerpf(log(maxf(f0, 1e-6)), log(0.043), ff)) if ff > 0.0 else f0
	o.fog_sky = 0.85 * smoothstep(0.2, 0.55, cur.fog)
	o.dull = dull
	return o

const RAIN_SH := """
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, skip_vertex_transform, shadows_disabled;
uniform float snow = 0.0;
uniform vec3 box = vec3(40.0, 24.0, 40.0);
uniform float fall = 9.0;
uniform vec2 wind = vec2(1.2, 0.4);
uniform vec3 col = vec3(0.75, 0.8, 0.86);
uniform float alpha = 0.35;
uniform float near_fade = 0.8;
uniform float hide = 0.0;
uniform float dens = 1.0;   // how many of the drops fall: the shower's strength
// covered places (a station's glass roof): a rectangle (centre, along-axis; half length, half width, roof height)
uniform int nroof = 0;
uniform vec4 roofA[8];
uniform vec4 roofB[8];
varying vec2 uvq;
varying float fade;
void vertex(){
	vec3 cam = INV_VIEW_MATRIX[3].xyz;
	vec4 sd = INSTANCE_CUSTOM;
	float t = TIME * (0.85 + 0.3 * sd.w);
	vec3 p = sd.xyz * box + vec3(wind.x * t, -fall * t, wind.y * t);
	if (snow > 0.5) p.xz += vec2(sin(TIME * 0.9 + sd.w * 40.0), cos(TIME * 0.7 + sd.x * 30.0)) * 0.6;
	p = mod(p - cam + box * 0.5, box) + cam - box * 0.5;
	vec3 c = (VIEW_MATRIX * vec4(p, 1.0)).xyz;
	float dist = length(p - cam);
	fade = smoothstep(box.x * 0.5, box.x * 0.3, dist) * smoothstep(near_fade, near_fade + 1.5, dist) * (1.0 - hide) * step(sd.w, dens);
	for (int i = 0; i < nroof; i++) {
		vec2 d = p.xz - roofA[i].xy;
		float al = dot(d, roofA[i].zw);
		float ac = dot(d, vec2(-roofA[i].w, roofA[i].z));
		if (abs(al) < roofB[i].x && abs(ac) < roofB[i].y && p.y < roofB[i].z) fade = 0.0;
	}
	if (snow > 0.5) {
		c.xy += VERTEX.xy * 0.09;
	} else {
		vec3 dv = (VIEW_MATRIX * vec4(normalize(vec3(wind.x, -fall, wind.y)), 0.0)).xyz;
		vec3 side = normalize(cross(dv, vec3(0.0, 0.0, 1.0)));
		c += side * VERTEX.x * 0.022 + dv * VERTEX.y * 0.75;
	}
	VERTEX = c;
	uvq = UV;
	if (fade < 0.01) VERTEX = vec3(0.0, 0.0, 1e6);
}
void fragment(){
	float a;
	if (snow > 0.5) { a = 1.0 - smoothstep(0.25, 0.5, length(uvq - 0.5)); }
	else { a = (1.0 - abs(uvq.x * 2.0 - 1.0)) * smoothstep(0.0, 0.3, uvq.y) * smoothstep(1.0, 0.7, uvq.y); }
	ALBEDO = col;
	ALPHA = a * alpha * fade;
}
"""

# ---------- in the world ----------
var rain_mi: MultiMeshInstance3D
var snow_mi: MultiMeshInstance3D
var rain_mat: ShaderMaterial
var snow_mat: ShaderMaterial
var flash := 0.0
var next_flash := 6.0
var thunder := []   # [seconds until it arrives, loudness]
var left := 300.0   # seconds left of this spell
var from := {}      # the mix it is blending from
var blend := 1.0    # 0..1 across to the new spell
var blend_t := 60.0
var cab := false
var tun := 0.0

func setup(world: Node) -> void:
	from = cur.duplicate()
	blend = 1.0
	left = _spell(kind)
	_globals()
	# the first roofed place (a station's glass roof) keeps the snow and the wet off what's under it
	var rf: Array = world.sites.get("roofs", []) if "sites" in world else []
	RenderingServer.global_shader_parameter_set("roof_a", Vector4(rf[0][0], rf[0][1], rf[0][2], rf[0][3]) if rf.size() > 0 else Vector4.ZERO)
	RenderingServer.global_shader_parameter_set("roof_b", Vector4(rf[0][4], rf[0][5], rf[0][6], 0) if rf.size() > 0 else Vector4.ZERO)
	# drops and flakes, ready for whatever comes: only where this line ever sees them
	var w: Dictionary = CLIMATE.get(route, {"w": {}}).w
	if force in ["rain", "storm"] or (force == "" and (w.get("rain", 0.0) > 0.0 or w.get("storm", 0.0) > 0.0)):
		rain_mat = _particles(world, false)
		rain_mi = rain_mat.get_meta("mi")
	if force == "snow" or (force == "" and w.get("snow", 0.0) > 0.0):
		snow_mat = _particles(world, true)
		snow_mi = snow_mat.get_meta("mi")
	_draw_drops()

func _spell(k: String) -> float:
	var d: Array = CLIMATE.get(route, {"dur": [180, 420]}).get("dur", [180, 420])
	var t := randf_range(float(d[0]), float(d[1]))
	if k == "thick":
		t *= 0.6
	return t

func _particles(world: Node, snow: bool) -> ShaderMaterial:
	# Low draws fewer drops; a storm uses them all
	var n: int = Settings.pick(700, 1400, 3000)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_custom_data = true
	var q := QuadMesh.new()
	q.size = Vector2(1, 1)
	mm.mesh = q
	mm.instance_count = n
	var rng := RandomNumberGenerator.new()
	rng.seed = 4242 if not snow else 977
	for i in n:
		mm.set_instance_transform(i, Transform3D.IDENTITY)
		mm.set_instance_custom_data(i, Color(rng.randf(), rng.randf(), rng.randf(), rng.randf()))
	var m := ShaderMaterial.new()
	m.shader = Mats.shader("weather", RAIN_SH)
	m.render_priority = 3
	if snow:
		m.set_shader_parameter("snow", 1.0)
		m.set_shader_parameter("fall", 1.4)
		m.set_shader_parameter("wind", Vector2(0.5, 0.2))
		m.set_shader_parameter("col", Vector3(0.95, 0.96, 0.98))
		m.set_shader_parameter("alpha", 0.85)
		m.set_shader_parameter("box", Vector3(34, 20, 34))
	# no rain or snow under station roofs
	var roofs: Array = world.sites.get("roofs", []) if "sites" in world else []
	var ra: Array[Vector4] = []
	var rb: Array[Vector4] = []
	for k in 8:
		if k < roofs.size():
			var r: Array = roofs[k]
			ra.append(Vector4(r[0], r[1], r[2], r[3]))
			rb.append(Vector4(r[4], r[5], r[6], 0))
		else:
			ra.append(Vector4.ZERO)
			rb.append(Vector4.ZERO)
	m.set_shader_parameter("nroof", mini(roofs.size(), 8))
	m.set_shader_parameter("roofA", ra)
	m.set_shader_parameter("roofB", rb)
	var mi := MultiMeshInstance3D.new()
	mi.multimesh = mm
	mi.material_override = m
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.custom_aabb = AABB(Vector3(-1e5, -1e4, -1e5), Vector3(2e5, 2e4, 2e5))
	world.add_child(mi)
	m.set_meta("mi", mi)
	return m

## how many drops fall and how hard, from the mix
func _draw_drops() -> void:
	var hide := clampf(tun * 1.5, 0.0, 1.0)
	if rain_mat:
		var r: float = cur.rain
		rain_mi.visible = r > 0.02 and hide < 0.99
		rain_mat.set_shader_parameter("dens", clampf(r * (0.55 + 0.45 * cur.storm), 0.0, 1.0))
		rain_mat.set_shader_parameter("fall", lerpf(10.0, 13.0, cur.storm))
		rain_mat.set_shader_parameter("wind", Vector2(1.2, 0.4).lerp(Vector2(3.0, 1.0), cur.storm))
		rain_mat.set_shader_parameter("alpha", lerpf(0.32, 0.42, cur.storm))
		rain_mat.set_shader_parameter("near_fade", 3.2 if cab else 0.8)
		rain_mat.set_shader_parameter("hide", hide)
	if snow_mat:
		snow_mi.visible = cur.snow > 0.02 and hide < 0.99
		snow_mat.set_shader_parameter("dens", clampf(cur.snow * 0.6, 0.0, 1.0))
		snow_mat.set_shader_parameter("near_fade", 3.2 if cab else 0.8)
		snow_mat.set_shader_parameter("hide", hide)

## surfaces: wet (darker, glossy on top) or snow on everything facing up; shared by every material
func _globals() -> void:
	RenderingServer.global_shader_parameter_set("wet", wet_now)
	RenderingServer.global_shader_parameter_set("snow_cover", snow_now)

## inside the cab the near drops would fall through the dashboard; in tunnels there's no weather at all
func set_view(c: bool) -> void:
	cab = c
	_draw_drops()

func set_tunnel(k: float) -> void:
	tun = k
	_draw_drops()

## where along the line the train is (0..1), for the climate zones
func _where() -> float:
	if LR.game == null or LR.track == null:
		return 0.0
	if LR.branch and LR.branch.on_branch() and LR.track.br.get("dead", false):
		return clampf(float(LR.track.br.sp) / maxf(LR.track.L, 1.0), 0.0, 1.0)   # a dead-end branch: as at its points
	return clampf(LR.game.s / maxf(LR.track.L, 1.0), 0.0, 1.0)

func _next() -> void:
	var f := _where()
	var night: float = preload("res://scripts/daycycle.gd").night_now
	var k := _pick(kind, f, night, false)
	left = _spell(k)
	if k == kind:
		return
	from = cur.duplicate()
	blend = 0.0
	# fog rolls in slowly, a storm builds quicker
	blend_t = randf_range(55.0, 90.0) if k in ["fog", "thick"] or kind in ["fog", "thick"] else randf_range(35.0, 60.0)
	kind = k
	if LR.hud:
		LR.hud.toast(NEWS[k])

func tick(dt: float, world: Node, in_cab: bool) -> void:
	if in_cab != cab:
		set_view(in_cab)
	# the spell runs out (sooner if the train has left the place this weather belongs to: snow below the snowline)
	if force == "":
		left -= dt
		if kind != "fine" and _odds_here(kind, _where()) <= 0.0:
			left = minf(left, 20.0)
		if left <= 0.0 and blend >= 1.0:
			_next()
	var changed := false
	if blend < 1.0:
		blend = minf(blend + dt / blend_t, 1.0)
		var t := smoothstep(0.0, 1.0, blend)
		var to: Dictionary = MIX[kind]
		for k in cur:
			cur[k] = lerpf(float(from[k]), float(to[k]), t)
		changed = true
	# the ground: wets quickly, dries slowly; snow settles over a couple of minutes and lies a good while
	var wt := _wet_target()
	var w0 := wet_now
	wet_now = move_toward(wet_now, wt, dt / (30.0 if wt > wet_now else 240.0))
	var st: float = cur.snow * 0.85
	var s0 := snow_now
	snow_now = move_toward(snow_now, st, dt / (120.0 if st > snow_now else 500.0))
	if absf(wet_now - w0) > 0.0 or absf(snow_now - s0) > 0.0:
		_globals()
	if changed:
		_draw_drops()
		if world.has_method("weather_changed"):
			world.weather_changed()
	# rain on the roof and the ground; quieter inside the cab and gone in tunnels
	var tk: float = world.tunnel_k if "tunnel_k" in world else 0.0
	if LR.sfx:
		LR.sfx._loop("rain", cur.rain * (0.4 + 0.15 * cur.storm) * (0.55 if in_cab else 1.0) * (1.0 - tk))
	if cur.storm < 0.5:
		return
	next_flash -= dt
	if next_flash <= 0.0:
		next_flash = (7.0 + randf() * 14.0) / cur.storm
		flash = 1.0
		var dist := randf()
		thunder.append([0.4 + dist * 3.5, 1.0 - dist * 0.6])
	if flash > 0.0:
		flash = maxf(flash - dt * 4.0, 0.0)
		# a double flicker
		var f := flash * (0.6 + 0.4 * sin(flash * 40.0)) * (1.0 - tk)
		world.fill.light_energy = world.fill_energy + f * 6.0
		world.env.background_energy_multiplier = 1.0 + f * 2.5
		if flash == 0.0:
			world.fill.light_energy = world.fill_energy
			world.env.background_energy_multiplier = 1.0
	for i in range(thunder.size() - 1, -1, -1):
		thunder[i][0] -= dt
		if thunder[i][0] <= 0.0:
			if LR.sfx:
				LR.sfx.play("thunder%d" % (randi() % 2), float(thunder[i][1]), 0.85 + randf() * 0.3)
			thunder.remove_at(i)
