"""How the arrays in godot/data/*.bin are packed: zstandard (which Godot unpacks by itself, data.gd `arr`), or zlib in
files packed before this. pip install zstandard"""
import zlib
import zstandard

def pack(raw, level=9): return zstandard.ZstdCompressor(level=level, write_content_size=True).compress(raw)

def unpack(b): return zstandard.ZstdDecompressor().decompress(b) if bytes(b[:4]) == b'\x28\xb5\x2f\xfd' else zlib.decompress(b)
