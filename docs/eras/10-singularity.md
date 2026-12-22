# Era 10: Singularity (beyond)

The last era. The script runs on stars (a Dyson sphere), simulates whole universes, then finds out it is the game's own
code, and the player rewrites the game's constants. The final release, `git tag v10.0.0 && print("Hello, World")`, ends
the game.

## At a glance

- **Opened by:** `v9.0.0`, at 5,000,000 lifetime Commits.
- **Release:** the final one, `v10.0.0`: the ending.
- **RAM:** 132 YB.
- **Languages:** TypeScript (native, the game's own source), Lisp.
- **Anomaly:** `paradox`.
- **Critical:** `entropy`.
- No currency, on purpose.

## Look

Black space (`#000005`) and gold (`#ffd36b`): a drifting starfield and the rim of a Dyson sphere in a corner. In
TypeScript the editor reads as the game's own source (`game.ts`, `formulas.ts`, `gameData.json`): the game breaks the
fourth wall.

## Mechanic

**Rewriting the constants.** Each level of `edit(gameData)` lets the player pick one game rule and move it one step up.
Five constants, two steps each:

| Constant | What a rewrite does |
| :--- | :--- |
| `base_delay` | Shorter base delay between cycles. |
| `milestone_every` | The milestone bonus of `x` comes every fewer levels. |
| `commit_bonus` | Unspent Commits raise income more. |
| `crit_base` | Lucky cycles pay more. |
| `anomaly_cap` | Anomalies can come less often. |

The values are in `REWRITES` (`src/core/data/rewrites.ts`).

## Instructions

| id | Signature | What it does |
| :--- | :--- | :--- |
| `dyson_sphere` | `dysonSphere()` | More speed per level. Needs the loop. |
| `simulate` | `simulate(universe)` | A nested universe per level, each multiplying the gain. Needs `dysonSphere()`. |
| `rewrite_const` | `edit(gameData)` | Each level rewrites one constant of the player's choice. Needs `simulate()`. |

## The final release

| Release | Command | Needs | Effect |
| :--- | :--- | :--- | :--- |
| `v10.0.0` | `git tag v10.0.0 && print("Hello, World")` | Era 10 and the money: no Commit threshold, no RAM | End screen and credits, then free play; the Grand Refactoring button appears |

It is a card, not an instruction, and the AI optimizer never ships it. The card and the end screen show the
`Hello, World` line in the language picked: `printf("Hello, World\n");` in C, `PRINT "HELLO, WORLD"` in BASIC,
`console.log('Hello, World');` in TypeScript. `print("Hello, World")` is the reference command.

## Grand Refactoring (New Game+)

- Offered by a button after `v10.0.0`, never forced. Free play goes on for as long as the player wants.
- Everything starts over in Era 1, Commits and lifetime Commits included. Play statistics, the story and the hints
  already shown are kept.
- The permanent mark: Commits gained are doubled for good on each cycle, and a signature line opens the Era 1 script in
  the language's comment style (`// v11.0.0 — Hello, World`, `REM v11.0.0 — Hello, World`, then `v22.0.0`…).

## Anomaly

`paradox`: `PARADOX: Recursive self-reference`. The interface glitches (mirrored text) and production freezes until it
ends. Patching it gives a **Causal loop**: more Commits on the next Refactoring, stacking within the run.

## Story

The script reads its own rules and meets the paradox of being the author of its author. At the ending, prev turns out
to be the player. See [lore.md](../lore.md#10-the-singularity).
