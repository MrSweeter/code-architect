# Development

How the project is built, tested, balanced and released, and how to run the wall of fame. The game itself is presented
in the [README](../README.md), its rules in [GAME.md](../GAME.md), its look in [DESIGN.md](../DESIGN.md), and the rules
every change follows in [AGENTS.md](../AGENTS.md).

- [Commands](#commands)
- [Architecture](#architecture)
- [Developing](#developing): debug panel, designs and artboards, phones and the PWA, saves, README images
- [Managing the wall of fame](#managing-the-wall-of-fame): add, refuse or remove a player
- [Balance](#balance): simulator, UI playthrough, pacing
- [CI and releases](#ci-and-releases)

## Commands

Requirements: Node 24 (`.nvmrc`, the version CI uses), and a system Chrome for `play:ui`, `play:smoke`
and `play:phone` (Playwright drives the installed browser and downloads none).

```sh
npm install
npm run dev        # then open http://localhost:5173/
```

| Command | What it does |
| :--- | :--- |
| `npm install` | Install the dev tools (no runtime dependency besides Svelte's compiled output). |
| `npm run dev` | Game at `http://localhost:5173/`, artboards at `/artboards/`, with the debug panel. |
| `npm run host` | The same, open on the local network: play it on a phone. |
| `npm test` / `npm run test:watch` | Unit tests (Vitest): rules, saves, i18n, view models, controller, simulator, docs. |
| `npm run check` | Type checks: `svelte-check` for the app, `tsc` for the simulator, the docs test and config. |
| `npm run lint` / `npm run format` | Biome: 4 spaces (2 in YAML), single quotes, 120 columns. Markdown is not checked. |
| `npm run build` | Static build in `dist/` (game and artboards), relative paths, any static host. |
| `npm run build:game` | The game alone in `dist/`, without the artboards: what GitHub Pages serves. |
| `npm run build:cheats` | Same build with the debug panel, in `dist-cheats/`: never deploy it. |
| `npm run preview` | Serve the last build of `dist/`. |
| `npm run sim -- [profile\|all] [hours] [--runs=<n>] [--eras] [--walls] [--spend=<share>] [--human] [--details]` | Balance simulator, see [Balance](#balance). |
| `npm run play:ui -- [--until-era=<n>] [--out=<dir>]` | Plays the real game in Chrome like the active bot, see [UI playthrough](#ui-playthrough). |
| `npm run play:smoke` | The same up to Era 3, in about 20 s, story animations included: run it before committing a UI change. |
| `npm run play:phone -- [--out=<dir>]` | Opens the shop on a phone screen in every era and language, then in the moments that change its layout: fails when the list lacks room or a text is cut. Screenshots in `/tmp/ui-phone`. |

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
    save/        Versioned JSON save, repair of damaged values, the exported save file.
  i18n/          English (reference) and French catalogs, typed keys, locale-aware number formats.
  ui/
    game.svelte.ts   GameController: Svelte 5 runes state, game loop, autosave, console log, juice.
    pwa.svelte.ts    Service worker registration, and the "Reload to update" offer of Settings.
    storage.ts       localStorage keys, with an in-memory fallback when storage is blocked.
    sound.ts         Sound cues, synthesized with Web Audio (no audio files).
    lib/             Pure view models (shop rows, generated script, console lines): tested without a DOM.
      code/          The 20 code languages the script is rendered in.
    end-card/        The image of the ending, drawn on a canvas: six designs, in landscape and portrait.
    debug/           Debug panel, its toggle and the cheats: dev server and `build:cheats` only, see below.
    components/      Presentational Svelte components: props in, callbacks out.
    styles/          Structure (base, components, effects, incident), one CSS layer per design, and the
                     phone app shell (mobile.css, at 860 px or less).
  wall/          The wall of fame page, and how a player's issue is read.
  artboard/      Artboard pages: every design element in every era, with fixture states.
  sim/           Balance simulator: bots playing the real engine.
tests/           Vitest suites mirroring src/, plus docs/: links, era tables and the instruction tree.
artboards/       HTML entry points of the artboards.
wall/            HTML entry point of the wall of fame.
scripts/         ui-playthrough.ts: the Playwright run behind `play:ui` and `play:smoke`. ui-story.ts: its
                 check of the animated story screens. ui-phone.ts: the phone layout check. make-icons.ts: the PWA
                 icons, rendered from the favicon.
                 make-screenshots.ts and make-story-images.ts: the images of docs/images/. wall.ts: the players
                 of the wall of fame, from issue to branch. release-notes.ts: a version's section of CHANGELOG.md.
public/          Favicons: the normal one, and the one the tab shows during a critical incident. icons/: the
                 PWA icons (generated, committed).
docs/            Reference docs: eras, story, code languages, the French design doc, this file. images/: the images
                 of the README (generated, committed).
```

The rules this layout keeps are listed once, in [AGENTS.md](../AGENTS.md#hard-rules), and hold for people too: the core
never imports the UI, balance is data, no hard-coded player text, randomness is injected.

## Developing

### Debug panel

On `npm run dev` and in `npm run build:cheats`, a bug icon next to the game title (key `D`) opens a panel that
helps test every era from a fresh install. It stays out of the tab bar, which has no room for a 4th tab.
`src/ui/debug/flag.ts` is a compile-time constant, and the `debug-panel` plugin of `vite.config.ts` resolves the
panel and its button to `null`: `npm run build` ships none of it.

- **go_to(era):** the seeded `active` bot plays the real engine until it enters the era (era 10 in about a
  second), so the state is one a real player has on arrival. Same seed, same state. `ending` stops after the
  Singularity and plays the ending. Era 1 is a fresh install.
- **time:** speed x1/x10/x100, warp +1 min/+10 min/+1 h. Both tick in live slices: anomalies and criticals
  still happen.
- **anomalies:** spawn any kind the state allows; trigger the era's critical (not a drill).
- **goals:** top up Commits and money for the next release or the Singularity; Grand Refactor now.
- **lore():** unlock the story beats of one era or all of them, pin any stall hint, reset the hints shown.
- **story:** go to an era through the full screen that opens it (1 is a new game), or take the tour: every screen in
  a row, with the game in between. Pin any line of the story.
- **input:** run an autoclicker, a script that presses Space every millisecond, and count its presses and the runs they
  got: none. Closing the panel stops it.
- **screens:** open the end screen.
- `?scripted` in the address lets scripts press the game keys and `run()`, which the game otherwise ignores, here as in
  the shipped build. `play:ui` and `play:smoke` need it.
- The first cheat copies the save to `code-architect/save-precheat`; **restore pre-cheat save** brings it back.

### Designs and artboards

Three designs, `classic` (default), `dashboard` and `desk`, share the same components and DOM: each is a CSS layer
in `src/ui/styles/designs/<id>.css`. What each one changes, and how to add one, is in
[DESIGN.md](../DESIGN.md#the-three-designs).

- Artboards: `/artboards/` (hub) and `/artboards/<id>.html`. Each shows tokens, controls, status bar, editor,
  every instruction state, console, refactoring, Git panel, settings, juice and the full screens of the ten
  eras, and each era's script in its two languages. `?era=2` keeps one era, `?only=<section-id>` one section.
- `/artboards/story.html`: the [story screens](../DESIGN.md#story-screens) in both drawings, on a desktop, a phone and a
  phone on its side. `?all=passage` or `?all=line` keeps one, `?lang=fr` starts in French.
- Play a design: `/?design=<id>`, or pick it in the settings tab (remembered in localStorage). Phones always show
  Classic.

### Phones and the PWA

At 860 px or less the game is a phone app shell: the script or a panel, a console ticker, a run bar and a bottom
nav (see [DESIGN.md](../DESIGN.md#small-screens)). Touch screens get "Tap" wording and no keyboard hints.

The build is a PWA ([vite-plugin-pwa](https://vite-pwa-org.netlify.app/)): installable, and playable offline once
loaded. A service worker needs HTTPS or `localhost`, so the dev server on the network (`npm run host`) runs without it:
try it with `npm run build:game && npx vite preview`, or on GitHub Pages. The dev server registers none. A new version
waits for the next cold start, so it never reloads during play; Settings offers "Reload to update" meanwhile. The [wall
of fame](#managing-the-wall-of-fame) is not part of the app: `vite.config.ts` keeps it out of the offline files, and out
of the pages the service worker answers with the game. Run `npx tsx scripts/make-icons.ts` after a change of
`public/favicon.svg`.

### Saves

The game saves to `localStorage` every 10 s, when the tab is hidden and when the page closes. A save that cannot
be read is kept under `code-architect/save-broken` and a new game starts. Settings (locale, currency, sound,
hints, design, code language, buy amount) have their own keys and are not part of the save. All keys are
`code-architect/…` and listed in `src/ui/storage.ts`.

Loading rebuilds a fresh state and copies in every known field it can check: a field or id the save lacks starts at
its fresh-game value. Two exceptions: a finished game without its ending's numbers (before v0.1.1) gets a record of the
current ones, so its player can make an end card, and a story without [prev's branches](lore.md) (up to v0.1.2-beta.1)
gets those of the past eras at their place, unannounced (all of them in a finished game).

`SAVE_VERSION` (`src/core/state.ts`) stays 1 until the first release, and saves are not migrated: a save of another
version is kept as the broken save and a new game starts. Migrations start with the first release, for a renamed,
removed or redefined saved field.

Settings download the save as a readable `.json` file and import it back. The file says what it is
(`format: "code-architect-save"`, `formatVersion`), which release wrote it and when (`release`, from `package.json`
through Vite's `define`, and `exportedAt`), and holds the state under `state`. Import takes only such a file.

### README images

`npx tsx scripts/make-screenshots.ts` makes every image of `docs/images/` again, in the system Chrome. Run it when the
game, an end card or the wall looks different. The games are the simulator's (a seeded bot, a stopped clock), so the
same code gives the same files. The name on them is the author's, the numbers are the bot's, and the real wall is not
read.

`docs/images/passage/` is apart: `npx tsx scripts/make-story-images.ts` makes it from the story artboard. It holds every
screen of "The passage" (opening, releases, ending) in `en/` and `fr/`, for a desktop and a phone (`-phone`).

## Managing the wall of fame

The player's side is in the [README](../README.md#wall-of-fame). The button "Join the wall" opens the
[wall-of-fame issue form](../.github/ISSUE_TEMPLATE/wall-of-fame.yml) with the player's entry filled in.

The workflow checks the issue when it is opened and when you comment `verify()`, and answers on it. That publishes
nothing.

To put a player on the wall, look at the name, the numbers and the image of their issue, and at the save if there is one
(none of them is proof: a save can be edited). Then add the label **`on-the-wall`** to the issue. A few minutes later
the player is on the wall, and their issue is answered and closed. The label checks the issue again and publishes it as
it is at that moment: if GitHub shows an edit since you looked, look again.

The game ignores the keys and `run()` clicks of a script pasted in the browser's console. It can't see an autoclicker
outside the page, a script that clicks the shop, or an edited save: an ending far quicker than those of
[Pacing](../GAME.md#pacing) deserves a question.

- **Two labels:** the form adds `wall-of-fame`, which only sorts the issues. `on-the-wall` publishes. GitHub lets no
  visitor add a label, and `wall.yml` ignores that one unless the owner of the repository added it.
- **Refused:** when a part is missing or altered (`src/wall/submission.ts` has the rules), the workflow says what on the
  issue, and takes the label off if you had added it. The player edits the issue, then you add the label. GitHub can't
  lock a form field, so the game adds a check code (`check`) to the entry: a number changed by hand no longer matches.
  It is not proof either, as the code that makes it is public.
- **No `check` in the entry:** refused, whatever the release. The game sends none up to v0.1.2-beta.1, so add it
  yourself once the numbers look right: run `npx tsx scripts/wall.ts code`, paste the entry, press Enter then Ctrl+D,
  put the result in the "Entry" of the issue, then add the label.
- **Edited issue:** an edit starts no check, as a visitor could repeat it without end. Comment `verify()`, or add the
  label, which checks too.
- **Copied entry:** an ending whose date, version and numbers are all on the wall already, from another issue, is
  refused. It is a copy of a public issue, or the same ending sent twice.
- **Returning player:** the GitHub account that opened the issue tells who the player is, whatever name they typed. A
  new ending joins their others: one line on the wall, with all their cards. The `wall` branch only says which entries
  go together (`player`, the issue of the first one), not the account. Two people who share an account are one player.
- **Remove a player:** take the label off, on each of their issues. Their files stay in the history of the `wall`
  branch.
- **Change an entry:** take the label off, edit the issue, add the label again. Only the name and the image can
  change: the check code refuses other numbers. The name on the wall is the one in the issue; "Anonymous" shows in the
  visitor's language.

No version and no deployment are needed: `wall.yml` writes the players on the `wall` branch (`scripts/wall.ts`), as
`entries.json` and one `<issue>.png` each, and the page reads them from there through `raw.githubusercontent.com`, which
can keep the old list for 5 minutes. The dev server shows the same players. An image is downloaded only when a visitor
opens it.

## Balance

### Simulator

`npm run sim` lets ten bots play 20 hours each on the real engine and prints when each reaches automation, ships
each era's release and reaches the Hello, World ending. Options:

- `--eras`: the time spent in each era.
- `--walls`: per era, when Commits unlock the release, how long the run then saves for it, the longest stretch
  without a purchase and the instructions bought after their era.
- `--spend=0.3`: overrides the share of Commits the bots spend.
- `--human`: the bots play like a first-time player: they read new cards, a new era's instructions and the story,
  look away now and then, and click and shop unevenly (`HUMAN` in `src/sim/policy.ts`, guesses to check against
  playtests). Works with any profile.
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
| reluctant | active, but refactors only for x4 Commits (runs up to 2 h) |

Hours count play time: the weekender's breaks come on top, so its eras and ending are calendar times, and the
`played` column gives its time at the keyboard.

Try a balance change without editing files:
`SIM_BALANCE='{"marqueePerLevel":0.3}' SIM_UPGRADES='{"var_mult":{"costMult":4}}' npm run sim -- active 20 --eras`.
`SIM_ERAS='{"4":{"unlockLifetimeCommits":80}}'` does the same for `ERAS` (thresholds, release prices, base RAM).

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
- It presses Space with the `run()` line scrolled out of the editor, in the three designs: the floating number must
  stay in the editor.
- Its 5 s steps make it about 2 h slower than the simulator.
- It finds each instruction, skill and rewrite by its `data-upgrade`, `data-skill` or `data-rewrite` attribute,
  so reordering the shop does not break it.
- It ends on `PASS`, or on `FAIL` with a non-zero exit code if it stopped early, missed a click, drifted from the
  bot's plan or saw a console error.

### Pacing

The targets and today's results, for the bots and with `--human`, are in [GAME.md](../GAME.md#pacing). A balance change
updates them there.

## CI and releases

GitHub Actions, in [.github/workflows/](../.github/workflows/):

| Workflow | When | What |
| :--- | :--- | :--- |
| `ci.yml` | Every push to `master` and every PR | `biome ci`, `npm run check`, `npm test`, `npm run build:game`. |
| `balance.yml` | PRs that touch `src/core/` or `src/sim/` | `npm run sim -- all 20 --runs=8 --eras` on the PR, posted as one PR comment (tables) to read against [GAME.md](../GAME.md#pacing), updated on each push. It never blocks. On a fork PR it stays in the job summary. |
| `release.yml` | A `v*` tag | The CI checks, then `build:game` deployed to GitHub Pages, then a GitHub Release with the version's section of [CHANGELOG.md](../CHANGELOG.md), the Pages link and a zip of the game. |
| `wall-check.yml` | A wall of fame issue opened, or `verify()` commented by the owner | The entry checked, and the result commented on the issue. It publishes nothing. |
| `wall.yml` | The label `on-the-wall` added or removed | The player of the issue added to or removed from the `wall` branch, which the page reads: see [Wall of fame](#managing-the-wall-of-fame). |

Write the version's section in [CHANGELOG.md](../CHANGELOG.md) first, for players: `## v0.2.0 - YYYY-MM-DD`, on top.
`npx tsx scripts/release-notes.ts v0.2.0` prints it as the GitHub Release will show it. Then ship from an up-to-date
`master`:

```sh
npm version minor            # or patch / major: bumps package.json, commits "[REL] v0.2.0", tags v0.2.0
git push --follow-tags
```

The tag must match `package.json` and have its section in the changelog, or the release stops before deploying. A tag
with a hyphen (`v0.2.0-beta.1`) makes a prerelease, but it still deploys. This version is the site's. It has nothing to
do with the game's own `vMAJOR.MINOR.PATCH`.

One-time setup on GitHub:

1. Create the repository, then `git remote add origin <url>` and `git push -u origin master`.
2. Settings → Pages → Build and deployment → Source: **GitHub Actions**.
3. Settings → Environments → `github-pages` → Deployment branches and tags: add the tag rule `v*`. By default
   only the default branch may deploy, which would reject the tag.
4. Settings → Actions → General → Workflow permissions: leave "Read repository contents" (each workflow asks
   for what it needs). For the balance comment, PRs must come from branches of this repository.
5. Create the labels `on-the-wall`, which publishes a player, and `balance` and `wall-of-fame`, which the issue forms
   apply.
6. Create the empty `wall` branch, where `wall.yml` writes the players:

   ```sh
   git push origin "$(git commit-tree "$(git mktree </dev/null)" -m "[ADD] wall: start the list of players")":refs/heads/wall
   ```

PRs get a template (`[TAG] scope: header`, why, checklist), and issues have three forms: bug report, balance feedback
and [wall of fame](#managing-the-wall-of-fame). All ask for the save file (optional on the last two), which also tells
the release the player was on.
