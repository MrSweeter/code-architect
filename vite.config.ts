import { resolve } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [svelte()],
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
