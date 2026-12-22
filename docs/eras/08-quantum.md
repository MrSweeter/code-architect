# Plan: Era 8, Quantum (2040s), existing era, was Era 4 (design document only)

## Context
Quantum was the last era (Era 4) of the doc. With AI just before it and two new eras after it (Organic, Singularity), it becomes **Era 8**. `aiOptimizer()` leaves for Era 7 (see [ERA_7_AI](ERA_7_AI.md)) and is replaced by `grover`, which comes from the first version of the AI plan. See [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).

**Scope: only the design document.**

## Decisions
- `era_4` → **`era_8`**. Unlock 1 000 → **75 000** Commits.
- Base RAM 44 → **88**, unit TB → **PB**. RAM needed **106**, so **9** expansions.
- **Base costs ×100** (they now come after AI, 10 Md$ – 1 000 Md$). Qubit costs and the doc's balanced cost multipliers unchanged.
- `ai_optimizer` leaves for Era 7. New 4th instruction: **`grover`**, a second way to spend Qubits.
- Style unchanged: background `#0b0420`, purple/magenta neon, abstract geometry, qubit counter.
- Period: "Futur" → **"Années 2040"**. It is no longer the end of the game.
- Still no anomaly of its own (as in the current doc).
- **Opened by release `v7.0.0`**: 75 000 Commits, 10¹⁶ $ (was `v3.0.0` : 1 000 Commits, 25 Md$); its own card, `v8.0.0` (600 000 Commits, 5 × 10¹⁸ $), opens Era 9. Prices follow `25 × seuil³`, see Releases in [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).
- The doc's ending (`git tag v4.0.0 && ai.rewrite(self)`, 1e18 $) leaves this era: Quantum now ends on release `v8.0.0`, and the ending moves to Era 10 as the `v10.0.0` card (see [ERA_10_SINGULARITY](ERA_10_SINGULARITY.md)).
- **Code languages:** **QASM** (native, used by "Auto"), Q#. Cosmetic only, see [CODE_LANGUAGES](CODE_LANGUAGES.md).

## New content

**Era**
| id | name | unlock | opened by (release, price) | base RAM | unit | RAM needed (cumulative) | expansions needed |
|---|---|---|---|---|---|---|---|
| `era_8` | **Quantique** (EN: Quantum) | 75 000 | `v7.0.0`, 10¹⁶ $ | 88 | PB | 106 | 9 |

**Instructions (era 8)**
| id | signature | effect | base cost (old → new) | mult | RAM | max |
|---|---|---|---|---|---|---|
| `quantum_sup` | `superposition()` | unchanged | 10 Md$ → **1 000 Md$** | ×15.00 | 8 | 25 |
| `entangle` | `entangle()` | unchanged | 1 000 Md$ → **100 000 Md$** | ×2.00 | 6 | ∞ |
| `qubit_gate` | `qubitGate([niv])` | unchanged | 100 Qubits (unchanged) | ×4.00 | 4 | 15 |
| `grover` | `grover([niv])` | **new:** superposition multiplier +500 per level (×1 000 → ×1 500 → …) | 1 000 **Qubits** | ×3.00 | 6 | 20 |

Era RAM total: 24. `grover` plays the same role for `quantum_sup` that `cache_layer` plays for crits.

**Formulas**
- Superposition multiplier: `1 000` → `1 000 + 500 × n_grover`.
- In $/s, the term `(1 + 999 q)` becomes `(1 + (999 + 500 n_grover) q)`.

## Edits to the design document
1. **Part 2 §1:** "Ère 4 : L'Informatique Quantique (Futur)" → "Ère 8 : L'Informatique Quantique (Années 2040)".
2. **Part 3:** "Ère 4 Quantique" screen in the "À faire" note → "Ère 8 Quantique" (abstract geometry, purple neon, `superposition()`, `entangle()`, `grover()`, Qubit counter).
3. **Part 4 §1:** `qubits` row → Ère 8.
4. **Part 4 §2:** the Quantum rows go to era 8 with the new costs. Remove `ai_optimizer` (moved, ERA_7) and add `grover`.
5. **Part 4 §3:** the `era_4` row becomes `era_8` (75 000 Commits, 88 PB). Mécanique exclusive: "Qubits, superposition, intrication et algorithme de Grover."
6. **Part 4 §6:** the formula `quantumMult` → `"1000 + 500 * grover"`, the $/s formula is updated. In the JSON: `"era": 4` → `8`, new `baseCost` values (1e12, 1e14), and the `grover` entry with `"currency": "qubits"`.
7. **Part 5:** the caps table ("Probabilités": `quantum_sup` 25; "Multiplicateurs": add `grover` 20). The cost multipliers stay the doc's balanced ones (`quantum_sup` ×15).
8. **Annex:** the "`quantum_sup`" row stays. Add "`grover` remplace `aiOptimizer()` en Quantique".
9. **Part 4 §3, `era_8` row, "Langages" column (see CODE_LANGUAGES):** "QASM (natif), Q#". In the JSON: `"languages": ["qasm", "qsharp"]`.
10. **Part 4 §3, `era_8` row, "Ouverte par" column:** "`v7.0.0` : 75 000 Commits, 10¹⁶ $" (was "`v3.0.0` : 1 000 Commits, 25 Md$"). In the JSON: `"releaseCost": 1e16`.
11. **Part 2, "Fin du jeu, la Singularité", and the Annex "Fin du jeu" row:** no longer about Era 4 / Quantum; rewritten for Era 10 (see ERA_10).

## Verification
- RAM: 8 + 6 + 4 + 6 = 24; cumulative 82 + 24 = 106; base 88, so 9 expansions.
- `grover` appears in §2, §6 (formula and JSON) and Part 5, and nowhere in ERA_7.
- The JSON block still parses.
- Release price: `v7.0.0` = 10¹⁶ $ here, in the ERA_00 Releases table and in the JSON (`1e16`).
