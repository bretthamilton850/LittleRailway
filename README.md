# Trains

A kid-friendly 3D train driving game for Android phones and tablets, made in [Godot 4.3](https://godotengine.org).

Pick passenger, freight or tram, flick through the engines, and drive one: load and unload, stop at stations, work the points and turntables, and watch from outside, from the cab or from the trackside. The weather and the time of day change as you go, and a train taken too fast round a curve comes off the rails (this can be turned off in the pause menu).

## Jobs, routes and engines

| | Engine | Line |
| --- | --- | --- |
| **Passenger** | A3 "Flying Scotsman", InterCity 125 | The Flying Scotsman (London to Edinburgh) |
| | GP40-3 | Rocky Mountaineer (Vancouver to Banff) |
| | LMS "Black Five" | The Jacobite (Fort William to Mallaig) |
| | B&O 51 / J-3a Hudson | The Chicago Limiteds (to Washington / to New York) |
| | F7 "Warbonnet" | Super Chief (Chicago to Los Angeles) |
| | Central Pacific 60 "Jupiter" | The Pacific Railroad (Sacramento to Promontory) |
| | Hitachi/Kawasaki E5 Series "Hayabusa", with an E6 | The Hayabusa: Tokyo to Hokkaido |
| | Siemens/Bombardier "ICE 3" | ICE Cologne to Frankfurt |
| | NR27 | Indian Pacific (Perth to Sydney) |
| | Waratah A set | Sydney T1 North Shore Line |
| | Class 710 | London, Liverpool Street to Chingford |
| | CRRC 7000-series | Chicago L, Kimball round the Loop and back |
| | SBB Re 460 | The Gotthard Line (Zürich to Lugano) |
| | Shinkansen 500 Series and 0 Series | Tōkaidō Shinkansen (Tokyo to Shin-Osaka) |
| | TGV Sud-Est | Paris to the Alps, or Lyon |
| **Freight** | GP9 (SRY 128) | Vancouver Island Log Run |
| | EMD FT103 (Southern 6100) | The Rathole (Cincinnati to Chattanooga) |
| | Datong QJ | Jingpeng Pass (Daban to Jingpeng, Inner Mongolia) |
| | Fortescue 601 (battery) | Pilbara iron ore |
| | Big Boy, DDA40X "Centennial" | The Overland Route (Cheyenne to Ogden) |
| **Tram** | W8, Z3, G class | Melbourne City Circle |
| | Cable car | San Francisco, Powell-Hyde |
| | Remodelado 543 | Lisbon Tram 28 |

Freight engines load at one end and unload at the other (logs onto a barge, ore into a ship, coal at the mine), then turn on the turntable and run round their wagons. Passenger trains stop at every station to let people off and on. The trams stop at the tram stops and give way at the traffic lights.

## Get it on your phone

Every push to `main` that changes the game builds a new APK.

1. On your phone, open this repo's **Releases** page.
2. Open **Trains (latest build)** and download `LittleRailway-Godot.apk`.
3. Open the file. Android asks to allow installs from your browser the first time.

Each build installs over the last as an update and keeps your settings.

## Graphics settings

The game starts on **Low**. Medium and High are in the pause menu.

| | Low | Medium | High |
| --- | --- | --- | --- |
| 3D render scale | 0.6 | 0.75 | 1.0 |
| Anti-aliasing (MSAA) | none | none | 4x |
| Frame cap | 30 fps | 60 fps | 60 fps |
| Fine detail on trains | no | yes | yes |
| Sun shadows | blob under each vehicle | blob under each vehicle | yes |

## How it's made

| Path | What it is |
| --- | --- |
| `godot/` | The game. `godot/scripts/` holds the code, `godot/data/` everything baked for it |
| `models/` | JavaScript that builds every engine, wagon, route, prop and texture in code. It isn't run by the game: the exporter bakes it into `godot/data/` |
| `tools/export_godot.py` | Loads `models/export.html` in headless Chromium and bakes the vehicles and routes |
| `tools/check_platforms.py` | Checks that every platform and yard fits the longest train. Run it after changing a train or route |
| `tools/make_sounds.py` | Synthesises the engine, horn and rail sounds |
| `tools/hud/` | Every engine's speedometer, lever, brake and whistle or horn pull, modelled in Blender |
| `tools/make_icons.py`, `patch_jobs.py`, `bake_sf_dem.py`, `optimise_pack.py`, `shrink_data.py` | Menu icons, a jobs-only update, San Francisco's ground, pack merging, lossless packing before a release |
| `.github/workflows/android-godot.yml` | Builds and signs the APK on GitHub |

`CLAUDE.md` has the detailed rules for engines, routes, wagon counts, platforms, sounds, menu pictures and quality settings.

### Changing a train or a route

Edit the model or route in `models/`, then bake it and check the platforms:

```bash
pip install playwright numpy scipy pillow zstandard
playwright install chromium        # or set CHROME=/path/to/chrome to use an installed Chrome
python3 tools/export_godot.py vehicles <route>
python3 tools/check_platforms.py
```

With no names, `export_godot.py` bakes everything. Exporting `vehicles` redraws every vehicle atlas, and the lettering falls back to another font when fonts.googleapis.com can't be reached, so commit only the atlases of the vehicles you changed.

### Building the APK yourself

The normal way is to open a pull request and merge it to `main`; GitHub Actions builds the APK. To build it locally, use Godot 4.3 with its Android export templates, the Android SDK and JDK 17, sign with the key in `.github/signing/debug.keystore` (alias `androiddebugkey`, password `android`), then run:

```bash
godot --headless --path godot --import
godot --headless --path godot --export-debug "Android" out.apk
```

Don't replace the signing key: a new key means uninstalling the app once before updates install again.
