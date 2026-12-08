class_name Track
extends RefCounted
## The railway line (sampled every ~2 m) and the terrain height grid, ported from world.js.

const F_TUN := 1
const F_BRIDGE := 2
const F_TT := 4
const F_NOBRIDGE := 8

var L := 0.0
var N := 0
var ds := 2.0
var closed := false
var ext0 := 0.0   # extra straight track beyond s = 0 (the siding past the home turntable)
## sidings leaving the main line through one set of points (the coal yard): {sp, tl, sid: [{off, end, name}]}.
## A siding runs back from the points at sp toward s = 0, easing out sideways over tl metres to `off` metres from the
## main line (+ right), and ends at a buffer stop at s = end. Everything keeps the main line's s.
var yard := {}
var route := 0    # which way the points are set: 0 the main line, k the k-th siding
var vroute := 0   # the road of the vehicle being placed right now (Train and Jobs set it before they place)
## a branch line (the Melbourne trams' Nicholson St branch): it leaves the main line at sp and comes back onto it at
## sm, Lb metres of its own later. A train on it (route BR) keeps one s: up to sp the main line, sp..sp+Lb the branch,
## beyond that the main line again shifted by D = Lb - (sm - sp). {sp, sm, Lb, D, P, cum}
const BR := 9
var br := {}
var P: PackedVector3Array
var T: PackedVector3Array
var Rt: PackedVector3Array
var flag: PackedFloat32Array
# terrain grid
var GX0 := 0.0
var GZ0 := 0.0
var GNX := 1
var GNZ := 1
var TST := 20.0
var HF: PackedFloat32Array
var GRASSW: PackedFloat32Array
var DTF: PackedFloat32Array

func _init(pack: Dictionary) -> void:
	var tr: Dictionary = pack.meta.tr
	L = tr.L
	N = int(tr.N)
	ds = tr.ds
	closed = tr.closed
	P = LRData.v3(pack, tr.P)
	T = LRData.v3(pack, tr.T)
	Rt = LRData.v3(pack, tr.Rt)
	flag = LRData.arr(pack, tr.flag)
	var hf: Dictionary = pack.meta.hf
	GX0 = hf.GX0
	GZ0 = hf.GZ0
	GNX = int(hf.GNX)
	GNZ = int(hf.GNZ)
	TST = hf.TST
	HF = LRData.arr(pack, hf.HF)
	GRASSW = LRData.arr(pack, hf.GRASSW)
	DTF = LRData.arr(pack, hf.DTF)

func idx(i: int) -> int:
	return posmod(i, N) if closed else clampi(i, 0, N - 1)

func wrap_s(s: float) -> float:
	return fposmod(s, L) if closed else clampf(s, 0.0, L)

func s_i(s: float) -> int:
	return idx(int(round(wrap_s(s) / ds)))

## forward distance from a to b
func s_dist(a: float, b: float) -> float:
	return fposmod(b - a, L) if closed else b - a

func at(s: float) -> Vector3:
	if s < 0.0 and ext0 > 0.0 and not closed:
		return P[0] + T[0] * maxf(s, -ext0)
	var f := wrap_s(s) / ds
	var i := int(floor(f))
	return P[idx(i)].lerp(P[idx(i + 1)], f - i)

## how far a road lies to the side of the main line at s (0 on the main line)
func lat_of(s: float, r: int) -> float:
	if r <= 0 or r == BR or yard.is_empty():
		return 0.0
	var sd: Dictionary = yard.sid[r - 1]
	var u := clampf((float(yard.sp) - s) / float(yard.tl), 0.0, 1.0)
	return float(sd.off) * u * u * (3.0 - 2.0 * u)

## the far end of a road toward s = 0: a siding's buffer stop, or the line's own end
func s_min(r: int) -> float:
	if r <= 0 or r == BR or yard.is_empty():
		return -ext0
	return float(yard.sid[r - 1].end)

func at_r(s: float, r: int) -> Vector3:
	if r == BR:
		if br.is_empty() or s <= float(br.sp):
			return at(s)
		if s <= float(br.sp) + float(br.Lb):
			return br_at(s - float(br.sp))
		return at(s - float(br.D))
	var p := at(s)
	var l := lat_of(s, r)
	if l == 0.0:
		return p
	var f := wrap_s(s) / ds
	var i := int(floor(f))
	var rr := Rt[idx(i)].lerp(Rt[idx(i + 1)], f - i)
	rr.y = 0
	return p + rr.normalized() * l

