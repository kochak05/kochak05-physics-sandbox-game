# Crash Yard — Physics Sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/kochak05/kochak05-physics-sandbox-game/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/kochak05/kochak05-physics-sandbox-game/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

A complete, original physics sandbox game that plays offline in a desktop browser
from its own static files. No network requests, no libraries, no build step.

Built for the make.fun bounty [Make the best physics sandbox game](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300).

## How to play

Open `game/index.html` (or serve the `game/` folder: `node serve.ts`, then open
http://localhost:8080) and build in the yard:

- **Beam** (1) — drag to build a wooden beam between two points. Beams snap when
  they are stretched too far, so towers really do collapse.
- **Ball** (2) — click to drop a ball, drag for a bigger one.
- **Crate** (3), **Wheel** (4) — click to drop a crate or a rolling wheel.
- **Rope** (5) — drag to hang a rope between two points.
- **Bomb** (6) — click to blow things apart.
- **Cannon** (7) — click anywhere to fire a cannonball at it.
- **Grab** (8) — drag parts around with your mouse. **Erase** (9) — delete parts.

Drop balls into the pink **GOAL** basket on the right for +10 points each. Flip
gravity (G), toggle wind (W), slow motion (S), pause (Space), and load one-click
scenes: Playground, Tower, Bridge, Domino Run, Catapult, Rope Swing.

## How it works

A from-scratch verlet physics engine (`game/src/physics.js`): points joined by
beam, brace and rope constraints, circle collisions, ground and wall bounces,
explosions, wind and flippable gravity. The world (`game/src/world.js`) owns the
parts, presets and goal scoring; the renderer (`game/src/render.js`) paints the
sky, hills, yard, goal and cannon; `shots.js` stages four deterministic
screenshot scenes with `?shot=build|collapse|flight|goal`.

## Entry

Built for the make.fun bounty "Make the best physics sandbox game"
(best-physics-sandbox-game-20261129-0300). `main.ts` hands in `game/` and
`screenshots/` and writes the judge's dossier with the vendored make.fun library.
