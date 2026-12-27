/**
 * Makes the images of the README in the system Chrome: `npx tsx scripts/make-screenshots.ts`.
 * The images are committed; run it again when the game, an end card or the wall of fame looks different.
 *
 * The games are the simulator's: a seeded bot and a stopped clock, so the same code gives the same images. The player on
 * the wall exists only here: the page's requests for the real ones are answered by this script.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { type Browser, type BrowserContextOptions, chromium, type Page } from 'playwright';
import { build, preview } from 'vite';
import { BALANCE } from '../src/core/data/balance';
import { ERA_IDS } from '../src/core/types';
import { arriveAtEnding, arriveInEra } from '../src/ui/debug/cheats';
import { END_CARD_DESIGNS, END_CARD_FORMATS, type EndCardFormat } from '../src/ui/lib/end-card';
import { WALL_DATA, WALL_FORM_FIELDS, type WallEntry } from '../src/ui/lib/wall';
import { STORAGE_KEYS } from '../src/ui/storage';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = resolve(ROOT, 'docs/images');
const NAME = 'MrSweeter';
const DATE = Date.UTC(2026, 11, 27, 12);
const SEED = 1;
const WEBP_QUALITY = 0.9;
/** Less high than the others: nobody has played yet, so the console is empty. */
const GAME = { viewport: { width: 1280, height: 720 } };
/** The era that presents the game. The nine others share a sheet. */
const MAIN_ERA = 4;
const DESKTOP = { viewport: { width: 1280, height: 860 } };
const PHONE = { viewport: { width: 393, height: 660 }, hasTouch: true, isMobile: true };
/** The end card on the wall. */
const WALL_CARD = 'landscape-tower';

const errors: string[] = [];

/** The seconds before the ending: the game itself has to reach it, to open the end screen. */
function saveBeforeEnding(): string {
    const state = arriveAtEnding(SEED, DATE);
    state.singularityAt = null;
    state.ending = null;
    state.critical = null;
    state.money = BALANCE.singularityCost;
    state.lore = state.lore.filter((id) => id !== 's_hello' && id !== 'p_reveal');
    return JSON.stringify(state);
}

