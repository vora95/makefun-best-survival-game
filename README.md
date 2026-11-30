# makefun-best-survival-game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/vora95/makefun-best-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/vora95/makefun-best-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**EMBERFALL — Survive the Long Night** is a complete 2D survival game built for make.fun's "Make the best survival game" bounty. You are Rin, a castaway on a seeded island. Gather wood, stone, fiber and berries by day; raise a campfire and a lean-to shelter; cook your berries at the fire. When the moon rises, the gloomwolves come out of the treeline — and hunger never sleeps. Survive three nights to see the dawn.

A full day-night cycle with dusk light, rain, a campfire's ring of light against the dark, wolves that circle the fire before they close in, and a HUD in the same hand-drawn art as the world: health and hunger bars, a sun/moon dial, nights survived, and an inventory hotbar. All offline, in a desktop browser, keyboard + mouse. No network, no build step, no libraries.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — click to begin, move with **WASD** or arrows, click a tree, rock, bush or tall grass to gather it, click a wolf to swing the hatchet.

## How it plays

- **Gather by day.** Trees give wood, rocks give stone, bushes give berries, tall grass gives fiber. Click near a resource to work it.
- **Build before dark.** Campfire (5 wood + 3 stone, key **1** or **F**): light, warmth, cooks berries, and wolves hesitate at its edge. Shelter (8 wood + 4 fiber, key **2** or **B**): rest near it to mend wounds. Torch (2 wood + 1 fiber, key **3**): a light that walks with you.
- **Eat to live.** **E** eats a berry (or a roast berry, which heals more). **C** roasts berries at a lit campfire. Hunger drains faster at night and in the rain; at zero hunger, health drains.
- **Night is the threat.** Gloomwolves spawn after dark and hunt you; the fire's light slows them, the hatchet answers them. A wolf falls for +2 fiber hide. Survive **3 nights** to win the run.
- **Rain** sometimes falls; the pond slows you; the shore is sand and surf.

## Files

- `game/` — the playable game, plain static files
- `game/src/` — one job per file: `config.js` (balance), `random.js` (seeded RNG), `world.js` (island generation), `player.js` (survivor, hunger, health), `wolves.js` (the threat), `craft.js` (recipes, campfire, shelter, cooking), `render.js` (world, light, HUD), `input.js`, `audio.js` (synthesised sound, no files), `shots.js` (screenshot staging), `main.js` (loop, state machine)
- `screenshots/` — real renders of the game's own code (`?shot=cover|dusk|night|fight`, seed 7)
- `main.ts` — the hand-in program (Node 22): copies `game/` + `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library
