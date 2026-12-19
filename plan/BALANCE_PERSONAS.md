# Balance round after the 10-persona report (2026-12-19)

Source: `npm run sim -- all 30 --eras --walls --details` with the 10 personas.
Levers: costs and effects are free (#36); Commit thresholds and RAM stay frozen; release prices v1-v5
keep 25 × T³ (#24, #49) unless asked.

## Baseline (hours of play)

| speedrunner | optimizer | active | spender | weekender | reluctant | casual | idle | afk | hoarder |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 8 h 22 | 9 h 46 | 10 h 04 | 10 h 08 | **9 h 00** (81 h calendar) | 13 h 38 | 13 h 53 | 18 h 06 | 24 h 40 | never |

## 1. Offline catch-up pays more than playing (priority 1)

**Problem.** The weekender clicks less than the active bot (3/s against 5/s) yet ends an hour earlier:
each 8 h break pays 8 h of its session average, Commits included, eight times over. Closing the game is
the best strategy per hour played.

**Measured** (`SIM_BALANCE='{"offlineMaxSeconds":N}'`, weekender, hours of play):

| Offline cap | none | 1 h | 2 h | 4 h | 8 h (now) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Ending | 12 h 36 | 11 h 00 | 10 h 00 | 10 h 00 | 9 h 00 |

The weekender's ending is quantized to its 1 h sessions: the catch-up pays the last release on return.

**Decided 2026-12-19: share, keep 8 h.** Keep the 8 h promise of the design doc but pay a share of the session average:
`BALANCE.offlineIncomeShare` (start at 0.25, about the value of a 2 h cap).
- [src/core/engine/offline.ts](../src/core/engine/offline.ts): `amount = offlineIncomePerSec × seconds × share`.
- [src/core/data/balance.ts](../src/core/data/balance.ts): the new constant, with its why.
- Skill description (`src/ui/lib/descriptions.ts` + EN/FR strings): show the share.
- Design doc, lines 82 and 232: "au quart du gain moyen de la dernière session".
- Tests: offline engine test for the share.

**Done 2026-12-19 (#62):** 25 %, weekender 10 h 00 of play (active 10 h 04), the other bots unchanged.

**Target.** Weekender's played time between active and casual (10-12 h): offline helps, it never beats
playing. Alternative: lower `offlineMaxSeconds` to 2 h (no code change, but breaks the doc's "up to 8 h").

## 2. Instructions skipped in their era (priority 2)

**Problem.** Rule #52: each era's instructions are installed before the era ends. The report breaks it:

| Bot | Era 4 | Era 7 |
| :--- | :--- | :--- |
| speedrunner | `if_crit`, `func_compress` (known, #52) | `fine_tune` (new) |
| reluctant | `if_crit` (new) | |

The first level is too dear for its era: `if_crit` 1.2e8 and `func_compress` 8e7 against the 4e8 release,
`fine_tune` 1.5e14 against 1e15.

**Measured** (`SIM_UPGRADES`): `if_crit` 4e7 + `fine_tune` 5e13 installs them, but `func_compress` is then
skipped, and the bots speed up (active 9 h 11, -53 min). Adding `func_compress` 3e7: everything installed
for the speedrunner, but the reluctant then skips `try_catch`, active 9 h 50.

**Proposal.** Lower the first-level prices (base cost) and raise `costMult` so the top level costs the
same, keeping the late levels where they are; iterate with the simulator until every bot but the hoarder
installs every instruction in its era. Compensate any speed-up on the Era 6-8 costs.

**Done 2026-12-19 (#63-65):** the 5 % rule on six instructions; every bot but the hoarder installs each era's instructions (the reluctant can still miss one in Era 4 for lack of RAM, #64); active 9 h 59 on average.

**Target.** Active ending 10 h ± 15 min; no "not installed" line in `--walls` except for the hoarder.

## 3. Era 5 release wall (decided 2026-12-19: accepted)

**Problem.** Era 5 has the longest release wall for every bot: 21 min (speedrunner) to 1 h (afk); active
32 min of a 1 h 27 era (37 %, the top of the 9-37 % range accepted in the audit). Era 5 is also over its
~1 h target, mostly through its Commit phase (55 min, 250 → 1 500, frozen thresholds).

**Measured.** Era 5 levers move the later eras more than Era 5: `importGainFactor` 1.15 cuts the game to
7 h 51 with Era 5 unchanged; cheaper Era 5 bases make Era 5 longer (1 h 40) and Era 6 shorter.

**Options.** (a) accept, as in #56-57 (recommended: within the accepted range, and the only direct lever
is the frozen v5.0.0 price); (b) unfreeze v5.0.0 (8.5e10 → ~4e10) to halve the wall, then retune Era 6.

## Not reopened

- Afk automates at 601 s: its first shop visit after 1 s cannot afford `while_loop`, the next is 10 min
  later. A bot artefact; the 30-second rule is for a player watching.
- Flat Commit spending curve (#55), hoarder never finishing and idle spread (#58): accepted.

## Order and checks

1. Offline share, then the 10 bots run again (the 9 others must not move: only the weekender closes the game).
2. Skipped instructions, with compensation, until the targets of §2 hold.
3. Era 5: nothing (accepted, option a).

Each step: `npm test`, `npm run lint`, `npm run check`, `npm run sim -- all 30 --eras --walls`, the result
table, one `[IMP] balance: ...` commit.
