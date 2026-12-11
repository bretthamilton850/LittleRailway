# Trains: notes for adding trains and routes

## Categories
Every engine and every route (job) has a category, set in `www/js/world.js` (`ENGINES` and `JOBS`). A route is worked by every engine of its category; the Godot menu (`engines_for` in `godot/scripts/menu.gd`) and the web menu (`jobsFor`) both read the categories, so nothing else needs editing.

| Category  | Routes             | Engines (id)                                                        |
|-----------|--------------------|---------------------------------------------------------------------|
| passenger | country, mountain, highlands | LNER A3 "Flying Scotsman" (steam), BREL Class 43 (HST) "InterCity 125" (hst), EMC EA/EB B&O 51 (ea), ALCO J-3a "Dreyfuss Hudson" (hudson) |
| freight   | logging, mining, coal | EMD FT103 (diesel), ALCO 4000 class "Big Boy" (bigboy), EMD DDA40X "Centennial" (dda40x), Datong QJ "Qianjin" (qj) |
| commuter  | sydney             | Downer/CRRC A set "Waratah" (electric), SBB/SLM/ABB Re 460 (re460) |
| highspeed | shinkansen         | Hitachi/Kawasaki Shinkansen 500 Series (shinkansen), Hitachi/Kawasaki et al. 0 Series "Dango-bana" (zero) |
| tram      | melbourne          | MMTB W class W8 (wclass), Comeng Z class Z3 (zclass), Alstom Flexity 2 "G class" (gclass) |

## Routes and their settings
Route names live in `JOBS` (world.js) and the menu's `SHORT`/`WHERE` (menu.gd); weather odds per route in `weather.gd` `CHANCE`. Re-export `vehicles` after renaming (it carries the job names).
- logging: Pacific Northwest Logging Line (Cascade forest, volcano, wet).
- mining: Pilbara Iron Ore Mine (red desert, dry).
- country: English Countryside Loop (hedgerows, villages, churches, rain).
- mountain: Rocky Mountaineer, Vancouver → Banff (snow). Banff (`buildBanff`, `BANFF_LATS`): the CPR station, Banff Avenue's shops, back-street houses and church on the station side, and the Fairmont Banff Springs across the line. Vancouver's train shed is a roof zone (`SITES.roofs`): no rain or snow falls or lies under it, and no trees grow there.
- coal: Hunter Valley Coal Line: steam-era Newcastle yard above the harbour (wharf, coal cranes, collier, barque, Nobbys lighthouse; the town and Christ Church Cathedral on the hill, `buildNewcastle`), then up the valley past vineyards and homesteads (`buildHunter`) to the colliery. Summer storms. Gums are drawn in full (not a `FILLER_ROUTES` forest). The yard's extra storage roads, parked trains and engine shed (`buildYardStock`, `YARD_ROADS`, `SHED`) are scenery only, left of the engine siding.
- sydney: T1 North Shore Line. The real skyline (`buildSydneySkyline`): Sydney Tower, Crown, One Sydney Harbour, the International Towers, Salesforce, Quay Quarter, Governor Phillip, 1 Bligh, Deutsche Bank Place, Chifley, MLC, Australia Square, Citigroup, World Tower, Greenland Centre, and Victoria Cross, 100 Mount St and Northpoint in North Sydney. Each stands at its real street position and at .55 of its real height, matching the half-size Harbour Bridge. The random blocks round them (`buildDistrict` `avoid`) are kept lower.
- melbourne: Melbourne City Circle (route 35), Godot-only, `www/js/melbourne.js`. Real scale on the Hoddle Grid (turned 20°; grid u east along Flinders St from Spencer St, v north; `mw`/`ml` convert, `MR` orients boxes, `melRoad(u,v)` is street level). Clockwise on the outer track: Flinders St west, Harbour Esplanade north, La Trobe St east (over the yards on its bridge), Spring St south; s = 0 is on La Trobe St just short of the branch's points (`MEL_U0`), so the branch's s never runs past the loop's end. Stops (`style:'tram'`, `buildTramStop`, platform on the left, `side:-1`), in s order: Parliament, Flinders Street Station, Market Street, Docklands, Melbourne Central, State Library, Russell Street; the run starts at Flinders Street Station (the job's `first`, read by jobs.gd `start`). Southern Cross (`melDocklands`): the yards start north of Flinders St's footpath (`inYard`), V/Line and Metro sets stand in them and at the platforms, the dune roof (`yr`, below La Trobe St's level) has a domed vent on each crest and ribs, and La Trobe St's bridge deck is laid in 2 m pieces under the rising road. Flinders St's south side west of the station (`melViaduct`, `melViaPath`, `MEL_VIA`), as it is in Street View: a bluestone retaining wall with an iron palisade (Elizabeth to Queen St), the brick vaults of Banana Alley at Market St, then the open viaduct (riveted plate girders on rows of red-brick piers with bluestone plinths and caps, railings, overhead portals) over lawns and garden beds; past William St it swings behind the apartment towers between King and Spencer St, then curves over Flinders St (no piers within 27 m of its centre line) into Southern Cross. London planes line both Flinders St footpaths; Harbour Esplanade has Norfolk Island pines (`'pine'`) along its footpaths and the promenade, bollards on the sea wall, and its tracks on a reservation of brown pavers between low kerbs. Landmarks in `melFlinders`, `melDocklands`, `melLaTrobe`, `melSpring`, `melSkyline`; street fronts in `melBlocks`/`melLot` (keep clear of `MEL_RES`), block interiors and the city beyond the grid in `melTower`/`melFill`; streets, kerbs, rails and markings in `melStreets`; overhead, signals and trees in `melFurniture`; pedestrians in `SC.walkers`. `SC.street` lays the track flush in the road; `SC.amb` lifts the ambient light in the street canyons.
- highlands: Scottish Highlands, Fort William → Glenfinnan → Arisaig → Mallaig (`www/js/highlands.js`, `sceneHighlands`, Godot-only). `HL_PTS` is the line, `hlWater` the lochs and sea (Linnhe/Eil, Shiel south of the viaduct, Eilt with its islands, the Mallaig sea loch). The Glenfinnan-style viaduct (`buildGlenfinnanViaduct`, `HL_VIA`, `SITES.viaduct`) is a curve of 15 m round arches on slender piers, the spandrels filled in 32 slices per arch; the Monument at the head of Loch Shiel (`buildMonument`). White harled towns (`buildHighlandTowns`), Mallaig harbour (`buildMallaigHarbour`). `rockK` (.4) thins the bare rock on the steep hillsides (world.js `buildTerrain`), `ttR` (17.6) sets the turntables' size for this scene (props.js `ttR()`).
  - Job kind `terminus` (jobs.gd): stop at every station; at the end everyone gets off (`pax_swap`), then a steam engine pulls up to the turntable, uncouples its coaches (`Train.coach_cut` makes coaches count as `wagons()`), turns and runs round on the loop line like the freight engines (`_tt_phase`, `LOOP_SIDE`), others "Change ends"; then `_next_leg` starts the other run back, boarding first (`leg_start`).
  - Day or night sleeper (daycycle.gd `ROUTES`, `KEYS`): `roll()` picks day (leaves 7:12, arrives after sunset) or night (leaves 19:36, overnight, arrives at dawn) at random; the hour follows progress between the end stations; `next_leg` flips it for the run back; headlights come on for a night leg.
