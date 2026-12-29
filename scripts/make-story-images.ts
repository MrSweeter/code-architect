/**
 * Makes the images of docs/images/passage/ in the system Chrome: `npx tsx scripts/make-story-images.ts`.
 * Every screen of "The passage" (the opening, the nine releases, the ending), in both languages, for a desktop and a
 * phone, as the story artboard draws them. They are kept for later use: no page shows them yet.
 */
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import { LOCALES } from '../src/i18n';
import { writeWebp } from './webp';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = resolve(ROOT, 'docs/images/passage');

async function main(): Promise<void> {
    const errors: string[] = [];
    const site = mkdtempSync(join(tmpdir(), 'code-architect-story-'));
    const browser = await chromium.launch({ channel: 'chrome' });
    let server: Awaited<ReturnType<typeof preview>> | undefined;
    try {
        await build({ root: ROOT, logLevel: 'error', build: { outDir: site, emptyOutDir: true } });
        server = await preview({ root: ROOT, build: { outDir: site }, logLevel: 'error' });
        const url = server.resolvedUrls?.local[0];
        if (!url) {
            throw new Error('The preview server has no address.');
        }
        rmSync(OUT, { recursive: true, force: true });
        await Promise.all(
            LOCALES.map(async (locale) => {
                mkdirSync(join(OUT, locale), { recursive: true });
                const context = await browser.newContext({
                    viewport: { width: 1820, height: 1000 },
                    deviceScaleFactor: 2,
                    serviceWorkers: 'block',
                });
                const page = await context.newPage();
                page.on('pageerror', (error) => errors.push(error.message));
                const studio = await context.newPage();
                await page.goto(`${url}artboards/story.html?all=passage&lang=${locale}`);
                await page.waitForSelector('[data-image]');
                await page.evaluate(() => document.fonts.ready);
                for (const frame of await page.locator('[data-image]:not([data-image$="-short"])').all()) {
                    const name = await frame.getAttribute('data-image');
                    const png = await frame.screenshot({ animations: 'disabled', omitBackground: true });
                    await writeWebp(studio, join(OUT, locale, `${name}.webp`), png);
                    console.log(`docs/images/passage/${locale}/${name}.webp`);
                }
            }),
        );
    } finally {
        await browser.close();
        await server?.close();
        rmSync(site, { recursive: true, force: true });
    }
    if (errors.length > 0) {
        throw new Error(`The pages reported errors:\n${errors.join('\n')}`);
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
