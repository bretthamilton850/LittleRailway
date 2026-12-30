class_name LRData
## Loads the data baked from models/ by tools/export_godot.py.
## Each file pair is name.json (layout) + name.bin (packed arrays: tools/packing.py).
## Array records are [offset, compressed size, raw size, count, kind].

static func load_pack(name: String) -> Dictionary:
	var meta = JSON.parse_string(FileAccess.get_file_as_string("res://data/%s.json" % name))
	var bin := FileAccess.get_file_as_bytes("res://data/%s.bin" % name)
	return {"meta": meta, "bin": bin, "name": name, "tex": {}}

static func _wrap(t: int, count: int, raw: PackedByteArray):
	var h := PackedByteArray()
	h.resize(8)
	h.encode_u32(0, t)
	h.encode_u32(4, count)
	return bytes_to_var(h + raw)

static func arr(pack: Dictionary, rec: Array):
	var bin: PackedByteArray = pack.bin
	var o := int(rec[0])
	var zst := bin.decode_u32(o) == 0xFD2FB528   # zstandard; anything else is zlib
	var raw := bin.slice(o, o + int(rec[1])).decompress(int(rec[2]), FileAccess.COMPRESSION_ZSTD if zst else FileAccess.COMPRESSION_DEFLATE)
	var n := int(rec[3])
	match rec[4]:
		"v3": return _wrap(TYPE_PACKED_VECTOR3_ARRAY, n, raw)
		"v2": return _wrap(TYPE_PACKED_VECTOR2_ARRAY, n, raw)
		"f32": return raw.to_float32_array()
		"i32": return raw.to_int32_array()
		"c8":   # images are at most 16384 wide, so long arrays are laid out in rows and trimmed afterwards
			var w := mini(n, 16384)
			var h := (n + w - 1) / w
			if w * h > n:
				raw.resize(w * h * 4)
			var im := Image.create_from_data(w, h, false, Image.FORMAT_RGBA8, raw)
			im.convert(Image.FORMAT_RGBAF)
			var d := im.get_data()
			if w * h > n:
				d.resize(n * 16)
			return _wrap(TYPE_PACKED_COLOR_ARRAY, n, d)
	return null

static func v3(pack: Dictionary, rec: Array) -> PackedVector3Array:
	var f: PackedFloat32Array = arr(pack, rec)
	return _wrap(TYPE_PACKED_VECTOR3_ARRAY, f.size() / 3, f.to_byte_array())

static func texture(pack: Dictionary, id: int) -> Texture2D:
	if id < 0:
		return null
	if pack.tex.has(id):
		return pack.tex[id]
	var t = pack.meta.textures[id]
	var im := Image.new()
	im.load_png_from_buffer(FileAccess.get_file_as_bytes("res://data/" + t.file.replace(".pngd", "").replace(".png", "") + ".pngd"))
	im.generate_mipmaps()
	var tex := ImageTexture.create_from_image(im)
	pack.tex[id] = tex
	return tex

static func ui_texture(name: String) -> Texture2D:
	var im := Image.new()
	var b := FileAccess.get_file_as_bytes("res://data/ui/%s.pngd" % name)
	if b.is_empty():
		return null
	if b[0] == 0xFF:
		im.load_jpg_from_buffer(b)
	else:
		im.load_png_from_buffer(b)
	return ImageTexture.create_from_image(im)

## Build an ArrayMesh for one mesh record, with the right material.
static func mesh(pack: Dictionary, r: Dictionary, instanced := false) -> ArrayMesh:
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = arr(pack, r.p)
	a[Mesh.ARRAY_NORMAL] = arr(pack, r.n)
	a[Mesh.ARRAY_COLOR] = arr(pack, r.c)
	a[Mesh.ARRAY_TEX_UV2] = arr(pack, r.m)
	if r.has("u"):
		a[Mesh.ARRAY_TEX_UV] = arr(pack, r.u)
	a[Mesh.ARRAY_INDEX] = arr(pack, r.i)
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	m.surface_set_material(0, Mats.for_record(pack, r, instanced))
	if r.has("aabb"):
		var b: Array = r.aabb
		m.custom_aabb = AABB(Vector3(b[0], b[1], b[2]), Vector3(b[3], b[4], b[5]))
	return m

static func shadow_mode(r: Dictionary) -> int:
	return GeometryInstance3D.SHADOW_CASTING_SETTING_ON if r.get("cast", true) and r.get("alpha", 1.0) >= 1.0 else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

## A MeshInstance3D (or MultiMeshInstance3D for instanced records) for a mesh record.
static func node(pack: Dictionary, idx: int) -> GeometryInstance3D:
	if idx < 0:
		return null
	var r: Dictionary = pack.meta.meshes[idx]
	if r == null:
		return null
	if r.has("inst"):
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = true   # the exporter stored each instance's tint where Godot expects its colour
		var gk := "%d|%d|%s" % [int(r.p[0]), int(r.i[0]), r.get("tex", -1)]   # tree tiles share their mesh
		if not pack.has("inst_mesh"):
			pack.inst_mesh = {}
		if not pack.inst_mesh.has(gk):
			pack.inst_mesh[gk] = mesh(pack, r, true)
		mm.mesh = pack.inst_mesh[gk]
		mm.instance_count = int(r.inst.n)
		mm.buffer = arr(pack, r.inst.buf)
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		mmi.cast_shadow = shadow_mode(r)
		return mmi
	var mi := MeshInstance3D.new()
	mi.mesh = mesh(pack, r)
	mi.cast_shadow = shadow_mode(r)
	return mi

static func col(h: int) -> Color:
	return Color8((h >> 16) & 255, (h >> 8) & 255, h & 255)

## The web version's lin(): sRGB-ish hex to linear with gamma 2.2
static func lin(h) -> Color:
	var c := col(int(h))
	return Color(pow(c.r, 2.2), pow(c.g, 2.2), pow(c.b, 2.2))
