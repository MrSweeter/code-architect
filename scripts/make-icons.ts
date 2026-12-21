/**
 * Renders the PWA icons from `public/favicon.svg` in the system Chrome: `npx tsx scripts/make-icons.ts`.
 * The PNGs are committed; run it again only when the favicon changes.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = resolve(ROOT, 'public/icons');
const favicon = readFileSync(resolve(ROOT, 'public/favicon.svg'), 'utf8');

const inner = favicon
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/<title>[\s\S]*?<\/title>/, '');
/** The favicon's own background colour: the first fill of the file. */
const background = /fill="(#[0-9a-f]{3,8})"/i.exec(inner)?.[1] ?? '#000000';

/**
 * Full bleed, for the launchers that cut their own shape (maskable) or round the corners themselves (iOS): a square
 * background, with the artwork inside the inner 80 %, the safe zone of a maskable icon.
 */
const fullBleed = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${background}"/><g transform="translate(6.4 6.4) scale(0.8)">${inner}</g></svg>`;

const ICONS = [
    { file: 'icon-192.png', size: 192, svg: favicon },
    { file: 'icon-512.png', size: 512, svg: favicon },
    { file: 'maskable-512.png', size: 512, svg: fullBleed },
    { file: 'apple-touch-icon-180.png', size: 180, svg: fullBleed },
];

async function main(): Promise<void> {
    mkdirSync(OUT, { recursive: true });
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
        for (const icon of ICONS) {
            const page = await browser.newPage({ viewport: { width: icon.size, height: icon.size } });
            const svg = icon.svg.replace('<svg ', `<svg width="${icon.size}" height="${icon.size}" `);
            await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
            await page.screenshot({ path: resolve(OUT, icon.file), omitBackground: true });
            await page.close();
            console.log(`public/icons/${icon.file}`);
        }
    } finally {
        await browser.close();
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
