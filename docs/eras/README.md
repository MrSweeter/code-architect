# Plan: go from 4 to 10 eras (overview, design document only)

## Context
The design doc [Session_Complete_-_Idees_et_Conception_de_Jeu_Incremental.md](../Session_Complete_-_Idees_et_Conception_de_Jeu_Incremental.md) defines 4 eras: Terminal → Dark IDE → Cloud → Quantum, unlocked at 0 / 10 / 100 / 1 000 lifetime Commits. The goal is **10 eras** that follow the history of computing, then go past it.

The 4 existing eras stay, with new numbers. 6 new eras fill the gaps (80s, 90s, 2010s, 2020s) and extend past Quantum. Each era keeps the doc's pattern: **4 instructions (3 in Era 10, which ends on the final release), 1 exclusive mechanic, its own palette and RAM unit**, and most eras also add one anomaly. Each era is opened by a paid release (see Releases).

**Scope: only the design document.** No code, tests or i18n for now. This file holds the shared decisions. Each `ERA_N_*.md` file holds that era's content and its edits to the doc.

## Timeline

| # | id | FR name (doc) | EN name (i18n) | Period | Status | Plan file | Code languages | Opened by (release, price) |
|---|---|---|---|---|---|---|---|---|
| 1 | `era_1` | Le Terminal Brut | Raw Terminal | 1970s | existing | [ERA_1_TERMINAL](ERA_1_TERMINAL.md) | C, Fortran | start of game |
| 2 | `era_2` | Le Micro 8-bit | 8-bit Home Computer | 1980s | **new** | [ERA_2_8BIT](ERA_2_8BIT.md) | BASIC, Assembly | `v1.0.0`, 700 $ |
| 3 | `era_3` | Le Web 1.0 | Web 1.0 | 1990s | **new** | [ERA_3_WEB1](ERA_3_WEB1.md) | JavaScript, Perl | `v2.0.0`, 25 k$ |
| 4 | `era_4` | L'IDE Sombre | Dark IDE | 2000s | existing (was 2) | [ERA_4_DARK_IDE](ERA_4_DARK_IDE.md) | Java, C# | `v3.0.0`, 3 M$ |
| 5 | `era_5` | L'Ère Open Source | Open Source | early 2010s | **new** | [ERA_5_OPEN_SOURCE](ERA_5_OPEN_SOURCE.md) | Python, Ruby | `v4.0.0`, 400 M$ |
| 6 | `era_6` | Cloud & Big Data | Cloud & Big Data | late 2010s | existing (was 3) | [ERA_6_CLOUD](ERA_6_CLOUD.md) | Go, Scala | `v5.0.0`, 85 Md$ |
| 7 | `era_7` | L'IA Générative | Generative AI | 2020s | new (planned before as era 4) | [ERA_7_AI](ERA_7_AI.md) | Prompt, Rust | `v6.0.0`, 2 500 Md$ |
| 8 | `era_8` | Quantique | Quantum | 2040s | existing (was 4) | [ERA_8_QUANTUM](ERA_8_QUANTUM.md) | QASM, Q# | `v7.0.0`, 10¹⁵ $ |
| 9 | `era_9` | Le Code Organique | Organic Code | 2070s | **new** | [ERA_9_ORGANIC](ERA_9_ORGANIC.md) | Helix, Synapse | `v8.0.0`, 2 × 10¹⁷ $ |
| 10 | `era_10` | La Singularité | The Singularity | beyond | **new**, game ending | [ERA_10_SINGULARITY](ERA_10_SINGULARITY.md) | TypeScript, Lisp | `v9.0.0`, 6 × 10¹⁹ $ |

## Shared decisions

### Unlock thresholds: accelerating curve
Lifetime Commits: **0 · 3 · 10 · 50 · 250 · 1 500 · 10 000 · 75 000 · 600 000 · 5 000 000**. The ratio between two eras grows from x3 to x8.