## a point d metres along the branch from its points
func br_at(d: float) -> Vector3:
	var P: PackedVector3Array = br.P
	var cum: PackedFloat32Array = br.cum
	d = clampf(d, 0.0, float(br.Lb))
	var lo := 0
	var hi := cum.size() - 1
	while hi - lo > 1:
		var m := (lo + hi) / 2
		if cum[m] <= d:
			lo = m
		else:
			hi = m
	var t := (d - cum[lo]) / maxf(cum[hi] - cum[lo], 1e-4)
	return P[lo].lerp(P[hi], t)

## is s (on road r) on the branch's own track?
func on_br(s: float, r: int) -> bool:
	return r == BR and not br.is_empty() and s > float(br.sp) and s <= float(br.sp) + float(br.Lb)

## a frame on road r at s: +z along the line, +x to the left (like fr)
func fr_r(s: float, r: int, up: float) -> Transform3D:
	var a := at_r(s - 1.0, r)
	var b := at_r(s + 1.0, r)
	var z := Vector3(b.x - a.x, 0, b.z - a.z).normalized()
	var x := Vector3.UP.cross(z).normalized()
	var p := at_r(s, r)
	return Transform3D(Basis(x, Vector3.UP, z), p + Vector3(0, up, 0))

func in_flag(s: float, f: int) -> bool:
	return (int(flag[s_i(s)]) & f) != 0

## Frame at sample i: local +x = -Rt (left), +y up, +z along the track
func fr(i: int, lat: float, up: float) -> Transform3D:
	i = idx(i)
	var p := P[i]
	var r := Rt[i]
	var b := Basis(Vector3(-r.x, 0, -r.z), Vector3.UP, T[i])
	return Transform3D(b, Vector3(p.x + r.x * lat, p.y + up, p.z + r.z * lat))

func fr_s(s: float, lat: float, up: float) -> Transform3D:
	return fr(s_i(s), lat, up)

## distance to the nearest track, from the baked grid (999 far from the line)
func dist_at(x: float, z: float) -> float:
	var W := GNX + 1
	var gx := clampf((x - GX0) / TST, 0.0, GNX - 0.001)
	var gz := clampf((z - GZ0) / TST, 0.0, GNZ - 0.001)
	var i := int(gx)
	var j := int(gz)
	var fx := gx - i
	var fz := gz - j
	return lerpf(lerpf(DTF[j * W + i], DTF[j * W + i + 1], fx), lerpf(DTF[(j + 1) * W + i], DTF[(j + 1) * W + i + 1], fx), fz)

func height_at(x: float, z: float) -> float:
	var W := GNX + 1
	var gx := clampf((x - GX0) / TST, 0.0, GNX - 0.001)
	var gz := clampf((z - GZ0) / TST, 0.0, GNZ - 0.001)
	var i := int(gx)
	var j := int(gz)
	var fx := gx - i
	var fz := gz - j
	return lerpf(lerpf(HF[j * W + i], HF[j * W + i + 1], fx), lerpf(HF[(j + 1) * W + i], HF[(j + 1) * W + i + 1], fx), fz)

func on_ground(t: Transform3D, dy := 0.0) -> Transform3D:
	t.origin.y = height_at(t.origin.x, t.origin.z) + dy
	return t

## Train body transform from front and rear bogie positions (vehMatrix in the web version)
func veh_xform(sf: float, sr: float) -> Transform3D:
	var pf := at_r(sf, vroute)
	var pr := at_r(sr, vroute)
	var z := (pf - pr).normalized()
	var x := Vector3.UP.cross(z).normalized()
	var y := z.cross(x)
	var m := pf.lerp(pr, 0.5)
	return Transform3D(Basis(x, y, z), Vector3(m.x, m.y + 0.12, m.z))

## heightfield as a float texture (height, grass weight, distance to track) for grass and water shaders
func hf_texture() -> ImageTexture:
	var W := GNX + 1
	var H := GNZ + 1
	var d := PackedFloat32Array()
	d.resize(W * H * 3)
	for k in W * H:
		d[k * 3] = HF[k]
		d[k * 3 + 1] = GRASSW[k]
		d[k * 3 + 2] = DTF[k]
	var im := Image.create_from_data(W, H, false, Image.FORMAT_RGBF, d.to_byte_array())
	return ImageTexture.create_from_image(im)
