# Eras

The game runs through ten eras: the history of computing from the 1970s terminal to generative AI, then past it to
quantum, organic code and the Singularity. Each era brings its own instructions (4 as a rule, 7 in Era 1, the tutorial,
and 3 in Era 10, which ends on the final release), one exclusive mechanic, its own look and RAM unit, two code languages
and one critical. All but Eras 1 and 8 also bring an anomaly.

This folder describes what each era is and how it plays. Costs, multipliers, levels and every other number live in
`src/core/data/` (`ERAS`, `UPGRADES`, `BALANCE`, `REWRITES`): the code is the reference. [DESIGN.md](../../DESIGN.md)
gives the visual system. The "Look" of each era is the Classic design's; Dashboard and Desk dress the same eras their
own way (DESIGN.md, "The three designs").

The rules shared by every era are in [GAME.md](../../GAME.md):

- [Unlocks and releases](../../GAME.md#unlocks-and-releases): Commit thresholds, release prices.
- [RAM](../../GAME.md#ram) and [secondary currencies](../../GAME.md#secondary-currencies).
- [Instruction tree](../../GAME.md#instruction-tree): which instruction needs which.
- [Events and helpers](../../GAME.md#events-and-helpers): anomalies, criticals, skills, offline.
- [Versioning](../../GAME.md#versioning) and [the ending and New Game+](../../GAME.md#the-ending-and-new-game).
- [Pacing](../../GAME.md#pacing): the time each era should take, and what it takes today.

## Timeline

| Era | Name | Period | Mechanic | Languages (native first) |
| :--- | :--- | :--- | :--- | :--- |
| 1 | [Terminal](01-terminal.md) | 1970s | The basic loop: click, buy, automate | C, Fortran |
| 2 | [8-bit](02-8bit.md) | 1980s | `GOTO` momentum: buy now or let it build | BASIC, Assembly |
| 3 | [Web 1.0](03-web1.md) | 1990s | Visitors, a second meter | JavaScript, Perl |
| 4 | [Dark IDE](04-dark-ide.md) | 2000s | Multipliers, lucky cycles, functions | Java, C# |
| 5 | [Open Source](05-open-source.md) | early 2010s | Dependencies and stars | Python, Ruby |
| 6 | [Cloud & Big Data](06-cloud.md) | late 2010s | Threads, workers and load balancing | Go, Scala |
| 7 | [Generative AI](07-ai.md) | 2020s | An AI that buys for the player | Prompt, Rust |
| 8 | [Quantum](08-quantum.md) | 2040s | Qubits and superposition | QASM, Q# |
| 9 | [Organic Code](09-organic.md) | 2070s | Self-replication and mutations | Helix, Synapse |
| 10 | [Singularity](10-singularity.md) | beyond | Rewriting the game's constants, then the ending | TypeScript, Lisp |

## Anomalies

One kind per era from Era 2, except Era 8. How they spawn and what patching gives is in
[GAME.md](../../GAME.md#events-and-helpers); each era file gives its penalty and reward.

| Anomaly | From era | Console |
| :--- | :--- | :--- |
| `syntax_err` | 2 | `?SYNTAX ERROR` in Eras 2-3, then `ERR: Uncaught Exception` |
| `not_found` | 3 | `404 Not Found` |
| `mem_leak` | 4 | `WARN: Memory Leak` |
| `dep_break` | 5 | `ERR! Dependency not found` |
| `ddos_attack` | 6 | `ALERT: Traffic Spike` |
| `hallucination` | 7 | `WARN: Model Hallucination` |
| `mutation` | 9 | `MUTATION: Unstable sequence` |
| `paradox` | 10 | `PARADOX: Recursive self-reference` |

## Code languages

The player picks the language the code is shown in. Each era brings two languages from its period, and the first is
its native one, used by "Auto". This is cosmetic only: no number changes. See
[code-languages.md](../code-languages.md).
