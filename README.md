# Little Railway

A kid-friendly 3D train driving game for Android phones and tablets.

- **3 places:** Green Valley, Snowy Peaks and Sunny Seaside
- **3 engines:** LNER A3 4472 *Flying Scotsman* (steam), EMD *FT 103* (diesel) and a Sydney Trains *Waratah* A set (electric), each with matching carriages
- **5 kinds of wagon:** passenger coaches, goods vans, milk tankers, coal wagons and log wagons
- **Missions:** First trip, Grand tour, Slow zone, Speedy lap and Free ride, with stars to earn
- **Views:** drive from outside the train, from inside the cab, or watch from the trackside

## Get it on your phone

Every push to `main` builds an Android app automatically:

1. On your phone, open this repo's **Releases** page and tap **Little Railway (latest build)**.
2. Download `LittleRailway.apk` and open it. Android will ask to allow installs from your browser the first time.

The build is also attached to each run on the **Actions** tab.

## How it's built

The game is plain HTML and JavaScript with its own WebGL 2 renderer. There's no game engine and nothing to install to run it.

| Path | What it is |
| --- | --- |
| `www/index.html` | Page layout: menu, HUD and overlays |
| `www/js/shaders.js` | All GLSL: lighting, terrain, grass, water, sky and post-processing |
| `www/js/core.js` | Maths, WebGL setup, shadow maps, HDR render targets and the geometry builder |
| `www/js/world.js` | Locations, track, terrain, stations, trees, houses and people |
| `www/js/trains.js` | Wagons, wheels, bogies and shared vehicle parts |
| `www/js/engines.js` | Detailed locomotive models and their painted details |
| `www/js/game.js` | Driving, missions, cameras, rendering, audio and menus |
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
