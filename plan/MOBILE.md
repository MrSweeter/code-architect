# Plan: mobile-ready UI and PWA

Not built yet. This is the design to follow when the work starts.

## Context
The game should work on phones and install as a PWA. Today it doesn't. Measured with Playwright on an iPhone 13 viewport
(390×664) with a mid-game save:
- The core loop is spread over ~2 screens. The `run()` line sits at y≈1110 px and the shop starts below it, so every
  tap-then-buy needs scrolling. Late-era pages are 4300 px tall.
- The stats take a third of the first screen. The console ends up at the very bottom.
- In Dashboard, the shop panel collapses to the height of one card, because the desktop `grid-template-rows` survives
  the 860 px media query. Code lines are cut off on the right.
- Tap targets are too small: `.code-run` 18–23 px, era toggles 25 px, tabs 34–38 px.
- Desktop-only things show on touch: "Click to run", sticky `:hover` styles, `100vh`, no safe-area handling, no
  double-tap-zoom guard. The key hints and key caps are already hidden on touch (`@media (hover: hover)` in
  [components.css](../src/ui/styles/components.css)).

Already in good shape: offline catch-up (`applyOfflineProgress`), saves on `visibilitychange`/`pagehide`, audio that
starts on a gesture, `base: './'`, and a hidden `.run-button` in
[ScriptEditor.svelte](../src/ui/components/ScriptEditor.svelte) ready to reuse.

Decisions: an **app shell with a bottom nav** on phones; **tuned for Classic**, with Dashboard and Desk only fixed where
they break; **vite-plugin-pwa**. The plan covers the multi-file editor (5 tabs, `stdout.log`), the debug panel, the lore
and the stall hints.

## Part 1: phone app shell (≤ 860 px). Desktop stays as it is.

**State.** Add a UI-local `view: 'script' | 'panel'` in [GameScreen.svelte](../src/ui/components/GameScreen.svelte). Put
it on the screen as `data-view`. The bottom nav has four items:
- Script sets `view = 'script'`.
- Shop, Git and Settings set `view = 'panel'` and call `game.setTab(...)`.
- Debug builds (`DEBUG_ENABLED`, see the README) keep their debug toggle, next to the game title, out of the nav; it
  sets `view = 'panel'` when it opens.

This reuses the existing `PanelTab`/`game.tab`, the tab labels (`tab.script` = "main.js" already exists in i18n) and the
shop "release" badge.

**Tab changes from outside the nav.** `game.toggleDebug()` (its button and the D key) and the keyboard tab shortcuts
(`game.shortcut` 'tab') change `game.tab` inside the controller, where `view` is unknown. An `$effect` in GameScreen on
`game.tab` sets `view = 'panel'`. The nav still sets `view` itself, because tapping the tab that is already active does
not fire the effect.

**Release badge.** Today it shows when `game.tab !== 'shop' && goalNeedsAttention(goal)`. On a phone, `game.tab` stays
`'shop'` while the player is in the Script view, so it would never show there. The nav computes its own: `(view ===
'script' || game.tab !== 'shop') && goalNeedsAttention(goal)`.

**New component.** `src/ui/components/BottomNav.svelte` follows the role/aria pattern of
[Tabs.svelte](../src/ui/components/primitives/Tabs.svelte). It is hidden above 860 px. It pads itself with
`env(safe-area-inset-bottom)`.

**CSS.** Phone rules go in a new `src/ui/styles/mobile.css`, imported last in [index.css](../src/ui/styles/index.css).
It replaces the `@media (max-width: 860px)` block in [base.css](../src/ui/styles/base.css):
- `.bezel` becomes a fixed-height grid: `status / active view (scrolls inside) / console ticker / run bar / nav`.
- `[data-view="script"]` hides `.area-panel`; `[data-view="panel"]` hides `.area-editor`.
- The desktop panel `Tabs` are hidden on phones, since the bottom nav replaces them.
- The selectors must win over the design files: their 860 px blocks, and Desk's era rules such as
  `[data-design="desk"][data-era="1"] .bezel`. Use `.screen[data-view] .bezel` or stronger. Remove the 860 px blocks of
  [dashboard.css](../src/ui/styles/designs/dashboard.css) (the rows bug) and
  [desk.css](../src/ui/styles/designs/desk.css) (`height: auto`) so the shell applies to all three designs.
