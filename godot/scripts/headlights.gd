class_name Headlights
extends Node3D
## The leading vehicle's headlights, switched from the HUD. Each lamp gets a soft glow that faces the camera, and a
## pool of light runs along the track ahead (both cheap, drawn on every quality level); on High a real spotlight
## also lights the line, the cuttings and the tunnel walls. All of it is stronger the darker it is: at night, in a
## tunnel, under storm clouds.

static var on := false
var end_dir := 1   # which way the train must be going for these to be the front lights
var halos: Array = []
var pool: MeshInstance3D
var spot: SpotLight3D
var halo_mat: ShaderMaterial
var pool_mat: ShaderMaterial
var level := 0.0

const HALO := """
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
uniform float k = 0.0;
uniform vec3 col = vec3(1.0, 0.92, 0.75);
varying float facing;
void vertex(){
  vec3 fwd = normalize(MODEL_MATRIX[2].xyz);
  facing = dot(normalize(CAMERA_POSITION_WORLD - MODEL_MATRIX[3].xyz), fwd);
  float s = length(MODEL_MATRIX[0].xyz);
  // a billboard pulled a little toward the camera, so the lamp's own housing doesn't swallow the glow
  vec4 c = VIEW_MATRIX * vec4(MODEL_MATRIX[3].xyz, 1.0);
  float L = length(c.xyz); float f = max(L - 0.9, 0.05) / L; c.xyz *= f; s *= f;
  MODELVIEW_MATRIX = mat4(vec4(s, 0., 0., 0.), vec4(0., s, 0., 0.), vec4(0., 0., s, 0.), c);
}
void fragment(){
  float d = length(UV - .5) * 2.;
  float a = exp(-d * d * 5.) * .7 + exp(-d * d * 60.) * 2.2;
  ALBEDO = col * a * k * smoothstep(-.1, .55, facing);
}
"""

const POOL := """
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;
uniform float k = 0.0;
void fragment(){
  float x = (UV.x - .5) * 2.;          // across the track
  float z = 1. - UV.y;                 // 0 at the train, 1 far ahead
  float a = exp(-x * x * 3.5 / (.25 + z)) * smoothstep(0., .08, z) * pow(1. - z, 1.6);
  ALBEDO = vec3(1.0, .9, .72) * a * k * 1.4;
}
"""

func setup(v: Train.Veh, lamps: Array) -> void:
	v.add_child(self)
	halo_mat = ShaderMaterial.new()
	halo_mat.shader = Mats.shader("halo", HALO)
	halo_mat.render_priority = 3
	var front := -1e9
	var centre := Vector3.ZERO
	for l in lamps:
		var p := Vector3(l[0], l[1], l[2])
		var r: float = l[3]
		var q := QuadMesh.new()
		q.size = Vector2.ONE
		var mi := MeshInstance3D.new()
		mi.mesh = q
		mi.material_override = halo_mat
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.transform = Transform3D(Basis.IDENTITY.scaled(Vector3.ONE * r * 13.0), p + Vector3(0, 0, 0.12))
		add_child(mi)
		halos.append(mi)
		front = maxf(front, p.z)
		centre += p / lamps.size()
	# a pool of light along the track ahead
	var pm := PlaneMesh.new()
	pm.size = Vector2(6.5, 48.0)
	pool = MeshInstance3D.new()
	pool.mesh = pm
	pool_mat = ShaderMaterial.new()
	pool_mat.shader = Mats.shader("lamp_pool", POOL)
	pool.material_override = pool_mat
	pool.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pool.position = Vector3(0, 0.05, front + 24.5)
	add_child(pool)
	if LR.quality >= 2:
		spot = SpotLight3D.new()
		spot.position = Vector3(0, centre.y + 0.1, front + 0.3)
		spot.rotation = Vector3(-0.06, PI, 0)   # a light shines down its -z: turn it round to face +z, dipped a little
		spot.spot_range = 95.0
		spot.spot_angle = 24.0
		spot.spot_attenuation = 0.9
		spot.light_color = Color(1.0, 0.92, 0.78)
		spot.shadow_enabled = false
		spot.light_specular = 0.4
		add_child(spot)
	_apply(0.0)

## how dark it is out there: night, a tunnel, a storm
static func darkness() -> float:
	var night: float = preload("res://scripts/daycycle.gd").night_now
	var tun: float = LR.world.tunnel_k if LR.world else 0.0
	var W := preload("res://scripts/weather.gd")
	var storm := 0.45 if W.kind == "storm" else (0.25 if W.kind in ["rain", "snow"] else 0.0)
	return clampf(maxf(maxf(night, tun), storm), 0.0, 1.0)

func _process(dt: float) -> void:
	var lit := on and (LR.game == null or LR.game.dir == end_dir)
	level = move_toward(level, 1.0 if lit else 0.0, dt * 6.0)   # lamps warm up and fade, not snap
	_apply(darkness())

func _apply(dark: float) -> void:
	halo_mat.set_shader_parameter("k", level * (0.35 + 0.9 * dark))
	pool_mat.set_shader_parameter("k", level * dark)
	pool.visible = level * dark > 0.01
	for h in halos:
		h.visible = level > 0.01
	if spot:
		spot.visible = level * dark > 0.02
		spot.light_energy = level * (0.4 + 5.5 * dark)