- The game's hook is its look changing, so Eras 2 to 4 come within the first 1 to 2 hours.
- Organic and Singularity are long endgame walls.
- **Commit formula: cube root**, as in the built game: `P = ⌊cbrt(argent de la partie / 2000) × (1 + boost)⌋`. P Commits in one run need 2000 × P³ $, so 10x Commits = 1000x money. The doc's Part 4 §6 already uses it.
- Benchmarks to add to Part 4 §6, without boost:

| Commits | Money in one run |
|---|---|
| 3 | 10 800 $ |
| 10 | 400 000 $ |
| 50 | 50 M$ |
| 250 | 6,25 Md$ |
| 1 500 | 1,35 × 10¹² $ |
| 10 000 | 4 × 10¹⁴ $ |
| 75 000 | 1,7 × 10¹⁷ $ |
| 600 000 | 8,6 × 10¹⁹ $ |
| 5 000 000 | 5 × 10²² $ |

Thresholds count lifetime Commits, so they are reached over several runs. These are upper bounds.

### Releases: the price of each era
As in the built game, no era opens by itself. The lifetime Commits threshold unlocks the release card of the current era, the money of the run pays it, and shipping it opens the next era. Nothing is reset.

**Rule up to `v5.0.0`: `releaseCost = 25 × seuil³ $`**, the rule behind the built game's 700 $ to 85 Md$ prices (`src/core/data/eras.ts`). Prices are rounded. **From `v6.0.0` on, the rule is dropped and the prices are tuned by the simulator** (audit 2026-12-19): `25 × T³` grew 200 to 600 times per era, faster than income, so each late era became one long run of 1 to 2.5 h saving for its release. The `25 × T³` column below is kept for reference only.

| Release | Opens | Threshold (lifetime Commits) | 25 × T³ | Price (doc) | JSON `releaseCost` |
|---|---|---|---|---|---|
| — | `era_1` | 0 | — | Début du jeu | 0 |
| `v1.0.0` | `era_2` | 3 | 675 $ | 700 $ | 700 |
| `v2.0.0` | `era_3` | 10 | 25 000 $ | 25 k$ | 2.5e4 |
| `v3.0.0` | `era_4` | 50 | 3,1 M$ | 3 M$ | 3e6 |
| `v4.0.0` | `era_5` | 250 | 391 M$ | 400 M$ | 4e8 |
| `v5.0.0` | `era_6` | 1 500 | 84 Md$ | 85 Md$ | 8.5e10 |
| `v6.0.0` | `era_7` | 10 000 | 25 000 Md$ | 2 500 Md$ | 2.5e12 |
| `v7.0.0` | `era_8` | 75 000 | 1,05 × 10¹⁶ $ | 10¹⁵ $ | 1e15 |
| `v8.0.0` | `era_9` | 600 000 | 5,4 × 10¹⁸ $ | 2 × 10¹⁷ $ | 2e17 |
| `v9.0.0` | `era_10` | 5 000 000 | 3,1 × 10²¹ $ | 6 × 10¹⁹ $ | 6e19 |
| `v10.0.0` | the Singularity (ending) | none: Era 10 is enough | — | 10²⁸ $ | `singularityCost: 1e28` |

- **The final release is a card, not an instruction:** `git tag v10.0.0 && print("Hello, World")`, 10²⁸ $ (3 × 10²⁴ $ until edit(gameData) was measured). It replaces the doc's Era 4 card `git tag v4.0.0 && ai.rewrite(self)` (1e18 $). As in the built game, it needs no Commit threshold, only Era 10 and the money. See [ERA_10_SINGULARITY](ERA_10_SINGULARITY.md).
- Every price is above the cost range of the era it leaves, so a release is a goal for the run, not a side purchase.

### Renumbering
| Old | New |
|---|---|
| Ère 2 Dark IDE | **Ère 4** |
| Ère 3 Cloud | **Ère 6** |
| Ère 4 Quantique | **Ère 8** |
| (old ERA_7_AI plan) era_4 AI / era_5 Quantum | era_7 / era_8 |

The `era` field of the 16 existing instructions and the anomalies' "Ère" column change with it.

### RAM
Units: KB · KB · MB · MB · GB · GB · TB · PB · EB · YB.