async function openPage(browser: Browser, options: BrowserContextOptions): Promise<Page> {
    const context = await browser.newContext({
        ...options,
        deviceScaleFactor: 2,
        locale: 'en-US',
        timezoneId: 'UTC',
        reducedMotion: 'reduce',
        serviceWorkers: 'block',
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    await page.clock.install({ time: DATE });
    await page.clock.pauseAt(DATE + 1000);
    return page;
}

async function openGame(browser: Browser, url: string, options: BrowserContextOptions, save: string): Promise<Page> {
    const page = await openPage(browser, options);
    await page.addInitScript(
        (items) => {
            for (const [key, value] of items) {
                localStorage.setItem(key, value);
            }
        },
        Object.entries({ [STORAGE_KEYS.save]: save, [STORAGE_KEYS.playerName]: NAME }),
    );
    await page.goto(url);
    await page.waitForSelector('button.code-run');
    return page;
}

/** The game on its end screen. */
async function openEnding(browser: Browser, url: string, options: BrowserContextOptions): Promise<Page> {
    const page = await openGame(browser, url, options, saveBeforeEnding());
    // On a phone, the button is in an area that isn't on screen.
    await page.locator('section.goal button.btn-primary').dispatchEvent('click');
    await page.waitForSelector('.celebration-ending');
    return page;
}

const openCardDialog = (page: Page) => page.locator('.celebration .wall-card .btn-primary').click();

async function main(): Promise<void> {
    const site = mkdtempSync(join(tmpdir(), 'code-architect-site-'));
    const browser = await chromium.launch({ channel: 'chrome' });
    let server: Awaited<ReturnType<typeof preview>> | undefined;
    try {
        // The real build: the dev server shows the debug button.
        await build({ root: ROOT, mode: 'game', logLevel: 'error', build: { outDir: site, emptyOutDir: true } });
        server = await preview({ root: ROOT, build: { outDir: site }, logLevel: 'error' });
        const url = server.resolvedUrls?.local[0];
        if (!url) {
            throw new Error('The preview server has no address.');
        }

        rmSync(OUT, { recursive: true, force: true });
        mkdirSync(join(OUT, 'cards'), { recursive: true });
        const studio = await browser.newPage();

        /** Chrome writes the WebP. Transparent corners stay transparent. */
        const save = async (name: string, png: Buffer) => {
            const webp = await studio.evaluate(
                async ({ source, quality }) => {
                    const image = new Image();
                    image.src = source;
                    await image.decode();
                    const canvas = document.createElement('canvas');
                    canvas.width = image.naturalWidth;
                    canvas.height = image.naturalHeight;
                    canvas.getContext('2d')?.drawImage(image, 0, 0);
                    return canvas.toDataURL('image/webp', quality);
                },
                { source: dataUrl(png), quality: WEBP_QUALITY },
            );
            writeFileSync(join(OUT, `${name}.webp`), fromDataUrl(webp));
            console.log(`docs/images/${name}.webp`);
        };
        const shoot = async (name: string, page: Page) => {
            // Nothing looks hovered.
            await page.mouse.move(0, 0);
            await save(name, await page.screenshot({ animations: 'disabled' }));
        };

        const sheet = async (name: string, images: Buffer[], columns: number, width: number) => {
            const tiles = images.map((png) => `<img src="${dataUrl(png)}" style="display:block;width:100%">`).join('');
            await studio.setViewportSize({ width, height: 100 });
            await studio.setContent(
                `<body style="margin:0"><main style="display:grid;grid-template-columns:repeat(${columns},1fr);gap:16px">${tiles}</main></body>`,
            );
            await save(name, await studio.locator('main').screenshot({ omitBackground: true }));
        };

        const eras: Buffer[] = [];
        for (const era of ERA_IDS) {
            const game = await openGame(browser, url, GAME, JSON.stringify(arriveInEra(era, SEED, DATE)));
            if (era === MAIN_ERA) {
                await shoot('game', game);
            } else {
                eras.push(await game.screenshot({ animations: 'disabled' }));
            }
            await game.context().close();
        }
        await sheet('eras', eras, 3, 2400);

        const desktop = await openEnding(browser, url, DESKTOP);
        await shoot('end-screen', desktop);
        await openCardDialog(desktop);
        await shoot('card-dialog', desktop);
        const cards = new Map<string, Buffer>();
        for (const format of END_CARD_FORMATS) {
            for (const design of END_CARD_DESIGNS) {
                await desktop.locator('dialog select').first().selectOption(design);
                await desktop.locator('dialog select').last().selectOption(format);
                const png = await desktop
                    .locator('dialog canvas')
                    .evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
                cards.set(`${format}-${design}`, fromDataUrl(png));
                await save(`cards/${format}-${design}`, fromDataUrl(png));
            }
        }
        const form = new URL((await desktop.locator('dialog a.btn').getAttribute('href')) ?? '');
        const entry: WallEntry = { issue: 1, ...JSON.parse(form.searchParams.get(WALL_FORM_FIELDS.entry) ?? '') };

        const inFormat = (format: EndCardFormat) =>
            END_CARD_DESIGNS.flatMap((design) => cards.get(`${format}-${design}`) ?? []);
        await sheet('cards-landscape', inFormat('landscape'), 2, 1600);
        await sheet('cards-portrait', inFormat('portrait'), 6, 1600);

        const phone = await openEnding(browser, url, PHONE);
        await shoot('phone-end', phone);
        await phone.locator('.celebration').evaluate((screen) => screen.scrollTo(0, screen.scrollHeight));
        await shoot('phone-end-scrolled', phone);
        await openCardDialog(phone);
        await shoot('phone-card', phone);

        const wall = await openPage(browser, DESKTOP);
        const headers = { 'access-control-allow-origin': '*' };
        await wall.route(`${WALL_DATA}/**`, (route) =>
            route.request().url().endsWith('/entries.json')
                ? route.fulfill({ json: [entry], headers })
                : route.fulfill({ body: cards.get(WALL_CARD), contentType: 'image/png', headers }),
        );
        await wall.goto(`${url}wall/`);
        await wall.locator('.wall-row').click();
        await wall.locator('img.wall-card').evaluate((image) => (image as HTMLImageElement).decode());
        await shoot('wall-sphere', wall);
        await wall.locator('.wall-views button').last().click();
        await shoot('wall-cards', wall);
    } finally {
        await browser.close();
        await server?.close();
        rmSync(site, { recursive: true, force: true });
    }
    if (errors.length > 0) {
        throw new Error(`The pages reported errors:\n${errors.join('\n')}`);
    }
}

function dataUrl(png: Buffer): string {
    return `data:image/png;base64,${png.toString('base64')}`;
}

function fromDataUrl(url: string): Buffer {
    return Buffer.from(url.split(',')[1] ?? '', 'base64');
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
