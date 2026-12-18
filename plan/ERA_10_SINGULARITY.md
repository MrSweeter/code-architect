# Plan: Era 10, The Singularity (beyond), new era and game ending (design document only)

## Context
This is the last era: the script runs on stars (a Dyson sphere), simulates whole universes, then realizes it is itself the game's code. The editor shows the game's own `gameData`, and the player **rewrites the game's constants**. The final release, `git tag v10.0.0 && print("Hello, World")`, ends the game: an end screen and credits, then free play continues, with an optional way back to Era 1. Unlock at **5 000 000 lifetime Commits**. See [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).

**Scope: only the design document.**

## Decisions
- Unlock at **5 000 000** Commits, base RAM **128 YB**, RAM needed **154**, so **13** expansions (`ram_expansion` max 15).
- **Style:** cosmic black background `#000005` with a starfield, gold accents `#ffd36b`, a Dyson sphere in the background. As the levels go up, the editor shows **the game's own JSON (`gameData`)**: the game breaks the fourth wall.
- **Exclusive mechanic: Rewriting the constants.** Each level of `rewrite_const` lets the player pick one game rule and improve it.
- **Opened by release `v9.0.0`**: 5 000 000 Commits, 3 × 10²¹ $ (`25 × seuil³`, see Releases in [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md)).
- **The ending is the final release card, not an instruction** (decided 2026-12-18): `git tag v10.0.0 && print("Hello, World")`, **10²⁵ $**, about 200x the money of the Era 10 threshold. It works like the built game's Singularity card: it needs Era 10 and the money, no Commit threshold, takes no RAM, and the AI optimizer never ships it. It replaces the doc's `git tag v4.0.0 && ai.rewrite(self)` (1e18 $). The era keeps 3 instructions, and their RAM goes up so the era still needs 32 (the overview RAM table and the 13 expansions stay valid).
- **Ending** (confirmed): shipping `v10.0.0` shows the **end screen and credits**, then **free play continues** in Era 10. From then on, a **"Grand Refactoring"** button offers New Game+ whenever the player wants: a full reset to Era 1 (`money = money + 1`) with a permanent mark. The story can end where it started, but only if the player chooses it.
- New anomaly: `paradox`.
- No new currency, on purpose.
- **Code languages:** **TypeScript** (native, used by "Auto"), Lisp. Cosmetic only, see [CODE_LANGUAGES](CODE_LANGUAGES.md).
  - The final release card and the end screen show the final line in the language picked (`git tag v10.0.0 && printf("Hello, World\n");` in C): `printf("Hello, World\n");` in C, `PRINT "HELLO, WORLD"` in BASIC, `console.log('Hello, World');` in TypeScript. `print("Hello, World")` stays the reference command.
  - The New Game+ signature line uses the comment marker of the language picked (`// v11.0.0 — Hello, World`, `REM v11.0.0 — Hello, World`, and so on). The version is the tag of that Grand Refactoring, see Versioning in [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).
  - The `gameData` view opened by `edit(gameData)` is JSON in every language.

## New content

**Era**
| id | name | unlock | opened by (release, price) | base RAM | unit | RAM needed (cumulative) | expansions needed |
|---|---|---|---|---|---|---|---|
| `era_10` | **La Singularité** (EN: The Singularity) | 5 000 000 | `v9.0.0`, 3 × 10²¹ $ | 128 | YB | 154 | 13 |

**Instructions (era 10)**
| id | signature | effect per level | base cost | mult | RAM | max |
|---|---|---|---|---|---|---|
| `dyson_sphere` | `dysonSphere()` | Speed ×(1 + lvl) | 10²¹ $ | ×2.50 | 12 | 25 |
| `simulate` | `simulate(universe)` | Each level runs a nested universe: gain ×2 (recursion depth shown on screen) | 5 × 10²¹ $ | ×4.00 | 10 | 15 |
| `rewrite_const` | `edit(gameData)` | Each level edits **one constant chosen by the player** (list below) | 10²² $ | ×5.00 | 10 | 10 |

Era RAM total: 32 (was 8 + 8 + 6 plus 10 for `hello_world`).

**Final release (the ending)**
| release | command | requires | price | RAM | effect |
|---|---|---|---|---|---|
| `v10.0.0` | `git tag v10.0.0 && print("Hello, World")` | Era 10 (no Commit threshold) | 10²⁵ $ (`singularityCost: 1e25`) | none | End screen and credits, then free play; the Grand Refactoring button appears |