| Era | RAM of the era's instructions | Required (cumulative) | Base RAM | `ram_expansion` levels needed |
|---|---|---|---|---|
| 1 | 4 | 4 | 4 KB | 0 |
| 2 | 6 | 10 | 8 KB | 1 |
| 3 | 8 | 18 | 14 MB | 2 |
| 4 | 12 | 30 | 24 MB | 3 |
| 5 | 12 | 42 | 34 GB | 4 |
| 6 | 18 | 60 | 50 GB | 5 |
| 7 | 22 | 82 | 68 TB | 7 |
| 8 | 24 | 106 | 88 PB | 9 |
| 9 | 16 | 122 | 102 EB | 10 (or fewer with `dna_store`, see Era 9) |
| 10 | 32 | 154 | 128 YB | 13 |

The doc's principle stays: base RAM is always lower than what is needed. The player chooses or invests in Extension Mémoire.
**`ram_expansion`: max 10 → 15, mult ×2,00 → ×1,60.** 13 levels cost about 7 500 Commits; 3 levels (Era 4) cost about 52.

### Money costs (to check by simulation)
| Era | Cost range | Change |
|---|---|---|
| 1 | 10 $ – 25 $ | unchanged |
| 2 | 50 $ – 150 $ | new |
| 3 | 500 $ – 10 000 $ | new |
| 4 | 5 000 $ – 1 M$ | unchanged (balanced values) |
| 5 | 1 M$ – 5 M$ (+ ★) | new |
| 6 | 100 M$ – 20 Md$ | ×10 on the base costs |
| 7 | 10 Md$ – 1 000 Md$ | unchanged from the old ERA_7_AI plan |
| 8 | 1 000 Md$ – 100 000 Md$ (+ Qubits) | ×100 on the base costs, as in the old ERA_7_AI plan |
| 9 | 10¹⁷ $ – 5 × 10¹⁷ $ | new |
| 10 | 10²¹ $ – 10²² $, then the final release at 10²⁸ $ | new; the final release `v10.0.0` (10²⁸ $) is the final goal |

**Moved instructions (Eras 4, 6, 8) keep the doc's balanced cost multipliers** (decided 2026-12-18): only their base costs move with the era. The cost multipliers of the new instructions follow the doc's original style; the simulator will steepen them the same way.

### Anomalies
- They now start in **Era 2** (`syntax_err`) instead of the Dark IDE era.
- Frequency formula unchanged, but **capped at 1 anomaly every 15 s**. Without the cap, 154 slots would give about 1 every 6.5 s.
  New formula: `min(ramUsed / 1000 × (1 − 0,04 × try_catch) × (1 + 0,03 × import_lib), 1/15)`.

| id | Era | Plan |
|---|---|---|
| `syntax_err` | 2+ (was 2+ in the old numbering, now the 8-bit era) | ERA_2 |
| `not_found` | 3+ | ERA_3 |
| `mem_leak` | 4+ | ERA_4 |
| `dep_break` | 5+ | ERA_5 |
| `ddos_attack` | 6+ | ERA_6 |
| `hallucination` | 7+ | ERA_7 |
| `mutation` | 9+ | ERA_9 |
| `paradox` | 10 | ERA_10 |

### Secondary currencies
`visitors` (Era 3), `stars` ★ (Era 5), `qubits` (Era 8). All of them are reset at each Refactor. Eras 9 and 10 add none, on purpose.

### Code languages
The player picks the language the code is shown in, in the settings. Each era brings two languages of its period, and the first one is its native language. Full spec: [CODE_LANGUAGES](CODE_LANGUAGES.md).
- **Cosmetic only:** the language does not change any number.
- **Where it applies:** script and its four editor files (main, library, manifest, live data), run button, shop signatures, console purchase lines and the `Hello, World` line of the final release.
- **Availability:** cumulative (every era reached so far). The default, "Auto", follows the native language of the current era.
- Anomaly labels and each era's look stay with the era.

