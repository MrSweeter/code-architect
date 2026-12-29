/**
 * Checks the phone layout in the system Chrome: `npm run play:phone -- [--out=dir]`. Every era and language,
 * with the instructions open: the list keeps its room, the folded parts stay small and no text is cut, and an incident
 * keeps its fix button in sight. Then, in one era: a release to ship, an anomaly to patch, a new line of the story, a
 * reset, a branch checked out, the end card, and the phone on its side.
 * The games are the simulator's, seeded, with a stopped clock.
 */
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { type Browser, chromium, type Page } from 'playwright';
import { build, preview } from 'vite';
import { BALANCE } from '../src/core/data/balance';
import { LORE } from '../src/core/data/lore';
import { collectingContext } from '../src/core/engine/context';
import { spawnCritical } from '../src/core/engine/criticals';
import { createSeededRng } from '../src/core/rng';
import { ERA_IDS, type EraId, type GameState, type LoreId } from '../src/core/types';
import { fr } from '../src/i18n/messages/fr';
import { arriveInEra, makeShippable } from '../src/ui/debug/cheats';
import { DESIGN_IDS } from '../src/ui/designs';
import { STORAGE_KEYS } from '../src/ui/storage';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = process.argv.find((arg) => arg.startsWith('--out='))?.slice(6) ?? '/tmp/ui-phone';
/** An iPhone, between the bars of its browser. */
const PHONE = { viewport: { width: 393, height: 660 }, hasTouch: true, isMobile: true };
/** Set in the child processes that play a game, see `arrive`. */
const PLAY = process.argv.find((arg) => arg.startsWith('--play='))?.slice(7);
/** Games played at once: enough to be quick, without taking every core. */
const PLAYERS = 4;
/** The one whose moments are checked: it has criticals, a third currency, and a DDoS that locks RAM. */
const MOMENTS_ERA: EraId = 7;
/** About the widest a counter gets: an era starts with small ones, and ends with these. */
const WIDEST = 888_888;
/** The design chosen on a wide screen: a phone shows Classic all the same. */
const CHOSEN_DESIGN = 'desk';
const DESKTOP = { width: 1280, height: 860 };
/** Every random draw while an anomaly is awaited: low enough for one to strike, too high for a critical. */
const ANOMALY_LUCK = 2e-4;
const LANDSCAPE = { width: 734, height: 340 };
const LOCALES = ['en', 'fr'];
const DATE = Date.UTC(2026, 11, 27, 12);
const SEED = 1;
/** The least share of the screen the list of instructions keeps, and the most px of the folded parts. */
const LIST_SHARE = 0.4;
const STATUS_MAX = 66;
const GOAL_MAX = 56;

/** The save of a player entering `era`, without the anomalies, which rightly take room from the list. */
function arrivalSave(era: EraId): string {
    return JSON.stringify({ ...arriveInEra(era, SEED, DATE), anomalies: [], critical: null });
}

/** The same player late in the era. */
function lateSave(save: string): string {
    const state = JSON.parse(save) as GameState;
    return JSON.stringify({ ...state, commits: WIDEST, stars: WIDEST, qubits: WIDEST });
}

/** Plays the game of an era in a process of its own: a late era takes seconds, so a few run side by side. */
async function arrive(era: EraId): Promise<string> {
    const args = [...process.execArgv, fileURLToPath(import.meta.url), `--play=${era}`];
    return (await promisify(execFile)(process.execPath, args, { maxBuffer: 2 ** 24 })).stdout;
}

async function openShop(browser: Browser, url: string, storage: Record<string, string>, luck?: number): Promise<Page> {
    const context = await browser.newContext({
        ...PHONE,
        deviceScaleFactor: 2,
        reducedMotion: 'reduce',
        serviceWorkers: 'block',
    });
    // tsx wraps the functions it sends to the page in this helper.
    await context.addInitScript('window.__name = (fn) => fn;');
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    if (luck !== undefined) {
        // Before the game loads: it keeps a reference to Math.random.
        await page.addInitScript(`Math.random = () => ${luck};`);
    }
    await page.clock.install({ time: DATE });
    await page.clock.pauseAt(DATE + 1000);
    await page.addInitScript((items) => {
        for (const [key, value] of items) {
            localStorage.setItem(key, value);
        }
    }, Object.entries(storage));
    await page.goto(url);
    if (await page.locator('.story').isVisible()) {
        // A new game opens on its story.
        await page.locator('.story .btn-primary').tap();
    }
    await page.locator('.bottom-nav-item').nth(1).tap();
    return page;
}

