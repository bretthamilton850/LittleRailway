class_name WiperRig
extends Node3D
## Windscreen wipers and the rain on the glass, seen from the cab. The cab builders in cabs.gd say where each wiper
## pivots and where each pane is; this sweeps the arms when the HUD switch is on and draws the drops that land on the
## glass, which stay until a blade passes over them.

const Wx := preload("res://scripts/weather.gd")
static var on := false        # the HUD's wiper switch
const PERIOD := 1.45          # seconds for a sweep there and back
const BINS := 32              # each wiper's arc, cut into slices that remember when the blade last went over them

var ws: Array = []
var panes: Array = []
var t := 100.0
static var pane_shader: Shader

const PANE := """
shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, shadows_disabled;
uniform float now;
uniform float rain;
uniform float snow;
uniform float wipe[32];
uniform vec2 size;
uniform vec2 piv;
uniform float len;
uniform float amin;
uniform float amax;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void fragment(){
  vec2 q = (vec2(UV.x, 1.0 - UV.y) - .5) * size;          // metres across the pane, v pointing up the glass
  vec2 r = q - piv; float age = 1e4;
  if (length(r) < len) { float f = clamp((atan(r.x, r.y) - amin) / max(amax - amin, 1e-3), 0., 1.); age = now - wipe[int(f * 31. + .5)]; }
  float k = max(rain, snow);
  vec2 g = q / .04; vec2 id = floor(g); vec2 f = fract(g) - .5;
  vec2 off = vec2(hash(id + 1.7), hash(id + 9.1)) - .5;
  float rad = mix(.1, .3, hash(id + 3.3)) * (snow > 0. ? .8 : 1.);
  float landed = step(hash(id + 7.7) * 5.5, age * k) * step(hash(id), .45 + .35 * k);
  vec2 d = f - off * .55;
  float m = smoothstep(rad, rad * .7, length(d)) * landed;
  vec3 col = snow > 0. ? vec3(.93, .95, .98) : mix(vec3(.06, .08, .1), vec3(.9, .94, .98), smoothstep(rad * .9, 0., length(d + vec2(rad * .35, -rad * .35))));
  ALBEDO = col;
  ALPHA = m * (snow > 0. ? .85 : .5);
}
"""

## wipers: [{p, u, v, len, a0 (parked), a1}], panes: [{c, u, v, su, sv, w}] in the cab's own space
func setup(wipers: Array, pane_specs: Array) -> void:
	for sp in wipers:
		var u: Vector3 = sp.u
		var v: Vector3 = sp.v
		var base := Basis(u, v, u.cross(v))
		var n := Node3D.new()
		n.position = sp.p
		var mb := Cabs.MB.new()
		var L: float = sp.len
		mb.box(Vector3(0, L * 0.5, 0), Vector3(0.022, L, 0.014), 0x18191b, 0.5, 0, 0, 0.4)           # arm
		mb.box(Vector3(0, L * 0.58, -0.018), Vector3(0.016, L * 0.78, 0.022), 0x0c0c0d, 0.7)          # rubber blade
		mb.cyl(Vector3(0, 0, -0.01), Vector3(0, 0, 0.03), 0.035, 0x18191b, 0.5, 0.4, 10)               # spindle
		var mi := MeshInstance3D.new()
		mi.mesh = mb.mesh_outdoor()
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		n.add_child(mi)
		add_child(n)
		var bins := PackedFloat32Array()
		bins.resize(BINS)
		bins.fill(-1000.0)
		ws.append({"sp": sp, "n": n, "base": base, "ph": 0.0, "ang": float(sp.a0), "bins": bins,
			"amin": minf(sp.a0, sp.a1), "amax": maxf(sp.a0, sp.a1)})
		n.basis = base * Basis(Vector3(0, 0, 1), -float(sp.a0))
	if pane_shader == null:
		pane_shader = Shader.new()
		pane_shader.code = PANE
	for pp in pane_specs:
		var u: Vector3 = pp.u
		var v: Vector3 = pp.v
		var q := QuadMesh.new()
		q.size = Vector2(pp.su, pp.sv)
		var mi := MeshInstance3D.new()
		mi.mesh = q
		mi.transform = Transform3D(Basis(u, v, u.cross(v)), pp.c)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.layers = Cabs.CAB_LAYER
		var m := ShaderMaterial.new()
		m.shader = pane_shader
		m.render_priority = 2
		var w: Dictionary = ws[int(pp.w)]
		var rel: Vector3 = w.sp.p - pp.c
		m.set_shader_parameter("size", Vector2(pp.su, pp.sv))
		m.set_shader_parameter("piv", Vector2(rel.dot(u), rel.dot(v)))
		m.set_shader_parameter("len", float(w.sp.len) * 1.05)
		m.set_shader_parameter("amin", w.amin)
		m.set_shader_parameter("amax", w.amax)
		mi.material_override = m
		add_child(mi)
		panes.append({"m": m, "w": int(pp.w), "mi": mi})

func _process(dt: float) -> void:
	if not is_visible_in_tree():
		return
	t += dt
	for w in ws:
		var prev: float = w.ang
		if on:
			w.ph = fmod(w.ph + dt / PERIOD, 1.0)
		elif w.ph > 0.0:   # switched off: finish the sweep and park
			w.ph += dt / PERIOD
			if w.ph >= 1.0:
				w.ph = 0.0
		var a0: float = w.sp.a0
		var a1: float = w.sp.a1
		w.ang = a0 + (a1 - a0) * (0.5 - 0.5 * cos(TAU * w.ph))
		w.n.basis = w.base * Basis(Vector3(0, 0, 1), -w.ang)
		if absf(w.ang - prev) > 1e-5:   # the slices the blade crossed this frame are wiped clean
			var lo := minf(prev, w.ang)
			var hi := maxf(prev, w.ang)
			var span: float = w.amax - w.amin
			var b0 := int(floor((lo - w.amin) / span * (BINS - 1)))
			var b1 := int(ceil((hi - w.amin) / span * (BINS - 1)))
			var bins: PackedFloat32Array = w.bins
			for b in range(clampi(b0, 0, BINS - 1), clampi(b1, 0, BINS - 1) + 1):
				bins[b] = t
			w.bins = bins
		if absf(w.ang - a1) < 0.04 and absf(prev - a1) >= 0.04 and LR.sfx:
			LR.sfx.play("notch", 0.12, 0.7)
	var wet := Wx.kind in ["rain", "storm"]
	for p in panes:
		var m: ShaderMaterial = p.m
		m.set_shader_parameter("now", t)
		m.set_shader_parameter("rain", (1.0 if Wx.kind == "storm" else 0.7) if wet else 0.0)
		m.set_shader_parameter("snow", 0.6 if Wx.kind == "snow" else 0.0)
		m.set_shader_parameter("wipe", ws[p.w].bins)
		p.mi.visible = wet or Wx.kind == "snow"