### Versioning
The game shows its own version, `vMAJOR.MINOR.PATCH`. It is flavour only and changes no number.
- **MAJOR:** releases shipped. Leaving era N ships `vN.0.0`, so era 1 plays as `v0.x.y`, and the Singularity (end of Era 10) is `v10.0.0`.
- **MINOR:** Refactors since the last release. Resets to 0 at each release and at the Singularity.
- **PATCH:** bugs patched in the current run, by hand or by the Garbage Collector. Resets at each Refactor.
- **Never backward:** each part only resets when the part above it goes up.
- **New Game+:** majors keep counting. Each Grand Refactoring adds 11, so the first one tags `v11.0.0`, Era 1 plays as `v11.x.y`, and that cycle's Singularity is `v21.0.0`. In general: `MAJOR = 11 × ngPlus + (era − 1)`, or `11 × ngPlus + 10` after the Singularity.
- **Where it shows:** the status bar, the Refactor button (`git tag v0.4.0`), console lines for Refactors, patches and releases, and the release cards.

### Totals (Part 5)
- **39 instructions** (4 per era, 3 in Era 10) + **6 Git skills** = 45 upgrades. The 10 releases are cards, not upgrades.
- Infinite instructions (money sinks): `var_x`, `html_page`, `publish_pkg`, `cloud_workers`, `neural_net`, `entangle`.
- Buyable levels, excluding infinite ones: **1 389** (was 884).

| Group | Levels |
|---|---|
| Era 1 | 101 |
| Era 2 | 120 |
| Era 3 | 60 |
| Era 4 | 335 |
| Era 5 | 90 |
| Era 6 | 90 |
| Era 7 | 66 |
| Era 8 | 60 |
| Era 9 | 95 |
| Era 10 | 50 |
| Git skills | 322 |

- **Length (active player): 10 h 04 to the ending, measured by the simulator (audit 2026-12-19).** Eras 1 to 4 take 4, 2, 10 and 21 min, Eras 5 to 10 from 1 h 15 to 2 h; each late era ends on its Commit threshold, not on a long run saving for the release. The first target was 10 to 12 h: Era 1 about 10 min, Eras 2 to 6 about 45 min, Eras 7 to 10 about 1.5 to 2 h.

## Decisions confirmed by the user (2026-12-17)
| Subject | Decision |
| :--- | :--- |
| Unlock curve | Accelerating: 0 · 3 · 10 · 50 · 250 · 1 500 · 10 000 · 75 000 · 600 000 · 5 000 000 |
| Commit formula | Cube root, as in the built game |
| Ending | End screen and credits, then free play continues. New Game+ is an **optional** button (see ERA_10) |
| `ram_expansion` | Max 15, cost ×1,60 per level |
| Anomaly cap | 1 every 15 s |
| Length | Measured by the simulator (`npm run sim -- all 30 --eras`, seed 42, active player): ending at 10 h 04; casual 13 h 53, idle 18 h 06, speedrunner 8 h 22 |
| Code languages | Settings option, cosmetic only, two per era, cumulative, "Auto" by default (see [CODE_LANGUAGES](CODE_LANGUAGES.md)) |
| Release prices (2026-12-18, late prices 2026-12-19) | `25 × seuil³ $` up to `v5.0.0`: 700 $ · 25 k$ · 3 M$ · 400 M$ · 85 Md$. From `v6.0.0`, tuned by simulation: 2 500 Md$ · 10¹⁵ $ · 2 × 10¹⁷ $ · 6 × 10¹⁹ $ |
| Final release (2026-12-18, price 2026-12-19) | A card, not an instruction: `git tag v10.0.0 && print("Hello, World")`, 10²⁸ $, replaces `ai.rewrite(self)` (1e18 $) |

