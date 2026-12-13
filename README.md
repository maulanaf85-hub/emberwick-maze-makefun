# Emberwick — The Sunken Bell Maze

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/maulanaf85-hub/emberwick-maze-makefun/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/maulanaf85-hub/emberwick-maze-makefun/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

**Emberwick** is a lantern-lit maze escape under a drowned bell tower:
**12 flooded floors, 9 named wardens, 36 relics, 4 tools** — fog, flares,
locked doors, spike traps and a parchment map that fills in as you go.
Every run is **timed and your steps are counted**; beat each floor's par
for the bonus, and on the twelfth floor ring the Bell itself.

## How to play

| Control | Action |
| --- | --- |
| WASD / arrow keys | Move (smooth, with wall sliding) |
| Click a corridor | Pathfind there |
| Shift | Dash |
| F | Flare — charts the map around you, stuns wardens |
| C | Chalk mark |
| P / Esc | Pause |
| M | Mute |
| R | Restart floor (costs a heart) |
| Enter | Descend / next floor |

Find the **stair up** on every floor — its beacon of bell-light and the
compass needle point the way. Keys open locked doors, oil makes your
lantern brighter, gems and relics build your score, and the wardens
(Brother Silt, Mother Brine, the Ninth Ringer…) hunt you through the
corridors by true pathfinding. A wrong turn costs time, steps — and,
if a warden is waiting, a heart.

## What's inside

- **12 floors**, each a fresh procedural maze (recursive backtracker +
  braiding, so loops reward the bold) with its own palette, par time and
  name — from the Drowned Vestry to the Chamber of the Bell.
- **9 named wardens** who pathfind to you, faster the deeper you go.
- **36 relics** (12 kinds × 3 materials) hidden off the solution path.
- **4 tools**: flare, dash, chalk marks, click-to-pathfind.
- Lantern fog-of-war, a parchment **minimap that fills as you explore**,
  a compass to the stair, locked doors that never seal the exit, spike
  traps, oil that widens your light, and procedural WebAudio — drips,
  gems, and a bell toll one note deeper on every floor.
- Title, pause, floor-clear, game-over and victory screens with full
  run tallies: total time, total steps, gems, relics, score.

## Run it

Static files, no build step, no network: open `game/index.html` in a
desktop browser, or `node serve.ts` and visit http://localhost:8080.
`MAKEFUN_OUTPUT_DIR=out node main.ts` writes the hand-in dossier.

Source is split one job per file under `game/src/`: `config.js` (floors,
wardens, relics, tuning), `maze-gen.js` (carving + placement),
`pathfinding.js`, `render.js` (world, fog, beacon), `hud.js` (timer,
steps, compass, minimap, overlays), `input.js`, `audio.js`, `shots.js`
(screenshot staging) and `main.js` (state + loop). MIT licensed.
