import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import type { ConfigEnv, Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

const DEBUG_PANEL = 'virtual:debug-panel';

/**
 * The one rule for what a debug build is: the dev server and `build:cheats`. Not `import.meta.env.DEV`: it follows
 * `NODE_ENV`, so a shell that sets `development` would put debug code in a normal build.
 */
function debugEnabled({ command, mode }: ConfigEnv): boolean {
    return command === 'serve' || mode === 'cheats';
}

/**
 * The debug panel and its toggle on the dev server and in `build:cheats`, `null` in a normal build. A dynamic
 * import behind a `false` constant is not enough: the bundler still emits the chunk, unreferenced, in `dist/`.
 */
function debugPanel(enabled: boolean): Plugin {
    return {
        name: 'debug-panel',
        resolveId: (source) => (source === DEBUG_PANEL ? `\0${DEBUG_PANEL}` : null),
        load(id) {
            if (id !== `\0${DEBUG_PANEL}`) {
                return null;
            }
            if (!enabled) {
                return 'export default null;\nexport const DebugToggle = null;';
            }
            const file = (name: string) => JSON.stringify(resolve(import.meta.dirname, `src/ui/debug/${name}.svelte`));
            return `export { default } from ${file('DebugPanel')};\nexport { default as DebugToggle } from ${file('DebugToggle')};`;
        },
    };
}

/** Artboard pages, built next to the game except in `--mode game` (the deployed site). */
const ARTBOARDS = {
    artboards: 'artboards/index.html',
    'artboard-classic': 'artboards/classic.html',
    'artboard-dashboard': 'artboards/dashboard.html',
    'artboard-desk': 'artboards/desk.html',
    'artboard-story': 'artboards/story.html',
};

/** The PWA is the game alone: its plugin links the manifest from every page, at an address wrong for the others. */
const manifestInGameOnly: Plugin = {
    name: 'manifest-in-game-only',
    enforce: 'post',
    apply: 'build',
    transformIndexHtml: {
        order: 'post',
        handler: (html, { path }) => (path === '/index.html' ? html : html.replace(/<link rel="manifest"[^>]*>/, '')),
    },
};

/** The game release, written into exported save files (`src/ui/release.d.ts`). */
const RELEASE: string = JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf8')).version;

/** Pages the service worker leaves to the site instead of answering with the game, with or without the final `/`. */
export const ONLINE_ONLY = [/artboards/, /\/wall(\/|\?|$)/];

/**
 * Installable and playable offline. A new version waits for the next cold start (`prompt`), so it
 * never reloads in the middle of a game: Settings offers a reload meanwhile.
 */
const pwa = VitePWA({
    registerType: 'prompt',
    // Registered by src/ui/pwa.svelte.ts, which tells Settings when an update waits.
    injectRegister: false,
    manifest: {
        id: './',
        name: 'The Code Architect',
        short_name: 'Code Architect',
        description: 'An incremental game where your upgrades are lines of code.',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#000000',
        theme_color: '#000000',
        icons: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
    },
    workbox: {
        // The text files are the font licences: without them, their address would open the game.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,txt}'],
        // The artboards are a developer tool, not worth a player's storage: their pages, and the chunk and styles of
        // src/artboard/main.ts (the game's entry is named `game`). `build:game` leaves them out anyway.
        // The wall of fame is online only: its page, its images and its own chunk stay out of the player's storage.
        globIgnores: ['artboards/**', 'assets/main-*', 'wall/**', 'assets/wall-*'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: ONLINE_ONLY,
    },
});

export default defineConfig((env) => ({
    plugins: [svelte(), debugPanel(debugEnabled(env)), pwa, manifestInGameOnly],
    define: {
        __APP_RELEASE__: JSON.stringify(RELEASE),
        __DEBUG_ENABLED__: JSON.stringify(debugEnabled(env)),
    },
    base: './',
    build: {
        rollupOptions: {
            input: Object.fromEntries(
                Object.entries({
                    game: 'index.html',
                    wall: 'wall/index.html',
                    ...(env.mode === 'game' ? {} : ARTBOARDS),
                }).map(([name, file]) => [name, resolve(import.meta.dirname, file)]),
            ),
        },
    },
    test: {
        include: ['tests/**/*.test.ts'],
        environment: 'node',
    },
}));
