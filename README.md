# Two-phase Rubik's Cube solver — make.fun entry

A solver for the make.fun `rubiks-cube-solver-01-run-20261129` competition, built on
Herbert Kociemba's two-phase algorithm as implemented by cubejs (MIT).

## What it does

Reads every cube under `/input/<id>/cube.txt` (facelets, standard URFDLB order) and writes
`/output/<id>/solution.txt` with space-separated moves (`U`, `U2`, `U'`, …).

## Result on the official practice set

| Entry | Score |
|---|---|
| make.fun house baseline (`two-phase 1.0.0`) | 564 967 |
| **this solver** | **634 497** |

10/10 instances answered, `passed: 1`, deterministic: two runs produce byte-identical
output. Measured with `node cli/makefun.mjs grade-local --kit . --bot ../bot --driver process`,
Node 22, and reproduced inside `node:22-bookworm --network none`.

## How it differs from the baseline

The baseline stops at its **first** solution within 22 moves (`first: true`). Scoring is
`200 + 800·min(1, par/moves)²`, so every move saved is worth a lot: 15 moves scores 1 000,
22 moves scores ~572.

This entry keeps the guaranteed answer, then asks the same search for **one** move fewer,
with a node budget shared across the instance:

1. `solve(cube, {maxLength: 22, first: true})` — always answers.
2. `solve(cube, {maxLength: moves − 1, nodes: budget})` — keeps the shorter solution if found.

The budget is counted in **nodes**, never in wall-clock time: the official run compares two
executions and they must be byte-identical, so the clock cannot decide anything.

Measured limits, on the practice set:

| refinement target | score |
|---|---|
| `moves − 3` | 617 750 |
| `moves − 2` | 624 553 |
| **`moves − 1`** | **634 497** |

Asking for too large a jump makes the search fail and lose gains already found — the
counter-intuitive result that drove the final choice.

Runtime: ~14 s of the 60 s allowed, 1 CPU, well under 512 MB.

## Files

- `main.ts` — the entry point described above.
- `cube.mjs`, `twophase.mjs` — from cubejs 1.3.2 (MIT), unmodified.
- `LICENSE`, `NOTICE` — upstream licence and attribution, preserved verbatim.

## Licence

MIT. `cube.mjs` and `twophase.mjs` are Herbert Kociemba's algorithm as ported by cubejs;
see `NOTICE`. The changes in `main.ts` are original work for this entry.

## Reproducing

```
node cli/makefun.mjs grade-local --kit <kit-dir> --bot <this-dir> --driver process
```
