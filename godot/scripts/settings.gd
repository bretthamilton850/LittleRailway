class_name Settings
## Remembers the graphics setting and sound between runs.

const PATH := "user://settings.cfg"

static func load_all() -> void:
	var c := ConfigFile.new()
	if c.load(PATH) == OK:
		LR.quality = int(c.get_value("game", "quality", 1))

static func save() -> void:
	var c := ConfigFile.new()
	c.set_value("game", "quality", LR.quality)
	c.save(PATH)
