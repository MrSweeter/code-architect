# Plan: Era 5, Open Source (early 2010s), new era (design document only)

## Context
Between the IDE and the Cloud, code becomes shared: public packages, stars, pull requests, continuous integration. This era fits the game's theme well (Commits, Git). It adds **dependencies**, which are powerful but fragile, and the **first cost reduction**. Unlock at **250 lifetime Commits**. See [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).

**Scope: only the design document.**

## Decisions
- Unlock at **250** Commits, base RAM **34 GB**, RAM needed **42**, so **4** expansions are needed.
- **Style:** the game's **first light theme**: background `#ffffff`, text `#24292f`, borders `#d0d7de`, green contribution heatmap (`#9be9a8` → `#216e39`), ★ star icons, round contributor avatars, a README shown under the script. Generic look: no real platform's logo or name.
- **Exclusive mechanic: Dependencies & Stars** (`stars` ★, a new resource, reset at each Refactor). `import` gives big multipliers but makes the script fragile. Stars pay for merges, the same produce-then-spend pattern as Qubits later.
- New anomaly: `dep_break`.
- **Opened by release `v4.0.0`**: 250 Commits, 400 M$; its own card, `v5.0.0` (1 500 Commits, 85 Md$), opens Era 6. Prices follow `25 × seuil³`, see Releases in [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).
- **Code languages:** **Python** (native, used by "Auto"), Ruby. Cosmetic only, see [CODE_LANGUAGES](CODE_LANGUAGES.md).

## New content

**Era**
| id | name | unlock | opened by (release, price) | base RAM | unit | RAM needed (cumulative) | expansions needed |
|---|---|---|---|---|---|---|---|
| `era_5` | **L'Ère Open Source** (EN: Open Source) | 250 | `v4.0.0`, 400 M$ | 34 | GB | 42 | 4 |

**Currency**
| id | name | era | role |
|---|---|---|---|
| `stars` | **Étoiles (★)** | 5 | Produced by `publish_pkg`, spent on `pull_request`. Reset at Refactor. |

**Instructions (era 5)**
| id | signature | effect per level | base cost | mult | RAM | max |
|---|---|---|---|---|---|---|
| `import_lib` | `import [pkg]` | Gain ×1.15 per level (multiplicative), but bug frequency +3 % per level | 1 M$ | ×1.80 | 4 | 20 |
| `publish_pkg` | `publish()` | +[lvl] ★/s | 2 M$ | ×1.30 | 2 | ∞ |
| `pull_request` | `merge(PR #[niv])` | Gain ×1.10 per level (multiplicative) | 50 ★ | ×1.50 | 3 | 50 |
| `ci_pipeline` | `pipeline.yml` | Cost of **all** instructions −2 % per level (−40 % at max) | 5 M$ | ×1.70 | 3 | 20 |

Era RAM total: 12.

**Anomaly**
| id | era | console | penalty (if ignored) | reward (if patched) |
|---|---|---|---|---|
| `dep_break` | 5+ (only if `import_lib` ≥ 1) | `ERR! Dependency not found` | `import_lib` loses its bonus until patched | **Emergency fork:** +50 ★ |

**Formulas**
- `G` gets a factor `1,15^n_import × 1,10^n_pr`.
- Bug frequency gets a factor `(1 + 0,03 × n_import)`, still capped at 1 every 15 s (see OVERVIEW).
- Every instruction's cost: `C = C_base × mult^n × (1 − 0,02 × n_ci)`.

## Edits to the design document
1. **Part 2 §1:** insert "Ère 5 : L'Open Source (Début des années 2010) — Premier thème clair, carte de contributions, étoiles. Les dépendances rapportent gros mais fragilisent le script."
2. **Part 2 §2:** add a "Les Dépendances `import` (Le Pari)" brick, which uses the "Import de Librairies" already named in §2.
3. **Part 3:** add the "ERA 5: 2010s OPEN SOURCE" screen (white page, contribution heatmap, ★ counter, list of merged PRs).
4. **Part 4 §1:** add the `stars` row.
5. **Part 4 §2:** add the 4 rows above.
6. **Part 4 §3:** add the `era_5` row. Palette & Style: "Fond `#ffffff`, texte `#24292f`, carte de contributions verte, icônes ★." Mécanique exclusive: "Dépendances, Étoiles, réduction des coûts par l'intégration continue."
7. **Part 4 §4:** add `dep_break`. The frequency formula gets the `import_lib` factor.
8. **Part 4 §6:** formulas `upgradeCost` (with `ci_pipeline`), `G` and `bugChancePerSec`. In the JSON: `playerState.stars: 0`, `era_5`, the 4 upgrades (`pull_request` with `"currency": "stars"`).
9. **Part 5:** caps table, new type "Réduction de coût" (`ci_pipeline`, 20, capped at −40 % so purchases always cost something). `publish_pkg` goes with the infinite gains.
10. **Part 4 §3, `era_5` row, "Langages" column (see CODE_LANGUAGES):** "Python (natif), Ruby". In the JSON: `"languages": ["python", "ruby"]`.
11. **Part 4 §3, `era_5` row, "Ouverte par" column:** "`v4.0.0` : 250 Commits, 400 M$". In the JSON: `"releaseCost": 4e8`.

## Verification
- RAM: 4 + 2 + 3 + 3 = 12; cumulative 30 + 12 = 42; base 34, so 4 expansions.
- `ci_pipeline` is in the cost formula everywhere: §2 intro, §6 and the JSON `formulas.upgradeCost`.
- The JSON block still parses.
- Release price: `v4.0.0` = 400 M$ here, in the ERA_00 Releases table and in the JSON (`4e8`).