- **Desk bezels:** the era bezels are too thick for 390 px (Era 1: 34 px borders and 64 px at the bottom; Era 4: 18 and
  36 px; Era 6: a 12 px monitor border on each of the 4 areas). On phones every Desk border is 8 px at most.

**Layout pieces.**
- **Compact status:** on phones, hide the title text only. The debug toggle is rendered inside `.brand-title` (the
  `titleAction` snippet of [StatusBar.svelte](../src/ui/components/StatusBar.svelte)), so wrap the text in its own span
  and keep the toggle. Show money and $/s large on one row, with the other stats as a small 3-column grid.
- **Run bar:** a phone-only button in GameScreen, in its own grid row (`area-run`), outside `.area-editor` so it stays
  visible in the panel view. That means a player can tap run() while looking at the shop. It calls GameScreen's
  `run(clientX, clientY)`, so floating numbers keep working. Its label comes from `runLine(def, fmt.locale)`
  ([render.ts](../src/ui/lib/code/render.ts)). The `.run-button` inside
  [ScriptEditor.svelte](../src/ui/components/ScriptEditor.svelte) keeps its current job (non-main files on desktop) and
  is hidden on phones. Hide the inline `run(); /* Click to run */` comment hint on phones.
- **Console ticker:** `.area-console` is clamped to about 2 lines.
  [ConsolePanel.svelte](../src/ui/components/ConsolePanel.svelte) already shows the newest first (30 lines), after the
  incident card, the pinned `// hint:` line and the anomalies. The hint and the anomalies with their patch button stay
  visible in the 2 lines. Tapping the ticker expands it to a sheet; tapping again collapses it.
- **Incident:** while `state.critical` is set, the ticker opens as a sheet with the full
  [IncidentCard](../src/ui/components/IncidentCard.svelte), and it closes once the fix ends. On touch, its "Incident fix
  n/N" button is the only way to fix it (no P key), and the game is blocked anyway.
- **Editor:** `overflow-x: auto` inside the editor so long lines scroll there and don't get clipped. The 5 file tabs
  (`stdout.log` included) already scroll (`.editor-tabs { overflow-x: auto }`): keep the active tab in view. Buying from
  the panel view does not scroll the editor to the bought line (it is hidden, so the measures are 0). Accepted.
- **CelebrationScreen:** check that it fits in 390×664 and in landscape (342 px tall). Let its body scroll if not.

## Part 2: touch polish (global)
- `--viewport-h: 100vh` → `100dvh` with `100vh` fallback ([base.css](../src/ui/styles/base.css)). Artboards keep their
  override.
- [index.html](../index.html): `viewport-fit=cover`, `theme-color`, `apple-mobile-web-app-capable`,
  `apple-mobile-web-app-status-bar-style`, `apple-touch-icon`, manifest link (injected by the plugin). Pad `.bezel` with
  `env(safe-area-inset-*)`.
- `touch-action: manipulation` on `.screen` (no double-tap zoom when spamming run). `-webkit-tap-highlight-color:
  transparent`. `user-select: none` on `.code-run` and the run buttons. `overscroll-behavior: none` on `html, body` so a
  swipe doesn't pull-to-refresh by accident, and `overscroll-behavior: contain` on the inner scroll panes
  (`.panel-body`, `.code`, the expanded console).
- Put every `:hover` rule inside `@media (hover: hover)`: [components.css](../src/ui/styles/components.css),
  [classic.css](../src/ui/styles/designs/classic.css), [incident.css](../src/ui/styles/incident.css) and
  [DebugToggle.svelte](../src/ui/debug/DebugToggle.svelte). The scrollbar hover in base.css can stay.
- The key hints are already hidden on touch. Also hide the "show keyboard hints" checkbox of
  [SettingsPanel.svelte](../src/ui/components/SettingsPanel.svelte) there.
- Touch wording, en and fr in [en.ts](../src/i18n/messages/en.ts) and [fr.ts](../src/i18n/messages/fr.ts). Four strings
  assume a mouse or a keyboard: `script.runHint` ("Click to run"), `console.patch` ("Click to patch"), `hint.start`
  ("click run(), or press Space") and `hint.anomaly` ("…or press P"). Add a `*Touch` variant of each ("Tap to run" /
  "Toucher pour lancer", and so on). Pick them with one `coarse` flag (`matchMedia('(pointer: coarse)')`, followed on
  change) held by the formatter or the controller, so it is not passed down through every component.
