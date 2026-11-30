# EMBERFALL: Last Hearth — Survival Game

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/robiyal/survival-game-20261130-entry/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/robiyal/survival-game-20261130-entry/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

A complete, original 2D survival game for the [make.fun best survival game bounty](https://make.fun/c/best-survival-game-20261130-2200). You are the last survivor on a volcanic island at dusk. Gather wood, stone, berries and fibre while the sun is up, feed the campfire, craft a spear, a torch, spike fences and traps — then hold the light when the wraiths come out of the dark. Survive the night and dawn pays a harvest bonus.

## Play

```sh
python3 -m http.server 8092 --directory game   # then open http://localhost:8092
```

- **WASD / Arrow keys** — move; **Shift** — run (drains stamina).
- **Mouse click** — chop a tree, smash a rock, pick berries, or swing your axe at a wraith.
- **E** — feed the campfire with wood (or cook raw food at a lit fire).
- **C** — craft menu; **4–7** — craft torch / spear / spike fence / trap.
- **1–3** — eat a berry, a mushroom, or a cooked meal. **M** — mute. **R** — restart after death.

## The two systems that lock together

1. **Fire economy:** wood + stone become firelight, tools and fences — but every log is a choice: feed the fire, or build the spear. Raw food fills you a little; cooked at the fire it fills you a lot.
2. **Night threat:** when dusk ends, wraiths hunt outside the firelight and only fire + spear hold them. Fences chew their attacks, traps wound them, dawn burns them — and surviving a night pays a harvest bonus. Night 3 brings a brute.

## Layout

- `game/index.html` + `game/src/main.js` — page and game loop.
- `game/src/config.js` — tuning, palette, recipes. `game/src/random.js` — seeded RNG (one seed, one island).
- `game/src/world.js` — island, resources, day/night clock, campfire. `game/src/player.js` — survivor, hunger, inventory.
- `game/src/enemies.js` — wraith AI (firelight fear, telegraphed attacks, dawn burn) + brute. `game/src/crafting.js` — recipes and cooking.
- `game/src/render.js` — canvas, volcano backdrop, firelight + darkness, HUD. `game/src/input.js` — keyboard + mouse. `game/src/audio.js` — synthesised WebAudio, no files.
- `game/src/shots.js` — deterministic screenshot staging (`?shot=cover|day|craft|dawn&seed=7`).
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

## License

MIT — see [LICENSE](LICENSE).
