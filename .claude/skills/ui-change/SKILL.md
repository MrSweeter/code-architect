---
name: ui-change
description: Change a Svelte component, a style or a visual effect of The Code Architect without breaking one of its three designs or ten eras. Use when editing files in src/ui/components/, src/ui/styles/ or src/ui/lib/, adding a UI element, restyling an era, or fixing a visual bug.
---

# Change the UI

Read DESIGN.md first: the token list, the load order of the style files, the three designs, and the UX rules.

## Where the change goes

| Change | File |
| :--- | :--- |
| What a component shows, and its markup | `src/ui/components/*.svelte`. Props in, callbacks out: no game logic. |
| What it computes (rows, labels, lines) | A pure view model in `src/ui/lib/`, tested in `tests/ui/view-models.test.ts` or a sibling. |
| Game state, the loop, autosave, juice timing | `src/ui/game.svelte.ts` (`GameController`). |
| Structure shared by all designs | `src/ui/styles/components.css`, using tokens only. |
| A design's look in one era | `src/ui/styles/designs/<id>.css`, on `[data-design="<id>"][data-era="<n>"]`. |
| An animation or juice | `src/ui/styles/effects.css`, plus its line in the `prefers-reduced-motion` block. |
| Incident look | `src/ui/styles/incident.css`. |
| Text | Both catalogs: see the `add-text` skill. |

Never write a colour, font or radius into `components.css` or a component: add or reuse a token, and give it a value
in every design that needs a different one.

## Keep working

- **Playthrough hooks:** shop buttons keep `data-upgrade`, `data-skill` and `data-rewrite` attributes.
  `scripts/ui-playthrough.ts` finds them that way.
- **Debug UI** goes in `src/ui/debug/` only, reached through `virtual:debug-panel`. A normal build must not contain it.
- **Keyboard:** shortcuts live in `src/ui/lib/shortcuts.ts`. Focus must stay visible (`:focus-visible`).
- **At 860 px or less** the phone app shell of `src/ui/styles/mobile.css` takes over, always in Classic: script or
  panel, console ticker, run bar and bottom nav. Narrow-screen rules go there, not in the design files.

## Check

1. `npm run dev`, then open the artboards for each design touched: `/artboards/classic.html`, `dashboard.html` and
   `desk.html`. Use `?era=N` to keep one era and `?only=<section-id>` to keep one section (click a section title to get
   its id). Look at every era the change can reach, not only the current one.
2. Play it: `/?design=<id>`. The debug panel (bug icon, key `D`) jumps to any era with **go_to(era)**, and can trigger
   anomalies and the era's critical.
3. Narrow the window below 860 px, and turn on reduced motion in the browser or OS. For a change that shows there, run
   `npm run play:phone` (~1 min). It must end on `PASS`.
4. Run `npm run play:smoke` (Eras 1-3, ~20 s). It must end on `PASS`. For a change in later eras, run `npm run play:ui`
   (~3 min) and look at the screenshots in `/tmp/ui-play`.
5. Run `npm run check` (it type-checks the `.svelte` files) and `npm test`.

A PR with a UI change needs a screenshot in each design touched (see `.github/pull_request_template.md`).
