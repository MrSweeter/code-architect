import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const DEBUG_PANEL = 'virtual:debug-panel';

/**
 * The debug panel and its toggle on the dev server and in `build:cheats`, `null` in a normal build. A dynamic
 * import behind a `false` constant is not enough: the bundler still emits the chunk, unreferenced, in `dist/`.
 */
function debugPanel(): Plugin {
    let enabled = false;
    return {
        name: 'debug-panel',
        configResolved(config) {
            // Same rule as src/ui/debug/flag.ts.
            enabled = config.command === 'serve' || config.mode === 'cheats';
        },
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
};

/** The game release, written into exported save files (`src/ui/release.d.ts`). */
const RELEASE: string = JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf8')).version;

export default defineConfig(({ mode }) => ({
    plugins: [svelte(), debugPanel()],
    define: { __APP_RELEASE__: JSON.stringify(RELEASE) },
    base: './',
    build: {
        rollupOptions: {
            input: Object.fromEntries(
                Object.entries({ game: 'index.html', ...(mode === 'game' ? {} : ARTBOARDS) }).map(([name, file]) => [
                    name,
                    resolve(import.meta.dirname, file),
                ]),
            ),
        },
    },
    test: {
        include: ['tests/**/*.test.ts'],
        environment: 'node',
    },
}));
