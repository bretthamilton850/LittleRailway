# Little Railway

A kid-friendly 3D train driving game for Android phones and tablets.

Pick a train, then pick its job:

| Train | Job | What you do |
| --- | --- | --- |
| LNER A3 4472 *Flying Scotsman* (steam) | **Logging train** | Load three log wagons at the forest camp (watch the log loader), steam through the forest to the seaside dock, unload onto a barge with the dock crane, turn on the turntable and head back |
| | **Country passenger train** | A loop through hilly farmland, stopping at four town stations to let passengers off and on |
| EMD *FT 103* (diesel) | **Iron ore train** | Fill three bottom-dump hoppers under the mine's loading bin, cross the Australian desert, drop the ore onto the conveyor to the ship, then turn and go back |
| | **Mountain express** | Leave the big city terminal, climb to the Alpine Chalet at the end of the line, then return to the city by a different route |
| Sydney Trains *Waratah* A set (electric) | **T1 North Shore Line** | Central to Hornsby stopping at all 20 stations, through the city tunnels and over the Harbour Bridge; at Hornsby switch to the train back to Central |

A message warns you to slow down in time for each stop, and a big button pops up when you're in the right place to load, unload or turn around. You can drive from outside the train, from inside the cab, or watch from the trackside.

The Sydney line follows the real station order and spacing, shrunk to about half size so the trip takes a few minutes.

## Two versions

- **Web version** (`www/`): the original, plain HTML and JavaScript with its own WebGL 2 renderer, wrapped as an Android app with Capacitor.
- **Godot version** (`godot/`): the same game ported to [Godot 4.3](https://godotengine.org) for smoother running on phones. It installs as a separate app called *Little Railway* with the id `com.littlerailway.godot`, so you can keep both.

The Godot version doesn't rebuild the worlds itself yet. `tools/export_godot.py` runs the web version in a headless browser and bakes every engine, carriage, route, prop, HUD picture and sound into `godot/data/`. If you change a route or a model in `www/`, run it again:

```bash
pip install playwright numpy pillow && playwright install chromium
python3 tools/export_godot.py            # or name parts: vehicles logging country mining mountain sydney ui
```

### Trains, routes and categories

Every engine and route has a category: **passenger** (country, mountain), **freight** (logging, mining), **electric** (Sydney) or **bullet** (Shinkansen). A route is worked by every engine of its category. Each engine sets how many wagons it hauls (`wagons` in `www/js/world.js`), and each route sets what kind they are (coaches, log cars or ore hoppers). Stations and freight yards are built to take 10 wagons behind the longest engine of their category; `python3 tools/check_platforms.py` checks this after an export. See `CLAUDE.md` for the full rules.

The Godot version's engine, rail-joint and horn sounds are synthesised by `tools/make_sounds.py` (numpy + scipy); the `ui` export step runs it for you.

## Get it on your phone

Every push to `main` builds an Android app automatically:

1. On your phone, open this repo's **Releases** page.
2. For the Godot version, tap **Little Railway, Godot version (latest build)** and download `LittleRailway-Godot.apk`. For the web version, tap **Little Railway (latest build)** and download `LittleRailway.apk`.
3. Open the file. Android will ask to allow installs from your browser the first time.

The build is also attached to each run on the **Actions** tab.

## How it's built

The game is plain HTML and JavaScript with its own WebGL 2 renderer. There's no game engine and nothing to install to run it.

| Path | What it is |
| --- | --- |
| `www/index.html` | Page layout: menu, HUD and overlays |
| `www/js/shaders.js` | All GLSL: lighting, terrain, grass, water, sky and post-processing |
| `www/js/core.js` | Maths, WebGL setup, shadow maps, HDR render targets and the geometry builder |
| `www/js/world.js` | Engines and jobs, track, terrain, tunnels, stations, towns, trees and people |
| `www/js/props.js` | The five routes, plus turntables, cranes, the barge, the mine, the ore port and Sydney landmarks |
| `www/js/trains.js` | Wagons, wheels, bogies and shared vehicle parts |
| `www/js/engines.js` | Detailed locomotive models and their painted details |
| `www/js/game.js` | Driving, cameras, rendering, audio and menus |
| `www/js/jobs.js` | Gameplay for each job: loading, unloading, turntables, station stops |
| `www/js/hud.js` | Driving controls themed per engine: gauges, power lever, brake, whistle pull, brake sounds |
| `capacitor.config.json` | Wraps the web game as an Android app ([Capacitor](https://capacitorjs.com)) |
| `.github/workflows/android.yml` | Builds the APK on GitHub |

Graphics settings (fast / good / best) are in the pause menu.

### Run it on a computer

```bash
npx http-server www -p 8080
```

Then open http://localhost:8080. Opening `www/index.html` directly also works.

### Build the APK yourself

You'll need Node 20, JDK 17 and the Android SDK:

```bash
npm install
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```
