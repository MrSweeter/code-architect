# Era 9: Organic Code (2070s)

Code leaves silicon: programs stored in DNA, scripts that copy and mutate themselves, a neural link between player and
machine. The era brings manual clicking back into the endgame and adds self-replication: instructions gain levels on
their own, with some risk. It opens the long endgame.

## At a glance

- **Opened by:** `v8.0.0`, at 600,000 lifetime Commits.
- **Release:** `v9.0.0` opens Era 10.
- **RAM:** 106 EB. `dna_store` can stand in for some Memory Expansion.
- **Languages:** Helix (native), Synapse. Both are invented.
- **Anomaly:** `mutation`, the first that can turn out good.
- **Critical:** `autoimmune`.
- No currency, on purpose.

## Look

Bioluminescent teal: a dark background (`#04120e`), green-blue light (`#3dffb0`), pulsing cells. A DNA helix replaces
the line numbers, with its pairs swaying line by line, whatever the language.

## Mechanic

**Self-replication and mutation.** The script improves itself, but at random. Replication hands out free levels, and
mutations add or remove levels. Natural selection tilts the odds, and the neural link makes each click worth a share of
the income again.

## Instructions

| id | Signature | What it does |
| :--- | :--- | :--- |
| `dna_store` | `encode(ATCG)` | More RAM slots per level: the only instruction that adds RAM. |
| `replicate` | `replicate()` | On a timer, each installed instruction may gain a free level, more likely with each level, never past its max. Needs `encode(ATCG)`. |
| `natural_select` | `select()` | Mutations are more likely to turn out good. |
| `neural_link` | `neuralLink()` | Each click on `run()` also earns a share of the income per second. |

## Anomaly

`mutation`: `MUTATION: Unstable sequence`. An installed instruction gains or loses about a tenth of its levels, an even
chance unless `select()` tilts it. Patching it keeps a good mutation and undoes a bad one.

## Story

The script dreams in DNA and finds comments it didn't write; prev points at the author field without saying why. See
[lore.md](../lore.md#9-organic-code).
