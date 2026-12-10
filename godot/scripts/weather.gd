extends Node
## Weather for one run: rolled once when a job starts and kept for the whole session.
## Fog closes in to a couple of hundred metres. Rain, snow or a thunderstorm greys the sky, dims the sun, halves how far you can see (which also pays for the
## falling drops and flakes), wets or whitens the ground and buildings, and brings its own sounds.
## The drops and flakes are drawn entirely on the graphics chip: each one's place comes from the time and its own
## random seed, wrapped round the camera, so nothing is moved from script each frame.

const CHANCE := {
	"logging": [["rain", 0.50], ["storm", 0.05], ["fog", 0.15]],   # the Pacific Northwest: grey and wet, sea fog
	"mountain": [["snow", 0.30], ["rain", 0.15], ["storm", 0.05], ["fog", 0.10]],   # the Canadian Rockies, valley cloud
	"country": [["rain", 0.35], ["snow", 0.05], ["fog", 0.15]],   # England
	"mining": [["storm", 0.05], ["fog", 0.02]],   # the Pilbara: dry, now and then a summer thunderstorm
	"coal": [["rain", 0.18], ["storm", 0.12], ["fog", 0.10]],   # the Hunter: hot, summer storms, valley fog at dawn
	"highlands": [["rain", 0.40], ["fog", 0.15], ["snow", 0.05], ["storm", 0.05]],   # the West Highlands: wet, mist on the hills
	"sydney": [["rain", 0.20], ["storm", 0.05], ["fog", 0.05]],
	"shinkansen": [["rain", 0.25], ["storm", 0.10], ["snow", 0.05], ["fog", 0.05]],   # the Tōkaidō: snow at Sekigahara some winters
	"melbourne": [["rain", 0.30], ["storm", 0.05], ["fog", 0.10]],   # Melbourne: four seasons in one day
}
const NAMES := {"fine": "Fine", "rain": "Rain", "snow": "Snow", "storm": "Thunderstorm", "fog": "Fog"}

static var kind := "fine"
static var force := ""   # tests can pin the weather

static func roll(route: String) -> String:
	if force != "":
		kind = force
		return kind
	var r := randf()
	var acc := 0.0
	kind = "fine"
	for e in CHANCE.get(route, []):
		acc += float(e[1])
		if r < acc:
			kind = e[0]
			break
	return kind

static func is_bad() -> bool:
	return kind != "fine"

static func is_wet() -> bool:
	return kind == "rain" or kind == "storm"

## how far you can see, as a share of a fine day
static func vis_k() -> float:
	return 0.35 if kind == "fog" else (0.5 if is_bad() else 1.0)

static func _mix(a: int, b: int, t: float) -> int:
	var ca := LRData.col(a)
	var cb := LRData.col(b)
	var c := ca.lerp(cb, t)
	return (int(c.r8) << 16) | (int(c.g8) << 8) | int(c.b8)

## grey the route's sky before the world uses it: the sky, its reflections in water, the haze and the ambient
## light all come from these colours
static func adjust_sky(sc: Dictionary) -> void:
	if not is_bad():
		return
	var s: Dictionary = sc.sky
	if kind == "fog":
		# a thick white-grey fog: the sky the colour of the fog, the sun a pale disc, a couple of hundred metres to see
		s.top = _mix(int(s.top), 0xaeb3b8, 0.92)
		s.hor = _mix(int(s.hor), 0xc9ccce, 0.95)
		s.sunC = _mix(int(s.sunC), 0xe4e4e0, 0.8)
		s.cloud = 1.0
		s.fog = 0.045
		return
	var storm := kind == "storm"
	var snow := kind == "snow"
	var g_top := 0x7d8794 if snow else (0x4e5560 if storm else 0x6b737e)
	var g_hor := 0xc4cad2 if snow else (0x7c838c if storm else 0xa3a9b0)
	s.top = _mix(int(s.top), g_top, 0.85)
	s.hor = _mix(int(s.hor), g_hor, 0.85)
	s.sunC = _mix(int(s.sunC), 0xd8dce2, 0.7)
	s.cloud = 1.0
	s.fog = float(s.get("fog", 1.0 / 1500.0)) * (3.2 if snow else 2.6)

# ---------- in the world ----------
var mmi: MultiMeshInstance3D
var mat: ShaderMaterial
var flash := 0.0
var next_flash := 6.0
var thunder := []   # [seconds until it arrives, loudness]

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
	fade = smoothstep(box.x * 0.5, box.x * 0.3, dist) * smoothstep(near_fade, near_fade + 1.5, dist) * (1.0 - hide);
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

