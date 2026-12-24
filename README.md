# Kepulauan Senja — Open World Game

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/AdnanBoot/best-open-world-game/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/AdnanBoot/best-open-world-game/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world browser game, built for the [make.fun Best Open World Game bounty](https://make.fun/bounty/best-open-world-game-20261224-0000). It runs offline in a desktop browser from static files — no build step, no network requests.

## The game

You are the keeper of dusk on **Kepulauan Senja**, an archipelago of six islands: a fishing village, a lighthouse, a shrine, a floating market, a volcano and a bamboo forest. Cross the world on foot or by boat, help the islanders, and light the **8 Lentera Senja** (dusk lanterns) before returning to Kuil Senja to start the Festival Senja.

- **Explorable world** — six islands joined by wadeable sandbars and open sea, with a minimap, a route line to your next objective, and landmarks that pull you forward.
- **Quests** — four quests from the islanders: collect shells, deliver a letter, light the lighthouse beacons, and the main quest to light all 8 lanterns.
- **Vehicles** — board a boat at any dock to cross deep water; walk the sandbars on foot.
- **Day/night cycle** — a full day passes in 4 minutes; lanterns glow after dark and the lighthouse beam sweeps the sea.
- **HUD** — quest tracker, coins, lantern count, clock, and a live minimap.

## How to play

Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

- **WASD / arrow keys** — move (Shift to run)
- **E** — talk, light a lantern or beacon, board / leave a boat
- **P** — pause · **M** — mute

## Layout

- `game/` — the playable game (`index.html` + ES modules under `src/`)
  - `src/world.js` — seeded world generation: terrain, islands, landmarks, boats
  - `src/quests.js` — quest definitions and state machine
  - `src/game.js` — game state, input, movement, interaction
  - `src/render.js` — canvas drawing: terrain, HUD, minimap, day/night
  - `src/audio.js` — WebAudio synth sounds (no audio files)
  - `src/random.js` — seeded RNG and value noise
  - `src/main.js` — bootstrap and screenshot staging (`?shot=`)
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library
- `screenshots/` — 4 real renders of the game's own code (1280×720)
- `shots.json` — the four staged screenshot scenes

## License

MIT — see [LICENSE](LICENSE).
