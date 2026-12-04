# Trains: notes for adding trains and routes

## Categories
Every engine and every route (job) has a category, set in `www/js/world.js` (`ENGINES` and `JOBS`). A route is worked by every engine of its category; the Godot menu (`engines_for` in `godot/scripts/menu.gd`) and the web menu (`jobsFor`) both read the categories, so nothing else needs editing.

| Category  | Routes             | Engines (id)                                                        |
|-----------|--------------------|---------------------------------------------------------------------|
| passenger | country, mountain  | LNER A3 "Flying Scotsman" (steam), BREL Class 43 (HST) "InterCity 125" (hst), EMC EA/EB B&O 51 (ea), ALCO J-3a "Dreyfuss Hudson" (hudson) |
| freight   | logging, mining, coal | EMD FT103 (diesel), ALCO 4000 class "Big Boy" (bigboy), EMD DDA40X "Centennial" (dda40x), Datong QJ "Qianjin" (qj) |
| electric  | sydney             | Downer/CRRC A set "Waratah" (electric), SBB/SLM/ABB Re 460 (re460) |
| bullet    | shinkansen         | Hitachi/Kawasaki Shinkansen 500 Series (shinkansen), Hitachi/Kawasaki et al. 0 Series "Dango-bana" (zero) |

## Routes and their settings
Route names live in `JOBS` (world.js) and the menu's `SHORT`/`WHERE` (menu.gd); weather odds per route in `weather.gd` `CHANCE`. Re-export `vehicles` after renaming (it carries the job names).
- logging: Pacific Northwest Logging Line (Cascade forest, volcano, wet).
- mining: Pilbara Iron Ore Mine (red desert, dry).
- country: English Countryside Loop (hedgerows, villages, churches, rain).
- mountain: Rocky Mountaineer, Vancouver → Banff (snow). Banff (`buildBanff`, `BANFF_LATS`): the CPR station, Banff Avenue's shops, back-street houses and church on the station side, and the Fairmont Banff Springs across the line. Vancouver's train shed is a roof zone (`SITES.roofs`): no rain or snow falls or lies under it, and no trees grow there.
- coal: Hunter Valley Coal Line: steam-era Newcastle yard above the harbour (wharf, coal cranes, collier, barque, Nobbys lighthouse; the town and Christ Church Cathedral on the hill, `buildNewcastle`), then up the valley past vineyards and homesteads (`buildHunter`) to the colliery. Summer storms. Gums are drawn in full (not a `FILLER_ROUTES` forest). The yard's extra storage roads, parked trains and engine shed (`buildYardStock`, `YARD_ROADS`, `SHED`) are scenery only, left of the engine siding.
- sydney: T1 North Shore Line. The real skyline (`buildSydneySkyline`): Sydney Tower, Crown, One Sydney Harbour, the International Towers, Salesforce, Quay Quarter, Governor Phillip, 1 Bligh, Deutsche Bank Place, Chifley, MLC, Australia Square, Citigroup, World Tower, Greenland Centre, and Victoria Cross, 100 Mount St and Northpoint in North Sydney. Each stands at its real street position and at .55 of its real height, matching the half-size Harbour Bridge. The random blocks round them (`buildDistrict` `avoid`) are kept lower.
- shinkansen: Tōkaidō Shinkansen, `sceneTokaido`: Tokyo, Kyoto (the one stop halfway, `TK_KYOTO`), Shin-Osaka, by day, with Fuji (`TK_FUJI`, a `far` mesh that is never range-culled; `buildVolcano`, shared with the logging line, has gullies and a ragged snowline).

## Names and top speeds
Use the full name in `name` and the real top speed in `vmax` (m/s), with a speedometer `dial` a little above it:
EMD FT103 105 km/h, Class 43 HST 200 km/h, A3 145 km/h, Big Boy 110 km/h, 500 Series 300 km/h, Waratah 115 km/h, DDA40X 110 km/h, EMC EA 145 km/h, QJ 80 km/h, 0 Series 220 km/h, J-3a Hudson 150 km/h, Re 460 200 km/h.
The Godot HUD needs a dial face for each dial range; the `ui` export makes them (`gauge_<look>_<dial>`).

