# Plan: Era 1, Raw Terminal (1970s), existing era (design document only)

## Context
This is the first era and the start of the game. It teaches the basic loop: click `run()`, buy `let x`, then `while(true)` and `sleep()`. It stays the game's starting point: the 10-era timeline adds the new eras after it, not before. See [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).

**Scope: only the design document.** Almost no changes.

## Decisions
- Content unchanged: 4 instructions (`manual_run`, `var_x`, `while_loop`, `sleep_time`), unlocked from the start, base RAM 4 KB, RAM needed 4.
- Style unchanged: background `#0a140a`, text `#33ff33`, monospace font, CRT effect.
- Still no anomalies in Era 1. Bugs now start in **Era 2** (8-bit), not in the Dark IDE era.
- New role: the **Singularity ending** (Era 10, release `v10.0.0`, `print("Hello, World")`) is followed by free play. Its optional New Game+ ("Grand Refactoring") brings the player back to this screen, so the story can end where it started. See [ERA_10_SINGULARITY](ERA_10_SINGULARITY.md).
- **Release:** Era 1 needs none ("Début du jeu", `releaseCost: 0`); its own card, `v1.0.0` (3 Commits, 700 $), opens Era 2. Prices: Releases in [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).
- **Code languages:** **C** (native, used by "Auto"), Fortran. Cosmetic only, see [CODE_LANGUAGES](CODE_LANGUAGES.md).

## New content
None.

| id | name | unlock | opened by (release, price) | base RAM | unit | RAM needed (cumulative) | expansions needed |
|---|---|---|---|---|---|---|---|
| `era_1` | **Le Terminal Brut** (EN: Raw Terminal) | 0 | start of game (0 $) | 4 | KB | 4 | 0 |

## Edits to the design document
1. **Part 2 §1:** the line stays "Ère 1 : Le Terminal Brut (Années 70)", now the first of 10 lines.
2. **Part 4 §3, `era_1` row:** "Mécanique exclusive" becomes "Saisie manuelle, RAM juste suffisante pour les 4 instructions de l'ère. Aucun bug : ils apparaissent à l'Ère 2."
3. **Part 4 §4:** "à partir de l'Ère 2" stays true, but Era 2 is now the 8-bit era (see ERA_2).
4. **Part 4 §3, `era_1` row, "Langages" column (see CODE_LANGUAGES):** "C (natif), Fortran". In the JSON: `"languages": ["c", "fortran"]`.
5. **Part 4 §3, `era_1` row, "Ouverte par" column:** stays "Début du jeu". In the JSON: `"releaseCost": 0` (unchanged).

## Verification
- The `era_1` row and the JSON entry are unchanged (`unlockLifetimeCommits: 0`, `baseRam: 4`, `ramUnit: "KB"`).
- `releaseCost: 0` for `era_1`; the next release is `v1.0.0`, 700 $, as in ERA_00 and ERA_2.
