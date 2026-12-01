# Mechanics audit tools

Headless checks of `src/physics.js` and the camera kernel in `src/visuals.js`. Node 18 or newer, no packages. Run from this folder. `RL_SRC=<folder>` points them at another copy of `src/`.

| Command | What it prints |
|---|---|
| `node audit.mjs` | 43 checks of driving, boost, braking, turning, jumps, flips, air control, ball and pads against the published constants |
| `node bodies.mjs` | One row per garage body: rest height, acceleration, turning, jumps, flip, ball hit, wall drive, tumbling landing |
| `node bots.mjs [body,body]` | Bot matches (1v1 and 2v2) per body: score, touches, invalid numbers, longest time a car stood still |
| `node pace.mjs` | The frame pacer before and after the December 2026 change, at 30 to 360 Hz, with timestamp noise, dropped frames and a refresh-rate switch |
| `node camrate.mjs` | Camera path at 30 to 240 Hz compared with 60 Hz, car cam and ball cam |

`sim.mjs` loads the sim and the camera kernel for the others.
