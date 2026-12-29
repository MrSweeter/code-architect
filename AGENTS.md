# AGENTS.md

Instructions for coding agents working on **The Code Architect**: an incremental browser game (Svelte 5, TypeScript,
Vite) where the upgrades are lines of code, across ten eras of computing. No backend: a static site with saves in
localStorage.

Read more only as the task needs:

- [README.md](README.md): the game presented to its players. Keep the maintainer's side out of it.
- [docs/development.md](docs/development.md): commands, architecture, debug panel, saves, wall of fame, simulator, CI
  and releases.
- [GAME.md](GAME.md): the game rules, the instruction tree and the pacing. Read it before changing a rule or a
  number.
- [DESIGN.md](DESIGN.md): the UI and UX: tokens, designs, screen, shop, feedback, keyboard, text. Read it before
  changing a component, a style or an interaction.
- [docs/](docs/): the eras one by one, the lore, the code languages, and the French original design doc
  ([design-doc.fr.md](docs/design-doc.fr.md), historical: its numbers are old).

## Commands

Node 24 (`.nvmrc`). Run from the repo root.

| Command | When |
| :--- | :--- |
| `npm test` | Vitest, ~4 s. Always. |
| `npm run check` | `svelte-check` + `tsc`. Always. |
| `npm run lint` / `npm run format` | Biome. Always (`format` fixes). |
| `npm run play:smoke` | Plays Eras 1-3 in the system Chrome, ~20 s. Any UI change. |
| `npm run play:phone` | Checks the phone layout in every era and language. Any change that shows at 860 px or less. |
| `npm run sim -- all 20 --runs=8 --eras` | Ten bots × 8 seeds on the real engine, ~90 s. Any rule or number change. |
| `npm run dev` | Game at `http://localhost:5173/`, artboards at `/artboards/`, with the debug panel. |

`npm run test:watch` and `npm run dev` never exit: don't run them in a blocking shell.

## Hard rules

- **`src/core` never imports the UI, the DOM or i18n.** It runs in the browser, in tests and in Node (the simulator).
- **Balance is data.** Numbers live in `src/core/data/` (`BALANCE`, `UPGRADES`, `SKILLS`, `ERAS`, ...). Derived values
  are pure functions in `src/core/formulas.ts`. State changes live in `src/core/engine/` and report through
  `ctx.emit(event)`.
- **Randomness is injected:** core code takes an `Rng` (`src/core/rng.ts`, the only place that wraps `Math.random`), so
  tests and the simulator replay with a seed.
- **No hard-coded player text.** Add the key to `src/i18n/messages/en.ts`, then `fr.ts`, with the same `{placeholder}`
  names. Only the debug panel (`src/ui/debug/`) may hard-code English.
- **A new state field goes in the `everyFieldSet` fixture** of `tests/core/save.test.ts`, which fails until it is
  there. Loading fills a missing field or id from `createInitialState`. Until the first release, `SAVE_VERSION`
  stays 1 and saves are not migrated: don't bump it or add a migration.
- **Debug code stays out of the shipped build.** It sits behind `DEBUG_ENABLED` (`src/ui/debug/flag.ts`) and the
  `virtual:debug-panel` module resolved in `vite.config.ts`. Never import `src/ui/debug/*` from shipped code directly.
- **Keep the `data-upgrade`, `data-skill` and `data-rewrite` attributes** on shop buttons:
  `scripts/ui-playthrough.ts` clicks by them.
- **Components are presentational:** props in, callbacks out. Game state and the loop live in the `GameController`
  (`src/ui/game.svelte.ts`); view models in `src/ui/lib/` are pure and tested without a DOM.
- **Style through tokens.** A design is a CSS layer on `[data-design]`, an era a token set on
  `[data-design][data-era]`. See DESIGN.md.

## Definition of done

| Change | Before calling it done |
| :--- | :--- |
| Any | `npm run lint`, `npm run check` and `npm test` pass. |
| Rule or number (`src/core`) | A test in `tests/core` covers it. `sim -- all 20 --runs=8 --eras` before and after, compared with the targets in GAME.md, whose "Pacing" table is updated. |
| Instruction, `requires` or era data | `GAME.md` (Instruction tree, Eras) and the era file in `docs/eras/` say the same as `src/core/data/`. `tests/docs` checks the tables. |
| Player text | Keys in `en.ts` and `fr.ts`. |
| State format | New field in the `everyFieldSet` fixture of `tests/core/save.test.ts`. No `SAVE_VERSION` bump or migration before the first release. |
| UI | `npm run play:smoke` passes, and `npm run play:phone` if it shows on a phone. Checked in the three designs (Classic, Dashboard, Desk), the eras it touches, and below 860 px (Classic only). |

The CI runs lint, check, tests and the game build on every PR, plus a simulator report on PRs that touch `src/core/`
or `src/sim/`.

## Conventions

- **Code style** is Biome's (`biome.json`): 4 spaces (2 in YAML), single quotes, semicolons, trailing commas,
  120 columns, no `forEach`. Markdown is not checked.
- **Docs** are terse English, wrapped at 120 columns, tables with `| :--- |`. One home per topic: link to it rather
  than repeat it. Keep docs/development.md in step when a command or a path changes, and GAME.md "Pacing" when a
  pacing figure does. When the game looks different, `npx tsx scripts/make-screenshots.ts` updates the README images.
- **Commits:** `[TAG] scope: what it does`, imperative, with a body that starts with why. Tags: `[ADD]` feature,
  `[IMP]` improvement, `[FIX]` bug fix, `[REF]` refactoring, `[REM]` removal, `[REL]` release. `[REL]` commits come
  only from `npm version`, which also tags.
- **Do not commit, push or tag unless asked.** The default branch is `master`.
- **Tests:** one regression risk per test, at the cheapest layer: core rules in `tests/core`, view models in
  `tests/ui`. Seed every random path.
