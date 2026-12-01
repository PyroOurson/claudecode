# Rocket Soccer: project brief

Rocket Soccer (site id `rocket-soccer`) is an original rocket-car football game for the browser: two teams of rocket-powered cars push an oversized ball into the other goal, with boost, jumps, flips, aerials, wall driving, bumps and demolitions. It is one JavaScript IIFE that calls `Ameplay.register({...})`, renders with three.js r128 (the `THREE` passed into `run`), draws its textures with 2D canvas, and synthesises all sound with Web Audio.

## The one hard rule: this is its own game

Earlier rounds built this as a copy of an existing commercial game (its name, logo, cars, stadium, HUD, menus, item names, camera code). That direction is over. Everything a player sees or hears must be designed here.

- Never use, imitate or reference the name, logo, cars, arenas, HUD layout, menus, item names, bot names, rank names, sounds or fonts of any existing game. Do not look at screenshots of another game to match them.
- No third-party meshes, images, fonts or audio files. Everything is procedural (code-generated meshes, canvas textures, Web Audio).
- The genre mechanics stay: the fixed 120 Hz simulation, arena dimensions, car and ball tuning in `CFG` / `PHYS`. These come from public community documentation of the genre and are gameplay rules, not art.
- When you find a leftover name or look from the old direction in a file you own, replace it with an original one.

## Identity (shared constants live in `src/shaders.js`: `TEAMC`, `TEAMCSS`, `TEAMN`, `TEAMDK`, `TEAMLT`, `BRAND`)

- Name: **Rocket Soccer** (`BRAND.name`). Tagline `BRAND.tag`.
- Emblem: a hexagonal badge holding a ball with a three-streak comet tail, split cyan / crimson. Wordmark: heavy italic condensed capitals, two-tone.
- Teams: **Cyan** `#14b8ff` (team 0) and **Crimson** `#ff3766` (team 1). Always read colours from the shared constants. No blue-versus-orange anywhere.
- Arena: **Meridian Bowl** (`BRAND.arena`), an open coastal stadium in late-afternoon light. Low warm sun, cool sky fill, long soft shadows. White cantilevered roof ring with tensile fabric panels on graphite steel trusses, glass safety walls on thin frames, LED ribbon boards carrying the Rocket Soccer wordmark and invented sponsor names, sea horizon on one long side and a green headland with a lighthouse and wind turbines on the other. Pitch: natural turf with straight cross-field mowing bands in two greens, crisp white markings (halfway line, centre circle, rounded goal areas, corner arcs), team-coloured goal frames and a soft team tint toward each goal.
- Ball: matte white composite shell with dark seam grooves in a truncated-icosahedron panel pattern and thin emissive seam lines that take the colour of the team that touched it last (neutral warm white before the first touch).
- Boost pads: small pad = flush round plate with a glowing chevron ring; big pad = raised octagonal podium with a floating, slowly turning prism cell.
- Cars (all procedural, original shapes and names). Two physics classes exist in `PHYS`: `default` (tall, label "Hatch") and `flat` (low, label "Blade").
  - Hatch class: **Kestrel** `kestrel` (compact rally hatchback, wide arches, roof scoop; the starter car), **Bulwark** `bulwark` (boxy 4x4 truck), **Pico** `pico` (tiny rounded bubble microcar).
  - Blade class: **Stiletto** `stiletto` (sharp wedge supercar), **Mako** `mako` (endurance prototype with a dorsal fin), **Marauder** `marauder` (long-bonnet muscle coupe).
  - Old save ids map to: octane→kestrel, fennec→bulwark, merc→bulwark, venom→pico, dominus→stiletto, breakout→mako, paladin→marauder.
- HUD: glass panels with thin light edges. Scoreboard is a top-centre capsule (team bar and score, clock, score and team bar). Boost is a slanted segmented bar with a large numeral at the bottom right, not a round dial. Headings in a heavy condensed italic system font stack; body text in a clean system sans.
- Menus: left vertical navigation in large type, 3D car showcase on the right. Entries: Play, Garage, Season Track (the unlock progression, `BRAND.track`), Free Practice, Settings, Credits.
- Effects: boost exhaust is team-coloured plasma with a white-hot core, supersonic trails are thin team-coloured ribbons, the default goal celebration is a team-coloured shockwave ring with light pillars and streamers, demolitions are an electric burst with panel debris.
- Audio: all synthesised, with its own motifs (goal stinger, countdown, crowd, engine).