func setup(world: Node) -> void:
	_globals()
	# the first roofed place (a station's glass roof) keeps the snow and the wet off what's under it
	var rf: Array = world.sites.get("roofs", []) if "sites" in world else []
	RenderingServer.global_shader_parameter_set("roof_a", Vector4(rf[0][0], rf[0][1], rf[0][2], rf[0][3]) if rf.size() > 0 else Vector4.ZERO)
	RenderingServer.global_shader_parameter_set("roof_b", Vector4(rf[0][4], rf[0][5], rf[0][6], 0) if rf.size() > 0 else Vector4.ZERO)
	if not is_bad() or kind == "fog":
		return
	var snow := kind == "snow"
	var storm := kind == "storm"
	# Low draws fewer drops; heavier for a storm
	var n: int = Settings.pick(500, 1000, 2200)
	if storm:
		n = int(n * 1.4)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_custom_data = true
	var q := QuadMesh.new()
	q.size = Vector2(1, 1)
	mm.mesh = q
	mm.instance_count = n
	var rng := RandomNumberGenerator.new()
	rng.seed = 4242
	for i in n:
		mm.set_instance_transform(i, Transform3D.IDENTITY)
		mm.set_instance_custom_data(i, Color(rng.randf(), rng.randf(), rng.randf(), rng.randf()))
	mat = ShaderMaterial.new()
	mat.shader = Mats.shader("weather", RAIN_SH)
	mat.render_priority = 3
	if snow:
		mat.set_shader_parameter("snow", 1.0)
		mat.set_shader_parameter("fall", 1.4)
		mat.set_shader_parameter("wind", Vector2(0.5, 0.2))
		mat.set_shader_parameter("col", Vector3(0.95, 0.96, 0.98))
		mat.set_shader_parameter("alpha", 0.85)
		mat.set_shader_parameter("box", Vector3(34, 20, 34))
	else:
		mat.set_shader_parameter("fall", 13.0 if storm else 10.0)
		mat.set_shader_parameter("wind", Vector2(3.0, 1.0) if storm else Vector2(1.2, 0.4))
		mat.set_shader_parameter("alpha", 0.42 if storm else 0.32)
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
	mat.set_shader_parameter("nroof", mini(roofs.size(), 8))
	mat.set_shader_parameter("roofA", ra)
	mat.set_shader_parameter("roofB", rb)
	mmi = MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.material_override = mat
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mmi.custom_aabb = AABB(Vector3(-1e5, -1e4, -1e5), Vector3(2e5, 2e4, 2e5))
	world.add_child(mmi)

## surfaces: wet (darker, glossy on top) or snow on everything facing up; shared by every material
func _globals() -> void:
	RenderingServer.global_shader_parameter_set("wet", (1.0 if kind == "storm" else 0.8) if is_wet() else (0.3 if kind == "fog" else 0.0))
	RenderingServer.global_shader_parameter_set("snow_cover", 0.85 if kind == "snow" else 0.0)

## inside the cab the near drops would fall through the dashboard; in tunnels there's no weather at all
func set_view(cab: bool) -> void:
	if mat:
		mat.set_shader_parameter("near_fade", 3.2 if cab else 0.8)

func set_tunnel(k: float) -> void:
	if mat:
		mat.set_shader_parameter("hide", clampf(k * 1.5, 0.0, 1.0))

func tick(dt: float, world: Node, in_cab: bool) -> void:
	if not is_bad():
		return
	var tun: float = world.tunnel_k if "tunnel_k" in world else 0.0
	# rain on the roof and the ground; quieter inside the cab and gone in tunnels
	if is_wet() and LR.sfx:
		LR.sfx._loop("rain", (0.55 if kind == "storm" else 0.4) * (0.55 if in_cab else 1.0) * (1.0 - tun))
	if kind != "storm":
		return
	next_flash -= dt
	if next_flash <= 0.0:
		next_flash = 7.0 + randf() * 14.0
		flash = 1.0
		var dist := randf()
		thunder.append([0.4 + dist * 3.5, 1.0 - dist * 0.6])
	if flash > 0.0:
		flash = maxf(flash - dt * 4.0, 0.0)
		# a double flicker
		var f := flash * (0.6 + 0.4 * sin(flash * 40.0)) * (1.0 - tun)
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