/** What is wrong with the folded shop, in words. */
function faults(page: Page): Promise<string[]> {
    return page.evaluate(
        ({ listShare, statusMax, goalMax }) => {
            const found: string[] = [];
            const height = (selector: string) => document.querySelector(selector)?.getBoundingClientRect().height ?? 0;
            const list = (height('.panel-body') - height('.buy-amount-bar')) / window.innerHeight;
            if (list < listShare) {
                found.push(`the list has ${Math.round(list * 100)} % of the screen`);
            }
            if (height('.status-bar') > statusMax) {
                found.push(`the status bar is ${Math.round(height('.status-bar'))} px high`);
            }
            if (height('.goal') > goalMax) {
                found.push(`the goal card is ${Math.round(height('.goal'))} px high`);
            }
            // The terminal of Era 1 has no meter.
            const meter = document.querySelector<HTMLElement>('.goal .meter');
            if (meter?.offsetParent === null && document.querySelector('[data-era="1"]') === null) {
                found.push('the goal card has no meter');
            }
            const texts =
                '.nav-label, .brand-era, .stat-value, .stat-label, .goal .card-title, .goal-progress, .goal .btn code';
            for (const element of document.querySelectorAll<HTMLElement>(texts)) {
                if (element.offsetParent !== null && element.scrollWidth > element.clientWidth + 1) {
                    found.push(`"${element.textContent?.trim()}" is cut`);
                }
            }
            return found;
        },
        { listShare: LIST_SHARE, statusMax: STATUS_MAX, goalMax: GOAL_MAX },
    );
}

/** Each folded part opens with a tap and folds back. */
async function foldFaults(page: Page): Promise<string[]> {
    const found: string[] = [];
    for (const part of ['.status-bar', '.goal']) {
        const toggle = page.locator(`${part} .fold-toggle`);
        const box = page.locator(part);
        const folded = (await box.boundingBox())?.height ?? 0;
        await toggle.tap({ position: { x: 8, y: 8 } });
        if (((await box.boundingBox())?.height ?? 0) <= folded) {
            found.push(`${part} does not open`);
        }
        await toggle.tap({ position: { x: 8, y: 8 } });
        if ((await box.boundingBox())?.height !== folded) {
            found.push(`${part} does not fold back`);
        }
    }
    return found;
}

/** The fix button of an incident stays in sight, however the phone is held: only the fix brings production back. */
async function incidentFaults(browser: Browser, url: string, era: EraId, save: string): Promise<string[]> {
    const state = JSON.parse(save) as GameState;
    spawnCritical(state, collectingContext(createSeededRng(SEED)));
    const page = await openShop(browser, url, {
        [STORAGE_KEYS.save]: JSON.stringify(state),
        [STORAGE_KEYS.locale]: 'fr',
    });
    const found: string[] = [];
    for (const [side, size] of Object.entries({ upright: PHONE.viewport, landscape: LANDSCAPE })) {
        await page.setViewportSize(size);
        const name = `incident-${String(era).padStart(2, '0')}-${side}`;
        await page.screenshot({ path: join(OUT, `${name}.png`), animations: 'disabled' });
        const hidden = await page.evaluate(() => {
            const button = document.querySelector('.incident-fix')?.getBoundingClientRect();
            const sheet = document.querySelector('.console')?.getBoundingClientRect();
            return button && sheet ? Math.ceil(Math.max(button.bottom - sheet.bottom, sheet.top - button.top)) : null;
        });
        if (hidden === null || hidden > 0) {
            found.push(`${name}: the fix button is ${hidden === null ? 'missing' : `${hidden} px out of sight`}`);
        }
    }
    await page.context().close();
    return found;
}

