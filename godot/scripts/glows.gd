class_name Glows
extends Node3D
## The lamps beside the line after dark. tools/bake_glows.py lists them (<route>_glow.json); each gets a soft halo that
## faces the camera, and all of them together a map of the light they throw, which the materials read (mats.gd lamplight):
## platforms, streets, walls, trees and drifting steam near a lamp are lit by it at every graphics quality, with no light
## nodes. Everything fades in with the night (night_k) and thickens in mist, rain and snow.

const TILE := 420.0
const HALO := """
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
global uniform float night_k;
uniform float haze = 0.0;    // mist, rain or snow in the air: a wider, softer glow
varying vec3 col; varying float fade;
void vertex(){
  vec4 c = VIEW_MATRIX * vec4(MODEL_MATRIX[3].xyz, 1.0); float L = length(c.xyz);
  float s = length(MODEL_MATRIX[0].xyz) * (1. + .9*haze); s = max(s, L*.0052);          // far off, still a point of light
  float f = max(L - .7, .05)/L; c.xyz *= f; s *= f;                                       // in front of the lamp's own glass
  col = COLOR.rgb; fade = night_k * smoothstep(1500., 700., L) * smoothstep(.6, 4., L);
  POSITION = PROJECTION_MATRIX * vec4(c.xyz + vec3(VERTEX.xy*s, 0.), 1.);
  if(fade < .01) POSITION = vec4(0., 0., 2., 1.);
}
void fragment(){
  float d = length(UV - .5)*2.; if(d > 1.) discard;
  float a = exp(-d*d*42.)*1.5 + exp(-d*d*6.)*(.42 + .25*haze) * (1. - d*d);
  ALBEDO = mix(col, vec3(1.), exp(-d*d*60.)*.7) * a * fade;
}
"""

var mat: ShaderMaterial
var tiles: Array = []

func setup(route: String) -> void:
	RenderingServer.global_shader_parameter_set("lamp_h", Vector4.ZERO)
	var path := "res://data/%s_glow.json" % route
	if not FileAccess.file_exists(path):
		return
	var J = JSON.parse_string(FileAccess.get_file_as_string(path))
	if J == null or int(J.n) == 0:
		return
	mat = ShaderMaterial.new()
	mat.shader = Mats.shader("lamp_halo", HALO)
	mat.render_priority = 2
	var d: Array = J.d
	var n := int(J.n)
	var by := {}
	for i in n:
		var k := i * 8
		var key := Vector2i(floori(float(d[k]) / 10.0 / TILE), floori(float(d[k + 2]) / 10.0 / TILE))
		if not by.has(key):
			by[key] = []
		by[key].append(k)
	var quad := QuadMesh.new()
	quad.size = Vector2.ONE * 2.0
	quad.material = mat
	for key in by:
		var L: Array = by[key]
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = true
		mm.mesh = quad
		mm.instance_count = L.size()
		for i in L.size():
			var k: int = L[i]
			var r: float = 1.15 + float(d[k + 6]) / 10.0 * 0.75 + 0.12 * minf(float(d[k + 7]) / 10.0, 5.0)
			mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * r), Vector3(d[k], d[k + 1], d[k + 2]) / 10.0))
			mm.set_instance_color(i, Color(d[k + 3] / 255.0, d[k + 4] / 255.0, d[k + 5] / 255.0))
		var mi := MultiMeshInstance3D.new()
		mi.multimesh = mm
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visibility_range_end = 1500.0 + TILE
		mi.visible = false
		add_child(mi)
		tiles.append(mi)
	_light_map(d, n)

## the light all the lamps throw, on a map of the route: colour, and the lamps' height so it falls off above and below them
func _light_map(d: Array, n: int) -> void:
	var lo := Vector3(1e9, 1e9, 1e9)
	var hi := -lo
	for i in n:
		var p := Vector3(d[i * 8], d[i * 8 + 1], d[i * 8 + 2]) / 10.0
		lo = lo.min(p)
		hi = hi.max(p)
	lo -= Vector3(30, 0, 30)
	hi += Vector3(30, 0, 30)
	var span := hi - lo
	var px := maxf(3.5, maxf(span.x, span.z) / 2048.0)
	var w := int(ceil(span.x / px))
	var h := int(ceil(span.z / px))
	var yr := maxf(span.y, 1.0)
	var sum := {}   # texel -> [r, g, b, weight, height x weight]
	for i in n:
		var k := i * 8
		var p := Vector3(d[k], d[k + 1], d[k + 2]) / 10.0
		var R := 11.0 + 1.6 * minf(float(d[k + 7]) / 10.0, 4.0)
		var gx := (p.x - lo.x) / px - 0.5
		var gz := (p.z - lo.z) / px - 0.5
		var q := int(ceil(R / px))
		for z in range(maxi(0, int(gz) - q), mini(h, int(gz) + q + 2)):
			for x in range(maxi(0, int(gx) - q), mini(w, int(gx) + q + 2)):
				var u := Vector2(x - gx, z - gz).length() * px / R
				if u >= 1.0:
					continue
				var a := (1.0 - u * u) * (1.0 - u * u)
				var t := z * w + x
				var s = sum.get(t)
				if s == null:
					s = [0.0, 0.0, 0.0, 0.0, 0.0]
					sum[t] = s
				for c in 3:
					s[c] += a * float(d[k + 3 + c]) / 255.0
				s[3] += a
				s[4] += a * (p.y - lo.y) / yr
	var raw := PackedByteArray()
	raw.resize(w * h * 4)
	for t in sum:
		var s: Array = sum[t]
		var m := maxf(1.0, maxf(s[0], maxf(s[1], s[2])) / 1.6)   # where many lamps stand close the light levels off
		for c in 3:
			raw[t * 4 + c] = clampi(int(s[c] / m / 1.6 * 255.0), 0, 255)
		raw[t * 4 + 3] = clampi(int(s[4] / s[3] * 255.0), 0, 255)
	RenderingServer.global_shader_parameter_set("lamp_tex", ImageTexture.create_from_image(Image.create_from_data(w, h, false, Image.FORMAT_RGBA8, raw)))
	RenderingServer.global_shader_parameter_set("lamp_box", Vector4(lo.x, lo.z, 1.0 / (w * px), 1.0 / (h * px)))
	low = lo.y
	rng = yr

var low := 0.0
var rng := 1.0
const LAMP_K := 2.1   # how bright the lamps' light is on the ground

func _process(_dt: float) -> void:
	if mat == null:
		return
	var nt: float = preload("res://scripts/daycycle.gd").night_now
	var on := nt > 0.02
	if not tiles.is_empty() and tiles[0].visible != on:
		for t in tiles:
			t.visible = on
	RenderingServer.global_shader_parameter_set("lamp_h", Vector4(low, rng, nt * LAMP_K if on else 0.0, 0))
	if on:
		var W := preload("res://scripts/weather.gd")
		mat.set_shader_parameter("haze", clampf(float(W.cur.fog) + 0.5 * float(W.cur.rain) + 0.6 * float(W.cur.snow), 0.0, 1.2))

func _exit_tree() -> void:
	RenderingServer.global_shader_parameter_set("lamp_h", Vector4.ZERO)
