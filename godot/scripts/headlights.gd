class_name Headlights
extends Node3D
## The leading vehicle's headlights, switched from the HUD. Each lamp gets a soft glow that faces the camera, and a
## pool of light runs along the track ahead. The beam itself is worked out in the materials (mats.gd BEAM), so it lights
## the ground, the trees, the buildings and the tunnel walls either side of the line, on every quality level. All of it
## is stronger the darker it is: at night, in a tunnel, under storm clouds.

static var on := false
var end_dir := 0   # a train with a cab at each end: 1 the leading cab's lights, -1 the rear cab's, lit while it is driven in reverse (0: always lit, an engine that is turned round)
var halos: Array = []
var pool: MeshInstance3D
static var beam_of: Headlights = null   # whose beam the materials are showing (a train with a cab at each end has two sets)
var lamp_at := Vector3.ZERO
var halo_mat: ShaderMaterial
var pool_mat: ShaderMaterial
var level := 0.0
var shaft: MeshInstance3D      # the beam showing in the air: faint on a clear night, thick in mist, rain and snow
var shaft_mat: ShaderMaterial
var fires: Array = []          # a steam engine's fire at night: its glow in the cab and on the ballast under the ashpan
var fire_mat: ShaderMaterial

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

const SHAFT := """
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
uniform float k = 0.0;
varying float side; varying float along;
void vertex(){ along = UV.y; vec3 n = normalize((MODELVIEW_MATRIX*vec4(NORMAL, 0.)).xyz); vec3 e = normalize(-(MODELVIEW_MATRIX*vec4(VERTEX, 1.)).xyz); side = abs(dot(n, e)); }
void fragment(){ ALBEDO = vec3(1., .92, .76) * k * pow(side, 2.2) * pow(1. - along, 1.7) * smoothstep(0., .04, along); }
"""

const FIRE := """
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
uniform float k = 0.0;
void vertex(){
  float s = length(MODEL_MATRIX[0].xyz); vec4 c = VIEW_MATRIX * vec4(MODEL_MATRIX[3].xyz, 1.0); float L = length(c.xyz); float f = max(L - 1.6, .05)/L; c.xyz *= f; s *= f;
  POSITION = PROJECTION_MATRIX * vec4(c.xyz + vec3(VERTEX.xy*s, 0.), 1.);
}
void fragment(){ float d = length(UV - .5)*2.; ALBEDO = vec3(1., .4, .1) * k * exp(-d*d*4.5) * max(1. - d, 0.); }
"""

