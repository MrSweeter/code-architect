<!--
Title: [TAG] scope: what it does, in the imperative (e.g. "[IMP] shop: buy x1, x10, x100 or Max at once").
Tags: [ADD] new feature, [IMP] improvement, [FIX] bug fix, [REF] refactoring, [REM] removal, [REL] release.
-->

## Why

<!-- The problem or the need, and what the player (or we) get out of it. -->

## What changes

<!-- The main moves; anything a reviewer could miss. Screenshots for UI changes, in each design touched. -->

## Checklist

- [ ] `npm run lint`, `npm run check` and `npm test` pass
- [ ] New text has its key in `en.ts` and `fr.ts`
- [ ] Balance change: `npm run sim -- all 20 --runs=8 --eras` checked (CI posts the report on this PR)
- [ ] State format change: `SAVE_VERSION` bumped with a migration in `src/core/save/save.ts`
- [ ] UI change: checked in Classic, Dashboard and Desk, and at a phone width
