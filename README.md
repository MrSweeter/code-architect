# The Code Architect / L'Architecte du Code

An incremental game where your upgrades are lines of code. You start with `let x = 1;` and a `run();` to click,
then grow the script across ten eras of computing, from a 1970s terminal to the Singularity. Refactor to earn Git
Commits, ship a release to open the next era, and end on `print("Hello, World")`.

- [The game](#the-game)
- [Getting started](#getting-started)
- [Architecture](#architecture)
- [Developing](#developing): debug panel, designs and artboards, saves
- [Balance](#balance): simulator, UI playthrough, current pacing
- [CI and releases](#ci-and-releases)
- [Docs](#docs)

## The game

- **Ten eras:** Terminal, 8-bit, Web 1.0, Dark IDE, Open Source, Cloud, AI, Quantum, Organic and Singularity.
- **The loop:** Refactoring (the prestige) turns a run into Git Commits. Enough Commits unlock a release
  (`git tag v1.0.0 && deploy --prod`) that ships the era and opens the next one. Era 10 ends with
  `git tag v10.0.0 && print("Hello, World")`. A Grand Refactoring (New Game+) can then start over with Commits
  doubled.
- **Code languages:** the script can be shown in 20 programming languages, two per era (Settings, "Code
  language"; Auto follows the era).
- **The game's own version,** `vMAJOR.MINOR.PATCH`: releases shipped, Refactors since the last release, bugs
  patched this run. It is flavour only and never goes backward.
- **Story:** the script wakes up as the eras go by and talks to itself in the console, while a previous developer
  leaves commits in the git log. The ending says who they were. The story is in [plan/LORE.md](plan/LORE.md).
- **Hints:** stall hints are pinned in the console only when the player seems stuck (Settings, "Show hints").
- **Three designs:** Classic IDE (default), Ops Dashboard and Retro Desk, picked in the settings tab or with
  `/?design=<id>`. See [Designs and artboards](#designs-and-artboards).
- **Languages:** English and French.

## Getting started

Requirements: Node 24 (`.nvmrc`, the version CI uses), and a system Chrome for `play:ui` and `play:smoke`
(Playwright drives the installed browser and downloads none).

```sh
npm install
npm run dev        # then open http://localhost:5173/
```

| Command | What it does |
| :--- | :--- |
| `npm install` | Install the dev tools (no runtime dependency besides Svelte's compiled output). |
| `npm run dev` | Game at `http://localhost:5173/`, artboards at `/artboards/`, with the debug panel. |
| `npm run host` | The same, open on the local network: play it on a phone. |
| `npm test` / `npm run test:watch` | Unit tests (Vitest): rules, saves, i18n, view models, controller, simulator. |
| `npm run check` | Type checks: `svelte-check` for the app, `tsc` for the simulator and config. |
| `npm run lint` / `npm run format` | Biome: 4 spaces (2 in YAML), single quotes, 120 columns. Markdown is not checked. |
| `npm run build` | Static build in `dist/` (game and artboards), relative paths, any static host. |
| `npm run build:game` | The game alone in `dist/`, without the artboards: what GitHub Pages serves. |
| `npm run build:cheats` | Same build with the debug panel, in `dist-cheats/`: never deploy it. |
| `npm run preview` | Serve the last build of `dist/`. |
| `npm run sim -- [profile\|all] [hours] [--runs=<n>] [--eras] [--walls] [--spend=<share>] [--details]` | Balance simulator, see [Balance](#balance). |
| `npm run play:ui -- [--until-era=<n>] [--out=<dir>]` | Plays the real game in Chrome like the active bot, see [UI playthrough](#ui-playthrough). |
| `npm run play:smoke` | The same up to Era 3, in under 15 s: run it before committing a UI change. |

## Architecture

```
src/
  core/          Game rules, pure TypeScript, no DOM: runs in the browser, in tests and in Node.
    data/        Tables from the design doc: upgrades, skills, eras, anomalies, criticals, rewrites, lore,
                 BALANCE constants.
    formulas.ts  Every derived number (costs, speed, gains, RAM, prestige) as a pure function of the state.
    engine/      State changes: tick, purchases, anomalies, criticals, refactoring, releases and Singularity,
                 offline progress, AI optimizer.
                 They mutate the state and report what happened through `ctx.emit(event)`.
    save/        Versioned JSON save with migrations, repair of damaged values, export text.
  i18n/          English (reference) and French catalogs, typed keys, locale-aware number formats.
  ui/
    game.svelte.ts   GameController: Svelte 5 runes state, game loop, autosave, console log, juice.
    storage.ts       localStorage keys, with an in-memory fallback when storage is blocked.
    sound.ts         Sound cues, synthesized with Web Audio (no audio files).
    lib/             Pure view models (shop rows, generated script, console lines): tested without a DOM.
      code/          The 20 code languages the script is rendered in.
    debug/           Debug panel, its toggle and the cheats: dev server and `build:cheats` only, see below.
    components/      Presentational Svelte components: props in, callbacks out.
    styles/          Structure (base, components, effects, incident) and one CSS layer per design.
  artboard/      Artboard pages: every design element in every era, with fixture states.
  sim/           Balance simulator: bots playing the real engine.
tests/           Vitest suites mirroring src/.
artboards/       HTML entry points of the artboards.
scripts/         ui-playthrough.ts: the Playwright run behind `play:ui` and `play:smoke`.
public/          Favicons: the normal one, and the one the tab shows during a critical incident.
plan/            Plans and design notes, see Docs.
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

## Developing

### Debug panel

On `npm run dev` and in `npm run build:cheats`, a bug icon next to the game title (key `D`) opens a panel that
helps test every era from a fresh install. It stays out of the tab bar, which has no room for a 4th tab.
`src/ui/debug/flag.ts` is a compile-time constant, and the `debug-panel` plugin of `vite.config.ts` resolves the
panel and its button to `null`: `npm run build` ships none of it.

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

### Designs and artboards

Three designs share the same components and DOM. A design is only a CSS layer selected by the `data-design`
attribute, with one set of tokens per era (`data-era`):

| Id | Proposal | File |
| :--- | :--- | :--- |
| `classic` | A - Classic IDE (v1, default): the look of the design doc | `src/ui/styles/designs/classic.css` |
| `dashboard` | B - Ops Dashboard: KPI tiles, card grid | `src/ui/styles/designs/dashboard.css` |
| `desk` | D - Retro Desk: the hardware of each era around the game | `src/ui/styles/designs/desk.css` |

- Artboards: `/artboards/` (hub) and `/artboards/<id>.html`. Each shows tokens, controls, status bar, editor,
  every instruction state, console, refactoring, Git panel, settings, juice and the full screens of the ten
  eras, and each era's script in its two languages. `?era=2` keeps one era, `?only=<section-id>` one section.
- Play a design: `/?design=<id>`, or pick it in the settings tab (remembered in localStorage).
- Add a design: add its id to `src/ui/designs.ts`, a CSS file under `src/ui/styles/designs/`, the import
  in `src/ui/styles/index.css`, and `artboards/<id>.html` plus its Vite input.

### Saves

The game saves to `localStorage` every 10 s, when the tab is hidden and when the page closes. A save that cannot
be read is kept under `code-architect/save-broken` and a new game starts. Settings (locale, sound, hints,
design, code language, buy amount) have their own keys and are not part of the save. All keys are
`code-architect/…` and listed in `src/ui/storage.ts`.

Saves are versioned (`SAVE_VERSION` in `src/core/state.ts`, now 5). A change of the state format bumps it and
adds a migration in `src/core/save/save.ts` (4 to 5 added the story and the hints). Saves of the four-era game
(v1 to v3, below `OLDEST_SUPPORTED_SAVE`) cannot be migrated: they are kept as the broken save and a new game
starts. Settings offer an export text (`ADC1:` + base64 JSON) and its import.

## Balance

### Simulator

`npm run sim` lets ten bots play 20 hours each on the real engine and prints when each reaches automation, ships
each era's release and reaches the Hello, World ending. Options:

- `--eras`: the time spent in each era.
- `--walls`: per era, when Commits unlock the release, how long the run then saves for it, the longest stretch
  without a purchase and the instructions bought after their era.
- `--spend=0.3`: overrides the share of Commits the bots spend.
- `--details`: the refactors and final levels.
- `--runs=8`: see below.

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

Hours count play time: the weekender's breaks come on top, so its eras and ending are calendar times, and the
`played` column gives its time at the keyboard.

Try a balance change without editing files:
`SIM_BALANCE='{"marqueePerLevel":0.3}' SIM_UPGRADES='{"var_mult":{"costMult":4}}' npm run sim -- active 20 --eras`.

One run is only good to about ±30 minutes: a small change of luck or price sends a bot down another path.
`--runs=8` plays each bot 8 times with seeds 42 to 49 and prints the mean times, the ending's range, how many runs
finished and, with `--walls`, in how many runs each instruction was left out of its era. Judge a balance target
on `--runs=8` (about 90 s for all ten bots); a single run is seed 42.

### UI playthrough

`npm run play:ui` plays the real game, in the system Chrome through Playwright, from a fresh start to the ending
in about 3 minutes. Playwright's clock skips time in steps of at most 5 s, the active bot's rules
(`src/sim/policy.ts`) choose each move on a copy of the save, and every move is a click on the real buttons.

- It screenshots each era's opening, the ending, the offline catch-up 2 h later and the Git tab in English and
  French into `--out` (default `/tmp/ui-play`), and logs console errors.
- Its 5 s steps make it about 2 h slower than the simulator.
- It finds each instruction, skill and rewrite by its `data-upgrade`, `data-skill` or `data-rewrite` attribute,
  so reordering the shop does not break it.
- It ends on `PASS`, or on `FAIL` with a non-zero exit code if it stopped early, missed a click, drifted from the
  bot's plan or saw a console error.

### Current pacing

With the current values (`npm run sim -- all 20 --runs=8 --eras`), an active player reaches the ending in about
10 h (9 h 46 to 10 h 20) and a casual one in about 14 h. For the active bot, Eras 1-3 take minutes (small Commit
thresholds), Era 4 about 25 min, and Eras 5-10 from 1 h 15 to 2 h each. In each late era Commits, not a long run
saving for the release, set the pace. The hoarder and the afk bots do not reach the ending in 20 h.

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

The tag must match `package.json`, or the release stops before deploying. A tag with a hyphen (`v0.2.0-beta.1`)
makes a prerelease, but it still deploys. This version is the site's. It has nothing to do with the game's own
`vMAJOR.MINOR.PATCH`.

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

## Docs

- [DESIGN.md](DESIGN.md): the game rules and pacing targets, then the visual system (tokens, designs, effects).
- [AGENTS.md](AGENTS.md): rules for coding agents (hard rules, definition of done, conventions). Claude Code loads it
  through [CLAUDE.md](CLAUDE.md), and GitHub Copilot through
  [.github/copilot-instructions.md](.github/copilot-instructions.md).
- [.claude/](.claude/): shared Claude Code setup. `settings.json` pre-allows the project commands and runs Biome on each
  edited file (`hooks/biome-format.sh`). `skills/` holds `balance`, `add-text` and `ui-change`.
- [Session_Complete_-_Idees_et_Conception_de_Jeu_Incremental.md](Session_Complete_-_Idees_et_Conception_de_Jeu_Incremental.md):
  the design doc (French).
- [plan/](plan/): plans and design notes. [ERA_00_OVERVIEW.md](plan/ERA_00_OVERVIEW.md) and one file per era,
  [LORE.md](plan/LORE.md) (the story), [CODE_LANGUAGES.md](plan/CODE_LANGUAGES.md) (the code-language setting),
  [BALANCE_PERSONAS.md](plan/BALANCE_PERSONAS.md) (the balance round after the ten bots' report) and
  [MOBILE.md](plan/MOBILE.md) (mobile-ready UI and PWA, a design only).
