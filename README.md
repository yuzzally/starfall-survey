# starfall-survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/yuzzally/starfall-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/yuzzally/starfall-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

STARFALL SURVEY — an original space exploration game for make.fun's `best-space-exploration-game-20261204-1200` bounty ($175). Pilot the survey ship SSV Kestrel across the Veldor Reach: fly between six planets and three hidden anomalies, hold E to scan what you find, manage fuel (thrust burns it, stations refuel it), and follow the discovery chain — every find points to the next site, further out into the dark. Log five discoveries and find the Ancient Beacon to complete the survey.

## Play

Open `game/index.html` in a desktop browser, no network needed. Controls: ↑/W thrust, ←→/A/D steer, E scan (hold), P pause, R restart, M mute, mouse click to launch.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/` — the game itself, plain static files, no build step.
- `game/src/` — one file per job: config, random, world, ship, render, input, audio, shots, main.
- `screenshots/` — four real renders of the game's own code.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT. See LICENSE.

---

<sub>Entered on [make.fun](https://make.fun/?ref=fsk7668w&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
