# Starfall Survey — Chart the Verdan Reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/sahrudinn04-dotcom/makefun-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/sahrudinn04-dotcom/makefun-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete 2D space exploration game, built for the [make.fun "Best Space Exploration game" bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200). Made with make.fun — try it yourself: https://make.fun/r/2c51b8pr

## The game

You are the survey pilot of the Verdan Reach — eight unmapped worlds, one ship, one tank of fuel, ten minutes on the mission clock. Fly out from Meridian Station, **scan all 8 worlds**, then dock back home to finish the mission.

- **Fly with thrust and drift** — the ship has real momentum; every burn costs fuel, so a route is a decision.
- **Scan to discover** — hold still in range and run the scanner. Each world pays data and writes its story into the ship's log. Charting a world pings the next uncharted one on the minimap.
- **Hazards** — a storm rages around Varn and drinks fuel. Scan fast, leave faster. Three anomalies hide extra data.
- **Refuel** — dock at Meridian Station or the two fuel depots when the tank runs low. Run dry and you drift; drift five seconds and the run is over.
- **Win / lose** — chart all 8 and dock home to win; empty tank or an expired clock ends the mission.

## How to play

Serve the game locally (`node serve.ts`, then open http://localhost:8080) or open `game/index.html` from any static server. No network needed — everything is drawn in code.

| Control | Action |
|---|---|
| W / ↑ | Thrust |
| A / D or ← / → | Steer |
| S / ↓ | Brake |
| Shift / Space | Boost (burns fuel fast) |
| E or SCAN button | Scan a world in range |
| Click a planet | Autopilot there (click empty space for a waypoint) |
| P | Pause · M mute · R restart |

## Files

- `game/index.html` + `game/style.css` — page shell and HUD
- `game/src/config.js` — tuning and the sector's worlds, anomalies, stations
- `game/src/world.js` — the simulation: physics, scanning, fuel, clock, win/lose
- `game/src/render.js` — canvas drawing: starfield, planets, ship, particles
- `game/src/input.js` — keyboard and mouse
- `game/src/log.js` — the ship's log
- `game/src/sound.js` — synthesized WebAudio bleeps (no sound files)
- `game/src/shots.js` — screenshot staging (`?shot=title|flight|scan|victory`)
- `game/src/main.js` — game loop, HUD wiring, screen flow
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — 4 real renders of the game (title, flight, scan, victory)

Play-tested 25/25 in headless Chrome: thrust, autopilot, scanning, scan interrupt, depot refuel, pause/resume, full win path, both lose paths, HUD and minimap.
