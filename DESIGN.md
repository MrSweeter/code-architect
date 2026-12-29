# DESIGN.md

How the game looks and behaves for the player, for whoever changes a component, a style or an interaction. The rules
behind what the screen shows (eras, instructions, Refactoring, releases, pacing) are in [GAME.md](GAME.md). The code
wins over this file: if they disagree, fix this file.

- Visual system: [Model](#model), [Tokens](#tokens), [Layout](#layout), [The three designs](#the-three-designs)
- Interaction: [Screen map](#screen-map), [Shop](#shop), [Feedback and guidance](#feedback-and-guidance),
  [Keyboard](#keyboard), [Text](#text)
- Polish: [Effects and incident](#effects-and-incident), [Small screens](#small-screens),
  [Accessibility](#accessibility), [Rules for a UI change](#rules-for-a-ui-change)

## Model

All designs share one DOM and one set of Svelte components. A **design** is a CSS layer selected by `data-design` on
the `.screen` element (`src/ui/components/GameScreen.svelte`). An **era** is a set of token values on
`[data-design="<id>"][data-era="<n>"]`. Components read tokens. They never name a design or an era colour.

Components are presentational: props in, callbacks out. Game state and the loop live in the `GameController`
(`src/ui/game.svelte.ts`). What a component shows is computed by a pure view model in `src/ui/lib/` (`shop.ts`,
`goal.ts`, `hints.ts`, ...), tested in `tests/ui` without a DOM.

Load order (`src/ui/styles/index.css`), later wins:

1. `base.css`: reset, default tokens, the `.bezel` grid.
2. `components.css`: the structure of every component, plus era decorations shared by all designs.
3. `story.css`: the story screens and the line pinned in the console.
4. `effects.css`: era backdrops and the game's juice.
5. `designs/classic.css`, `designs/dashboard.css`, `designs/desk.css`: one token set per era, plus each design's
   own layout.
6. `terminal.css`: the text-mode screen of Era 1, shared by Classic and Desk.
7. `incident.css`: the critical incident, which overrides every era palette.
8. `mobile.css`: the phone app shell, at 860 px or less, always in Classic.

## Tokens

Defined with neutral defaults on `[data-design]` in `base.css`. Every design sets them per era.

| Group | Tokens |
| :--- | :--- |
| Surfaces | `--bg`, `--surface`, `--surface-2`, `--border` |
| Text | `--fg`, `--muted` |
| Accent | `--accent`, `--accent-fg` (text on the accent) |
| States | `--success`, `--warn`, `--danger`, `--crit` (lucky cycle), `--quantum` |
| Type | `--font-code`, `--font-ui` |
| Shape | `--radius`, `--gap`, `--shadow` |
| Syntax | `--tok-keyword`, `--tok-function`, `--tok-variable`, `--tok-number`, `--tok-string`, `--tok-comment`, `--tok-operator` |
| Optional | `--scrollbar-thumb` (else `--border`), `--danger-fg` (text on `--danger`, else `--bg`: set it where `--bg` is see-through), `--backdrop` (era backdrop, `effects.css`), `--faint` (Era 1: rows that can't be bought yet, still 4.5:1 on `--bg`), `--frame-bg` (Era 1: what a title hides of its frame) |
| Layout | `--viewport-h` (artboard frames override it) |

## Layout

`.bezel` is a grid with four areas: `status` across the top, `editor` and `console` on the left, `panel` (shop, Git,
settings tabs) on the right. Long lists scroll inside their panel, never the page. At 860 px or less, see
[Small screens](#small-screens).

## The three designs

| Id | Proposal | What it changes |
| :--- | :--- | :--- |
| `classic` | A - Classic IDE (default) | The look of the design doc, one palette per era: phosphor terminal, blue 8-bit screen, bevelled homepage, VS Code dark, light forge, cloud console, emerald AI, quantum neon, bioluminescent teal, black and gold. |
| `dashboard` | B - Ops Dashboard | Numbers first: its own grid, KPI tiles in the status bar, the shop as a card grid, the script as a narrow live view. |
| `desk` | D - Retro Desk | The screen is a wooden desk and the bezel is the era's hardware: beige CRT, home computer, tower, LCD, laptop, triple monitors, workstation, hologram, petri dish, porthole. |

Era 1 is the one structural exception, in Classic and Desk (`terminal.css`): a text-mode screen, because the design doc
says "no graphic button". The era themes are listed in [GAME.md](GAME.md#eras).

- **Frames:** double lines with a title set in the border (Status, the file name, Console, the release), the tabs in the
  one of the list. Phones get single lines and no titles.
- **Inverse video** marks what is chosen, what can be bought, and `run()`, which blinks until the very first click
  (`fresh` in `ScriptEditor.svelte`). On a phone, the run bar takes that part.
- **Text gauges:** the meters are written `[##......]`, in whole characters (`--share`, set by `Meter.svelte`).
- **No dimming:** the colour alone tells the state of a row. `tests/docs/terminal.test.ts` checks the contrasts.
- **Font:** VT323 (`src/ui/fonts/`, OFL licence in `public/licenses/`), the only bundled one. It has one weight and no
  italics. The end cards keep the system font: a canvas does not wait for a bundled one.

## Screen map

What each area holds, from `GameScreen.svelte`. Every design keeps all of it; only the placement and the look change.

- **Status bar** (`StatusBar.svelte`): the title, the era and the game version; money and income per second; cycles
  per second; RAM used and free, with locked RAM flagged; Commits and their income bonus. Visitors show from Era 3,
  Stars from Era 5, Qubits from Era 8, GOTO momentum once `GOTO 10` is bought. During an incident, a downtime counter.
- **Editor** (`ScriptEditor.svelte`): the script as code, in the chosen code language. Five file tabs, named by the
  language (main, library, manifest, data, `stdout.log`); Era 1, the terminal, shows the main file alone. The
  `run()` line is the button the player clicks. Other files show a run button below them instead. A purchase that
  changes the main file while another one is open puts a dot on the main tab until it is opened.
- **Console** (`ConsolePanel.svelte`), top to bottom: the incident card, the pinned story line, the pinned hint, the
  anomalies (each a patch button with its timer), then the log, newest first, 30 lines at most.
- **Panel**, one tab at a time:
  - **Shop:** an incident notice, the [goal card](#feedback-and-guidance), the rewrite card (Era 10, while a rewrite
    is pending), the buy amount, then the instructions ([Shop](#shop)).
  - **Git:** the Refactoring card, the Grand Refactoring and the wall of fame card after the ending, the git log, and
    the skills with the Commits left.
  - **Settings:** language, currency, design, story screens, code language (Auto follows the era), sound, key hints,
    hints, save download and import (a `.json` file), stats, reset, and "Trigger an incident" to practise the fix.
  - **Debug** (debug builds only): the debug panel, opened by its toggle next to the title.
- **Story screens** (`StoryScene.svelte`): a new game, each release and the first ending ([Story
  screens](#story-screens)).
- **Celebration** (`CelebrationScreen.svelte`): the page of the ending, a modal under its story screen. The command that
  was run, a title and text, the run's stats, one button to go on, the wall of fame card (`WallCard.svelte`: make an end
  card, see the wall) and the Grand Refactoring. A New Game+ ending also quotes the story, as it has no story screen.
- **End card** (`EndCardDialog.svelte`): a dialog over the ending or the Git tab. A live preview, the player's name
  ("Anonymous" when empty), the design, the era theme (Dyson sphere and Retro desk only; the other four show all ten
  eras) and the format, which starts as the screen is held. Only its middle scrolls: Close, Save and Join stay in reach.
  The drawing (`src/ui/end-card/`) reads the Classic colours of each era from the tokens, whatever design the game is
  in. Every design shows the version of the ending: it also tells the Grand Refactorings (v21 is the first New Game+).
  The Foil card is cut like a real card: its corners are transparent, so what shows a card lights it with
  `filter: drop-shadow`, never a border or a `box-shadow`.
- **Wall of fame** (`src/wall/`): a page of its own, always in the Singularity's look, opened in a new tab. It loads its
  players from GitHub, and says so when it can't. Its stars glide, where those of the game jump once a second to spare
  the battery. Two words at the top left switch between two views and never move; the ranking is kept from one to the
  other: order of arrival, or the top players (`ranking.ts`), from two players on. A player has one place, whatever the
  number of endings they sent: the one of their first ending in order of arrival, of their best one in the ranking. Only
  the endings on the wall show: v10 and v32 never make up a v21. The versions of a player with several are buttons in
  the colour of their gem (`VersionTags.svelte`).
  - **Sphere** (`Sphere.svelte`), the first view: a star, a ring of text for each of the first six players and one lit
    panel of the shell each, up to 40, beside the list. The list, a ring and a panel light each other up, and all open
    the player's end card in the list. At 860 px or less the sphere is only an emblem beside the title
    (`SphereMark.svelte`): the big one would push the players off the screen. The line, the ring and the panel tell the
    best ending. Beside a name, a dot for each ending when there are several; in the open line, their versions change the
    end card and its numbers.
  - **Cards** (`FoilCard.svelte`): a collector's card per player, on the wall only, never in the game. A click turns it:
    their numbers in front, Hello, World behind. "Download" saves the side on show, 1000x1400 with cut corners, so its
    drawing is an SVG styled by attributes alone. The entry draws the rosette (`foil.ts`). The light and the tilt follow
    a mouse, not a finger, and the tilt stops with reduced motion.
  - **Stack:** the cards of one player are in a stack, the best on top, with the edges of three others at most behind
    it. Each has a tab with its version, like the dividers of a card box, which brings it on top. The end card opens in a
    dialog (`EndCardViewer.svelte`) where Previous and Next go through the endings of that player, never to another one,
    and stop at both ends. The card on top follows.
  - **Gems:** the colour of a card tells the Grand Refactorings: Gold (v10), Emerald (v21), Amethyst (v32), Copper
    (v43), Sapphire (v54), then Prism for good (v65 and more).
- **Floating numbers** (`FloatingLayer.svelte`): over everything, where the player clicked or at the run control.

## Shop

The view model is `shopGroups` and `upgradeRows` in `src/ui/lib/shop.ts`.

**Groups, top to bottom.** The pinned group: instructions with no level cap (`let x`), as they matter in every era,
and a one-shot with a letter key (`while (true)`) until it is bought; it goes back to its era then, and comes back on
top when a Refactoring resets it. Then the era being played, then the next era as a locked teaser, then
earlier eras from the newest. An earlier era folds away once all its instructions are maxed, and shows "completed". The
player can open or fold any earlier era, and that choice wins.

**A row** (`UpgradeRow.svelte`) shows the signature in the code language, the level (or the RAM it takes before it is
installed), the description, the action (Install or Upgrade, with `xN` when one click buys more than one level) and
the price or why it can't be bought. Only `maxed` disables the button: the other blocked rows are `aria-disabled`, so
they still take the click and answer with [what they lack](#feedback-and-guidance). Statuses, in the order
`upgradeBlocker` checks them:

| Status | When | Shown |
| :--- | :--- | :--- |
| `locked` | A later era | "Era N" |
| `maxed` | No level left | "Maxed" |
| `requires` | Its parent is not installed ([GAME.md](GAME.md#instruction-tree)) | "Needs" and the parent's signature. Once the parent is installed, the row plays a reveal animation |
| `ram` | Not installed, not enough free RAM | "Needs N RAM" |
| `funds` | Not enough of its currency | The price, in money, Stars or Qubits |
| `ready` | It can be bought | The price |

A bought instruction that a 404 anomaly disables keeps its row and gets a "404: patch to restore" tag until the
anomaly is patched.

**Buy amount** (`BuyAmount.svelte`): 1, 10, 100 or Max, a radio group above the groups. Installing always buys one
level. Max buys as many levels as the money allows. A batch the player can't pay in full shows as `funds`.

## Feedback and guidance

- **A purchase** pulses its shop row and its lines in the editor. The editor scrolls its own pane (never the page) to
  bring those lines into view, and leaves a line already in view where it is.
- **A refused purchase**, by click or key, blinks twice in inverse video (`src/ui/lib/refusal.ts`, `refused` in
  `effects.css`): the reason on the row or the skill, and what lacks. That is the figure of the status bar (money,
  Stars, Qubits, RAM, Commits), the parent to install first (the Shop opens, its era unfolds and the list scrolls to
  it), or the goal card for a later era. It lasts a second, does not start again while it shows, and stops at the next
  purchase.
- **A run** throws a floating number from the click. From the keyboard, it starts on the run control in use, or at the
  nearest edge of the editor when the `run()` line is scrolled out of it (`run-point.ts`): a run always shows its
  number. A lucky cycle (`crit`) and a quantum hit (`quantum`) get their own floater, at most one of each every 2 s; a
  clicked quantum hit also flashes and shakes the screen.
- **The log** (`src/ui/lib/log.ts`) has tones: `info`, `success`, `bonus`, `warn`, `error`, `crit`, `incident`,
  `lore`, coloured through the state tokens in `components.css` (`incident` in `incident.css`).
- **The story.** The script speaks in the console, in lowercase and the first person. A previous developer leaves
  commits in the git log, written as `[TAG] scope: message`. Beats and triggers are in [docs/lore.md](docs/lore.md).
  The story is always in sight and never in the way: only the [story screens](#story-screens) wait for the player.
- **A new story line** is pinned in full on top of the console, one at a time, with the mark of the drawing in use. It
  joins the log on "Got it" or after its reading time (`pinSeconds`: 4 s and 0.1 s per character), which stops during an
  incident, a full screen or a hidden tab. Five lines wait at most: beyond that, the oldest go straight to the log. A
  commit links to the git log, and leaves a dot on the Git tab until the newest commit is on screen (`loreUnread`, in
  the save). Lines that have a full screen (`hasOwnScreen`) are neither pinned nor unread. After a reload, the console
  starts with the last words of the script. In the two-line ticker of phones, a line is cut and waits for the anomalies
  to be patched: they can expire, it cannot.
- **A branch of prev's** ([docs/code-languages.md](docs/code-languages.md#rules)) is a pinned commit with a
  `git checkout` button, the only bordered one there, in place of the link to the git log. It stays 30 s at least, and
  30 s more after each switch: on the branch, the line says so and the button goes back to `main`. The line stays after
  a switch, so a double click loses nothing, and it is never skipped when too many wait. In the ticker of phones the
  button takes the place of "Got it", and the line drops its mark and its hash.
- **Stall hints** (`src/ui/lib/hints.ts`): one at a time, pinned above the log as `// hint: ...`, with a "Got it"
  button. A hint shows only after its condition has held for its delay (`HINTS`, 5 to 60 s of play). It never shows
  twice, and it is done once the player gets past it. Settings can turn hints off. A new hint is a rule in `HINTS`, an
  id in `HINT_IDS` (the priority order), and its text in both catalogs.
- **The goal card** (`src/ui/lib/goal.ts`), on top of the shop and in Git: the next release once enough lifetime
  Commits unlock it, then the Singularity. It shows money against the price, and the command to run as its button.
  During an incident it says that releases wait for the fix. While the Shop tab is closed, a badge on it flags a
  waiting release (the Singularity only once the player can afford it).
- **An incident** (a critical anomaly): the incident card tops the console with the downtime, what is blocked and the
  fix steps (`✓` done, `▶` current, `·` to come), and a fix button that runs one step. In a short console only the
  text of the card scrolls: the button stays in sight (`play:smoke` checks it in every design and era, `play:phone` on
  a phone held both ways). The status bar counts the downtime. The shop shows a notice, and every instruction greys out,
  `run()` included. The browser tab gets a flagged title and the red favicon (`src/ui/lib/tab.ts`).

## Story screens

`StoryScene.svelte` covers the game for the big steps of the story. The picture is a canvas (`src/ui/story/`) and the
words are text over it, so they translate and a screen reader reads them. The colours are Classic's in the three
designs.

The player switches between two drawings, on the screen or in the settings. The choice is kept, and wins over the
default:

| Drawing | Picture | Default |
| :--- | :--- | :--- |
| `passage` | A slash cuts the screen between the era that ends, with prev's commit, and the one that opens, with the script's line. The ending shows the ten eras side by side. | Yes |
| `line` | The script is a single line wound around its star, a turn per era. prev's commit is what the newest turn says. | With reduced motion |

- **In and out are mirrors** (`passage-motion.ts`): 0.62 s for one slash, 0.84 s for the nine of the ending. Before the
  slash, the game as it was turns into the era that ends; behind it, the era that opens turns into the new game. The old
  game is a still copy of the page (`ghost.ts`), since the real one has already changed era. `line` fades in and out in
  the same time.
- **Closing never waits:** the button and Escape work from the first frame. Game keys do nothing meanwhile. One press
  closes one screen: a held key, or a second one on the way out, leaves the page of the ending open.
- **The clock of a new game starts once its opening is closed.** Behind the other screens, the game goes on.
- **Time counts by shown frames**, 34 ms at most each: after a page that hung, the slash moves instead of being there
  already.
- **The story stands beside `.screen`**, in `.stage`, so the styles of the era behind don't reach it.
- **Three layouts** (`sceneLayout`): desktop, phone, and phone on its side. The picture always fills the screen, and the
  words keep a readable size: on a screen too small for them, it scrolls above its footer.

Check a change on `/artboards/story.html`, in both languages: French is the longer one.

## Keyboard

From `shortcutFor` in `src/ui/lib/shortcuts.ts`. Keys with a modifier, or typed in a text field, are left alone.

| Key | Action |
| :--- | :--- |
| Space, Enter | `run()`. A held key does not repeat. On a focused button they press the button instead |
| 1-4 | Buy the current era's instructions in shop order. A maxed row keeps its number; lettered rows take none |
| X, L | Buy `let x`, `while (true)` |
| P | Run the next incident fix step, else patch the oldest anomaly |
| I, G, S | Shop, Git, Settings tabs |
| D | Debug panel, in debug builds only |

Keys and `run()` clicks made by a script (`isTrusted: false`) do nothing (`fromPlayer` in `src/ui/lib/input.ts`): the
console answers once per session.

Buttons carry `aria-keyshortcuts`. Key caps (`.key-cap`) and the editor's key line show only with a pointer that can
hover and while the "keyboard shortcuts" setting is on (`data-key-hints` on `.screen`).

## Text

- **No hard-coded player text.** Every string is a key in `src/i18n/messages/en.ts` and `fr.ts`, with the same
  `{placeholder}` names (the `/add-text` skill). Only the debug panel may hard-code English.
- **Code is not translated.** Signatures, commands and file names come from the code language
  (`src/ui/lib/code/`, [docs/code-languages.md](docs/code-languages.md)), and comments in the script come from i18n.
- **Numbers, money and durations** go through the `Formatter` (`src/ui/lib/formatter.ts`), which follows the locale.
  The currency is only a symbol, guessed from the browser's region until the player picks one: amounts are never
  converted, and the locale says where the symbol goes. The euro appears in Era 4 and bitcoin in Era 5
  (`src/ui/lib/currency.ts`): before that, their players see dollars. The settings then list such a currency only for
  the player who has it, with its era, so that dollars can still be picked instead.
- **Tone:** UI labels and shop descriptions are plain and factual: what it does, with its numbers. The humour goes
  in the console, the git log, the hints and the ending.

## Effects and incident

- **Juice** (`effects.css`): floating numbers (`.floater`, `.floater-crit`, `.floater-quantum`), `.screen-shake`,
  `.screen-flash-quantum`, `.code-line-pulse`, `.upgrade-pulse`, plus the era backdrops of Eras 7, 9 and 10.
- **Paradox** (`.glitch`, Era 10 anomaly): the editor and console flicker, with some text mirrored.
- **Incident** (`.incident` on `.screen`, `incident.css`): `--accent` and `--tok-keyword` turn to `--danger`, the bezel
  pulses, and every instruction greys out. The `run()` buttons are disabled. Each design adds its own touch.

## Small screens

At 860 px or less (or a touch screen under 500 px tall), `mobile.css` turns the bezel into a phone app shell that never
scrolls: status, the script or the panel, a two-line console ticker, a run bar and a bottom nav (`BottomNav.svelte`).
`data-view` on `.screen` says which of the script or the panel shows; `data-console` says whether the console is a
ticker or a sheet over the view (always a sheet during an incident). Its selectors start with `.screen[data-view]` to
beat the rules of each era, which have no narrow-screen version.

**Phones always show Classic**, whatever design is chosen (`shownDesign` in `src/ui/designs.ts`): what sets Dashboard
and Desk apart, a wide grid and a desk around the screen, has no room there. The choice is kept for a wider screen, and
its setting is hidden meanwhile. `PHONE_QUERY` repeats the media query of `mobile.css`, and a test keeps them the same.

The list of instructions comes first, so what surrounds it folds and opens with a tap (`.fold-toggle`, over the whole
part):

- **Status bar** (`data-status`): two rows, the money and the era, then what a purchase takes, and the speed before
  Era 5 (`compactStats` in `src/ui/lib/status.ts`). An incident adds a row for its downtime. Open, it shows every stat.
- **Goal card** (`data-goal`): the title, the progress and the meter. Once the release is ready, its command takes the
  line, one tap away.
- **Console:** one line beside a panel, two beside the script or when there is a patch, a hint or a new story line. The
  story line is cut at two lines there, and whole in the sheet.
- **Buy amount:** 28 px buttons with a 44 px touch area, which runs 8 px over the top of the list.

The nav has icons and short names of its own (`nav.*`), as the file and tab names don't fit. While the script shows, the
nav's shop item carries the release badge, since the goal card above the tabs is out of sight. Touch screens hide the
key caps and the key line. The page never scrolls, so anything taller than the screen (the page of the ending) scrolls
itself, and the end card dialog fills the screen. Fields are 16 px on touch screens: under that, iOS zooms the page in
on them. The build is also an installable, offline PWA ([docs/development.md](docs/development.md#phones-and-the-pwa)).

## Accessibility

- `prefers-reduced-motion: reduce` must stop every animation. Add each new animation to the reduced-motion blocks at
  the end of `effects.css`, `terminal.css` and `incident.css`. Scrolls in the editor turn instant.
- Blocked instructions and skills keep the focus (`aria-disabled`), so a screen reader reads why. A refused purchase
  stays under three flashes a second, and shows a still mark instead of its blink with reduced motion.
- `:focus-visible` draws a 2 px `--accent` outline. Don't remove it.
- `[hidden]` always wins over a design's `display`.
- Keyboard hints show unless the player turns them off. Touch screens hide them.
- Live regions: the log is `polite`, the incident downtime `assertive`, the incident card a `role="alert"`, the pinned
  hint and the pinned story line a `role="status"`. The story screens and the celebration are modal dialogs that take
  the focus, and the game behind them is `inert`.

## Rules for a UI change

1. Style through tokens. A colour that only one design or era needs belongs in that design's file, on the
   `[data-design][data-era]` selector.
2. Check the change on the artboards: `/artboards/<id>.html` for each design, `?era=N` to keep one era and
   `?only=<section-id>` to keep one section. They show every component state in every era.
3. Check at 860 px or less (the phone shell, in portrait and landscape) and with reduced motion. `npm run play:phone`
   checks the room of the list and cut texts in every era and language, then a release, an anomaly, an incident and the
   phone on its side.
4. Keep the `data-upgrade`, `data-skill` and `data-rewrite` attributes (the UI playthrough clicks by them).
5. Run `npm run play:smoke`. A PR needs screenshots of each design touched.

**To add a design:**

1. Add its id to `src/ui/designs.ts`.
2. Write its CSS file under `src/ui/styles/designs/`, with a token set for each of the ten eras, and import it in
   `src/ui/styles/index.css`.
3. Add `artboards/<id>.html` and its Vite input in `vite.config.ts`.
4. Add a row to [The three designs](#the-three-designs), and check every era on its artboard.