/** What the phone does in the moments that change its layout. */
async function momentFaults(browser: Browser, url: string, save: string): Promise<string[]> {
    const ctx = collectingContext(createSeededRng(SEED));
    const shoot = (page: Page, name: string) =>
        page.screenshot({ path: join(OUT, `${name}.png`), animations: 'disabled' });
    const moment = async (
        name: string,
        change: (state: GameState) => void,
        check: (page: Page) => Promise<boolean>,
        luck?: number,
    ) => {
        const state = JSON.parse(save) as GameState;
        change(state);
        const storage = {
            [STORAGE_KEYS.save]: JSON.stringify(state),
            [STORAGE_KEYS.design]: CHOSEN_DESIGN,
            [STORAGE_KEYS.locale]: 'fr',
        };
        const page = await openShop(browser, url, storage, luck);
        await shoot(page, name);
        const passed = await check(page);
        await page.context().close();
        return passed ? [] : [`${name} fails`];
    };
    const same = () => {};
    const found = await Promise.all([
        moment(
            'ready',
            (state) => makeShippable(state, ctx),
            async (page) => {
                // Its command stands where the meter was.
                const fits = (await faults(page)).every((fault) => fault.includes('meter'));
                await page.locator('.goal .btn-primary').tap();
                // The story screen: whole, with its button in reach, then gone.
                const button = page.locator('.story .btn-primary');
                await button.waitFor();
                await shoot(page, 'story');
                const box = await button.boundingBox();
                const inReach = box !== null && box.y + box.height <= PHONE.viewport.height;
                // On its side too, all of it is in sight without scrolling.
                await page.setViewportSize(LANDSCAPE);
                await page.locator('.story-short').waitFor();
                await shoot(page, 'story-landscape');
                const covered = await page.evaluate(() => {
                    const footer = document.querySelector('.story-footer')?.getBoundingClientRect().top ?? 0;
                    const words = document.querySelectorAll('.story-voice, .story-latest');
                    return [...words].some((line) => line.getBoundingClientRect().bottom > footer);
                });
                await page.setViewportSize(PHONE.viewport);
                await page.locator('.story-phone').waitFor();
                await button.tap();
                return fits && inReach && !covered && (await page.locator('.story').count()) === 0;
            },
        ),
        moment(
            'anomaly',
            same,
            async (page) => {
                // A save keeps no anomaly: one has to strike.
                await page.clock.runFor(3000);
                await shoot(page, 'anomaly');
                const waiting = await page.locator('.anomaly').count();
                await page.locator('.anomaly').first().tap();
                return (await page.locator('.anomaly').count()) === waiting - 1;
            },
            ANOMALY_LUCK,
        ),
        moment(
            'locked-ram',
            same,
            async (page) => {
                await page.clock.runFor(3000);
                await page.locator('.bottom-nav-item').last().tap();
                // The drill of the settings: a save would keep the incident, not the DDoS.
                await page.locator('.card-danger button', { hasText: 'incident' }).tap();
                await shoot(page, 'locked-ram');
                return page.locator('.stat-ram-locked .stat-value').evaluate((value) => {
                    const bar = value.closest('.status-bar');
                    return bar !== null && getComputedStyle(value).color !== getComputedStyle(bar).backgroundColor;
                });
            },
            ANOMALY_LUCK,
        ),
        moment('open', same, async (page) => {
            for (const part of ['.status-bar', '.goal']) {
                await page.locator(`${part} .fold-toggle`).tap({ position: { x: 8, y: 8 } });
            }
            await shoot(page, 'open');
            return (await page.locator('.goal .card-text').isVisible()) && page.locator('.stat-speed').isVisible();
        }),
        moment('landscape', same, async (page) => {
            await page.setViewportSize(LANDSCAPE);
            await shoot(page, 'landscape');
            return page
                .locator('.status-bar')
                .evaluate((bar) => bar.scrollWidth <= bar.clientWidth && bar.clientHeight < 48);
        }),
        moment(
            'new-game-plus',
            (state) => {
                state.ngPlus = 1;
                state.lore.push('p_reveal');
                makeShippable(state, ctx);
            },
            async (page) => {
                await page.locator('.goal .btn-primary').tap();
                // The first ending has fixed the author for good.
                const author = await page.locator('.story-latest b').textContent();
                await shoot(page, 'new-game-plus-story');
                return author === fr.git.log.you;
            },
        ),
        moment('reset', same, async (page) => {
            await page.locator('.bottom-nav-item').last().tap();
            await page.getByRole('button', { name: fr.settings.reset }).tap();
            await page.getByRole('button', { name: fr.common.confirm }).tap();
            await page.locator('.story-at-opening .btn-primary').tap();
            await page.locator('.story').waitFor({ state: 'detached' });
            await shoot(page, 'reset');
            return page.locator('.area-editor').isVisible();
        }),
        moment(
            'pinned-line',
            (state) => {
                // The first anomaly of these kinds unlocks a line of the script, which comes with it.
                const lines: readonly LoreId[] = ['s3_404', 's4_leak', 's5_strangers', 's6_spike'];
                state.lore = state.lore.filter((id) => !lines.includes(id));
            },
            async (page) => {
                await page.clock.runFor(3000);
                await shoot(page, 'pinned-line');
                const patchable = await page.evaluate(() => {
                    const bottom = document.querySelector('.console')?.getBoundingClientRect().bottom ?? 0;
                    const anomaly = document.querySelector('.anomaly')?.getBoundingClientRect();
                    return anomaly !== undefined && anomaly.bottom <= bottom;
                });
                while ((await page.locator('.anomaly').count()) > 0) {
                    await page.locator('.anomaly').first().tap();
                }
                await shoot(page, 'pinned-line-after');
                return patchable && page.locator('.console-pin').isVisible();
            },
            ANOMALY_LUCK,
        ),
        moment(
            'checkout',
            (state) => {
                state.lore = state.lore.filter((id) => LORE[id].branch !== state.era);
                Object.assign(state.upgrades, { gpu_cluster: 1, neural_net: 1, fine_tune: 1 });
            },
            async (page) => {
                const pin = page.locator('.console-pin');
                const button = pin.locator('.console-checkout');
                const inTicker = async (name: string) => {
                    await shoot(page, name);
                    return pin.evaluate((line) => {
                        const box = line.closest('.console')?.getBoundingClientRect();
                        const words = line.querySelector('p');
                        const { left, right } = line.querySelector('.console-checkout')?.getBoundingClientRect() ?? {};
                        return (
                            box !== undefined &&
                            words !== null &&
                            left !== undefined &&
                            right !== undefined &&
                            // Two words a line at least beside the button.
                            words.clientWidth >= 130 &&
                            words.getBoundingClientRect().right <= left &&
                            right <= box.right
                        );
                    });
                };
                await page.clock.runFor(1000);
                await button.waitFor();
                const offered = await inTicker('checkout');
                const before = await page.locator('.area-editor').textContent();
                await button.tap();
                const switched = await inTicker('checkout-after');
                const changed = (await page.locator('.area-editor').textContent()) !== before;
                await page.locator('.console-toggle').tap();
                await shoot(page, 'checkout-open');
                const both = await pin.locator('button:visible').count();
                await button.tap();
                const back = (await button.textContent()) === 'git checkout rust';
                await pin.locator('button').first().tap();
                return offered && switched && changed && both === 2 && back && (await button.count()) === 0;
            },
        ),
        moment(
            'unread',
            (state) => {
                state.loreUnread = state.lore.filter((id) => LORE[id].voice === 'prev').slice(-1);
            },
            async (page) => {
                const git = page.locator('.bottom-nav-item').nth(2);
                const dot = git.locator('.tab-badge');
                await page.locator('.console-toggle').tap();
                await git.tap();
                const seen = page.locator('.git-log li').first();
                await seen.evaluate((commit) => commit.scrollIntoView());
                // An observer answers with the next frames, which the stopped clock does not hold.
                await page.waitForTimeout(300);
                const waits = await dot.isVisible();
                await page.locator('.console-toggle').tap();
                await dot.waitFor({ state: 'detached' });
                return waits;
            },
        ),
        moment(
            'end-card',
            (state) => {
                state.singularityAt = state.time;
            },
            async (page) => {
                await page.locator('.bottom-nav-item').nth(2).tap();
                await page.locator('.wall-card .btn-primary').tap();
                await page.locator('.end-card-dialog canvas').waitFor();
                await shoot(page, 'end-card');
                // It stands above the page, but still takes its colours and font from the design.
                return page.locator('.end-card-dialog').evaluate((dialog) => {
                    const { backgroundColor, fontFamily } = getComputedStyle(dialog);
                    const screen = document.querySelector('.screen');
                    return (
                        backgroundColor !== 'rgba(0, 0, 0, 0)' &&
                        screen !== null &&
                        fontFamily === getComputedStyle(screen).fontFamily
                    );
                });
            },
        ),
        moment('design', same, async (page) => {
            const design = await page.locator('.screen').getAttribute('data-design');
            await page.locator('.bottom-nav-item').last().tap();
            const offered = await page.locator('.field-design').isVisible();
            await shoot(page, 'settings');
            await page.setViewportSize(DESKTOP);
            await page.locator(`.screen[data-design="${CHOSEN_DESIGN}"] .field-design`).waitFor({ timeout: 2000 });
            for (const id of DESIGN_IDS) {
                await page.locator('.field-design select').selectOption(id);
                await shoot(page, `desktop-${id}`);
            }
            const folds = await page.locator('.goal .fold-toggle').isVisible();
            await page.setViewportSize(PHONE.viewport);
            await page.locator('.screen[data-design="classic"] .bottom-nav').waitFor();
            return design === 'classic' && !offered && !folds;
        }),
    ]);
    return found.flat();
}