- Minimum 44 px height on phones for the run bar, nav items, era toggles and shop buy buttons.
- Keep `theme-color` in sync with the design/era: an `$effect` in [App.svelte](../src/ui/App.svelte) reads the computed
  `--bg` of `.screen`.

## Part 3: PWA
- `npm i -D vite-plugin-pwa@^2` (2.0.0 lists `vite ^8` among its peers). Add `VitePWA({...})` in
  [vite.config.ts](../vite.config.ts):
  - `registerType: 'prompt'`. A new version waits and activates on the next cold start, so it never reloads during play.
  - `workbox.globPatterns` covers js/css/html/svg/png/woff2. `globIgnores` leaves out `artboards/**` and the artboard
    entry chunks. `navigateFallback: 'index.html'` with `navigateFallbackDenylist: [/artboards/]`.
  - `manifest`: name "The Code Architect", short_name "Code Architect", `start_url`/`scope` `./`, `display: standalone`,
    `background_color`/`theme_color` `#000`, icons 192, 512 and 512-maskable, plus the SVG.
- Register in [main.ts](../src/main.ts) with `registerSW` from `virtual:pwa-register`. When `onNeedRefresh` fires, show
  a "Reload to update" button in [SettingsPanel.svelte](../src/ui/components/SettingsPanel.svelte), with en/fr strings.
  Call `navigator.storage?.persist?.()` once, so iOS/Chrome are less likely to evict the localStorage save. Add
  `vite-plugin-pwa/client` to the tsconfig `types`.
- Icons: add `scripts/make-icons.ts`. It renders [public/favicon.svg](../public/favicon.svg) with Playwright (system
  Chrome, like `ui-playthrough.ts`) to `public/icons/{192,512,maskable-512,apple-180}.png`. Commit the generated PNGs.
  The favicon has transparent rounded corners (`rx=14`), so the maskable icon is rendered from a full-bleed variant: a
  square background, with the artwork inside the inner 80 %.
- README: note the PWA and that a service worker needs HTTPS (or localhost).

## Commits (odoo-git style)
On a new `mobile` branch created from `master` when the implementation starts.
1. `[IMP] ui: give phones an app shell with a bottom nav`
2. `[IMP] ui: make the game touch-friendly`
3. `[ADD] pwa: install and play offline`

## Verification
- `npm run check && npm run lint && npm test`. The i18n test catches en/fr key mismatches.
- A throwaway Playwright screenshot script, kept out of the repo. Inject fixture saves with `addInitScript`, because
  `pagehide` overwrites a save written before a reload. Run it on iPhone 13, Pixel 7, iPhone landscape, iPad mini and
  1440×900, for eras 1, 3 and 7, in all three designs. Assert:
  - the run bar is inside the viewport in every view;
  - `scrollWidth == innerWidth`;
  - visible buttons are at least 44 px on phones;
  - the shop is reachable in one tap;
  - the run bar is still visible in the Shop, Git and Settings views;
  - the release badge shows on the Shop nav item while in the Script view;
  - with a pinned hint, the hint stays inside the 2-line ticker;
  - with an incident (the Settings "Trigger an incident" drill), the ticker opens as a sheet, the fix button is
    tappable, and the sheet closes after the last step;
  - in debug builds, the debug toggle is visible on phones and opens the panel view;
  - the 5 editor tabs scroll horizontally without widening the page;
  - Desk in eras 1, 4 and 6 fits 390 px.
  - The desktop 1440×900 shots must match today's layout.
- `npm run play:ui -- --until-era=3` still passes (desktop flow unchanged).
- `npm run build`, then inspect `dist/sw.js`: precache list without artboards, manifest present. Run `vite preview`,
  then in Playwright: load once, `context.setOffline(true)`, reload. The game must boot offline and keep its save. Check
  Chrome DevTools > Application for manifest and installability.
- On a real phone, serve over HTTPS (deploy, or a tunnel to `vite preview`), then install to the home screen on Android
  Chrome and iOS Safari. Check standalone launch, safe areas, run spam with no zoom, and offline restart.
