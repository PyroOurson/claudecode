# Mechanics audit (December 2026)

Scope: physics, 120 Hz stepping and frame pacing, car handling per body, camera rate-independence. Look, sound, HUD, arena art and car models were not touched in this pass.

References: the owner's `Rocket League.docx` physics sheet and `references.zip` (`NOTES.md`), RocketSim source (`RLConst.h`, `CarConfig.cpp`, `Car.cpp`), RLBot wiki "Useful game values". car-soccer.com could not be reached from the build machine (proxy 502), so the side-by-side tools in `tools/carsoccer/` were not rerun; the checks below are against the published constants and closed-form expectations instead.

Tools: `tools/audit/` (see its README). All run headless in Node against `src/physics.js`.

## Checklist

| # | Prio | Item | Finding | Status |
|---|---|---|---|---|
| 1 | H | Four of seven garage bodies drove on the wrong collision box | Breakout and Paladin used the Dominus box, Merc and Venom used the Octane box, although the garage text already described Hybrid, Merc and Plank handling | Fixed |
| 2 | M | Frame pacing on 120 to 240 Hz displays with noisy frame timestamps | The pacer's outlier test was 35% of the frame time, under 3 ms at 120 Hz and above, so ordinary timestamp noise kept switching it back to raw frame times and dropped its time balance (clock drift up to 39 ms per 30 s at 144 Hz, 242 ms at 360 Hz) | Fixed |
| 3 | M | Spawn and model height for the new presets | Breakout, Merc and Paladin now rest 1.3 to 1.8 uu higher than the Octane, so spawning and the model offset use each body's own rest height (otherwise they would start low and be drawn too high) | Done with item 1 |
| 4 | - | Core driving, boost, jump, flip, air control, ball, pads | 43 of 43 checks match the published constants | Verified, no change |
| 5 | - | Fixed 120 Hz step with render interpolation | Present and correct (accumulator, at most 8 steps a frame, state blended between the last two ticks) | Verified, no change |
| 6 | - | Camera refresh-rate independence | Ball cam within 1.7 uu and 0.8 degrees of the 60 Hz path from 30 to 240 Hz. Car cam within 14 uu and 2.8 degrees from 75 to 240 Hz, 6.6 degrees at 30 Hz at the end of a long aerial. A time-based rewrite of the airborne turn was tried and measured worse (up to 11.5 degrees), so it was dropped: the per-frame blend follows the pivot's movement since the last frame, which already scales with frame time | Verified, no change |
| 7 | L | Arena, ball radius, pads and spawns carry car-soccer.com's offsets of about 1% (walls 4144 x 5056 x 2096 against 4096 x 5120 x 2048, ball 91.75 against 91.25) | Left as they are | Open |
| 8 | L | Octane and Dominus boxes are car-soccer.com's values (121 x 86.3 x 38.8, 131 x 85.4 x 33.95), under 0.5 uu from RocketSim's | Left as they are, the four new presets use RocketSim's values | Open |
| 9 | L | Render interpolation is switched off for the online host | Not changed: no second browser to test it against here | Open |
| 10 | L | Tumbling landings and wall driving differ slightly from Bullet (earlier note in `carsoccer.md`) | Not revisited | Open |

Where the owner's docx and the RocketSim source disagree, the source was kept: world friction 0.6 and restitution 0.3 (docx has them swapped), flip speed scales 1 / 1.9 / 2.5, minimum boost burst 0.1 s, ball drag 0.03, two-point powerslide steering curve, hitbox sizes from `CarConfig.cpp`.

## Changes

- `src/physics.js`: `PHYS` gains `breakout`, `hybrid`, `merc`, `plank` (box size, box offset, wheel positions, wheel radii, suspension rest lengths from RocketSim `CarConfig.cpp`). `placeCar` spawns at the body's own rest height (`BODIES[id].rz`).
- `src/setup.js`: Breakout, Merc, Venom, Paladin point at their own preset; `rz` set for Breakout 18.37, Merc 18.81, Paladin 18.67.
- `src/visuals.js`: `fxPaceDt` outlier threshold is `max(35% of frame time, min(3.2 ms, 70% of frame time))`, and an outlier frame no longer clears the time balance.

## Measured

Rest height per body (uu): Octane and Fennec 17.07, Dominus 17.12, Venom 17.03 (published Hybrid 17.00), Breakout 18.37 (published 18.33), Paladin 18.67 (published Plank 18.65), Merc 18.81. All settle with no wobble, reach 1000 uu/s in 1.000 s and 1410 top speed, jump 214.8 held and 466.4 with a double jump, and land a tumbling drop upright.

Frame pacing, error in shown-time advance per frame (rms / worst, ms) and clock drift after 30 s, timestamp noise of 1.5 ms:

| display | before | after |
|---|---|---|
| 60 Hz | 0.195 / 0.60, drift -0.6 | same |
| 120 Hz | 0.300 / 2.94, drift 19.1 | 0.192 / 0.62, drift -0.4 |
| 144 Hz | 0.587 / 2.94, drift 39.2 | 0.191 / 0.62, drift 0.3 |
| 240 Hz | 1.075 / 2.94, drift 14.8 | 0.341 / 2.94, drift 0.0 |

With clean timestamps (0.2 ms noise) and with dropped frames, before and after are the same.

Bot matches after the change (1v1 and 2v2, 14 matches, every body): no invalid numbers, 4 to 11 goals a match, longest standstill 5.7 s. The eight matches run before the change (Breakout, Merc, Paladin, Venom) gave 3 to 10 goals and a longest standstill of 7.0 s.

Browser (headless Chromium, software rendering): Breakout, Merc and Paladin each started a match on their own box, drove, and logged no console errors; side views show the wheels on the pitch.

## Not verified

Online play, sound, a real GPU, a real high-refresh display, phones.
