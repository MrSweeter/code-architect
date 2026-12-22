# Plan: Era 9, Organic Code (2070s), new era (design document only)

## Context
After quantum computing, code leaves silicon: programs stored in DNA, scripts that copy and mutate themselves, a neural link between player and machine. This era brings **manual clicking back into the endgame** and adds **self-replication**: instructions gain levels on their own, with some risk. Unlock at **600 000 lifetime Commits**, the start of the long endgame. See [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).

**Scope: only the design document.**

## Decisions
- Unlock at **600 000** Commits, base RAM **102 EB**, RAM needed **122**, so **10** expansions. `dna_store` can stand in for some of them.
- **Style:** dark teal background `#04120e`, glowing green-blue light (`#3dffb0`, `#00c2ff`), rounded organic shapes, slowly pulsing cells. Line numbers are replaced by a **scrolling DNA helix**, and each instruction shows its codons (`ATG-GCA-…`) under the code.
- **Exclusive mechanic: Self-replication & Mutation.** The script improves itself, but randomly. The neural link makes manual clicking strong again.
- New anomaly: `mutation`, the first one that can be **good**.
- No new currency, on purpose.
- **Opened by release `v8.0.0`**: 600 000 Commits, 5 × 10¹⁸ $; its own card, `v9.0.0` (5 000 000 Commits, 3 × 10²¹ $), opens Era 10. Prices follow `25 × seuil³`, see Releases in [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).
- **Code languages:** **Helix** (native, used by "Auto"), Synapse. Cosmetic only, see [CODE_LANGUAGES](CODE_LANGUAGES.md).

## New content

**Era**
| id | name | unlock | opened by (release, price) | base RAM | unit | RAM needed (cumulative) | expansions needed |
|---|---|---|---|---|---|---|---|
| `era_9` | **Le Code Organique** (EN: Organic Code) | 600 000 | `v8.0.0`, 5 × 10¹⁸ $ | 102 | EB | 122 | 10 (fewer with `dna_store`) |

**Instructions (era 9)**
| id | signature | effect per level | base cost | mult | RAM | max |
|---|---|---|---|---|---|---|
| `dna_store` | `encode(ATCG)` | +2 RAM slots per level (the only instruction that adds RAM) | 10¹⁷ $ | ×3.00 | 1 | 10 |
| `replicate` | `replicate()` | Every 10 s, each upgradable instruction gains +1 level with probability 2 % × lvl (within its max) | 5 × 10¹⁷ $ | ×2.20 | 6 | 25 |
| `natural_select` | `select()` | 10 % × lvl chance that a negative mutation becomes positive | 2 × 10¹⁷ $ | ×1.80 | 4 | 10 |
| `neural_link` | `neuralLink()` | A manual click is worth 1 % × lvl of production/s | 3 × 10¹⁷ $ | ×1.50 | 5 | 50 |

Era RAM total: 16.

**Anomaly**
| id | era | console | penalty (if ignored) | reward (if patched) |
|---|---|---|---|---|
| `mutation` | 9+ | `MUTATION: Unstable sequence` | A random instruction gains or loses 10 % of its levels (50/50, or better with `natural_select`) | When patching, the player **chooses**: keep the change (if positive) or undo it (if negative) |

**Formulas**
- `ramMax = baseRam + 2 × ram_expansion + 2 × dna_store`.
- Click: `+1 $ + n_gosub cycles + 0,01 × n_neural × $/s`.
- Replication: every 10 s, for each instruction `i` that is not at max: `P(+1 niveau) = 0,02 × n_replicate`.
- Mutation: `P(positive) = 0,5 + 0,5 × (0,1 × n_select)`.

## Edits to the design document
1. **Part 2 §1:** insert "Ère 9 : Le Code Organique (Années 2070) — Le code quitte le silicium : stocké dans l'ADN, il se copie et mute tout seul. Le clic manuel redevient puissant grâce au lien neuronal."
2. **Part 2 §2:** add a "La Réplication (Le Code Vivant)" brick. In "Les Bugs et le Débogage", add that mutations can be good.
3. **Part 3:** add the "ERA 9: 2070s ORGANIC CODE" screen (dark teal, DNA helix instead of line numbers, pulsing cells).
4. **Part 4 §2:** add the 4 rows above (French format: `10¹⁷ $`, `x3,00`).
5. **Part 4 §3:** add the `era_9` row. Palette & Style: "Fond `#04120e`, lumière vert-bleu (`#3dffb0`, `#00c2ff`), formes organiques, hélice d'ADN." Mécanique exclusive: "Auto-réplication, mutations, lien neuronal."
6. **Part 4 §4:** add the `mutation` row.
7. **Part 4 §6:** formulas `ramMax`, click, replication, mutation. In the JSON: `era_9`, the 4 upgrades, and `formulas.ramMax` updated.
8. **Part 5:** caps table, new type "RAM" (`dna_store`, 10). `neural_link` goes with the multipliers (50).
9. **Part 4 §3, `era_9` row, "Langages" column (see CODE_LANGUAGES):** "Helix (natif, fictif), Synapse (fictif)". In the JSON: `"languages": ["helix", "synapse"]`.
10. **Part 4 §3, `era_9` row, "Ouverte par" column:** "`v8.0.0` : 600 000 Commits, 5 × 10¹⁸ $". In the JSON: `"releaseCost": 5e18`.

## Verification
- RAM: 1 + 6 + 4 + 5 = 16; cumulative 106 + 16 = 122; base 102, so 10 expansions (or `ram_expansion` + `dna_store` ≥ 10 levels).
- `replicate` never goes past an instruction's max (state it in the table).
- The JSON block still parses.
- Release price: `v8.0.0` = 5 × 10¹⁸ $ here, in the ERA_00 Releases table and in the JSON (`5e18`).
