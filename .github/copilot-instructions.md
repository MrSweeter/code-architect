# Copilot instructions

The project's rules for agents are in [AGENTS.md](../AGENTS.md). The game rules and pacing targets are in
[GAME.md](../GAME.md), the visual system and UX in [DESIGN.md](../DESIGN.md). Follow all three.

When reviewing a pull request, check first:

- `src/core/` imports nothing from `src/ui/`, `src/i18n/` or the DOM, and takes randomness from an injected `Rng`.
- Numbers changed in `src/core/data/`, not in formulas or engine code. A pacing change comes with the simulator report
  and updates the "Pacing" table of GAME.md.
- A new instruction, a changed `requires` or era data updates GAME.md (Instruction tree, Eras) and the era file in
  `docs/eras/`.
- Player text has its key in both `src/i18n/messages/en.ts` and `fr.ts`, with the same placeholders.
- A new state field goes in the `everyFieldSet` fixture of `tests/core/save.test.ts`. Until the first release,
  `SAVE_VERSION` stays 1 and saves are not migrated.
- UI changes use tokens, keep the `data-upgrade` / `data-skill` / `data-rewrite` attributes, and were checked in the
  three designs (Classic, Dashboard, Desk).
- Nothing from `src/ui/debug/` reaches the shipped build except through `virtual:debug-panel`.
- The PR title follows `[TAG] scope: what it does`.