async function main(): Promise<void> {
    const site = mkdtempSync(join(tmpdir(), 'code-architect-phone-'));
    mkdirSync(OUT, { recursive: true });
    const browser = await chromium.launch({ channel: 'chrome' });
    let server: Awaited<ReturnType<typeof preview>> | undefined;
    const failures: string[] = [];
    try {
        // The real build: the dev server shows the debug button.
        await build({ root: ROOT, mode: 'game', logLevel: 'error', build: { outDir: site, emptyOutDir: true } });
        server = await preview({ root: ROOT, build: { outDir: site }, logLevel: 'error' });
        const url = server.resolvedUrls?.local[0];
        if (!url) {
            throw new Error('The preview server has no address.');
        }
        const saves: Promise<string>[] = [];
        for (const [index, era] of ERA_IDS.entries()) {
            // Each waits for the one PLAYERS places before it.
            const before = saves[index - PLAYERS] ?? Promise.resolve('');
            saves.push(before.then(() => arrive(era)));
        }
        for (const [index, arriving] of saves.entries()) {
            const era = ERA_IDS[index];
            const save = await arriving;
            const cases = LOCALES.flatMap((locale) => [
                { name: locale, locale, save },
                { name: `${locale}-late`, locale, save: lateSave(save) },
            ]);
            const incident = era !== undefined && era >= BALANCE.criticalFirstEra;
            const results = await Promise.all([
                ...(incident ? [incidentFaults(browser, url, era, save)] : []),
                ...cases.map(async ({ name: suffix, locale, save: played }) => {
                    const name = `era-${String(era).padStart(2, '0')}-${suffix}`;
                    const page = await openShop(browser, url, {
                        [STORAGE_KEYS.save]: played,
                        [STORAGE_KEYS.locale]: locale,
                    });
                    await page.screenshot({ path: join(OUT, `${name}.png`), animations: 'disabled' });
                    const found = [...(await faults(page)), ...(await foldFaults(page))];
                    await page.context().close();
                    return found.map((fault) => `${name}: ${fault}`);
                }),
            ]);
            failures.push(...results.flat());
            if (era === MOMENTS_ERA) {
                failures.push(...(await momentFaults(browser, url, save)));
            }
        }
    } finally {
        await browser.close();
        await server?.close();
        rmSync(site, { recursive: true, force: true });
    }
    console.log(`Screenshots in ${OUT}`);
    if (failures.length > 0) {
        console.error(`${failures.join('\n')}\nFAIL`);
        process.exitCode = 1;
        return;
    }
    console.log('PASS');
}

if (PLAY) {
    process.stdout.write(arrivalSave(Number(PLAY) as EraId));
} else {
    main().catch((error) => {
        console.error(error);
        process.exit(1);
    });
}