## Source layout (`src/`, joined in this order by `tools/join.py`)

| file | contents |
|---|---|
| `sim.js` | `CFG`, `PHYS`, `BODIES`, vector helpers, arena distance field, ball, car physics, collisions |
| `rules.js` | bot difficulty table, world, kickoff, match rules, scoring, training |
| `ai.js`, `ai2.js` | bots |
| `net.js` | online snapshot encoding, host and guest |
| `shaders.js` | particle shaders, effect CSS, shared constants (`TEAMC`, `BRAND`, `el`, `esc`) |
| `style.js` | all game CSS |
| `boot.js` | `Ameplay.register`, mount, `run()` start, saved settings, key bindings |
| (models) | `models/*.json` are embedded here as `crModels` |
| `arena.js` | scene, sky, lighting, pitch, walls, stands, goals, screens |
| `pads.js` | boost pad visuals |
| `ball.js` | model decode helpers (`crDec`, `crTex`), ball visual |
| `cars.js` | cosmetic catalog, car models, materials, wheels, toppers, thumbnails |
| `fx.js` | particles, streaks, debris, shockwaves, goal and demolition effects |
| `ui.js` | HUD elements, menus, garage, settings, pause, end screens, input reading |
| `online.js` | lobby and online session glue |
| `camera.js` | player camera kernel |
| `audio.js` | Web Audio synthesis |
| `camctl.js` | podium and showcase cameras, `cameraUpdate` |
| `events.js` | world events to effects, banners and sounds |
| `carvis.js` | per-frame car visuals (wheels, suspension, lean) |
| `worldvis.js` | per-frame arena visuals |
| `carfx.js` | wheel and boost effects |
| `replay.js` | goal replay recording, playback and camera |
| `hudloop.js` | per-frame HUD update |
| `sound.js` | per-frame sound update |
| `post.js` | bloom, quality levels, `renderViews` |
| `loop.js` | fixed-step loop, interpolation, debug hooks, cleanup |
| `cover.js` | the site cover SVG |

## Rules

- Never add comments inside code (repo rule). No new CDN scripts, no external files.
- Keep saved settings loading (migrate old values instead of breaking them) and keep the online snapshot format compatible between host and guest.
- Everything must keep working on phones (the `coarse` / `portrait` paths) and at quality levels 0 to 3.
- After a change: `python3 tools/dev.py` must build, the browser run must report `no errors`, and `node tools/physprobe.js` must show no unintended change.

## Build and test

- `python3 tools/dev.py` joins the sources and writes `build/dev.html`, the site page with only this game and sign-in turned off.
- `python3 tools/join.py` also rewrites the committed part `../../w/parts/115_g_rocket-soccer.js` (run it before committing a release).
- `node tools/cap.js <dir>` plays through title, menu, match, goal, replay, pause and end in headless Chromium and writes screenshots. `tools/drv.js` is the driver (`open()` gives `shot`, `rs`, `state`, `wait`, `errs`).
- The headless browser renders in software, so the game would drop to quality 3. The driver sets `localStorage['gmrs:q'] = '0'` to lock full quality (`open({ q: 3 })` for the lowest level, `q: 'auto'` for the automatic behaviour). Full quality in software is slow: use `R.slow(k)` and fixed cameras rather than long real-time waits.
- Debug hooks on `document.querySelector('.wrap').__rs`: `world()`, `cam([x, y, z, tx, ty, tz] | null)`, `slow(k)`, `vcam()`, `start(mode)`, `ui()`, `gar()`, `fin()`. `wrap.fxDbg` exposes `scene`, `renderer`, `fxQ`, `fxQSet`.
- `node tools/physprobe.js` runs the simulation headless and prints acceleration, top speed, turning, jump, flip, ball and bot-match numbers. `tools/simload.js` loads the sim into Node.
