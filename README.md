# The Code Architect / L'Architecte du Code

An incremental game where your upgrades are lines of code. You start with `let x = 1;` and a `run();`
to click, then grow the script across ten eras of computing: Terminal, 8-bit, Web 1.0, Dark IDE,
Open Source, Cloud, AI, Quantum, Organic and Singularity. Refactoring (the prestige) turns a run into
Git Commits; enough Commits unlock a release (`git tag v1.0.0 && deploy --prod`) that ships the era and
opens the next one. Era 10 ends with `git tag v10.0.0 && print("Hello, World")`; a Grand Refactoring
(New Game+) can then start over with Commits doubled. The script can be shown in 20 programming
languages, two per era (Settings, "Code language"; Auto follows the era). The game shows its own version,
`vMAJOR.MINOR.PATCH`: releases shipped, Refactors since the last release, bugs patched this run.
It is flavour only and never goes backward.
The script wakes up as the eras go by and talks to itself in the console, while a previous developer
leaves commits in the git log; the ending says who they were. The story is in [plan/LORE.md](plan/LORE.md).
Stall hints are pinned in the console only when the player seems stuck (Settings, "Show hints").

The design lives in
[Session_Complete_-_Idees_et_Conception_de_Jeu_Incremental.md](Session_Complete_-_Idees_et_Conception_de_Jeu_Incremental.md).

## Commands

