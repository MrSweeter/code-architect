<!-- Title: [TAG] scope: what it does, in the imperative. e.g. [IMP] shop: buy x1, x10, x100 or Max at once -->

## Summary

<!-- Why this change: the problem or the need, and what the player (or we) get out of it. Then the main moves. -->

## Related issue

<!-- Closes #123, or "None". -->

## Type of change

- [ ] `[ADD]` New feature
- [ ] `[IMP]` Improvement
- [ ] `[FIX]` Bug fix
- [ ] `[REF]` Refactoring, no change in behaviour
- [ ] `[REM]` Removal

Touches:

- [ ] Rules or numbers (`src/core`)
- [ ] Save format
- [ ] UI
- [ ] Player text
- [ ] Docs or tooling only

## How to test

<!-- Steps a reviewer can follow in `npm run dev`: era, debug panel actions, what to look for. -->

1.

## Screenshots

<!-- UI changes: before and after, in each design touched (Classic, Dashboard, Desk). Delete if not relevant. -->

| Before | After |
| :--- | :--- |
|  |  |

## Checklist

<!-- Tick what applies; strike through or delete the rest. Details: AGENTS.md, "Definition of done". -->

- [ ] `npm run lint`, `npm run check` and `npm test` pass
- [ ] **Rules:** covered by a test in `tests/core`; GAME.md and `docs/eras/` match `src/core/data/`
- [ ] **Balance:** `npm run sim -- all 20 --runs=8 --eras` before and after; GAME.md "Pacing" updated (CI posts
      the report here)
- [ ] **Save format:** a new field is in the `everyFieldSet` fixture of `tests/core/save.test.ts` (no `SAVE_VERSION`
      bump or migration before the first release)
- [ ] **Text:** keys in both `en.ts` and `fr.ts`, same placeholders
- [ ] **UI:** `npm run play:smoke` passes; checked in the three designs, the eras touched, and below 860 px
      (Classic only, with `npm run play:phone`)
