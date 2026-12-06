# best-space-exploration-game-20261204-1200

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/MingYu5/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/MingYu5/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Starlight Cartographer** — a complete space exploration game that plays offline in a desktop browser from its own static files. You fly a survey ship through the Veil Reach, a cluster of nine original worlds around two suns. Scan each world from range to learn what it holds, then drift in slow to survey it and fill your cargo — Ferrite, Water ice, Xenocrystals, Biomass and Helium-3 — before your fuel runs dry. Dock at Port Meridian to refuel, or chase down drifting fuel cells. Chart all nine worlds and the survey is complete.

## How to play

- **WASD / arrow keys** — thrust and turn (thrust burns fuel, and the ship drifts)
- **E** — scan the nearest unscanned world in range
- **Click** — set a course; the ship steers itself there
- **P** — pause, **M** — sound on/off, **Enter** — launch / play again

Fly in slow (under 70 speed) close to a world to survey it. A scan costs a little fuel and reveals the world's resource; a survey banks it and counts toward the objective. Running out of fuel far from Port Meridian strands the ship.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests, no dependencies — the game is plain HTML, CSS and ES modules under `game/`, with sounds synthesized live through WebAudio.

Screenshots are staged from the game's own code: `?shot=cover|explore|scan|survey&seed=20261204` plays a real autopilot flight forward and freezes the frame.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `game/index.html`, `game/style.css` — the page
- `game/src/config.js` — tuning, palette, the nine worlds
- `game/src/random.js` — seeded random (mulberry32)
- `game/src/cluster.js` — the Veil Reach: suns, worlds, station, fuel cells, asteroids, starfield
- `game/src/ship.js` — flight physics, fuel, scanning and surveying
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound effects
- `game/src/render.js` — canvas drawing: space, worlds, ship, HUD, log, minimap
- `game/src/shots.js` — the staged screenshot scenes
- `game/src/main.js` — boot and the game loop
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — 3 or 4 real renders of the game

---

<sub>Entered on [make.fun](https://make.fun/?ref=1h57et1v&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
