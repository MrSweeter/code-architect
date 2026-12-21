# Plan: mobile-ready UI and PWA (design document only)

## Context
You asked whether the UI works on mobile, because you want a PWA. It doesn't yet. I measured it with Playwright on an iPhone 13 viewport (390×664) using a mid-game save:
- The core loop is spread over ~2 screens. The `run()` line sits at y≈1110 px and the shop starts below it, so every tap-then-buy needs scrolling. Late-era pages are 4300 px tall.
- The stats take a third of the first screen. The console ends up at the very bottom.
- In Dashboard, the shop panel collapses to the height of one card, because the desktop `grid-template-rows` survives the 860 px media query. Code lines are cut off on the right.
- Tap targets are too small: `.code-run` 18–23 px, era toggles 25 px, tabs 34–38 px.
- Desktop-only things show on touch: the "Keys: Space run | 1-9 buy…" hint, "Click to run", sticky `:hover` styles, `100vh`, no safe-area handling, no double-tap-zoom guard.

Already in good shape: offline catch-up (`applyOfflineProgress`), saves on `visibilitychange`/`pagehide`, audio that starts on a gesture, `base: './'`, and a hidden `.run-button` in [ScriptEditor.svelte](../src/ui/components/ScriptEditor.svelte) ready to reuse.

Your decisions: **app shell with a bottom nav** on phones; **tuned for Classic**, with Dashboard and Desk only fixed where they break; **vite-plugin-pwa**.

## Part 1: phone app shell (≤ 860 px). Desktop stays as it is.

**State.** Add a UI-local `view: 'script' | 'panel'` in [GameScreen.svelte](../src/ui/components/GameScreen.svelte). Put it on the screen as `data-view`. The bottom nav has four items:
- Script sets `view = 'script'`.
- Shop, Git and Settings set `view = 'panel'` and call `game.setTab(...)`.
- Debug builds (`DEBUG_ENABLED`, see the README) keep their debug toggle, next to the game title, out of the nav; it sets `view = 'panel'` when it opens.

This reuses the existing `PanelTab`/`game.tab`, the tab labels (`tab.script` = "main.js" already exists in i18n) and the shop "release" badge. Keyboard tab shortcuts (`game.shortcut` 'tab') also switch to `'panel'`.

**New component.** `src/ui/components/BottomNav.svelte` follows the role/aria pattern of [Tabs.svelte](../src/ui/components/primitives/Tabs.svelte). It is hidden above 860 px.

**CSS.** Replace the `@media (max-width: 860px)` block in [base.css](../src/ui/styles/base.css):
- `.bezel` becomes a fixed-height grid: `status / active view (scrolls inside) / console ticker / run bar / nav`.
- `[data-view="script"]` hides `.area-panel`; `[data-view="panel"]` hides `.area-editor`.
- The desktop panel `Tabs` are hidden on phones, since the bottom nav replaces them.
- The selectors must win over the design files' own 860 px blocks. Clean up [dashboard.css](../src/ui/styles/designs/dashboard.css) (the rows bug) and the Desk `height: auto` in [desk.css](../src/ui/styles/designs/desk.css) so the shell applies to all three designs.

**Layout pieces.**
- **Compact status:** on phones, hide `.brand-title`. Show money and $/s large on one row, with the other stats as a small 3-column grid.
- **Run bar:** show the existing `.run-button` as a sticky bar above the nav, in every view. That means a player can tap run() while looking at the shop. It already calls `run(clientX, clientY)`, so floating numbers keep working. Hide the inline `run(); /* Click to run */` comment hint on phones.
- **Console ticker:** `.area-console` is clamped to about 2 lines (newest first) with anomalies and their patch button kept visible. Tapping it expands it to a sheet; tapping again collapses it. Check how [ConsolePanel.svelte](../src/ui/components/ConsolePanel.svelte) orders lines and anomalies, and adapt with CSS where possible.
- **Editor:** `overflow-x: auto` inside the editor so long lines scroll there and don't get clipped.
- **CelebrationScreen:** check that it fits in 390×664 and in landscape (342 px tall). Let its body scroll if not.

