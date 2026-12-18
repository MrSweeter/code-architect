# Plan: Era 2, 8-bit Home Computer (1980s), new era (design document only)

## Context
Between the 1970s terminal and the 2000s IDE, the timeline skipped the home-computer era: numbered lines, `GOTO`, a blue screen on the family TV. This era is the player's first change of look. It comes after **3 lifetime Commits**, usually after the first or second Refactor. See [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).

**Scope: only the design document.**

## Decisions
- Unlock at **3** Commits, base RAM **8 KB**, RAM needed **10**, so **1** expansion is needed.
- **Style:** blue background `#2b2bb8`, light-blue text `#a5a5ff`, a wide border in a lighter blue, chunky pixel font, blinking block cursor, `READY.` prompt, short beeps on purchase. Generic look: no real brand or machine is copied.
- In BASIC, every line of the script gets a **line number** (`10`, `20`, `30`…). BASIC is the native language, so this is what "Auto" shows. The numbers belong to BASIC, not to the era: another language picked here shows its own syntax, and BASIC picked in a later era keeps its numbers.
- **Exclusive mechanic: Momentum (`GOTO`).** The loop builds a bonus the longer it runs without interruption, and the bonus resets on every purchase. Buy now or let the momentum build: this is the player's first real choice.
- Bugs start here: the existing `syntax_err` moves to this era with a 1980s message.
- **Opened by release `v1.0.0`**: 3 Commits, 700 $; its own card, `v2.0.0` (10 Commits, 25 k$), opens Era 3. Prices follow `25 × seuil³`, see Releases in [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).
- **Code languages:** **BASIC** (native, used by "Auto"), Assembly. Cosmetic only, see [CODE_LANGUAGES](CODE_LANGUAGES.md).

## New content

**Era**
| id | name | unlock | opened by (release, price) | base RAM | unit | RAM needed (cumulative) | expansions needed |
|---|---|---|---|---|---|---|---|
| `era_2` | **Le Micro 8-bit** (EN: 8-bit Home Computer) | 3 | `v1.0.0`, 700 $ | 8 | KB | 10 | 1 |

**Instructions (era 2)**
| id | signature | effect per level | base cost | mult | RAM | max |
|---|---|---|---|---|---|---|
| `goto_loop` | `GOTO 10` | +0.5 % gain per second of uninterrupted running, capped at +10 % × lvl. Resets to 0 on each purchase. | 50 $ | ×1.35 | 1 | 25 |
| `gosub` | `GOSUB 100` | Each manual click on `run()` also fires [lvl] automatic cycles | 80 $ | ×1.30 | 2 | 25 |
| `peek_poke` | `POKE [addr],[val]` | +5 % × lvl gain for each **free** RAM slot (rewards a lean script) | 150 $ | ×1.40 | 2 | 20 |
| `data_read` | `READ DATA` | Precomputed table: speed +10 % per level | 120 $ | ×1.28 | 1 | 50 |

Era RAM total: 6.

**Anomaly:** `syntax_err` moves to era 2+. Its console text becomes `?SYNTAX ERROR` in Eras 2 and 3, then keeps `ERR: Uncaught Exception` from Era 4 onward. Effect and reward unchanged.

**Formulas**
- Momentum: `momentum = 1 + min(0,005 × t_sansAchat, 0,10 × n_goto)`, where `t_sansAchat` = seconds since the last purchase.
- Free RAM: `poke = 1 + 0,05 × n_poke × (ramMax − ramUsed)`.
- Speed: `V` gets a factor `(1 + 0,1 × n_data)`.
- Click: a manual click gives +1 $ **and** `n_gosub` cycles.
- `G` gets a factor `momentum × poke`.

## Edits to the design document
1. **Part 2 §1:** insert "Ère 2 : Le Micro 8-bit (Années 80) — Écran bleu, lignes numérotées, `GOTO` et `GOSUB`, curseur clignotant. Première vraie décision : acheter tout de suite ou laisser l'élan monter."
2. **Part 2 §2:** add a "Les Sauts `GOTO` (L'Élan)" brick under the loops.
3. **Part 3:** add the "ERA 2: 1980s 8-BIT" screen to the "À faire" list (blue screen, `READY.`, line numbers, light-blue `MONEY / SPEED / RAM: 8 KB` indicators).
4. **Part 4 §2:** add the 4 rows above (French format: `50 $`, `x1,35`).
5. **Part 4 §3:** add the `era_2` row. Palette & Style: "Fond `#2b2bb8`, texte `#a5a5ff`, police pixel, lignes numérotées (en BASIC)." Mécanique exclusive: "Élan `GOTO` (bonus de continuité remis à zéro à chaque achat), premiers bugs."
6. **Part 4 §4:** `syntax_err` → Ère 2+, console `?SYNTAX ERROR` (Ères 2–3) / `ERR: Uncaught Exception` (Ère 4+).
7. **Part 4 §6:** add the formulas above to the list. In the JSON, add `era_2`, the 4 upgrades, and `formulas.momentum` and `formulas.pokeFactor`.
8. **Part 5:** caps table: `goto_loop` goes with the multipliers (25), `data_read` with delay reduction (50).
9. **Part 4 §3, `era_2` row, "Langages" column (see CODE_LANGUAGES):** "BASIC (natif), Assembly". In the JSON: `"languages": ["basic", "asm"]`.
10. **Part 4 §3, `era_2` row, "Ouverte par" column:** "`v1.0.0` : 3 Commits, 700 $". In the JSON: `"releaseCost": 700`.

## Verification
- RAM: 1 + 2 + 2 + 1 = 6; cumulative 4 + 6 = 10; base 8, so 1 expansion.
- `goto_loop`, `gosub`, `peek_poke` and `data_read` appear the same way in §2, the formulas and the JSON.
- The JSON block still parses.
- Release price: `v1.0.0` = 700 $ here, in the ERA_00 Releases table and in the JSON (`700`).
