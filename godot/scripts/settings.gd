class_name Settings
## Remembers the graphics setting and the frame-rate counter between runs, and applies the graphics setting.
## Quality: 0 Low, 1 Medium, 2 High. Phones and tablets start on Medium, computers on High.

const PATH := "user://settings.cfg"
const NAMES := ["Low", "Medium", "High"]
static var show_fps := false
static var derail := true   # trains come off the rails on curves, points and buffer stops taken too fast

static func load_all() -> void:
	var c := ConfigFile.new()
	var mobile := OS.has_feature("mobile")
	LR.quality = 1 if mobile else 2
	if c.load(PATH) == OK:
		if int(c.get_value("game", "version", 1)) >= 2:   # earlier saves used a different scale
			LR.quality = int(c.get_value("game", "quality", LR.quality))
		show_fps = bool(c.get_value("game", "show_fps", false))
		derail = bool(c.get_value("game", "derail", true))

static func save() -> void:
	var c := ConfigFile.new()
	c.set_value("game", "version", 2)
	c.set_value("game", "quality", LR.quality)
	c.set_value("game", "show_fps", show_fps)
	c.set_value("game", "derail", derail)
	c.save(PATH)

## per-setting numbers used across the game
static func pick(low, med, high):
	return [low, med, high][clampi(LR.quality, 0, 2)]

## everything that can change without rebuilding the world
static func apply(vp: Viewport) -> void:
	# draw the 3D scene at a lower resolution and stretch it; the HUD stays at full resolution
	vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
	vp.scaling_3d_scale = pick(0.6, 0.75, 1.0)
	# flagship phones resolve 4x MSAA in tile memory almost for free; mid-range ones get none
	vp.msaa_3d = pick(Viewport.MSAA_DISABLED, Viewport.MSAA_DISABLED, Viewport.MSAA_4X)
	# a steady frame rate: no racing a 90/120 Hz screen and heating the device
	Engine.max_fps = pick(30, 60, 60)
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_ENABLED)
	RenderingServer.directional_shadow_atlas_set_size(pick(512, 512, 4096), true)
	Mats.set_detail(pick(45.0, 110.0, 320.0))
	Mats.set_water_quality(pick(2, 3, 5))
	if is_instance_valid(LR.world):
		LR.world.apply_quality()
	if LR.game and is_instance_valid(LR.game.cam):
		LR.game.apply_quality()