const POOL := """
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;
uniform float k = 0.0;
void fragment(){
  float x = (UV.x - .5) * 2.;          // across the track
  float z = 1. - UV.y;                 // 0 at the train, 1 far ahead
  float a = exp(-x * x * 3.0 / (.12 + z)) * smoothstep(0., .04, z) * pow(1. - z, 1.15);
  ALBEDO = vec3(1.0, .9, .72) * a * k * .4;   // the beam lights the track too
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
	# a pool of light along the track ahead: a strip laid on the line itself, so it follows the curves and grades
	pool = MeshInstance3D.new()
	pool.mesh = ImmediateMesh.new()
	pool.top_level = true
	pool_mat = ShaderMaterial.new()
	pool_mat.shader = Mats.shader("lamp_pool", POOL)
	pool.material_override = pool_mat
	pool.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pool.extra_cull_margin = 200.0
	add_child(pool)
	lamp_at = Vector3(0, centre.y, front + 0.2)
	var cone := CylinderMesh.new()
	cone.top_radius = 4.6
	cone.bottom_radius = 0.22
	cone.height = 58.0
	cone.radial_segments = 20
	cone.rings = 6
	cone.cap_top = false
	cone.cap_bottom = false
	shaft = MeshInstance3D.new()
	shaft.mesh = cone
	shaft_mat = ShaderMaterial.new()
	# (a cylinder's UV.y runs 0 at the top to half way at the foot: turned round here so it runs out from the lamp)
	shaft_mat.shader = Mats.shader("lamp_shaft", SHAFT.replace("along = UV.y", "along = clamp(VERTEX.y/58. + .5, 0., 1.)"))
	shaft.material_override = shaft_mat
	shaft.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	shaft.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2 + 0.035), lamp_at + Vector3(0, -1.0, 29.0))
	add_child(shaft)
	if LR.is_steam() and end_dir == 0 and v.cab != null:
		fire_mat = ShaderMaterial.new()
		fire_mat.shader = Mats.shader("fire_glow", FIRE)
		var cb: Vector3 = v.cab
		for q in [[Vector3(0, cb.y - 0.9, cb.z + 0.5), 5.0], [Vector3(0, 0.9, cb.z + 2.4), 4.2]]:
			var mf := MeshInstance3D.new()
			var qm := QuadMesh.new()
			qm.size = Vector2.ONE
			mf.mesh = qm
			mf.material_override = fire_mat
			mf.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			mf.transform = Transform3D(Basis.IDENTITY.scaled(Vector3.ONE * float(q[1])), q[0])
			add_child(mf)
			fires.append(mf)
	_apply(0.0)

## how dark it is out there: night, a tunnel, a storm
static func darkness() -> float:
	var night: float = preload("res://scripts/daycycle.gd").night_now
	var tun: float = LR.world.tunnel_k if LR.world else 0.0
	var W := preload("res://scripts/weather.gd")
	var storm: float = W.gloom()
	return clampf(maxf(maxf(night, tun), storm), 0.0, 1.0)

func _process(dt: float) -> void:
	var lit := on and (LR.game == null or end_dir == 0 or LR.game.gear == end_dir)
	level = move_toward(level, 1.0 if lit else 0.0, dt * 6.0)   # lamps warm up and fade, not snap
	_apply(darkness())

func _apply(dark: float) -> void:
	halo_mat.set_shader_parameter("k", level * (0.5 + 1.7 * dark))
	pool_mat.set_shader_parameter("k", level * dark)
	pool.visible = level * dark > 0.01
	if pool.visible:
		_lay_pool()
	for h in halos:
		h.visible = level > 0.01
	_beam(level * dark)
	var W := preload("res://scripts/weather.gd")
	var mist: float = clampf(float(W.cur.fog) + 0.45 * float(W.cur.rain) + 0.5 * float(W.cur.snow), 0.0, 1.0)
	var in_cab: bool = LR.game != null and LR.game.cam_mode in [1, 3]
	shaft.visible = level * dark > 0.03
	shaft_mat.set_shader_parameter("k", level * dark * (0.05 + 0.3 * mist) * (0.45 if in_cab else 1.0))
	if fire_mat:
		var thr: float = 0.0 if LR.game == null or LR.game.lock else LR.game.thr
		var t := Time.get_ticks_msec() / 1000.0
		var fl := 0.82 + 0.1 * sin(t * 9.0) + 0.08 * sin(t * 23.7)
		fire_mat.set_shader_parameter("k", dark * (0.34 + 0.5 * thr) * fl)
		for m in fires:
			m.visible = dark > 0.05 and not in_cab

const BEAM_K := 2.6       # how bright (a tram's lamps are weaker: its streets are lit)
const BEAM_LEN := 320.0   # how far it reaches, m
## which way along the line these lights face
func _way() -> int:
	return LR.game.dir * (-1 if end_dir < 0 else 1)

## hand the beam to the materials. It points the way the vehicle does, turned a little toward the line some way ahead so
## that it leads into the curves.
func _beam(k: float) -> void:
	if k <= 0.01:
		if beam_of == self:
			_no_beam()
		return
	var v := get_parent() as Train.Veh
	if v == null or not v.is_inside_tree():
		return
	beam_of = self
	var X := global_transform   # (the far end's set is turned round)
	var p := X * lamp_at
	var d := X.basis.z.normalized()
	if LR.track and LR.game and LR.game.train:
		var a := LR.track.fr_r(v.sc + _way() * (v.len * 0.5 + 70.0), LR.game.train.route, 1.0).origin - p
		if a.length() > 20.0 and a.normalized().dot(d) > 0.5:
			d = d.lerp(a.normalized(), 0.6).normalized()
	RenderingServer.global_shader_parameter_set("head_p", Vector4(p.x, p.y, p.z, k * BEAM_K * (0.55 if LR.eng.get("cat", "") == "tram" else 1.0)))
	RenderingServer.global_shader_parameter_set("head_d", Vector4(d.x, d.y, d.z, BEAM_LEN))

func _no_beam() -> void:
	beam_of = null
	RenderingServer.global_shader_parameter_set("head_p", Vector4.ZERO)

func _exit_tree() -> void:
	if beam_of == self:
		_no_beam()

const POOL_LEN := 140.0
const POOL_W := 11.0
## the strip of lit track: from the lamps out to POOL_LEN ahead, a little above the rails
func _lay_pool() -> void:
	var v := get_parent() as Train.Veh
	var tr: Track = LR.track
	if v == null or tr == null or LR.game == null:
		return
	var dir: float = _way()
	var s0: float = v.sc + dir * v.len * 0.5
	var im := pool.mesh as ImmediateMesh
	im.clear_surfaces()
	im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	var n := 28
	for k in n + 1:
		var f := float(k) / n
		var d := POOL_LEN * f * f * 0.6 + POOL_LEN * f * 0.4   # finer near the train
		var F := tr.fr_r(s0 + dir * d, LR.game.train.route, 0.06)   # on the train's own road (a siding, the branch)
		var r := F.basis.x
		im.surface_set_uv(Vector2(0.0, 1.0 - d / POOL_LEN))
		im.surface_add_vertex(F.origin - r * POOL_W * 0.5)
		im.surface_set_uv(Vector2(1.0, 1.0 - d / POOL_LEN))
		im.surface_add_vertex(F.origin + r * POOL_W * 0.5)
	im.surface_end()
