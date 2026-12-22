---
name: balance
description: Tune the game's pacing with the balance simulator. Use when changing a cost, effect, threshold, release price or any number in src/core/data/, when an era plays too fast or too slow, or when asked to check the balance impact of a rule change.
---

# Balance a change

The pacing targets and today's results are in GAME.md ("Pacing"), in one table.

## 1. Measure the base

```sh
npm run sim -- all 20 --runs=8 --eras > /tmp/balance-base.txt
```

About 90 s. Add `--walls` to see, per era, when the release unlocks, how long the run saves for it, the longest stretch
without a purchase and the instructions left out of their era. One run (no `--runs`) is only good to ±30 min: never
judge a target on it.

## 2. Try values without editing files

```sh
SIM_BALANCE='{"marqueePerLevel":0.3}' SIM_UPGRADES='{"var_mult":{"costMult":1.45}}' npm run sim -- active 20 --eras
```

`SIM_BALANCE` overrides keys of `BALANCE` (`src/core/data/balance.ts`). `SIM_UPGRADES` overrides fields of `UPGRADES`
entries (`src/core/data/upgrades.ts`). `SIM_ERAS` overrides fields of `ERAS` entries (`src/core/data/eras.ts`), keyed by
era number: `SIM_ERAS='{"4":{"unlockLifetimeCommits":80}}'`. Iterate on `active` first (one bot, a few seconds), then
confirm on `all`.

Add `--human` to see the same profile played like a first-time player (reading pauses, look-aways, uneven clicks).
Early-era times are best judged on it: a bot never reads.

## 3. Apply and confirm

1. Write the chosen values in `src/core/data/`. Keep the comment that explains each number up to date.
2. Run `npm run sim -- all 20 --runs=8 --eras > /tmp/balance-head.txt`, then
   `diff -u /tmp/balance-base.txt /tmp/balance-head.txt`.
3. Check the targets for the active bot, and that no other bot broke. For example, a bot that used to finish should
   still finish (`finished` column). The hoarder and afk bots do not finish today: that is expected.
4. Run `npm test`. Tests that pin a number fail by design: update the expected value only if the new one is intended.
5. Run `npm run play:smoke` if Eras 1-3 changed. Its `pricing:` line shows the shop prices it met.

## 4. Record it

- If the active or casual ending, or an era's time, moved, update the "Pacing" table of GAME.md (bot and `--human`
  columns) and its status column.
- Commit as `[IMP] balance: ...`, with the before and after times in the body.

On the PR, the `balance.yml` workflow posts the same `--runs=8` report for the PR only. The before and after
comparison is the local runs of step 3.