## Edits to the design document (shared parts)
1. **Title of Part 5:** "Durée estimée : 2 à 4 h" becomes "10 à 12 h", then "Durée mesurée : ~10 h pour un joueur actif" after the 2026-12-19 audit.
2. **Part 2 §1:** "Les 4 Ères du Code" becomes "Les 10 Ères du Code". The list gets one line per era; the text comes from each ERA file.
3. **Part 3 (artboard):** the "À faire" note now lists the screens to make. The 3 existing screens become Eras 1, 4 and 6+8, so 7 screens are missing: 2, 3, 5, 7, 8 (split out of 6), 9, 10.
4. **Part 4 §2:** "16 instructions, 4 par ère" becomes "39 instructions, 4 par ère (3 en Ère 10)". The "RAM totale requise" line uses the table above.
5. **Part 4 §3:** the eras table gets 10 rows, and the expansions line uses the table above. The "Ouverte par (Commits gagnés, prix de la release)" column uses the Releases table: "Début du jeu" for `era_1`, then "`v1.0.0` : 3 Commits, 700 $" … "`v9.0.0` : 5 000 000 Commits, 6 × 10¹⁹ $".
6. **Part 4 §4:** frequency formula with the cap. The examples become "avec 30 slots, environ 1 anomalie toutes les 33 s ; au-delà de 67 slots, plafonnée à 1 toutes les 15 s".
7. **Part 4 §5:** `ram_expansion`: max 15, mult ×1,60.
8. **Part 4 §6:** formula 5 (Commits) keeps the cube root; its benchmarks become the table above. In the JSON, `formulas.prestigeGain` changes too, `eras` gets 10 entries, each with its `releaseCost` from the Releases table, `singularityCost` goes from `"1e18"` to `"3e24"`, `gitSkills.ram_expansion` changes, and `formulas.bugChancePerSec` gets the cap.
9. **Part 5:** breakdown of the 45 upgrades, caps table (new types: cost reduction `ci_pipeline`, RAM `dna_store`), summary of 1 389 levels.
10. **Annex:** new rows: 10 eras, accelerating thresholds, renumbering, anomaly cap, `ram_expansion`, cube-root Commits, ending with optional New Game+, length (10 to 12 h targeted, 10 h 04 measured since the audit). The "Seuils d'ères" row lists the 9 releases and their prices (`v1.0.0` … `v9.0.0`, 700 $ … 6 × 10¹⁹ $) instead of 25 k$ / 25 M$ / 25 Md$. The "Fin du jeu" row becomes the `v10.0.0` card (see ERA_10).
11. **Code languages:** the Part 2 §, the "Langages" column of Part 4 §3, `eras[].languages` and `codeLanguages` in the JSON, and the Annex row, as listed in [CODE_LANGUAGES](CODE_LANGUAGES.md).
12. **Part 2, "Releases et changement d'ère":** the example versions stay (`v1.0.0` closes Era 1); add the price rule "prix = 25 × seuil³" up to `v5.0.0`, then prices tuned by simulation. The next paragraph, "Fin du jeu, la Singularité", moves from Era 4 to Era 10 (see ERA_10).
13. **Part 5, "Validé par simulation":** the timings (v1.0.0 in ~13 min, Singularity in ~2 h 30) describe the 4-era build. Replace the line with the measured values (2026-12-19): "**Mesuré au simulateur** (`npm run sim -- all 30 --eras`, graine 42, joueur actif) : Ères 1 à 10 en 4 min, 2 min, 10 min, 21 min, 1 h 27, 1 h 58, 1 h 43, 1 h 22, 1 h 40 et 1 h 15, soit 10 h 04 jusqu'à la Singularité." (decided 2026-12-18, measured 2026-12-19)

## Order of application
1. This file first: renumbering and shared values.
2. Then ERA_1 to ERA_10 in order. Each file adds its rows to the tables and the JSON.

Keep the doc's French wording and table formats (French number formatting: `10 Md$`, `×1,50`).

## Verification
- The cumulative RAM in this file = the sum of the RAM columns in the 10 ERA files.
- Thresholds, release prices, base RAM and units are the same here and in each ERA file.
- Each release price up to `v5.0.0` is 25 × T³ rounded; from `v6.0.0` it is tuned by simulation. Every price is above the cost range of the era it leaves.
- Code languages are the same in the timeline, in each ERA file and in CODE_LANGUAGES.md.
- After applying everything: no mention of "4 ères" or "16 instructions" is left in the doc, era numbers match across §1, the tables, the formulas and the JSON, and the JSON block still parses.