**Constants that `rewrite_const` can edit** (each one once per level, at most 10 choices per run):
| Constant | Default | After rewriting |
|---|---|---|
| Milestones | every 25 levels (built game: ×1,75 on `var_x`) | every 20, then 15 |
| Base crit | ×10 | ×15 |
| Commit bonus coefficient | +20 % × Commits^0,65 | +24 % × Commits^0,65 |
| Base delay `T_base` | 1 s | 0,5 s |
| Anomaly cap | 1 every 15 s | 1 every 30 s |

**Great Refactoring (optional New Game+)**
- Offered by a button after the `v10.0.0` release, never forced. Free play continues for as long as the player wants.
- Everything is reset, including Commits, `lifetimeCommits` and the Git tree.
- Permanent mark: **Commits gained ×2 per completion**, plus a signature line at the top of the Era 1 script (`// v11.0.0 — Hello, World` for the first, then `v22.0.0`…). The version keeps counting majors: `MAJOR = 11 × ngPlus + (era − 1)`.

**Anomaly**
| id | era | console | penalty (if ignored) | reward (if patched) |
|---|---|---|---|---|
| `paradox` | 10 | `PARADOX: Recursive self-reference` | The interface glitches (mirrored text, counters running backward) and production freezes for 10 s | **Causal loop:** +1 % Commits on the next Refactor (stacks) |

**Formulas**
- Speed `V` gets a factor `(1 + n_dyson)`. `G` gets a factor `2^n_sim`.
- `prestigeGain` gets a factor `(1 + 0,01 × paradoxesPatched) × 2^ngPlus`.

## Edits to the design document
1. **Part 2 §1:** insert "Ère 10 : La Singularité (Au-delà) — Le script tourne sur des étoiles, simule des univers, puis découvre qu'il est le code du jeu. Le joueur réécrit les constantes, jusqu'à la dernière release, `git tag v10.0.0 && print(\"Hello, World\")`."
2. **Part 2 §3:** add a "La Fin du jeu et le Grand Refactoring" paragraph: end screen and credits, free play continues, then the optional New Game+ (what is reset, what is kept).
3. **Part 3:** add the "ERA 10: THE SINGULARITY" screen (starfield, Dyson sphere, the editor showing the `gameData` JSON, gold accents).
4. **Part 4 §2:** add the 3 rows above. `hello_world` is not an instruction.
5. **Part 4 §3:** add the `era_10` row. Palette & Style: "Fond `#000005` étoilé, accents or `#ffd36b`, sphère de Dyson, l'éditeur affiche `gameData`." Mécanique exclusive: "Réécriture des constantes, fin du jeu (jeu libre ensuite), New Game+ optionnel."
6. **Part 4 §4:** add the `paradox` row.
7. **Part 4 §6:** add the formulas above and the table of editable constants. In the JSON: `playerState.ngPlus: 0`, `playerState.paradoxesPatched: 0`, `era_10` (`"releaseCost": 3e21`), the 3 upgrades, `formulas.prestigeGain` updated, and `singularityCost`: `"1e18"` → `"1e25"`.
8. **Part 5:** no "Fin de jeu" cap type: the ending is a release, not an upgrade. `rewrite_const` goes with the structural prestige upgrades (10).
9. **Annex:** the "Fin du jeu" row becomes: `git tag v10.0.0 && print("Hello, World")`, 10²⁵ $ en Ère 10 → écran de fin, jeu libre, Grand Refactoring optionnel (New Game+ ×2 Commits).
10. **Part 4 §3, `era_10` row, "Langages" column (see CODE_LANGUAGES):** "TypeScript (natif), Lisp". In the JSON: `"languages": ["typescript", "lisp"]`.
11. **Part 4 §3, `era_10` row, "Ouverte par" column:** "`v9.0.0` : 5 000 000 Commits, 3 × 10²¹ $".
12. **Part 2, "Fin du jeu, la Singularité":** "En Ère 4, la dernière release est `git tag v4.0.0 && ai.rewrite(self)`" → "En Ère 10, la dernière release est `git tag v10.0.0 && print(\"Hello, World\")` (10²⁵ $) : le code se réécrit, puis dit bonjour au monde." The end screen and free play stay.

## Verification
- RAM: 12 + 10 + 10 = 32; cumulative 122 + 32 = 154; base 128, so 13 expansions (≤ 15, the new `ram_expansion` max).
- The constants editable by `rewrite_const` exist in the doc's formulas (milestone, critMult, prestige bonus, `T_base`, anomaly cap).
- No sentence says the ending forces a reset.
- The JSON block still parses.
- Release prices: `v9.0.0` = 3 × 10²¹ $ (`3e21`), `v10.0.0` = 10²⁵ $ (`singularityCost: 1e25`), as in the ERA_00 Releases table.
- `hello_world` is no longer listed as an instruction, a cap type or a RAM user.
