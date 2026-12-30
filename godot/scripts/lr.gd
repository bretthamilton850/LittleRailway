class_name LR
## Shared references between the game's parts (the web version kept these as globals).

static var world: World
static var track: Track
static var game: GameCtl
static var jobs: Jobs
static var hud: Hud
static var sfx: Sfx
static var branch: Branch   # the Melbourne trams' Nicholson St branch and depot
static var derail: Derail   # curves, points and buffer stops taken too fast
static var traffic: Traffic   # the City Circle's road traffic and lights (null on the other lines)
static var veh_pack: Dictionary
static var engines: Array = []
static var job_list: Array = []
static var job: Dictionary = {}
static var eng: Dictionary = {}
static var quality := 1   # 0 low, 1 medium, 2 high (see Settings)
static var font: Font
static var mono: Font
static var ui_font_base: Font   # Inter (variable), for the menu and in-game text

## the Big Boy is driven, turned, fired and heard like the Scotsman
static func is_steam(id: String = eng.get("id", "")) -> bool:
	return id in ["steam", "bigboy", "qj", "hudson", "black5", "jupiter"]

## the cable car: no motor, the grip lever clamps it onto the cable; driven from its open front section
static func is_cable() -> bool:
	return eng.get("id", "") == "cablecar"

## a cab you stand in the open (a steam footplate, the cable car's grip section) keeps the vehicle's own outside round you
static func open_cab() -> bool:
	return is_steam() or is_cable()

static func xform(R: Array, at: Array) -> Transform3D:
	return Transform3D(Basis(Vector3(R[0], R[1], R[2]), Vector3(R[3], R[4], R[5]), Vector3(R[6], R[7], R[8])), Vector3(at[0], at[1], at[2]))

static func m4(M: Array) -> Transform3D:
	return Transform3D(Basis(Vector3(M[0], M[1], M[2]), Vector3(M[4], M[5], M[6]), Vector3(M[8], M[9], M[10])), Vector3(M[12], M[13], M[14]))

static func v3(a: Array) -> Vector3:
	return Vector3(a[0], a[1], a[2])

## the web version's eul([a,b,c]) = Rz(c) * Ry(b) * Rx(a)
static func eul(a: float, b: float, c: float) -> Basis:
	return Basis(Vector3(0, 0, 1), c) * Basis(Vector3(0, 1, 0), b) * Basis(Vector3(1, 0, 0), a)
