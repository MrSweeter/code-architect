# Plan: Era 6, Cloud & Big Data (late 2010s), existing era, was Era 3 (design document only)

## Context
Cloud was Era 3 in the 4-era doc ("Aujourd'hui"). With Open Source before it and AI after it, it becomes **Era 6**, dated to the late 2010s. Its content stays, but its threshold, RAM and costs move. See [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).

**Scope: only the design document.**

## Decisions
- `era_3` → **`era_6`**. Unlock 100 → **1 500** Commits.
- Base RAM 26 → **50 GB**. RAM needed **60**, so **5** expansions.
- **Base costs ×10** (they come after Open Source, 1 M$ – 5 M$). Cost multipliers stay the doc's balanced ones.
- Content kept: `multi_thread`, `cloud_workers`, `cache_layer`, `load_balancer`, and the `ddos_attack` anomaly.
- Style unchanged: background `#0f172a`, cyan accents, dashboards and live charts.
- Period: "Aujourd'hui" → **"Fin des années 2010"**. "Aujourd'hui" now belongs to the AI era (ERA_7).
- **Opened by release `v5.0.0`**: 1 500 Commits, 85 Md$ (was `v2.0.0` : 100 Commits, 25 M$); its own card, `v6.0.0` (10 000 Commits, 25 000 Md$), opens Era 7. Prices follow `25 × seuil³`, see Releases in [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).
- **Code languages:** **Go** (native, used by "Auto"), Scala. Cosmetic only, see [CODE_LANGUAGES](CODE_LANGUAGES.md).

## New content

**Era**
| id | name | unlock | opened by (release, price) | base RAM | unit | RAM needed (cumulative) | expansions needed |
|---|---|---|---|---|---|---|---|
| `era_6` | **Cloud & Big Data** | 1 500 | `v5.0.0`, 85 Md$ | 50 | GB | 60 | 5 |

**Instructions (era 6)**, with new costs
| id | signature | effect | base cost (old → new) | mult | RAM | max |
|---|---|---|---|---|---|---|
| `multi_thread` | `multiThread([niv])` | unchanged | 10 M$ → **100 M$** | ×20.00 | 6 | 15 |
| `cloud_workers` | `spawnWorkers([niv])` | unchanged | 500 M$ → **5 Md$** | ×2.00 | 4 | ∞ |
| `cache_layer` | `cache()` | unchanged | 100 M$ → **1 Md$** | ×4.00 | 3 | 25 |
| `load_balancer` | `loadBalancer()` | unchanged | 2 Md$ → **20 Md$** | ×3.50 | 5 | 50 |

Era RAM total: 18.

**Anomaly:** `ddos_attack`: Ère 3+ → **Ère 6+**.

## Edits to the design document
1. **Part 2 §1:** "Ère 3 : Le Cloud & Big Data (Aujourd'hui)" → "Ère 6 : Le Cloud & Big Data (Fin des années 2010)".
2. **Part 2 §3:** the note "Le parallélisme (`multiThread()`) est une instruction de code de l'Ère 3" → "de l'Ère 6".
3. **Part 3:** the 3rd screen "ERA 3+4: QUANTUM & CLOUD" becomes the reference for Era 6. The "À faire" note now says to split it into **Ère 6 Cloud** (dashboards, servers, `multiThread()`, `spawnWorkers()`) and **Ère 8 Quantique**. The neural-network visual moves to Era 7 (see ERA_7).
4. **Part 4 §2:** the 4 rows go to era 6 with the new costs.
5. **Part 4 §3:** the `era_3` row becomes `era_6` (1 500 Commits, 50 GB).
6. **Part 4 §4:** `ddos_attack` → 6+.
7. **Part 4 §6 JSON:** `"era": 3` → `6` and the new `baseCost` values (1e8, 5e9, 1e9, 2e10).
8. **Annex:** the "Multi-threading" row says "Instruction de code de l'Ère 6".
9. **Part 4 §3, `era_6` row, "Langages" column (see CODE_LANGUAGES):** "Go (natif), Scala". In the JSON: `"languages": ["go", "scala"]`.
10. **Part 4 §3, `era_6` row, "Ouverte par" column:** "`v5.0.0` : 1 500 Commits, 85 Md$" (was "`v2.0.0` : 100 Commits, 25 M$"). In the JSON: `"releaseCost": 8.5e10`.

## Verification
- RAM: 6 + 4 + 3 + 5 = 18; cumulative 42 + 18 = 60; base 50, so 5 expansions.
- No "Ère 3" left in the doc that means the Cloud era.
- The JSON block still parses.
- Release price: `v5.0.0` = 85 Md$ here, in the ERA_00 Releases table and in the JSON (`8.5e10`).