- shinkansen: Tōkaidō Shinkansen, `sceneTokaido`: Tokyo, Kyoto (the one stop halfway, `TK_KYOTO`), Shin-Osaka, by day, with Fuji (`TK_FUJI`, a `far` mesh that is never range-culled; `buildVolcano`, shared with the logging line, has gullies and a ragged snowline).

## The FT103
- Drawn as the preserved FT demonstrator 103 (engines.js `buildDiesel`): dark blue-black (`NV` 0x1b1f2c) with a broad yellow band split by a black stripe and "ELECTRO-MOTIVE" on it (the `side` decal), a thin yellow line along the top; on the nose the bands sweep up toward the middle as wings (`colF`, offset `o`) under the GM shield (`gm` decal); the round headlight drum on top of the nose, number boards "103" with marker lamps beside it, three chrome bars round the bottom of the nose; portholes and louvres along the upper side. Fine detail: grab irons, gutters, engine-room doors, steps, sand fillers, hoses, cut levers, wipers.
- Cab (cabs.gd `_diesel`, from a photo of 103's): pale grey-green walls, light ceiling, red-brown floor, two windscreens with sun visors, orange-red leather swivel seats with chrome arms on grey pedestals (the fireman's on a raised step), the tall white brake stand beside the engineer, the control stand at his right, a gauge panel under his windscreen, pull cords with wooden handles, the water cooler with its glass jug and the louvred heater on the fireman's side.

