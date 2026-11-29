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
| **this solver** | **654 370** |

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
2. `solve(cube, {maxLength: moves − 1, nodes: budget, order})` — keeps the shorter solution
   if found, once per refinement branch.

The refinement runs in **five branches** that differ only in the order the search tries the
children of each node (`order`). The search space and the set of reachable solutions are
identical; what changes is which region of the tree the node budget reaches first. The first
branch keeps the native order and 40% of the budget; the other four start from D, L, F and
B instead of U and take 15% each. Splitting too finely is worse than not splitting: these
five branches on half the budget (50M nodes) scored 634 497, exactly the checkpoint, because
none was rich enough to reach a solution; on random cubes, 18 equal branches were worse
still than one. The split is coarse, and the native order keeps the largest share.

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

Runtime: 26–31 s of the 60 s allowed for the whole set, measured with 1 CPU and a 512 MB
cap (peak RSS 305 MB). The budget is chosen to keep that margin: the wall is what a timeout
takes away, and a run past it scores nothing at all.

> **Results**, from the kit's official scorer (`grade-local`, sealed `program/scorer`) on the
> practice set, each entry run twice with byte-identical output:
>
> | entry | score |
> |---|---|
> | house baseline `two-phase 1.0.0` | 564 967 |
> | checkpoint (`d9212a1`, tag `checkpoint-634497`) | 634 497 |
> | **this entry** | **654 370** |
>
> The node budget is the lever that matters, at the same five branches: 50M → 643 383,
> 100M → 654 370, 150M → 658 015, 200M → 662 198. This entry ships 100M. The two larger
> budgets score more but take 39–46 s of the 60 s wall, and a timeout scores zero.

## Files

- `main.ts` — the entry point described above.
- `cube.mjs` — from cubejs 1.3.2 (MIT), unmodified.
- `twophase.mjs` — the same coordinates, tables and search; `solve()` gained an optional
  `order` that rotates the order children are tried in (identical search space), which the
  multi-branch refinement above uses. `order: 0` is the unmodified traversal.
- `LICENSE`, `NOTICE` — upstream licence and attribution, preserved verbatim.

## Licence

MIT. `cube.mjs` and `twophase.mjs` are Herbert Kociemba's algorithm as ported by cubejs;
see `NOTICE`. The changes in `main.ts` are original work for this entry.

## Reproducing

```
node cli/makefun.mjs grade-local --kit <kit-dir> --bot <this-dir> --driver process
```
