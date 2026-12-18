# Plan: Era 7, Generative AI (2020s), new era between Cloud and Quantum (design document only)

## Context
The design doc [Session_Complete_-_Idees_et_Conception_de_Jeu_Incremental.md](../Session_Complete_-_Idees_et_Conception_de_Jeu_Incremental.md) is moving to 10 eras (see [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md)). The AI era sits **between Cloud (Era 6) and Quantum (Era 8)**, so it becomes **Era 7**, the "today" of the timeline. `aiOptimizer()` currently sits in Quantum and moves here.

> Update: this plan was first written for a 5-era doc (AI = `era_4`, Quantum = `era_5`, threshold 1 000). With 10 eras, AI becomes `era_7` and the Quantum part (the `grover` instruction, ×100 costs) moves to [ERA_8_QUANTUM](ERA_8_QUANTUM.md).

**Scope: only the design document.** No code, tests or i18n for now. Those will follow from the doc later.

Decisions taken:
- AI unlocks at **10 000** Commits (accelerating curve, see OVERVIEW). Quantum moves to **75 000**.
- Full era: `aiOptimizer()` moves to AI, plus **3 new AI instructions** and **1 AI anomaly**.
- Quantum gets a new 4th instruction to replace `aiOptimizer()`: `grover`, described in ERA_8.
- **Opened by release `v6.0.0`**: 10 000 Commits, 25 000 Md$; its own card, `v7.0.0` (75 000 Commits, 10¹⁶ $), opens Era 8. Prices follow `25 × seuil³`, see Releases in [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).
- **Code languages:** **Prompt** (native, used by "Auto"), Rust. Cosmetic only, see [CODE_LANGUAGES](CODE_LANGUAGES.md).

## New content

**Era**
| id | name | unlock | opened by (release, price) | base RAM | unit | RAM needed (cumulative) | expansions needed |
|---|---|---|---|---|---|---|---|
| `era_7` | **L'IA Générative** (EN: Generative AI) | 10 000 | `v6.0.0`, 25 000 Md$ | 68 | TB | 82 | 7 |

AI style: background `#0d1117`, emerald/amber accents, a neural-network visual (the original screen 3+4 mockup already showed one), text that streams in token by token in the console. Exclusive mechanics: model training, GPU compute, AI optimizer, hallucinations.

**AI instructions (era 7)**, which take over the old Quantum money range:
| id | signature | effect | base cost | mult | RAM | max |
|---|---|---|---|---|---|---|
| `gpu_cluster` | `gpuCluster([niv])` | speed ×(1 + 0.1 × lvl) | 10 Md$ | ×1.5 | 6 | 50 |
| `neural_net` | `train([niv])` | gain ×(1 + 0.5 × lvl) | 30 Md$ | ×1.3 | 6 | ∞ |
| `ai_optimizer` | `aiOptimizer()` | unchanged, moved here | 250 Md$ | one-shot | 6 | 1 |
| `fine_tune` | `fineTune([niv])` | AI optimizer period ×0.85 per lvl (10 s → ~0.9 s at 15) | 1 000 Md$ | ×2.5 | 4 | 15 |

Era RAM total: 22.

**AI anomaly** `hallucination` (era 7+, console `WARN: Model Hallucination`)
- Penalty: gain per cycle ×0.5 for 25 s.
- Reward when patched: **Training Data**, gain ×3 for 20 s.

## Edits to the design document
1. **Part 2 §1 (the era list)**: insert "Ère 7 : L'IA Générative (Années 2020, aujourd'hui)" between Cloud (Ère 6) and Quantique (Ère 8).
2. **Screen mockups (Part 3)**: screen 3 already mixes the neural network with quantum. The "À faire" note splits it into three screens: Cloud (Ère 6) / IA (Ère 7) / Quantique (Ère 8). The neural network goes on the AI screen.
3. **Currencies table (Part 4 §1)**: RAM units follow the OVERVIEW (TB in Ère 7).
4. **Instructions table (Part 4 §2)**:
   - Add the 3 AI rows (`gpu_cluster`, `neural_net`, `fine_tune`); set `ai_optimizer` to era 7.
   - RAM totals come from the OVERVIEW table (Ère 7 = 82).
5. **Eras table (Part 4 §3)**:
   - Add the `era_7` IA row (10 000 Commits, 68 TB).
   - Expansions: 7 in Ère 7 (OVERVIEW table).
6. **Anomalies (Part 4 §4)**:
   - Add the `hallucination` row (Ère 7+).
   - The frequency examples follow the OVERVIEW (capped at 1 every 15 s).
7. **Formulas (Part 4 §6)**:
   - Speed × (1 + 0.1 n_gpu).
   - Gain × (1 + 0.5 n_train) × (0.5 during a hallucination, 3 during Training Data).
   - AI period = 10 s × 0.85^n_fine.
   - Add the benchmark "10 000 Commits ≈ 4 × 10¹⁴ $ en une partie" (cube root) (already in the OVERVIEW table).
8. **JSON block**:
   - Add `era_7` (`"ramUnit": "TB"`).
   - Add the new upgrades and set `ai_optimizer` to era 7.
   - Add the anomaly if it is listed there.
9. **Part 4 §3, `era_7` row, "Langages" column (see CODE_LANGUAGES):** "Prompt (natif, langage naturel), Rust". In the JSON: `"languages": ["prompt", "rust"]`.
10. **Part 4 §3, `era_7` row, "Ouverte par" column:** "`v6.0.0` : 10 000 Commits, 25 000 Md$". In the JSON: `"releaseCost": 2.5e13`.

Keep the doc's French wording and table formats (French number formatting: `10 Md$`, `×1,50`).

## Verification
- Reread the edited sections. The era numbering must match across §1, the tables, the formulas and the JSON.
- RAM: 6 + 6 + 6 + 4 = 22; cumulative 60 + 22 = 82; base 68, so 7 expansions.
- `ai_optimizer` appears only in Era 7; `grover` appears only in ERA_8.
- The JSON block must still parse.
- Release price: `v6.0.0` = 25 000 Md$ here, in the ERA_00 Releases table and in the JSON (`2.5e13`).
