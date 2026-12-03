# Little Railway: notes for adding trains and routes

## Categories
Every engine and every route (job) has a category, set in `www/js/world.js` (`ENGINES` and `JOBS`). A route is worked by every engine of its category; the Godot menu (`engines_for` in `godot/scripts/menu.gd`) and the web menu (`jobsFor`) both read the categories, so nothing else needs editing.

| Category  | Routes             | Engines                                   |
|-----------|--------------------|-------------------------------------------|
| passenger | country, mountain  | Flying Scotsman (steam), InterCity 125 (hst) |
| freight   | logging, mining    | EMD FT103 (diesel), Big Boy (bigboy)      |
| electric  | sydney             | Waratah (electric)                        |
| bullet    | shinkansen         | Shinkansen                                |

## Wagons
- An engine's `wagons` is how many coaches or wagons it hauls. Power cars, tenders and rear driving cars aren't counted.
- A route's `car` is the kind of wagon it uses: `coach`, `logcar` or `ore`.
- Counts scale with the engine's power and role:

  | Engine | Wagons | Why |
  |---|---|---|
  | Union Pacific Big Boy | 10 | the most powerful freight engine |
  | EMD FT103 | 8 | heavy freight diesel |
  | Shinkansen | 6 | high-capacity bullet train |
  | InterCity 125 | 5 | fast express |
  | Flying Scotsman | 4 | express steam |
  | Sydney Trains Waratah | 4 | suburban electric |

- **For a new train, propose a wagon count from this scale.** Place it against the engines above by tractive power and role. Freight haulers get more, and suburban and older passenger engines get fewer. Never more than `MAX_WAGONS`.
- **Ask the user to confirm the count and the category before building the train.** If the category is new, ask which routes it runs.

## Stations take up to 10 wagons
- Stations, platforms and freight yards must fit `MAX_WAGONS` (10) behind the longest engine of their category.
- Platform lengths come from `PLATFORM` in `world.js`. Platforms must stand on solid ground: no bridges or viaducts, and no tunnels except underground stations.
- After changing a train or a route, re-export and run:

  ```
  python3 tools/export_godot.py vehicles <route>
  python3 tools/check_platforms.py
  ```

- If a new train is longer, raise `PLATFORM` for its category and re-export the routes.