| Command | What it does |
| :--- | :--- |
| `npm install` | Install the dev tools (no runtime dependency besides Svelte's compiled output). |
| `npm run dev` | Game at `http://localhost:5173/`, artboards at `/artboards/`. |
| `npm test` | Unit tests (Vitest): rules, saves, i18n, view models, controller, simulator. |
| `npm run check` | Type checks: `svelte-check` for the app, `tsc` for the simulator and config. |
| `npm run lint` / `npm run format` | Biome: 4 spaces (2 in YAML), single quotes, 120 columns. |
| `npm run build` | Static build in `dist/` (game and artboards), relative paths, any static host. |
| `npm run build:game` | The game alone in `dist/`, without the artboards: what GitHub Pages serves. |
| `npm run build:cheats` | Same build with the debug panel, in `dist-cheats/`: never deploy it. |
| `npm run sim -- [profile\|all] [hours] [--runs=<n>] [--eras] [--walls] [--spend=<share>] [--details]` | Balance simulator, see below. |
| `npm run play:ui -- [--until-era=<n>] [--out=<dir>]` | Plays the real game in Chrome like the active bot, see below. |
| `npm run play:smoke` | The same up to Era 3, in under 15 s: run it before committing a UI change. |

## Architecture

```
src/
  core/          Game rules, pure TypeScript, no DOM: runs in the browser, in tests and in Node.
    data/        Tables from the design doc: upgrades, skills, eras, anomalies, BALANCE constants.
    formulas.ts  Every derived number (costs, speed, gains, RAM, prestige) as a pure function of the state.
    engine/      State changes: tick, purchases, anomalies, refactoring, releases and Singularity,
                 offline progress, AI optimizer.
                 They mutate the state and report what happened through `ctx.emit(event)`.
    save/        Versioned JSON save with migrations, repair of damaged values, export text.
  i18n/          English (reference) and French catalogs, typed keys, locale-aware number formats.
  ui/
    game.svelte.ts   GameController: Svelte 5 runes state, game loop, autosave, console log, juice.
    lib/             Pure view models (shop rows, generated script, console lines): tested without a DOM.
    debug/           Debug panel, its toggle and the cheats: dev server and `build:cheats` only, see below.
    components/      Presentational Svelte components: props in, callbacks out.
    styles/          Structure (base, components, effects) and one CSS layer per design proposal.
  artboard/      Artboard pages: every design element in every era, with fixture states.
  sim/           Balance simulator: bots playing the real engine.
tests/           Vitest suites mirroring src/.
artboards/       HTML entry points of the artboards.
```

Rules of thumb:

- **The core never imports the UI.** Change a rule in `src/core`, the UI follows; a test in `tests/core`
  covers it.
- **Balance is data.** Tune numbers in `src/core/data/` (`BALANCE`, `UPGRADES`, `SKILLS`, `ERAS`), then
  run the simulator.
- **Text is never hard-coded in components.** Add the key to `src/i18n/messages/en.ts`, then to `fr.ts`:
  TypeScript refuses a catalog with a missing key, and a test checks the placeholders match. The debug
  panel is the one exception: developer-only, in English, kept out of the shipped catalogs.
- **Randomness is injected** (`Rng`), so tests and the simulator are reproducible with a seed.

## Debug panel

On `npm run dev` and in `npm run build:cheats`, a bug icon next to the game title (key `D`) opens a panel
that helps test every era from a fresh install. It stays out of the tab bar, which has no room for a 4th tab. `src/ui/debug/flag.ts` is a compile-time constant and the `debug-panel` plugin of `vite.config.ts`
resolves the panel and its button to `null`: `npm run build` ships none of it.

- **go_to(era):** the seeded `active` bot plays the real engine until it enters the era (era 10 in about a
  second), so the state is one a real player has on arrival. Same seed, same state. `ending` stops after the
  Singularity. Era 1 is a fresh install.
- **time:** speed x1/x10/x100, warp +1 min/+10 min/+1 h. Both tick in live slices: anomalies and criticals
  still happen.
- **anomalies:** spawn any kind the state allows; trigger the era's critical (not a drill).
- **goals:** top up Commits and money for the next release or the Singularity; Grand Refactor now.
- **lore():** unlock the story beats of one era or all of them, pin any stall hint, reset the hints shown.
- **screens:** preview the release and Singularity celebrations.
- The first cheat copies the save to `code-architect/save-precheat`; **restore pre-cheat save** brings it back.

## Designs and artboards

Three designs share the same components and DOM; the player picks one in the settings tab. A design is
only a CSS layer selected by the `data-design` attribute, with one set of tokens per era (`data-era`):

| Id | Proposal | File |
| :--- | :--- | :--- |
| `classic` | A - Classic IDE (v1, default): the look of the design doc | `src/ui/styles/designs/classic.css` |
| `dashboard` | B - Ops Dashboard: KPI tiles, card grid | `src/ui/styles/designs/dashboard.css` |
| `desk` | D - Retro Desk: the hardware of each era around the game | `src/ui/styles/designs/desk.css` |

- Artboards: `/artboards/` (hub) and `/artboards/<id>.html`. Each shows tokens, controls, status bar,
  editor, every instruction state, console, refactoring, Git panel, settings, juice and the full
  screens of the ten eras, and each era's script in its two languages. `?era=2` keeps one era, `?only=<section-id>` one section.
- Play a design: `/?design=<id>`, or pick it in the settings tab (remembered in localStorage).
- Add a design: add its id to `src/ui/designs.ts`, a CSS file under `src/ui/styles/designs/`, the import
  in `src/ui/styles/index.css`, and `artboards/<id>.html` plus its Vite input.

## Balance simulator

`npm run sim` lets ten bots play 20 hours each on the real engine and prints when each reaches
automation, ships each era's release and reaches the Hello, World ending (`--eras` adds the time
spent in each era; `--walls`, per era, when Commits unlock the release, how long the run then saves
for it, the longest stretch without a purchase and the instructions bought after their era;
`--spend=0.3` overrides the share of Commits the bots spend; `--details` the refactors and final levels):

| Profile | Plays like |
| :--- | :--- |
| speedrunner | 10 clicks/s, always watching, refactors at +50% Commits |
| active | 5 clicks/s, patches bugs in 2 s, refactors when doubling |
| casual | visits the shop every 30 s, patches in 8 s |
| idle | visits every 2 min, never patches |
| optimizer | active, spending a quarter of the Commits |
| hoarder | spends Commits on RAM only (keeps their income bonus) |
| spender | spends every Commit on skills |
| weekender | 1 h sessions, then closes the tab for 8 h (offline catch-up) |
| afk | leaves the tab open, glances every 10 min, 0.5 click/s, never patches |
| reluctant | active, but refactors only for ×4 Commits (runs up to 2 h) |

Hours count play time: the weekender's breaks come on top, so its eras and ending are calendar
times, and the `played` column gives its time at the keyboard.