## The Flying Scotsman (A3)
- Drawn as preserved, BR No. 60103 (engines.js `buildSteam`, `buildTender`): Brunswick green (`AG` 0x2f5e38) with orange-and-black lining, German-style smoke deflectors, double chimney, the BR crest on the tender (`brCrest`, `BR_LINE`), the 34A shed plate, "A3" on the buffer beam. Fine detail in `a3Fine`/`a3TenderFine`.
- Cab (cabs.gd `_steam`, from a photo of 60103's): green sides, varnished frames, cream roof, black backhead with an oval fire door, copper pipes, brass injector wheels and lubricators, the gauge row under the roof on the driver's side, the white vacuum brake valve, screw reverser, tall green seats.

## The DDA40X
- Drawn as Union Pacific 6936 (engines.js `buildDDA40X`, from photos): the long hood (`hood` shape: square, small rounded corners) has, from the cab back, the electrical cabinet, engine 1, the grey dynamic brake blister on the roof in the middle, engine 2, and the radiators at the rear, flared wider at the top with dark grilles and three fans. Armour Yellow, a Harbor Mist Gray roof with a red line under it, another red line along the sill over the dark grey frame; the `hood` decal carries the doors, the spaced "UNION PACIFIC" and the shield at the end of the lettering (so it sits by the cab on one side and by the radiators on the other, as on 6936). The nose (`nose` decal): "UNION PACIFIC" and the winged shield, twin headlights one over the other, ditch lights on the pilot; black "6936" boards angled on the cab's brow; silver handrails, silver-grey trucks, fuel tank and air reservoirs. Fine detail in `ddFine` and `ddTruck`.
- Cab (cabs.gd `_dda40x`, from photos of 6936's): cream walls and ceiling, cream vinyl seats; the AAR control stand at the engineer's left with its face toward him: the 26L brake valves on a grey plate at the back, throttle, reverser and dynamic brake in their slots in the middle, the load meters on a leaning panel with the green-faced speed recorder on top, the beige gauge box with two air gauges over a red strip at the front. `_dda40x_nose` draws the nose seen through the windshields.

## Names and top speeds
Use the full name in `name` and the real top speed in `vmax` (m/s), with a speedometer `dial` a little above it:
EMD FT103 105 km/h, Class 43 HST 200 km/h, A3 145 km/h, Big Boy 110 km/h, 500 Series 300 km/h, Waratah 115 km/h, DDA40X 110 km/h, EMC EA 145 km/h, QJ 80 km/h, 0 Series 220 km/h, J-3a Hudson 150 km/h, Re 460 200 km/h, W8 40 km/h (the City Circle limit), Z3 70 km/h, G class 80 km/h. The trams use the electric (digital) HUD.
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

- Tram liveries (trams.js `TRAM_ATLAS`, built fresh on each call: never cache it, the atlas must be made after the export hook): W8 925 in City Circle green and cream with gold lining, the round City Circle emblem on the dash, `925`, a green destination box and the `35` box on a roof post; Z3 and G class in the PTV livery (white, the geometric green `tri` pattern laid with `texPanel`, yellow (Z3) or yellow-edged black (G) doors). The Z3 has the green behind each cab and along the roof line, black AC pods, an LED route box and a single-arm pantograph (`armPanto`); the G class has the green only on its end sections' upper sides (lower body white) and a white middle section. Side windows use `sideWin` (frame, glass, dark backing).
- Trams have no wagons (`wagons:0`): each runs as built. Shared tram parts in trams.js: `tramBogie` (axleboxes, springs, brake shoes), `tramDoor`, `tramMirror`, `tramWiper`, `capStrips` (ends closed in horizontal strips so the livery bands stay clean). The G class is three sections (`gclass`, `gmid_gclass`, `rearcab_gclass`, joined with bellows): the windscreen is the nose loft's own black glass wrapping round the corners (no flat pane in front), a black lamp band, one continuous black window band split by slim pillars between the doors, and on the end sections the green over the window band and the whole corner behind the cab.
- **For a new train, propose a wagon count from this scale.** Place it against the engines above by tractive power and role. Freight haulers get more, and suburban and older passenger engines get fewer. Never more than `MAX_WAGONS`, and never more than six on a commuter train.
- **Ask the user to confirm the count and the category before building the train.** If the category is new, ask which routes it runs.

## Coal line yard and points
- The coal route (`coal` in `JOBS`, `sceneCoal` in props.js) loads at the far end (`loadFar`) and starts in a yard (`yard`): `SITES.yard` = `COAL` gives the points (`sp`, turnout length `tl`) and the sidings (`off` to the side, buffer `end`). It is Godot-only (`godotOnly` hides it from the web menu).
- Godot: `Track.route` is how the points are set, `Train.route` and each cut's `route` the road they are on; `Track.at_r`/`veh_xform` place vehicles on their road. jobs.gd `_yard_start`, `switch_points`, `yard_step` run the yard and its prompts; the HUD shows a Points button near the yard.
- Loading and unloading stops work in either direction (`front = c + dir * offset`).
- The driver works every set of points on the coal line, and the run-round loop's points on every freight line (`manual_loop()`; `ra.lp.pts`: 0 main, 1 loop). After the turn they lie for the main line: the engine stops `LOOP_STOP` m short until they're set for the loop, and out on the main line it can't reverse back past them until they're set for the main line again.
- Points are shown without words: a dashed green strip lies on the road they're set for (`_glow_strip`), a lamp board by them lights that road's lamp (`_lamp_board`), and the HUD Points button draws a little track plan with that road in green (`points_diagram`, hud `_draw_pts`).

## Stations take up to 10 wagons (commuter 6)
- Stations, platforms and freight yards must fit `MAX_WAGONS` (10) behind the longest engine of their category; commuter trains are capped at six cars (`MAX_CAT`/`maxWagons` in world.js, `MAX_BY_CAT` in check_platforms.py), so commuter platforms are 212 m (the Re 460, six EW IV coaches and its Bt).
- Platform lengths come from `PLATFORM` in `world.js`. Platforms must stand on solid ground: no bridges or viaducts, and no tunnels except underground stations.
- After changing a train or a route, re-export and run:

  ```
  python3 tools/export_godot.py vehicles <route>
  python3 tools/check_platforms.py
  ```

- If a new train is longer, raise `PLATFORM` for its category and re-export the routes.
- Freight turntables have a 31 m deck (`TT_R`, `TT_DECK` in `props.js`; `DECK` in `check_platforms.py`). A freight engine must fit on it, or both need raising.

## Building props
- `GB.add` ignores `rot` when `R` is given: to turn a cylinder inside a track frame, fold the turn into `R` (`mulR(F.R, eul(...))`), e.g. `cx` wheels need `mulR(F.R, eul([0,0,PI/2]))`.

## Sounds
- Engine and horn clips are synthesised by `tools/make_sounds.py`; add new clips at the end of the script so the existing ones stay the same. Map the engine in `godot/scripts/sfx.gd` (horn `hid`, engine mix, brake kind).
- While a steam whistle blows, the chuffs, working steam and hiss duck to .45 (sfx.gd `duck`) so the whistle carries; the QJ and J-3a whistles also play louder (`horn_on`).
- Trams ring a bell (`horn_wclass` foot gong, `horn_zclass` electric gong, `horn_gclass` electronic gong; the HUD relabels the pull BELL). Running sounds: `w_motor`, `w_comp` (W), `z_chop`, `z_motor` (Z3), `g_inv`, `g_motor`, `g_hvac` (G), `tram_squeal` on the corners; `crash`, `car_horn`.
- Collisions: `crash` (a tram into a car, a buffer stop, a vehicle landing after a fall) is a heavy thump, buckling and ringing steel, crumpling, a little glass and bits clattering down; `derail` (derail.gd, when a train comes off) is a heavy hit, then steel grinding over the sleepers, the wheels screaming, couplings banging and stones flying, and a last lurch. Both are kept mostly between 150 Hz and 3 kHz (a phone speaker loses the rest), each from its own random stream, and play at full level (not `RUN_K`).
- The Big Boy has its own deep chime (`horn_bigboy`, strong overtones, played at 1.8) rather than the A3's whistle pitched down, and its exhaust ducks to .3 under it.
- Phone speakers lose everything under about 300 Hz: a deep whistle needs strong overtones (`steam_whistle(..., harm=...)`) to be heard. Keep exhaust beats modest; overlapping loud beats drive the master limiter and bury the whistle.

## Menu pictures
- Every engine and route needs `godot/data/ui/hero_<id>.pngd` (a 1280x576 game screenshot, HUD hidden, afternoon light) and `icon_<id>.pngd` (tools/make_icons.py).

## Android builds
- The Godot APK is signed with one fixed key (`.github/signing/debug.keystore`, alias `androiddebugkey`, password `android`) and the workflow sets `version/code` to 100 + the run number, so each new APK installs over the last as an update (keeping the saved settings). Don't regenerate the key: a new key means uninstalling the app once.

## Graphics settings and fine detail
- The game starts on Low (`Settings.load_all`; saves from before settings version 3 start on Low once, then the player's choice is kept). Medium and High add the trains' fine detail, shadows (High) and the rest (`Settings.pick`).
- A vehicle's fine detail is drawn into `v.fg` (trains.js `newV`), exported as `fine` and shown only on Medium and High (train.gd `Veh.fine`, game.gd `apply_quality` and the cab-view shell toggle). Put small parts there (pipes, rivets, stanchions, brackets, steps), not in `v.g`.
- The Big Boy's fine detail (`bigBoyFine`, from photos of 4014): the big steam and exhaust pipes along the boiler, handrail stanchions, smokebox rivet rings and door dogs, the bell, class lamps, steps, cut levers and knuckle coupler, cylinder head studs and drain cocks, mechanical lubricators, air reservoirs, sand pipes, brake shoes, truck side frames, the turbo-generator, safety valves, the grey panel on the fireman's side of the firebox; the tender's truck frames, rivet rows, ladder, top handrail and water hatch. The X4014 plate on top of the smokebox is always drawn. The front end (always drawn, as in photos of 4014): a long pilot deck reaching 2.7 m out ahead of the smokebox over the leading truck; at its front a tall housing with two louvred grilles, the headlight on top between the number board and the shield, handrails round it; the two air pumps on the deck behind it; the end beam, knuckle coupler and a pilot of upright bars; the bell on top of the smokebox behind the X4014 plate; no headlight on the smokebox (just the door ring, hinge straps and round plate). The four-wheel leading truck has big spoked wheels (r .56) at z 8.75 and 6.7 (before the shift), the rear pair under the front cylinders, with outside frames over the wheel tops, pedestal straps, silver axle caps, leaf springs and the bolster. The long front end made the engine 18.6 m: `shiftV` moves the whole model back 1.1 m so the cab still meets the tender, and Cabs.build moves the Big Boy's cab back the same (`off`). On Medium and High also the class lamps on the housing, cut levers and hoses.
- Exporting `vehicles` here redraws every vehicle atlas; text in Fredoka (a web font) comes out in a fallback font where fonts.googleapis.com can't be reached, so commit only the atlases of the vehicles you changed.

## Steam engines
- Steam engines are listed in `LR.is_steam()` (lr.gd), which picks the steam HUD, the fire glow and lamp in `Cabs.build`, the chuff sounds in sfx.gd (beats per wheel turn and pitch per engine), and turns the engine with its tender (`n_turn`).
- Every freight engine, steam or diesel, changes direction the same way: uncouple, turn on the turntable, run round the wagons on the loop line, back on (jobs.gd `_make_loop`).
- The Big Boy's cab (`_bigboy`, from a photo of 4014's): green walls and roof, a gloss-black backhead with faded red handwheels on black valve bodies (`valve`), red T-handles and the injector lever, the butterfly fire doors and heel plate, two water glasses, the turret under the roof, a red wheel hanging from the roof, grey ribbed vinyl seats, chequer plate down the middle of the floor and timber along the sides; the throttle, brake stand and power reverse (toothed quadrant, red handle) at the engineer's side. Extra small valves and pipes on Medium and High.
- The QJ's cab has the driver on the left (Chinese practice); `v.cab` x sets the side (negative x is the right).
- The J-3a Hudson (`buildHudson`, `nycCoach`, cab `_hudson`): the casing is the dome's width (`hoodr` shape) back to just ahead of the cab, where only its lower sides step out to the cab's width (`hstep`), and its back end is closed so the cab windows can't see into it; handrails run its full length and round the dome; the cab stands a little above it so the engineer sees over it; stoker fired, power reverse, Valve Pilot. Its own whistle (`horn_hudson`) and standing air pump (`airpump_hudson`).

## Re 460
- `buildRe460`, `ewCoach(idx, cab)` (the Bt when cab), cab `_re460` (driver in the middle). The body is red all over with `lowerSkin`/`topSkin` laid on for the black band, roof and windscreen frames (clean edges), and a `topSkin` patch for each windscreen.
- Push-pull trains (`PUSH_PULL` in train.gd) put the far-end cab the same distance in from its own end, so the far car may be longer than the engine.
- Sounds: `re460_hum` (16.7 Hz transformer), `re460_conv` (GTO converters, stepped), `re460_motor`, `re460_fan`, `horn_re460`.

## Menu
- Five job types (category ids `freight`, `passenger`, `commuter`, `highspeed`, `tram`; shown as Freight, Passenger, Commuter, High-Speed, Tram).
- The menu fits itself to the screen (`_fit`): margins clear of the phone's safe area (rounded corners, cut-out, gesture bar), and the whole layout scales down if the screen is too short. The blurb shows at most 4 lines.
- Three levels (menu.gd): job type (`CAT_ORDER`, each shown by one engine's picture, `CAT_PIC`, with a caption and `CAT_BLURB`), then the track (`jobs_in(cat)`, pictures only, no little engines), then the engine. A new category needs `CATS`, `CAT_ORDER`, `CAT_PIC` and `CAT_BLURB` entries.

## Station ground
- Station flats (`flat:[[lat,r],...]`) are laid .75 m under the lowest rail within ±16 m, so the ground never clips the track and the platform never reads as a bridge (`check_platforms.py`).

## Melbourne's Nicholson St branch and depot
- Geometry (melbourne.js `melBranch`, `MEL_BR`): points on La Trobe St 3.5 m short of the corner (J, main s `sp`) turn left onto Spring St's west track, north up Nicholson St across Victoria Pde, Gertrude St and Johnston St (each with lights), right into the Nicholson St Depot (fictional; `MEL_BR.SHED`), round the balloon loop through the brick car shed (four roads: in, out and two spare roads with a parked G, Z3 and W8), back down the east track and straight across La Trobe St onto Spring St, joining the City Circle at the end of the corner (M, main s `sm`). `melDepot`: the shed, yard, offices, the Royal Exhibition Building in the Carlton Gardens, Nicholson St's terraces, poles and wires. `SC.extra` widens the terrain to cover it.
- Godot (`branch.gd`, `Track.BR`, `Track.br`): a train on the branch keeps one s: up to `sp` the main line, `sp..sp+Lb` the branch (`Track.br_at`), beyond that the main line shifted by `D = Lb - (sm - sp)`; `Track.at_r`/`fr_r` place by road. `Branch.step` (after `yard_step`) puts the train on the branch when its leading end comes through the points with them set for it, and back to the main line (s shifted back) once the whole train is past M, or when it backs out over the points; then the points fall back for the City Circle.
- The HUD's Points button (Depot / City Circle, with a plan) shows within 300 m of the points (`Branch.near`, `switch`, `fouled`). On the branch the City Circle's stations, red-light checks and crossings are set aside; the branch's crossings (`br`, k after the route's) and give-way places (`pseudo`, `n` signals: the points, back across La Trobe St, the depot gate) take over. The job: park wholly inside the shed and stand still ("Parked!"), then drive on round the loop and back.
- Derailing follows the branch's own curvature (`bkap`); its first 34 m are points (25 km/h). Headlights and the map follow the road.

## Melbourne traffic (Godot `traffic.gd`)
- melbourne.js `melTraffic` exports `SITES.traffic`: the intersections (`MEL_X`: crossroads `X`/`X1`, T junctions `Tn`/`Ts`/`Te`/`Tw`), each one's track range and tram stop line; the lanes (two loops round the route either side of the tracks, the cross-street lanes; a T's turning lanes `join` a loop); the signal heads.
- Lights cycle every 48 s (route green 0-24, amber to 27, cross green 29-44, amber to 47), offset per intersection. Cars follow an intelligent-driver model, stop for red/amber, wait while the tram is across their lane, wait for a gap to merge.
- The tram is warned of a red light ahead, told when it runs one, and the HUD signal shows red for a red light within 60 m. A tram that touches a car (rectangle overlap) crashes: the car is first moved clear of the tram, then becomes a `RigidBody3D` shoved at no more than 7 m/s and scrubbed to a stop within a few metres (damping, tyre friction), the tram stops, and the driver restarts from the last stop served (`Traffic.last`).

- Other trams (`melTraffic` `tlanes`, exported as lanes with `tram:true`, `stops` and `next`; traffic.gd `_spawn_tram`, `_place_tram`): Z3s and G classes only (`TRAM_KEYS`; the W8s are the City Circle's own), the G's three sections each laid on its own chord. They run anticlockwise on the inner track (about one every 600 m) and up and down William, Elizabeth and Swanston Streets (the north-going on the west track; William and Elizabeth turn back short of Flinders St, Swanston runs on to Princes Bridge, its rails drawn that far). The cross-street lines are shuttles: at a line's end the tram stands 20 s, then changes ends (`rev`: sections in the other order, each turned round) onto the other track's lane (`next`) when its start is clear and nobody is within 70 m to see the hop. They follow one another like the cars, obey the lights (`m` round the route, `c` across it), wait while the City Circle tram is across their way, and dwell 14 s at each stop; the inner track's stops are mid-block, clear of every intersection.
- Keep the box clear (`_limit`, `BOX`): no car or tram goes past its stop line unless there is room beyond the intersection for its whole length, so queues never block a crossing. Stops and line ends are set `GAP0` beyond the point so the following model actually reaches them. Loop lanes wrap `d` so each lane stays in order of position. Running into a cross-street tram crashes like a car (`_crash_tram`: both stop, the run restarts); the inner-track trams are on the other track and are not tested.
- Nicholson St has a lane each way (`nLanes`): north from La Trobe St, south merging onto Spring St's (the join is gated by the lane's last entry), and its cross streets lanes across both tracks.
- Cars: about 300 at a time (lanes round the route every ~55 m, cross streets every ~34 m, new ones every 4-10 s, at most 330).

## HUD
- Passengers: `Jobs.cap` is what the train holds, from `PAX_CAR` (per coach) and `PAX_OWN` (the engine's own cars: multiple units, driving trailers, trams; seated plus standing for commuter trains and trams). At each stop `pax_swap` lets 20-50% off (everyone at a metro terminus) and the platform's crowd on as far as there is room. The figures on the platform still come from `swap_passengers`.
- The pause menu: Keep driving, Start again, then the settings two by two (Sound, Graphics, Frame rate, Derailing), then Choose another train.
- The mission panel (top centre, 300 wide) and the toasts (just under it, small) stay out of the view ahead.
- A red/green signal beside the map (`Jobs.signal_red`): red once the train is in the right place to stop (a load or unload zone, or the next station) and while it loads, unloads or boards; green when it is clear to go.

## Headlights and wipers
- The lit pool ahead (`_lay_pool`) is a strip laid on the track itself from the lamps out to `POOL_LEN` (140 m), so it follows curves and grades; on High a spotlight reaches 240 m. Both get stronger the darker it is (night, tunnel, storm, fog).
- Headlamps are listed in the model as `v.lamps.push([x, y, z, radius])` beside a dim lens (`e` about .5). The game lights them from the HUD switch.
- Wipers and the panes rain lands on are set in each cab builder in `godot/scripts/cabs.gd` with `_wiper(...)` and `_pane(...)`. Steam cabs have none.
- The W class cab's ceiling is a smoke-darkened varnished cream (`0x8c7a56`), its roof lamp dim.
- Tram cabs (cabs.gd `_tram_w`, `_tram_z`, `_tram_g`, from photos of the real ones; `_btn` push buttons and lamps, `_toggle` switches). W8: duck-egg green panels, a green ledge round under the windows, mustard frames; the controller cabinet at the left with the brass-boss power handle and the reverser key, the black instrument box (speedometer, the traction display `A_LCD`, lamp-buttons, the green track-brake button), the air-brake valve on its column, the emergency stop box and brass air gauge on the ledge, the hand-brake's D-handle. Z3: beige walls, blue carpet, the AEG desk (a long black panel leaning back under the windscreen: breakers, the blue forward/reverse switch, the red battery switch, toggles, coloured push buttons, speedometer and air gauge) over a grey casing, chequer-plate footrest and three pedals, the ticketing console at the right. G: a charcoal desk with the speedometer screen in a pod (`A_GSPEED`), the touch screen at the left (`A_TABLET`), the key panel (`A_LEDPANEL`), lit buttons and the emergency stop at the right.

## Derailing (Godot `derail.gd`)
- `Derail.setup` works out the main line's curvature (`kap`, over ±9 m). A train comes off where its speed is over `off_v(s) = sqrt(A_OFF/κ)` under any vehicle (`A_OFF`: tram 3.8, highspeed 7.0, others 5.9 m/s²). The driver is told "Sharp curve ahead: N km/h" while there is still room to brake.
- The HUD's limit sign (hud `_draw_limit`, left side under the Mission button) always shows `limit_info()`: the top speed here (`shown`, a little under `off_v`, in 5 km/h steps, at most the engine's top speed), or a lower one coming up within braking distance with "in N m"; 25 km/h in the points. It flashes when the train is faster.
- Points: only while a vehicle is actually off the main line (`in_points()`: `Track.lat_of` on the yard roads, the distance from the main line on the run-round loop), keep to `POINTS_V` (25 km/h); above `POINTS_OFF` (45 km/h) it derails. Hitting a buffer stop above `BUFFER_V` (27 km/h) derails the engine.
- Off the rails (`vst`, one entry per vehicle), the vehicles slew out to the outside of the curve, jack-knife and roll over, more the faster they were going (`sev`); the leading one always rolls. Where the line is up in the air (more than 3 m over the ground: a bridge, a viaduct) a vehicle slewed past the deck edge falls under gravity, turning over, to the ground or into the water. Dust, sparks, crashes and a camera shake. The run's objective is kept (`saved`, and `Jobs.set_obj` holds new ones back while derailed). "Put the train back on the rails" (`rerail`) puts it back 60 m short.
- The pause menu's Derailing switch (`Settings.derail`, saved) turns it off.

## Weather (Godot `weather.gd`)
- Dynamic: `roll()` picks the opening spell from the route's `CLIMATE` (relative odds of fine, rain, snow, storm, fog, thick fog, and a spell's length `dur`); when a spell ends `_pick` chooses the next from the climate times `AFF` (what follows what: fine weather often stays fine (`AFF.fine.fine` .8, so about 86% of the Pilbara and 67% of Sydney is fine), storms grow from rain or fine and die back to rain, thick fog only out of mist) and `ZONES` (odds that change along the line: Vancouver's coastal rain and fog, snow in the Rockies; snow on the Tōkaidō only round Sekigahara; no snow on the low half of the logging line). Highlands fog is likelier at night (`night_fog`). A spell that doesn't belong where the train now is ends within 20 s. A toast announces each change (`NEWS`).
- Each kind is a mix (`MIX`: cloud, rain, snow, storm, fog; fog .55 is mist, 1 thick fog of a few dozen metres); `cur` blends across over 35-90 s (fog slower). Everything reads `cur`: `tint()` greys the route's fine-day sky, dims the sun, lifts the ambient, sets the haze (log-blended to 0.043 for thick fog) and the sky's own haze (`haze`/`haze_col` in the sky shader; Godot's fog_sky_affect doesn't reach our sky shader); `vis_k()` and `gloom()` (headlights); the wipers' rain and snow; the drops' and flakes' density (`dens`, two instances made only where the line ever sees them); the rain loop; lightning while storm > .5. Wet ground follows rain (dries over ~4 min), snow settles over ~2 min and lies ~8 min.
- world.gd `sky_update()` (a few times a second while blending, `weather_changed`) lays the weather over `base0` (the fine day) and pushes it, or hands it to the day cycle as its `base` on the Highlands; `apply_ranges()` moves the draw distances when `vis_k` changes. Stars hide under cloud. Tests: `set_weather(k)` pins it (no changes), test.gd `wx(k, instant)` switches.

## Gauges
- Round dial faces (`MB.gauge`, the AWS sunflower, the HST's air gauge) are drawn with `MB.disc`, a fan cut from the atlas square just inside the painted rim, so the grey round the dial never shows. Use `disc` (not `quad`) for any round face.

## Underground (world.js `buildTunnels`)
- Running tunnels: an arched lining (`TUN_W`, `TUN_SP`) in grey concrete, sooty low down, a walkway and yellow handrail on the right, cable trays on the left, lamps on the wall every 10 m with green marker lights.
- In a track frame (`fr`, `placeIn`) local +x is the left, so a box at lateral `lat` goes at `placeIn(F,[-lat,...])`.
- Underground stations (`under:true`): a vaulted hall (`STN_R` platform wall, `STN_L` track wall, `stnVault`), greige tiled walls (mode 10, grout fades with distance so it doesn't shimmer) with a darker dado and a coloured band per station (`STN_BAND`), a painted vault with two rows of hanging light strips, columns along the platform, lit poster panels on the track wall, benches; the platform runs to the back wall and the name boards hang on it. End walls close the vault down to the running tunnel.

## Log barge (props.gd `Barge`, jobs.gd `start_unload`)
- The crane carries each bundle to a slot on the barge (`Barge.slot`: two rows on the crane's side, three lengths clear of the wheelhouse, three layers; `CAP` 18, then an empty barge): `Crane.aim` works out where to stand on its rails and how far to slew so the hook hangs over the slot, and the bundle is put down where the hook leaves it (`Barge.put`).

## Ore ship (props.js `buildPort`, props.gd `Conveyor`)
- The shiploader's spout drops into one open hold (`holdAt`, its covers stacked aside); the ore heaps up in it (`fill`) and the ship settles up to 1.4 m lower as she fills.
