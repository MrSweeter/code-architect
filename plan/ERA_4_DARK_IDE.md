# Plan: Era 4, Dark IDE (2000s), existing era, was Era 2 (design document only)

## Context
The Dark IDE was Era 2 in the 4-era doc. Now that the 8-bit and Web 1.0 eras come before it, it becomes **Era 4**. Its content stays, but its unlock threshold, RAM and costs move with its new position. See [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).

**Scope: only the design document.**

## Decisions
- `era_2` → **`era_4`**. Unlock 10 → **50** Commits.
- Base RAM 12 → **24 MB**. RAM needed **30** (cumulative), so **3** expansions.
- **Money costs unchanged:** the doc's balanced costs (5 000 $ – 1 M$) already come after Web 1.0 (500 $ – 10 000 $) and before Open Source (1 M$ – 5 M$). Multipliers stay the balanced ones too.
- Content kept: `var_mult`, `if_crit`, `func_compress`, `try_catch`, the file tabs, and the `mem_leak` anomaly.
- `syntax_err` moves to Era 2 (see ERA_2). Here it keeps the `ERR: Uncaught Exception` message.
- Style unchanged: background `#1e1e1e`, syntax highlighting, file tabs.
- **Opened by release `v3.0.0`**: 50 Commits, 3 M$ (was `v1.0.0` : 10 Commits, 25 k$); its own card, `v4.0.0` (250 Commits, 400 M$), opens Era 5. Prices follow `25 × seuil³`, see Releases in [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).
- **Code languages:** **Java** (native, used by "Auto"), C#. Cosmetic only, see [CODE_LANGUAGES](CODE_LANGUAGES.md).

## New content

**Era**
| id | name | unlock | opened by (release, price) | base RAM | unit | RAM needed (cumulative) | expansions needed |
|---|---|---|---|---|---|---|---|
| `era_4` | **L'IDE Sombre** (EN: Dark IDE) | 50 | `v3.0.0`, 3 M$ | 24 | MB | 30 | 3 |

**Instructions (era 4)**, costs and multipliers as in the doc now
| id | signature | effect | base cost | mult | RAM | max |
|---|---|---|---|---|---|---|
| `var_mult` | `let mult = [niv]` | unchanged | 5 000 $ | ×4.00 | 2 | 250 |
| `if_crit` | `if (rand < [%])` | unchanged | 30 000 $ | ×4.00 | 4 | 50 |
| `func_compress` | `function earn()` | unchanged | 1 M$ | ×15.00 | 4 | 15 |
| `try_catch` | `try { ... } catch` | unchanged | 500 000 $ | ×1.50 | 2 | 20 |

Era RAM total: 12.

**Anomaly:** `mem_leak`: Ère 2+ → **Ère 4+**.

## Edits to the design document
1. **Part 2 §1:** "Ère 2 : L'IDE Classique (Années 2000)" → "Ère 4 : L'IDE Classique (Années 2000)".
2. **Part 2 §4:** the example title "Milieu de partie, Ère 2" → "Ère 4". The `// RAM: 10/12 MB` comment → `RAM: 26/30 MB`; the `[Améliorer : …]` costs stay.
3. **Part 3:** "ERA 2: 2000s DARK IDE" → "ERA 4: 2000s DARK IDE".
4. **Part 4 §2:** the 4 rows go to era 4; costs and multipliers unchanged.
5. **Part 4 §3:** the `era_2` row becomes `era_4` (50 Commits, 24 MB). Mécanique exclusive: "Onglets multiples (leurs noms suivent le langage : `Main.java`, `Utils.java` en Java), fuites mémoire."
6. **Part 4 §4:** `mem_leak` → 4+.
7. **Part 4 §6 JSON:** `"era": 2` → `4`; `baseCost` and `costMult` unchanged.
8. **Part 5:** the breakdown lists these 4 instructions under "Ère 4 (Dark IDE)".
9. **Part 4 §3, `era_4` row, "Langages" column (see CODE_LANGUAGES):** "Java (natif), C#". In the JSON: `"languages": ["java", "csharp"]`.
10. **Part 4 §3, `era_4` row, "Ouverte par" column:** "`v3.0.0` : 50 Commits, 3 M$" (was "`v1.0.0` : 10 Commits, 25 k$"). In the JSON: `"releaseCost": 3e6`.

## Verification
- RAM: 2 + 4 + 4 + 2 = 12; cumulative 18 + 12 = 30; base 24, so 3 expansions.
- No "Ère 2" left in the doc that means the Dark IDE.
- The JSON block still parses.
- Release price: `v3.0.0` = 3 M$ here, in the ERA_00 Releases table and in the JSON (`3e6`).
