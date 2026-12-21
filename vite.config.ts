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

export default defineConfig({
    plugins: [svelte(), debugPanel()],
    base: './',
    build: {
        rollupOptions: {
            input: {
                game: resolve(import.meta.dirname, 'index.html'),
                artboards: resolve(import.meta.dirname, 'artboards/index.html'),
                'artboard-classic': resolve(import.meta.dirname, 'artboards/classic.html'),
                'artboard-dashboard': resolve(import.meta.dirname, 'artboards/dashboard.html'),
                'artboard-desk': resolve(import.meta.dirname, 'artboards/desk.html'),
            },
        },
    },
    test: {
        include: ['tests/**/*.test.ts'],
        environment: 'node',
    },
});
