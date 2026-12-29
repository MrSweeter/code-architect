# GAME.md

How the game works, for whoever changes a rule or a number. The rules shared by every era are here; each era's own
instructions and mechanic are in [docs/eras/](docs/eras/README.md), and how the game looks and behaves on screen is in
[DESIGN.md](DESIGN.md). It started from the French design doc ([docs/design-doc.fr.md](docs/design-doc.fr.md)), which
is now history. The numbers quoted here come from `src/core/data/`. If they disagree, the code wins: fix this file.

## The loop

1. **The script runs.** The player starts with `let x = 1;` installed and a `run();` to click. Each cycle of the
   script earns money, and a click runs one full cycle. `let x` and `while (true)`, the script's core, have their
   own keys (X, L). `let x` stays pinned on top of the shop; `while (true)` only until bought, and again after a
   Refactoring resets it.
2. **Instructions are lines of code.** Each one is bought in the shop, costs RAM slots to install and money to level
   up, and shows up as a line in the editor. RAM is the hard choice: an era never has room for everything. An
   instruction with no effect on its own (`sleep()` without `while (true)`) stays locked until its parent is
   installed, and shows which one it needs (see [Instruction tree](#instruction-tree)).
3. **Refactoring is the prestige.** It resets the run and turns the money it earned into Git Commits (a cube root of
   the run's money, `BALANCE.prestigeExponent`). Unspent Commits raise income. Spent Commits buy skills.
4. **Releases change era.** Enough lifetime Commits unlock the era's release (`git tag vN.0.0 && deploy --prod`).
   Paying for it ships the era and opens the next one, with new instructions, RAM and code languages
   ([Unlocks and releases](#unlocks-and-releases)).
5. **The ending.** Era 10 ends with `git tag v10.0.0 && print("Hello, World")`. A Grand Refactoring (New Game+) then
   resets everything with Commits doubled for good ([The ending and New Game+](#the-ending-and-new-game)).

## Eras

From `ERAS` (`src/core/data/eras.ts`). The two languages are the ones the script can be shown in (Settings, "Code
language"; Auto follows the era, [docs/code-languages.md](docs/code-languages.md)).

| Era | Theme | Unlocks at (lifetime Commits) | Base RAM | Languages | Critical |
| :--- | :--- | ---: | :--- | :--- | :--- |
| 1 | Terminal | 0 | 8 KB | C, Fortran | `segfault` |
| 2 | 8-bit | 3 | 12 KB | BASIC, assembly | `out_of_memory` |
| 3 | Web 1.0 | 10 | 18 MB | JavaScript, Perl | `y2k` |
| 4 | Dark IDE | 80 | 28 MB | Java, C# | `kernel_panic` |
| 5 | Open Source | 250 | 38 GB | Python, Ruby | `supply_chain` |
| 6 | Cloud | 1,500 | 54 GB | Go, Scala | `region_down` |
| 7 | AI | 10,000 | 72 TB | Prompt, Rust | `rogue_model` |
| 8 | Quantum | 75,000 | 92 PB | QASM, Q# | `decoherence` |
| 9 | Organic | 600,000 | 106 EB | Helix, Synapse | `autoimmune` |
| 10 | Singularity | 5,000,000 | 132 YB | TypeScript, Lisp | `entropy` |

Each era, with every instruction and its intent, is described in [docs/eras/](docs/eras/README.md).

### Unlocks and releases

No era opens by itself. The lifetime Commits above unlock the current era's release card,
`git tag vN.0.0 && deploy --prod`. The run's money pays for it, and shipping it opens the next era. Nothing is reset.
The ratio between two thresholds grows from x3 to x8: the first eras take minutes, because the change of look is the
game's hook, and the last ones are long endgame walls (see [Pacing](#pacing)).

Commits are a cube root of the money earned in a run: ten times the Commits take a thousand times the money.
Thresholds count lifetime Commits, so a player reaches them over several runs.

Release prices (`releaseCost`) follow `25 × threshold³ $` up to `v5.0.0`. After that this rule grows faster than
income, so the late prices are tuned with the simulator instead. `v3.0.0` keeps the 3 M$ of its old threshold, 50: the
threshold moved to 80 so that Era 3 lasts long enough to play its visitors. Every price is above the costs of the era
it closes, so a release is the goal of a run, never a side purchase.

### RAM

Every instruction takes RAM slots once installed. Each era has its own base RAM and unit (table above). Era 1 has room
for everything. From Era 2 on, the base RAM is below what all the instructions of the eras reached so far need, so the
player chooses what to install, or buys Memory Expansion with Commits. In Era 9, `dna_store` also adds slots.

### Secondary currencies

`visitors` (Era 3), `stars` (Era 5) and `qubits` (Era 8). Each is produced by one instruction and spent on, or used by,
the others of its era. All three reset at each Refactoring. Eras 9 and 10 add none, on purpose.

## Instruction tree

An instruction under another one has no effect without it (`sleep()` without the loop), or builds on it in the story
(`train()` runs on the GPUs). The shop locks it until the parent is installed (`'requires'` in `upgradeBlocker`). The
lock reads the bought level: a 404 on the parent does not lock the child. `requires` in `src/core/data/upgrades.ts` is
the source; if they disagree, the code wins. Every instruction not listed works on its own.

```text
let x = 1                       E1  start
run()                           E1  start
while (true)                    E1
├── sleep(ms)                   E1
├── READ DATA                   E2
├── gpuCluster(n)               E7
│   └── train(n)                E7
└── dysonSphere()               E10
    └── simulate(universe)      E10
        └── edit(gameData)      E10
fork()                          E1  standalone: +0.5 cycle/s, with or without the loop
<html>                          E3
├── <marquee>                   E3
├── counter.cgi                 E3
└── cgi-bin/form.pl             E3
if (rand < %)                   E4
└── cache()                     E6
multiThread(n)                  E6
└── spawnWorkers(n)             E6
    └── loadBalancer()          E6
aiOptimizer()                   E7
└── fineTune(n)                 E7
superposition()                 E8
└── entangle()                  E8
    └── grover(n)               E8
encode(ATCG)                    E9
└── replicate()                 E9
```

Two rules keep the tree from hurting the pacing, both checked in `tests/core/purchase.test.ts`:

- **A parent never costs more to install than its child** (same currency): a child behind a dearer parent would unlock
  later than its own price says.
- **No loops:** every chain ends on an instruction with no parent.

What a deep chain costs is RAM: every ancestor stays installed. `edit(gameData)` takes 32 slots with its chain, so a
player short of RAM drops older instructions or buys Memory Expansion. The bots install everything, so the simulator
does not see this choice.

Some instructions are paid in what another one produces. Without that currency the shop shows the missing amount, not
a lock; `grover(n)` needs both, `entangle()` installed and Qubits to pay:

```text
publish()     E5  ┄> merge(PR #n)            E5  Stars
entangle()    E8  ┄> qubitGate(n), grover(n)  E8  Qubits
```

A Refactoring with Code Legacy keeps `floor(level × share)`, so a one-shot parent such as `while (true)` falls back to
0 while its children keep levels: they show locked again until the parent is bought back.

## Events and helpers

- **Anomalies** (`src/core/data/anomalies.ts`): bugs from Era 2, one kind per era except Era 8, from `syntax_err` to
  `paradox` (listed in [docs/eras/](docs/eras/README.md#anomalies)). They spawn more often with more RAM in use (and
  more imports from Era 5), up to a cap, one of each kind at a time. `try_catch` makes them rarer. Each applies a
  penalty while it is shown. Patching it gives a reward, such as a hotfix of production or an overclock. The Garbage
  Collector skill patches them on its own, with half the reward.
- **Criticals** (`src/core/data/criticals.ts`): one per era, listed above, striking from Era 2. Production stops,
  `run()` included: no click pays or counts until the fix. The screen turns to the danger colour, and the player
  follows the fix steps in the incident card. Refactoring and releases wait for the fix.
- **Skills** (`src/core/data/skills.ts`), bought with Commits: JIT Compiler (speed), Garbage Collector (auto-patch),
  Code Legacy (keeps instruction levels across a Refactoring), Cloud Deployment (offline income), Memory Expansion
  (RAM), Git Optimization (more Commits per Refactoring).
- **Offline:** income only with Cloud Deployment, capped at 8 h, at a share of the last session's average. A hidden tab
  catches up at full rate on return, capped at 8 h, without anomalies.
- **AI optimizer** (`aiOptimizer()`, Era 7): every 10 s it buys the cheapest next level of an instruction already
  installed. It never installs a new one (that is the player's RAM choice), never spends Qubits, and never ships a
  release.
- **`edit(gameData)`** (Era 10): each level rewrites one game constant one tier up (`src/core/data/rewrites.ts`).
- **Story and hints:** the script talks to itself in the console and a previous developer leaves commits in the git log
  ([docs/lore.md](docs/lore.md)). A new game, each release and the first ending show it on a full screen. Reading it
  gives nothing, and only these screens wait for the player. Stall hints are pinned only when the player seems stuck.

## Versioning

The game shows its own version, `vMAJOR.MINOR.PATCH`. It is flavour and changes no number. It has nothing to do with
the site's version in `package.json`.

- **MAJOR:** releases shipped. Leaving era N ships `vN.0.0`, so Era 1 plays as `v0.x.y` and the ending is `v10.0.0`.
- **MINOR:** Refactorings since the last release.
- **PATCH:** bugs patched in the current run, by hand or by the Garbage Collector.
- **Never backward:** a part resets only when the part above it goes up.
- **New Game+:** majors keep counting. Each Grand Refactoring adds 11, so the first one tags `v11.0.0` and that cycle's
  ending is `v21.0.0`.

The version shows in the status bar, on the Refactor button (`git tag v0.4.0`), in the console lines for Refactorings,
patches and releases, and on the release cards.

## The ending and New Game+

The final release, `git tag v10.0.0 && print("Hello, World")`, ends the game. It needs only Era 10 and the money: no
Commit threshold, no RAM. It shows the end screen and credits, then free play goes on. From then on a **Grand
Refactoring** button offers New Game+ whenever the player wants it: everything starts over in Era 1, Commits included,
with Commits doubled for good. The numbers of the latest ending are kept apart (`ending` in the state), so free play and
New Game+ don't change the player's end card for the [wall of fame](README.md#wall-of-fame). The details (what is kept,
the signature line) are in [Era 10](docs/eras/10-singularity.md).

## Pacing

The simulator's bots play the real engine (`npm run sim`). The targets are for the active bot; they are also in the
`--eras` help of `src/sim/cli.ts`. One run is only good to about ±30 min: judge on
`npm run sim -- all 20 --runs=8 --eras`. `--human` plays the same bot like a first-time player (reading, looking away),
which is the fairer measure of the early eras.

Today, active bot, `--runs=8` (seeds 42-49), measured on 2026-12-29:

| Era | Target | Bot | `--human` | Status |
| :--- | :--- | :--- | :--- | :--- |
| 1 | ~2 min (a tutorial, set by the 3 Commit threshold) | 1 min 28 | 2 min 42 | On target |
| 2 | ~2 min (set by the 10 Commit threshold) | 1 min 43 | 3 min 22 | On target |
| 3 | 20-30 min | 16 min | 21 min | Accepted: short for the bot, on target with `--human` (threshold 80) |
| 4 | 20-30 min | 25 min | 28 min | On target |
| 5 | ~1 h | 1 h 17 | 1 h 24 | Accepted over |
| 6 | 1-1.75 h | 1 h 45 | 1 h 53 | Accepted over |
| 7 | 1-1.75 h | 1 h 45 | 1 h 52 | Accepted over |
| 8 | 1-1.75 h | 1 h 14 | 1 h 14 | On target |
| 9 | 1-1.75 h | 1 h 41 | 1 h 49 | On target, at the edge; just over with `--human` |
| 10 | 1-1.75 h | 1 h 07 | 1 h 11 | On target |
| Ending | 10-12 h in all | 9 h 36 (9 h 32-9 h 44) | 10 h 20 | Accepted: bot just short, on target with `--human` |

Other bots: the casual one ends in about 14 h, the speedrunner in 7 h 54. The hoarder and the afk bots do not reach
the ending in 20 h, as expected. In each late era Commits, not a long run saving for the release, set the pace.

"Accepted" means the miss was reviewed and kept on 2026-12-22: the ending is on target for a human player, so the
longer middle eras stay as they are until a playtest says otherwise.

A balance change updates this table (the `/balance` skill, step 4). The CI's `balance.yml` posts the same report on PRs
that touch `src/core/` or `src/sim/`.

## Changing a rule

| What | Where | Test |
| :--- | :--- | :--- |
| A number (cost, effect, threshold) | `src/core/data/` | Update the tests that pin it, then run the simulator and update [Pacing](#pacing). |
| A derived value | `src/core/formulas.ts`, pure function of the state | `tests/core/formulas.test.ts` |
| A state change | `src/core/engine/`, reporting through `ctx.emit(event)` | The matching `tests/core/*.test.ts` |
| A state field | `src/core/state.ts` (no migration before the first release: loading fills it in) | The `everyFieldSet` fixture of `tests/core/save.test.ts` |
| An instruction, its `requires` or era data | `src/core/data/`, then the tree above and the era file in `docs/eras/` | `tests/core/purchase.test.ts`, `tests/docs/docs.test.ts` |