## Wagons
- An engine's `wagons` is how many coaches or wagons it hauls. Power cars, tenders, boosters and rear driving cars aren't counted.
- Extra units that always run with an engine (tender, `tender_bigboy`, `tender_qj`, `tender_hudson`, `booster_ea`, `rearcab_<id>`, e.g. the Re 460's Bt driving trailer `rearcab_re460`) are added in `buildTrain` (game.js), `build` (train.gd) and `train_len` (check_platforms.py).
- A route's `car` is the kind of wagon it uses: `coach`, `logcar` or `ore`.
- Counts scale with the engine's power and role:

  | Engine | Wagons | Why |
  |---|---|---|
  | ALCO 4000 class "Big Boy" | 10 | the most powerful freight engine |
  | EMD DDA40X "Centennial" | 10 | the most powerful single-unit diesel |
  | EMD FT103 | 8 | heavy freight diesel |
  | Datong QJ "Qianjin" | 7 | 2-10-2 freight steam |
  | Shinkansen 500 Series | 6 | high-capacity bullet train |
  | SBB Re 460 | 6 | 6,100 kW InterCity locomotive, EW IV coaches |
  | Shinkansen 0 Series | 5 | the first, older bullet train |
  | Class 43 HST "InterCity 125" | 5 | fast express |
  | ALCO J-3a "Dreyfuss Hudson" | 5 | streamlined express steam, 20th Century Limited cars |
  | LNER A3 "Flying Scotsman" | 4 | express steam |
  | EMC EA "B&O 51" (+ EB booster) | 4 | 1937 streamlined express diesel |
  | A set "Waratah" | 4 | suburban electric |

- **For a new train, propose a wagon count from this scale.** Place it against the engines above by tractive power and role. Freight haulers get more, and suburban and older passenger engines get fewer. Never more than `MAX_WAGONS`.
- **Ask the user to confirm the count and the category before building the train.** If the category is new, ask which routes it runs.

## Coal line yard and points
- The coal route (`coal` in `JOBS`, `sceneCoal` in props.js) loads at the far end (`loadFar`) and starts in a yard (`yard`): `SITES.yard` = `COAL` gives the points (`sp`, turnout length `tl`) and the sidings (`off` to the side, buffer `end`). It is Godot-only (`godotOnly` hides it from the web menu).
- Godot: `Track.route` is how the points are set, `Train.route` and each cut's `route` the road they are on; `Track.at_r`/`veh_xform` place vehicles on their road. jobs.gd `_yard_start`, `switch_points`, `yard_step` run the yard and its prompts; the HUD shows a Points button near the yard.
- Loading and unloading stops work in either direction (`front = c + dir * offset`).
- The driver works every set of points on the coal line, and the run-round loop's points on every freight line (`manual_loop()`; `ra.lp.pts`: 0 main, 1 loop). After the turn they lie for the main line: the engine stops `LOOP_STOP` m short until they're set for the loop, and out on the main line it can't reverse back past them until they're set for the main line again.
- Points are shown without words: a dashed green strip lies on the road they're set for (`_glow_strip`), a lamp board by them lights that road's lamp (`_lamp_board`), and the HUD Points button draws a little track plan with that road in green (`points_diagram`, hud `_draw_pts`).

## Stations take up to 10 wagons
- Stations, platforms and freight yards must fit `MAX_WAGONS` (10) behind the longest engine of their category.
- Platform lengths come from `PLATFORM` in `world.js`. Platforms must stand on solid ground: no bridges or viaducts, and no tunnels except underground stations.
- After changing a train or a route, re-export and run:

  ```
  python3 tools/export_godot.py vehicles <route>
  python3 tools/check_platforms.py
  ```

- If a new train is longer, raise `PLATFORM` for its category and re-export the routes. (Electric is 322 m for the Re 460 with 10 EW IV coaches and its Bt.)
- Freight turntables have a 31 m deck (`TT_R`, `TT_DECK` in `props.js`; `DECK` in `check_platforms.py`). A freight engine must fit on it, or both need raising.

## Building props
- `GB.add` ignores `rot` when `R` is given: to turn a cylinder inside a track frame, fold the turn into `R` (`mulR(F.R, eul(...))`), e.g. `cx` wheels need `mulR(F.R, eul([0,0,PI/2]))`.

## Sounds
- Engine and horn clips are synthesised by `tools/make_sounds.py`; add new clips at the end of the script so the existing ones stay the same. Map the engine in `godot/scripts/sfx.gd` (horn `hid`, engine mix, brake kind).
- While a steam whistle blows, the chuffs, working steam and hiss duck to .45 (sfx.gd `duck`) so the whistle carries; the QJ and J-3a whistles also play louder (`horn_on`).
- Phone speakers lose everything under about 300 Hz: a deep whistle needs strong overtones (`steam_whistle(..., harm=...)`) to be heard. Keep exhaust beats modest; overlapping loud beats drive the master limiter and bury the whistle.

## Menu pictures
- Every engine and route needs `godot/data/ui/hero_<id>.pngd` (a 1280x576 game screenshot, HUD hidden, afternoon light) and `icon_<id>.pngd` (tools/make_icons.py).

## Steam engines
- Steam engines are listed in `LR.is_steam()` (lr.gd), which picks the steam HUD, the fire glow and lamp in `Cabs.build`, the chuff sounds in sfx.gd (beats per wheel turn and pitch per engine), and turns the engine with its tender (`n_turn`).
- Every freight engine, steam or diesel, changes direction the same way: uncouple, turn on the turntable, run round the wagons on the loop line, back on (jobs.gd `_make_loop`).
- The QJ's cab has the driver on the left (Chinese practice); `v.cab` x sets the side (negative x is the right).
- The J-3a Hudson (`buildHudson`, `nycCoach`, cab `_hudson`): the casing is the dome's width (`hoodr` shape) back to just ahead of the cab, where only its lower sides step out to the cab's width (`hstep`), and its back end is closed so the cab windows can't see into it; handrails run its full length and round the dome; the cab stands a little above it so the engineer sees over it; stoker fired, power reverse, Valve Pilot. Its own whistle (`horn_hudson`) and standing air pump (`airpump_hudson`).

## Re 460
- `buildRe460`, `ewCoach(idx, cab)` (the Bt when cab), cab `_re460` (driver in the middle). The body is red all over with `lowerSkin`/`topSkin` laid on for the black band, roof and windscreen frames (clean edges), and a `topSkin` patch for each windscreen.
- Push-pull trains (`PUSH_PULL` in train.gd) put the far-end cab the same distance in from its own end, so the far car may be longer than the engine.
- Sounds: `re460_hum` (16.7 Hz transformer), `re460_conv` (GTO converters, stepped), `re460_motor`, `re460_fan`, `horn_re460`.

## Menu
- Three levels (menu.gd): job type (`CAT_ORDER`, each shown by one engine's picture, `CAT_PIC`, with a caption and `CAT_BLURB`), then the track (`jobs_in(cat)`, pictures only, no little engines), then the engine. A new category needs `CATS`, `CAT_ORDER`, `CAT_PIC` and `CAT_BLURB` entries.

## Station ground
- Station flats (`flat:[[lat,r],...]`) are laid .75 m under the lowest rail within ±16 m, so the ground never clips the track and the platform never reads as a bridge (`check_platforms.py`).

## HUD
- A red/green signal beside the map (`Jobs.signal_red`): red once the train is in the right place to stop (a load or unload zone, or the next station) and while it loads, unloads or boards; green when it is clear to go.

## Headlights and wipers
- Headlamps are listed in the model as `v.lamps.push([x, y, z, radius])` beside a dim lens (`e` about .5). The game lights them from the HUD switch.
- Wipers and the panes rain lands on are set in each cab builder in `godot/scripts/cabs.gd` with `_wiper(...)` and `_pane(...)`. Steam cabs have none.
