# DESIGN.md

How the game works and how it looks, for whoever changes either. Part 1 is the game design, a digest of the French
design doc and [plan/ERA_00_OVERVIEW.md](plan/ERA_00_OVERVIEW.md). Part 2 is the visual
system. The numbers quoted here come from `src/core/data/`. If they disagree, the code wins: fix this file.

- [Part 1: Game design](#part-1-game-design)
- [Part 2: Visual system](#part-2-visual-system)

## Part 1: Game design

### The loop

1. **The script runs.** The player starts with `let x = 1;` installed and a `run();` to click. Each cycle of the
   script earns money, and a click runs one full cycle.
2. **Instructions are lines of code.** Each one is bought in the shop, costs RAM slots to install and money to level
   up, and shows up as a line in the editor. RAM is the hard choice: an era never has room for everything.
3. **Refactoring is the prestige.** It resets the run and turns the money it earned into Git Commits (a cube root of
   the run's money, `BALANCE.prestigeExponent`). Unspent Commits raise income. Spent Commits buy skills.
4. **Releases change era.** Enough lifetime Commits unlock the era's release (`git tag vN.0.0 && deploy --prod`).
   Paying for it ships the era and opens the next one, with new instructions, RAM and code languages.
5. **The ending.** Era 10 ends with `git tag v10.0.0 && print("Hello, World")`. A Grand Refactoring (New Game+) then
   resets everything with Commits doubled for good.

The game's own version, `vMAJOR.MINOR.PATCH`, counts releases shipped, Refactors since the last release and bugs patched
this run. It is flavour and never goes backward.

### Eras

From `ERAS` (`src/core/data/eras.ts`). The two languages are the ones the script can be shown in (Settings, "Code
language"; Auto follows the era).

| Era | Theme | Unlocks at (lifetime Commits) | Base RAM | Languages | Critical |
| :--- | :--- | ---: | :--- | :--- | :--- |
| 1 | Terminal | 0 | 4 KB | C, Fortran | `segfault` |
| 2 | 8-bit | 3 | 8 KB | BASIC, assembly | `out_of_memory` |
| 3 | Web 1.0 | 10 | 14 MB | JavaScript, Perl | `y2k` |
| 4 | Dark IDE | 50 | 24 MB | Java, C# | `kernel_panic` |
| 5 | Open Source | 250 | 34 GB | Python, Ruby | `supply_chain` |
| 6 | Cloud | 1,500 | 50 GB | Go, Scala | `region_down` |
| 7 | AI | 10,000 | 68 TB | Prompt, Rust | `rogue_model` |
| 8 | Quantum | 75,000 | 88 PB | QASM, Q# | `decoherence` |
| 9 | Organic | 600,000 | 102 EB | Helix, Synapse | `autoimmune` |
| 10 | Singularity | 5,000,000 | 128 YB | TypeScript, Lisp | `entropy` |

Per-era plans, with every instruction and its intent, are in `plan/ERA_<n>_*.md`.

### Events and helpers

- **Anomalies** (`src/core/data/anomalies.ts`): bugs that spawn more often with more RAM in use, one of each kind at a
  time, from `syntax_err` (Era 2) to `paradox` (Era 10). Each applies a penalty while it is shown. Patching it gives a
  reward, such as a hotfix of production or an overclock. The Garbage Collector skill patches them on its own, with
  half the reward.
- **Criticals** (`src/core/data/criticals.ts`): one per era, listed above. Production stops, the screen turns to the
  danger colour, and the player follows the fix steps in the incident card. Refactoring and releases wait for the fix.
- **Skills** (`src/core/data/skills.ts`), bought with Commits: JIT Compiler (speed), Garbage Collector (auto-patch),
  Code Legacy (keeps instruction levels across a Refactoring), Cloud Deployment (offline income), Memory Expansion
  (RAM), Git Optimization (more Commits per Refactoring).
- **Offline:** income only with Cloud Deployment, capped at 8 h, at a share of the last session's average. A hidden tab
  catches up at full rate on return, capped at 8 h, without anomalies.
- **AI optimizer** (`aiOptimizer()`, Era 7): every 10 s it buys the cheapest next level of an instruction already
  installed. It never installs a new one (that is the player's RAM choice) and never spends Qubits.
- **`edit(gameData)`** (Era 10): each level rewrites one game constant one tier up (`src/core/data/rewrites.ts`).
- **Story and hints:** the script talks to itself in the console and a previous developer leaves commits in the git log
  ([plan/LORE.md](plan/LORE.md)). Stall hints are pinned only when the player seems stuck.

### Pacing targets

The simulator's bots play the real engine (`npm run sim`). Targets for the active bot, from `src/sim/cli.ts`:

| Eras | Time in each |
| :--- | :--- |
| 1-2 | ~2 min (a tutorial: set by the 3 and 10 Commit thresholds) |
| 3-4 | 20-30 min |
| 5 | ~1 h |
| 6-10 | 1-1.75 h |
| Ending | 10-12 h in all |

One run is only good to about ±30 min. Judge a target on `npm run sim -- all 20 --runs=8 --eras`. The README's
"Current pacing" gives today's results. Some misses are accepted, for example Era 3 runs short.

### Changing a rule

| What | Where | Test |
| :--- | :--- | :--- |
| A number (cost, effect, threshold) | `src/core/data/` | Update the tests that pin it, then run the simulator. |
| A derived value | `src/core/formulas.ts`, pure function of the state | `tests/core/formulas.test.ts` |
| A state change | `src/core/engine/`, reporting through `ctx.emit(event)` | The matching `tests/core/*.test.ts` |
| A new state field | `src/core/state.ts` + migration in `src/core/save/save.ts` | `tests/core/save.test.ts` |

## Part 2: Visual system

### Model

All designs share one DOM and one set of Svelte components. A **design** is a CSS layer selected by `data-design` on
the `.screen` element (`src/ui/components/GameScreen.svelte`). An **era** is a set of token values on
`[data-design="<id>"][data-era="<n>"]`. Components read tokens. They never name a design or an era colour.

Load order (`src/ui/styles/index.css`), later wins:

1. `base.css`: reset, default tokens, the `.bezel` grid.
2. `components.css`: the structure of every component, plus era decorations shared by all designs.
3. `effects.css`: era backdrops and the game's juice.
4. `designs/classic.css`, `designs/dashboard.css`, `designs/desk.css`: one token set per era, plus each design's
   own layout.
5. `incident.css`: the critical incident, which overrides every era palette.

### Tokens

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
| Optional | `--scrollbar-thumb` (else `--border`), `--backdrop` (era backdrop, `effects.css`) |
| Layout | `--viewport-h` (artboard frames override it) |

### Layout

`.bezel` is a grid with four areas: `status` across the top, `editor` and `console` on the left, `panel` (shop, Git,
settings tabs) on the right. Below 860 px it becomes one column: status, editor, panel, console. Long lists scroll
inside their panel, never the page.

### The three designs

| Id | Proposal | What it changes |
| :--- | :--- | :--- |
| `classic` | A - Classic IDE (default) | The look of the design doc, one palette per era: phosphor terminal, blue 8-bit screen, bevelled homepage, VS Code dark, light forge, cloud console, emerald AI, quantum neon, bioluminescent teal, black and gold. |
| `dashboard` | B - Ops Dashboard | Numbers first: its own grid, KPI tiles in the status bar, the shop as a card grid, the script as a narrow live view. |
| `desk` | D - Retro Desk | The screen is a wooden desk and the bezel is the era's hardware: beige CRT, home computer, tower, LCD, laptop, triple monitors, workstation, hologram, petri dish, porthole. |

Classic's Era 1 is the one structural exception: no button chrome (`> label` text, inverse video on hover), no RAM bar,
no line numbers, because the design doc says "no graphic button".

### Effects and incident

- **Juice** (`effects.css`): floating numbers (`.floater`, `.floater-crit`, `.floater-quantum`), `.screen-shake`,
  `.screen-flash-quantum`, `.code-line-pulse`, `.upgrade-pulse`, plus the era backdrops of Eras 7, 9 and 10.
- **Paradox** (`.glitch`, Era 10 anomaly): the editor and console flicker, with some text mirrored.
- **Incident** (`.incident` on `.screen`, `incident.css`): `--accent` and `--tok-keyword` turn to `--danger`, the bezel
  pulses, and every instruction greys out except `run()`. Each design adds its own touch.

### Accessibility

- `prefers-reduced-motion: reduce` must stop every animation. Add each new animation to the reduced-motion blocks at
  the end of `effects.css` and `incident.css`.
- `:focus-visible` draws a 2 px `--accent` outline. Don't remove it.
- `[hidden]` always wins over a design's `display`.
- Keyboard hints show unless the player turns them off. Touch screens hide them.

### Rules for a UI change

1. Style through tokens. A colour that only one design or era needs belongs in that design's file, on the
   `[data-design][data-era]` selector.
2. Check the change on the artboards: `/artboards/<id>.html` for each design, `?era=N` to keep one era and
   `?only=<section-id>` to keep one section. They show every component state in every era.
3. Check below 860 px and with reduced motion.
4. Keep the `data-upgrade`, `data-skill` and `data-rewrite` attributes (the UI playthrough clicks by them).
5. Run `npm run play:smoke`. A PR needs screenshots of each design touched.

To add a design, follow the README ("Designs and artboards").
