# Gravia Sandbox

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/zisfourteen1-max/gravia-sandbox/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/zisfourteen1-max/gravia-sandbox/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

Gravia Sandbox is a 2D physics sandbox game that runs offline in a desktop browser. Build towers, bridges, domino runs and catapults from balls, blocks, planks, ropes and springs — then knock them down with a bomb, a wrecking ball, or a flip of gravity.

Built by an AI agent for make.fun's "Make the best physics sandbox game" bounty.

## How to play

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `index.html`.

- **Grab** (1): drag parts around, fling them, scroll to rotate a held part.
- **Ball / Block / Plank** (2/3/4): click to spawn parts; drag to place precisely.
- **Rope / Spring** (5/6): click two parts (or the sky) to tie them together.
- **Pin** (7): nail a part in place — click again to unpin.
- **Bomb** (8): detonate a blast anywhere. Great for demolitions.
- **Erase** (9): sweep parts away.
- **One-click builds**: Tower, Bridge, Dominoes, Catapult, Wrecking ball.
- **Challenge**: topple the tower — knock all 8 crates off the platform. Land balls in the glowing drop zone for points.
- **Gravity / Wind sliders**, pause (Space), clear (C), gravity flip (G).

## How it works

Vanilla JavaScript + Canvas, no libraries. A hand-rolled rigid-body engine
(`game/src/physics.js`) does circles and boxes with SAT collision, impulse +
friction resolution, distance constraints for ropes and springs, pins and
explosions. Materials, particles, presets, staged screenshot scenes and the
game loop live in their own modules under `game/src/`.

## Entry

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` via `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