Try a balance change without editing files:
`SIM_BALANCE='{"marqueePerLevel":0.3}' SIM_UPGRADES='{"var_mult":{"costMult":4}}' npm run sim -- active 20 --eras`.

One run is only good to about ±30 minutes: a small change of luck or price sends a bot down another
path. `--runs=8` plays each bot 8 times with seeds 42 to 49 and prints the mean times, the ending's
range, how many runs finished and, with `--walls`, in how many runs each instruction was left out of
its era. Judge a balance target on `--runs=8` (about 90 s for all ten bots); a single run is seed 42.

`npm run play:ui` plays the real game, in the system Chrome through Playwright, from a fresh start to
the ending in about 3 minutes. Playwright's clock skips time in steps of at most 5 s, the active bot's
rules (`src/sim/policy.ts`) choose each move on a copy of the save, and every move is a click on the real
buttons. It screenshots each era's opening, the ending, the offline catch-up 2 h later and the Git tab in
English and French into `--out` (default `/tmp/ui-play`), and logs console errors. Its 5 s steps make it
about 2 h slower than the simulator. It finds each instruction, skill and rewrite by its `data-upgrade`,
`data-skill` or `data-rewrite` attribute, so reordering the shop does not break it. It ends on `PASS`, or
on `FAIL` with a non-zero exit code if it stopped early, missed a click, drifted from the bot's plan or
saw a console error.

With the current values an active player reaches the ending in about 10 h and a casual one in
13 h 55; Eras 1-3 take minutes (small Commit thresholds), Era 4 about 20 min, Eras 5-10 from 1 h 15 to
2 h, and in each late era Commits, not a long run saving for the release, set the pace.

## Saves

Saved in `localStorage` every 10 s, when the tab is hidden and when the page closes. A save that cannot
be read is kept under `code-architect/save-broken` and a new game starts. Saves stored under the
former `architecte-du-code/` prefix are not read. Saves are versioned
(`SAVE_VERSION` in `src/core/state.ts`): a change of the state format adds a migration in
`src/core/save/save.ts` (v1 to v2 stored the era, which v1 derived from the Commits; v2 to v3 added the version counters).
Saves older than v4 (the four-era game) cannot be migrated and start a new game. Settings offer an export
text (`ADC1:` + base64 JSON) and its import.

## CI and releases

GitHub Actions, in [.github/workflows/](.github/workflows/):

| Workflow | When | What |
| :--- | :--- | :--- |
| `ci.yml` | Every push to `master` and every PR | `biome ci`, `npm run check`, `npm test`, `npm run build:game`. |
| `balance.yml` | PRs that touch `src/core/` or `src/sim/` | `npm run sim -- all 20 --runs=8 --eras` on the PR, posted as one PR comment (tables) to read against the targets in DESIGN.md, updated on each push. It never blocks. On a fork PR it stays in the job summary. |
| `release.yml` | A `v*` tag | The CI checks, then `build:game` deployed to GitHub Pages, then a GitHub Release with generated notes, the Pages link and a zip of the game. |

Ship a version from an up-to-date `master`:

```sh
npm version minor            # or patch / major: bumps package.json, commits "[REL] v0.2.0", tags v0.2.0
git push --follow-tags
```

The tag must match `package.json`, or the release stops before deploying. A tag with a hyphen
(`v0.2.0-beta.1`) makes a prerelease, but it still deploys. This version is the site's. It has nothing to do with
the game's own `vMAJOR.MINOR.PATCH`.

One-time setup on GitHub:

1. Create the repository, then `git remote add origin <url>` and `git push -u origin master`.
2. Settings → Pages → Build and deployment → Source: **GitHub Actions**.
3. Settings → Environments → `github-pages` → Deployment branches and tags: add the tag rule `v*`. By default
   only the default branch may deploy, which would reject the tag.
4. Settings → Actions → General → Workflow permissions: leave "Read repository contents" (each workflow asks
   for what it needs). For the balance comment, PRs must come from branches of this repository.
5. Optional: create a `balance` label, which the balance feedback issue form applies.

PRs get a template (`[TAG] scope: header`, why, checklist), and issues have two forms: bug report and balance
feedback. Both forms ask for the `ADC1:` save export.
