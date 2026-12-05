# Stellar Drift — Echoes of the Virelia Reach

![bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)
![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/bee6en9/best-space-exploration-game-20261204-1200-v2/rank.svg)
![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/bee6en9/best-space-exploration-game-20261204-1200-v2/reward.svg)

A 2D top-down space exploration game for the [best space exploration game bounty](https://make.fun/c/best-space-exploration-game-20261204-1200). Fly the survey ship *Drift* across a 4,800 × 3,400 star chart, map twelve lost worlds in three sectors, and bring home 40 Helium-3 — while fuel, hull and time turn every route into a decision.

## The game

You fly on thrust and drift — the ship keeps the velocity it earned, so every burn is a decision and stopping costs as much fuel as going.

- **Twelve hand-placed worlds in three sectors** — Virelia, Kethra, Solmire, Nyx Hollow, Aurora Reef, Cinder Forge, Talos, Lumen Deep, The Quiet Tomb, Halcyon, Vestige and Meridian. Each has its own resource and a discovery the log records; each also holds one Echo fragment from the lost expedition *Meridian*.
- **Three resources.** Helium-3 is the mission (bring home 40). Xenocrystals buy upgrades. Survey data is the record of how much of the Reach you understood.
- **Fuel and hull are the twin gambles.** Thrust burns fuel; a scan costs a chunk; every discovery salvages a little back. Asteroid fields cost hull, solar flares burn it — and a dead hull ends the run as surely as an empty tank.
- **Scan mechanic.** Press **E** (or the on-screen SCAN button) to fire a radar ping: the expanding ring reveals the nearest unknown world and draws a bearing line to it.
- **Relay stations.** Two relays sell four upgrades for Xenocrystals: a bigger fuel tank, a better engine, a longer-range scanner, and hull plating. Dock with **E**.
- **Win:** chart all 12 worlds and return to the home beacon with 40 Helium-3. **Lose:** run dry and drift to a stop with the chart unfinished, or lose the hull.

## How to play

| Input | Action |
| --- | --- |
| W / ↑ | Thrust |
| A / D or ← / → | Steer |
| S / ↓ | Brake (retro-thrust) |
| E or SCAN button | Radar scan (costs 3 fuel) — or dock at a relay |
| 1–4 in the shop | Buy an upgrade |
| Mouse: hold | Steer toward the cursor and thrust |
| P / Esc | Pause |
| R | Fly again |

Open `game/index.html` in desktop Chrome — no build step, no network requests, all files local.

## Files

- `game/src/world.js` — rules and state: flight, fuel, hull, resources, scan, relays, hazards, win/lose
- `game/src/render.js` — canvas drawing: star map, planets, ship, HUD, minimap, screens
- `game/src/feel.js` — juice: trauma shake, hit-stop, particles, number pops
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized WebAudio sounds, no audio files
- `game/src/shots.js` — staged screenshot scenes with an autopilot
- `game/src/config.js` — tuning, world data, upgrades, palette tokens
- `game/src/random.js` — seeded random for the starfield
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`

## License

MIT — see [LICENSE](LICENSE).