## Part 2: touch polish (global)
- `--viewport-h: 100vh` → `100dvh` with `100vh` fallback ([base.css](../src/ui/styles/base.css)). Artboards keep their override.
- [index.html](../index.html): `viewport-fit=cover`, `theme-color`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-touch-icon`, manifest link (injected by the plugin). Pad `.bezel` with `env(safe-area-inset-*)`.
- `touch-action: manipulation` on `.screen` (no double-tap zoom when spamming run). `-webkit-tap-highlight-color: transparent`. `user-select: none` on `.code-run` and `.run-button`. `overscroll-behavior: none` so a swipe doesn't pull-to-refresh by accident.
- Put every `:hover` rule in [components.css](../src/ui/styles/components.css) and [classic.css](../src/ui/styles/designs/classic.css) inside `@media (hover: hover)`.
- Hide `.key-hint` under `@media (hover: none), (pointer: coarse)`. Add a `script.runHintTouch` i18n key ("Tap to run" / "Toucher pour lancer") in [en.ts](../src/i18n/messages/en.ts) and [fr.ts](../src/i18n/messages/fr.ts). Pick it with `matchMedia('(pointer: coarse)')` in App and pass it down.
- Minimum 44 px height on phones for the run bar, nav items, era toggles and shop buy buttons.
- Keep `theme-color` in sync with the design/era: an `$effect` in [App.svelte](../src/ui/App.svelte) reads the computed `--bg` of `.screen`.

## Part 3: PWA
- `npm i -D vite-plugin-pwa`. Add `VitePWA({...})` in [vite.config.ts](../vite.config.ts):
  - `registerType: 'prompt'`. A new version waits and activates on the next cold start, so it never reloads during play.
  - `workbox.globPatterns` covers js/css/html/svg/png/woff2. `globIgnores` leaves out `artboards/**` and the artboard entry chunks. `navigateFallback: 'index.html'` with `navigateFallbackDenylist: [/artboards/]`.
  - `manifest`: name "The Code Architect", short_name "Code Architect", `start_url`/`scope` `./`, `display: standalone`, `background_color`/`theme_color` `#000`, icons 192, 512 and 512-maskable, plus the SVG.
- Register in [main.ts](../src/main.ts) with `registerSW` from `virtual:pwa-register`. When `onNeedRefresh` fires, show a "Reload to update" button in [SettingsPanel.svelte](../src/ui/components/SettingsPanel.svelte), with en/fr strings. Call `navigator.storage?.persist?.()` once, so iOS/Chrome are less likely to evict the localStorage save. Add `vite-plugin-pwa/client` to the tsconfig `types`.
- Icons: add `scripts/make-icons.ts`. It renders [public/favicon.svg](../public/favicon.svg) with Playwright (system Chrome, like `ui-playthrough.ts`) to `public/icons/{192,512,maskable-512,apple-180}.png`. Commit the generated PNGs.
- README: note the PWA and that a service worker needs HTTPS (or localhost).

## Commits (odoo-git style)
1. `[IMP] ui: give phones an app shell with a bottom nav`
2. `[IMP] ui: make the game touch-friendly`
3. `[ADD] pwa: install and play offline`

## Verification
- `npm run check && npm run lint && npm test`. The i18n test catches en/fr key mismatches.
- Playwright screenshot script (in the scratchpad, as in this investigation). Inject fixture saves with `addInitScript`, because `pagehide` overwrites a save written before a reload. Run it on iPhone 13, Pixel 7, iPhone landscape, iPad mini and 1440×900, for eras 1, 3 and 7, in all three designs. Assert:
  - the run bar is inside the viewport in every view;
  - `scrollWidth == innerWidth`;
  - visible buttons are at least 44 px on phones;
  - the shop is reachable in one tap.
  - The desktop 1440×900 shots must match today's layout.
- `npm run play:ui -- --until-era=3` still passes (desktop flow unchanged).
- `npm run build`, then inspect `dist/sw.js`: precache list without artboards, manifest present. Run `vite preview`, then in Playwright: load once, `context.setOffline(true)`, reload. The game must boot offline and keep its save. Check Chrome DevTools > Application for manifest and installability.
- On a real phone, serve over HTTPS (deploy, or a tunnel to `vite preview`), then install to the home screen on Android Chrome and iOS Safari. Check standalone launch, safe areas, run spam with no zoom, and offline restart.
