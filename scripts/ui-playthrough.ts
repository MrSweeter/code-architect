/**
 * Plays the real game UI from a fresh start to the ending with the simulator's `active` bot decisions,
 * time driven by Playwright's fake clock. Usage: `npm run play:ui -- [--until-era=N] [--out=dir]`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, type Page } from 'playwright';
import { createServer } from 'vite';
import { collectingContext } from '../src/core/engine/context';
import { refactor } from '../src/core/engine/prestige';
import { createSeededRng } from '../src/core/rng';
import { deserializeState } from '../src/core/save/save';
import type { GameState } from '../src/core/types';
import { ERA_IDS, SKILL_IDS } from '../src/core/types';
import { fr } from '../src/i18n/messages/fr';
import { PROFILES, savingForGoal, shipGoals, shouldRefactor, spendCommits, spendMoney } from '../src/sim/policy';
import { DESIGN_IDS } from '../src/ui/designs';
import { STORAGE_KEYS } from '../src/ui/storage';
import { storyFaults } from './ui-story';

const OUT = process.argv.find((a) => a.startsWith('--out='))?.slice(6) ?? '/tmp/ui-play';
const UNTIL = Number(process.argv.find((a) => a.startsWith('--until-era='))?.slice(12) ?? 99);
const T0 = 1_800_000_000_000;
const policy = PROFILES.active;
mkdirSync(OUT, { recursive: true });

const logLines: string[] = [];
function log(message: string): void {
    const line = `[${new Date().toISOString().slice(11, 19)}] ${message}`;
    logLines.push(line);
    console.log(line);
}
const hms = (s: number) =>
    `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;

/** An autoclicker a player ran, word for word. */
const AUTOCLICKER = `
// Stop any loop that's already running
if (typeof loopId !== 'undefined') clearInterval(loopId);
clearInterval(window.spaceLoop);

window.spaceLoop = setInterval(() => {
  document.dispatchEvent(new KeyboardEvent('keydown', {
    key: ' ',
    code: 'Space',
    keyCode: 32,
    which: 32,
    bubbles: true,
    cancelable: true
  }));
}, 1); // milliseconds between presses
`;

type Action =
    | { t: 'buy'; id: string }
    | { t: 'skill'; id: string }
    | { t: 'refactor' }
    | { t: 'rewrite'; id: string }
    | { t: 'ship' };

/** Replays one bot visit on a clone of the real state to learn which clicks to make. */
function plan(state: GameState, rng: () => number): Action[] {
    const ctx = collectingContext(rng);
    const actions: Action[] = [];
    const flush = () => {
        for (const e of ctx.events) {
            if (e.type === 'purchase') {
                const t = (SKILL_IDS as readonly string[]).includes(e.target) ? 'skill' : 'buy';
                actions.push({ t, id: e.target });
            } else if (e.type === 'refactor') {
                actions.push({ t: 'refactor' });
            } else if (e.type === 'released' || e.type === 'singularity') {
                actions.push({ t: 'ship' });
            } else if (e.type === 'rewrite') {
                actions.push({ t: 'rewrite', id: e.constant });
            }
        }
        ctx.events.length = 0;
    };
    shipGoals(state, ctx);
    flush();
    if (!savingForGoal(state)) {
        spendMoney(state, ctx);
        if (shouldRefactor(state, policy)) {
            refactor(state, ctx);
            spendCommits(state, ctx, policy);
            spendMoney(state, ctx);
        }
        flush();
        shipGoals(state, ctx);
        flush();
    }
    return actions;
}

/**
 * Freezes the page's clock half a second after its own now: a cold dev server can take longer than that
 * to load, and the clock refuses to pause in its past. Later steps only move it forward from here.
 */
async function pauseSoon(page: Page): Promise<void> {
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
}

/** The story screen in front of the game, if there is one: a new game, a release and the first ending have theirs. */
async function closeStory(page: Page): Promise<void> {
    await page.evaluate(async () => {
        document.querySelector<HTMLButtonElement>('.story button.btn-primary')?.click();
        for (let j = 0; j < 8; j++) {
            await Promise.resolve();
        }
    });
}

/** The opening of a new game, on a page whose clock runs: gone before anything is measured or pressed. */
async function closeOpening(page: Page): Promise<void> {
    await closeStory(page);
    await page.locator('.story').waitFor({ state: 'detached' });
}

/** Clicks the actions in the page; returns how many could not be done. */
async function perform(page: Page, actions: Action[]): Promise<number> {
    return page.evaluate(async (acts) => {
        const settle = async () => {
            for (let i = 0; i < 4; i++) {
                await Promise.resolve();
            }
        };
        const tabs = [...document.querySelectorAll<HTMLButtonElement>('div.tabs button.tab')];
        const current = () => tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
        const go = async (i: number) => {
            if (current() !== i) {
                tabs[i]?.click();
                await settle();
            }
        };
        // A blocked row still takes the click, to answer with what it lacks.
        const blocked = (btn: HTMLButtonElement) => btn.disabled || btn.getAttribute('aria-disabled') === 'true';
        let failed = 0;
        for (const a of acts) {
            if (a.t === 'buy') {
                await go(0);
                const ul = document.querySelector(`li[data-upgrade="${a.id}"]`)?.closest('ul');
                if (ul?.hidden) {
                    ul.parentElement?.querySelector<HTMLButtonElement>('button.shop-era-toggle')?.click();
                    await settle();
                }
                const btn = document.querySelector<HTMLButtonElement>(
                    `li[data-upgrade="${a.id}"] button.upgrade-button`,
                );
                if (!btn || blocked(btn)) {
                    failed++;
                } else {
                    btn.click();
                }
            } else if (a.t === 'skill') {
                await go(1);
                const btn = document.querySelector<HTMLButtonElement>(`li[data-skill="${a.id}"] button.skill-button`);
                if (!btn || blocked(btn)) {
                    failed++;
                } else {
                    btn.click();
                }
            } else if (a.t === 'refactor') {
                await go(1);
                document.querySelector<HTMLButtonElement>('section.refactor button.btn-primary')?.click();
                await settle();
                const ok = document.querySelector<HTMLButtonElement>('section.refactor .button-row button.btn-primary');
                if (!ok) {
                    failed++;
                } else {
                    ok.click();
                }
            } else if (a.t === 'rewrite') {
                await go(0);
                const btn = document.querySelector<HTMLButtonElement>(`li[data-rewrite="${a.id}"] button`);
                if (!btn || btn.disabled) {
                    failed++;
                } else {
                    btn.click();
                }
            }
            await settle();
        }
        return failed;
    }, actions);
}

/** The game as it would be saved now. */
async function readGame(page: Page): Promise<GameState> {
    const json = await page.evaluate((key) => {
        window.dispatchEvent(new Event('pagehide'));
        return localStorage.getItem(key);
    }, STORAGE_KEYS.save);
    return deserializeState(json as string, T0);
}

/** Runs the autoclicker for a second of the page's clock: the presses it made, and the runs the game counted. */
async function autoclick(page: Page): Promise<{ presses: number; runs: number; acted: boolean }> {
    const before = await readGame(page);
    await page.evaluate(() => {
        document.addEventListener('keydown', () => {
            document.body.dataset.presses = String(Number(document.body.dataset.presses ?? 0) + 1);
        });
    });
    await page.evaluate(AUTOCLICKER);
    await page.clock.runFor(1000);
    await page.evaluate('clearInterval(window.spaceLoop)');
    const presses = Number(await page.evaluate(() => document.body.dataset.presses ?? 0));
    const after = await readGame(page);
    return {
        presses,
        runs: after.stats.manualRuns - before.stats.manualRuns,
        acted: after.lastActionAt !== before.lastActionAt,
    };
}

/** What is wrong with the answer of a game that scripts may not play, in words. */
async function scriptFaults(page: Page): Promise<string[]> {
    const found: string[] = [];
    const { presses, runs, acted } = await autoclick(page);
    log(`CHECK8 autoclicker: ${presses} presses, ${runs} runs counted`);
    if (presses < 500) {
        found.push(`the autoclicker only pressed ${presses} times`);
    }
    if (runs !== 0 || acted) {
        found.push(`the autoclicker played: ${runs} runs`);
    }
    const runsAfter = async (act: () => Promise<unknown>) => {
        const before = (await readGame(page)).stats.manualRuns;
        await act();
        return (await readGame(page)).stats.manualRuns - before;
    };
    const line = page.locator('button.code-run');
    if ((await runsAfter(() => line.evaluate((button) => (button as HTMLElement).click()))) !== 0) {
        found.push('a scripted click counted as a run');
    }
    // The offline page is in French by then.
    const answers = await page.locator('li.log-line', { hasText: fr.console.scriptRefused }).count();
    if (answers !== 1) {
        found.push(`the console answered the scripts ${answers} times`);
    }
    if ((await runsAfter(() => page.keyboard.press('Space'))) !== 1) {
        found.push("the player's Space did not run");
    }
    if ((await runsAfter(() => line.click())) !== 1) {
        found.push("the player's click did not run");
    }
    return found;
}

/** Where the number of a keyboard run() shows: always in the editor, even with its line scrolled away. */
async function runNumberFaults(page: Page): Promise<string[]> {
    const found: string[] = [];
    const size = page.viewportSize();
    // A small laptop: low enough for the script to scroll.
    await page.setViewportSize({ width: 1280, height: 720 });
    // The numbers of one press, against the box they must start in.
    const press = async (box: string, slack: number) => {
        const before = await page.locator('.floater').count();
        await page.keyboard.press('Space');
        return page.evaluate(
            ({ before, box, slack }) => {
                const screen = document.querySelector('.screen')?.getBoundingClientRect();
                const area = document.querySelector(box)?.getBoundingClientRect();
                const added = [...document.querySelectorAll<HTMLElement>('.floater')].slice(before);
                return (
                    screen !== undefined &&
                    area !== undefined &&
                    added.length > 0 &&
                    added.every((floater) => {
                        const x = screen.left + Number.parseFloat(floater.style.left);
                        const y = screen.top + Number.parseFloat(floater.style.top);
                        return (
                            x >= area.left - slack &&
                            x <= area.right + slack &&
                            y >= area.top - slack &&
                            y <= area.bottom + slack
                        );
                    })
                );
            },
            { before, box, slack },
        );
    };
    await page.locator('div.tabs button.tab').nth(2).click();
    const design = page.locator('.field-design select');
    const chosen = await design.inputValue();
    for (const id of DESIGN_IDS) {
        await design.selectOption(id);
        // Off the list, which keeps the keys to itself.
        await design.blur();
        await page.locator('.code-run').evaluate((line) => line.scrollIntoView({ block: 'center' }));
        if (!(await press('.code', 0))) {
            found.push(`${id}: the number of a visible run() is not in the editor`);
        }
        let hidden = 0;
        for (const end of ['top', 'bottom']) {
            const away = await page.locator('.code').evaluate((pane, side) => {
                pane.scrollTop = side === 'top' ? 0 : pane.scrollHeight;
                const box = pane.getBoundingClientRect();
                const line = pane.querySelector('.code-run')?.getBoundingClientRect();
                return line !== undefined && (line.bottom <= box.top || line.top >= box.bottom);
            }, end);
            if (!away) {
                continue;
            }
            hidden++;
            if (!(await press('.code', 0))) {
                found.push(`${id}: the number of run() leaves the editor scrolled to the ${end}`);
            }
            await page.screenshot({ path: `${OUT}/run-number-${id}-${end}.png` });
            // Reached with Tab, the line is a button that presses itself.
            await page.keyboard.press('Tab');
            await page.locator('.code-run').evaluate((line) => (line as HTMLElement).focus({ preventScroll: true }));
            if (!(await press('.code', 0))) {
                found.push(`${id}: the number of a focused run() leaves the editor scrolled to the ${end}`);
            }
            await page.locator('.code-run').blur();
        }
        if (hidden === 0) {
            found.push(`${id}: the script is too short to scroll run() away`);
        }
        await page.locator('.editor-tab[data-role="library"]').click();
        // The jitter of a number, 12 px.
        if (!(await press('.run-button', 12))) {
            found.push(`${id}: the number is not on the run button of the library`);
        }
        await page.locator('.editor-tab[data-role="main"]').click();
    }
    await design.selectOption(chosen);
    if (size) {
        await page.setViewportSize(size);
    }
    return found;
}

/**
 * The fix button of an incident: only the fix brings production back, so in sight without scrolling, in every era. The
 * texts on red must be opaque too: some eras have a see-through `--bg`.
 */
async function incidentFixFaults(page: Page, home: string): Promise<string[]> {
    const found: string[] = [];
    for (const id of DESIGN_IDS) {
        await page.goto(new URL(`/artboards/${id}.html?only=critical-incident`, home).href);
        await page.waitForSelector('.incident-fix');
        const eras = await page.locator('.screen.incident').evaluateAll((screens) =>
            screens.map((screen) => {
                const button = screen.querySelector('.incident-fix')?.getBoundingClientRect();
                const inSight = ['.incident-card', '.console'].every((selector) => {
                    const box = screen.querySelector(selector)?.getBoundingClientRect();
                    // Half a pixel of slack: the artboards scale the screens down.
                    return button && box && button.top >= box.top - 0.5 && button.bottom <= box.bottom + 0.5;
                });
                const readable = ['.incident-fix', '.incident-badge', '.stat-incident'].every((selector) => {
                    const text = screen.querySelector(selector);
                    return text !== null && !/^rgba|\//.test(getComputedStyle(text).color);
                });
                return { era: screen.getAttribute('data-era'), inSight, readable };
            }),
        );
        if (eras.length !== ERA_IDS.length) {
            found.push(`${id}: ${eras.length} incidents on the artboard`);
        }
        const hidden = eras.filter(({ inSight }) => !inSight).map(({ era }) => era);
        if (hidden.length > 0) {
            found.push(`${id}: the incident fix button is out of sight in Era ${hidden.join(', ')}`);
        }
        const faint = eras.filter(({ readable }) => !readable).map(({ era }) => era);
        if (faint.length > 0) {
            found.push(`${id}: the incident texts on red are see-through in Era ${faint.join(', ')}`);
        }
        await page.screenshot({ path: `${OUT}/incident-${id}.png`, fullPage: true });
    }
    return found;
}

/** The answer to a purchase out of reach, by click then by key: the price and the money blink, then stop. */
async function refusalFaults(page: Page): Promise<string[]> {
    const found: string[] = [];
    await page.locator('div.tabs button.tab').first().click();
    const row = page.locator('[data-upgrade="var_x"]');
    const answers = async () =>
        (await page.locator('.stat-money.stat-refused').count()) + (await page.locator('.upgrade-refused').count());
    // A batch no run can pay at this point, whatever money is left.
    await page.locator('.buy-amount-option').nth(2).click();
    if ((await row.locator('button').getAttribute('aria-disabled')) !== 'true') {
        return ['100 levels of x are not out of reach: nothing to refuse'];
    }
    for (const [name, act] of [
        // Not `click()` of Playwright, which waits for a button that is not aria-disabled.
        ['click', () => row.locator('button').click({ force: true })],
        ['key', () => page.keyboard.press('x')],
    ] as const) {
        await act();
        if ((await answers()) !== 2) {
            found.push(`a refused ${name} does not show the price and the money`);
        }
        await page.screenshot({ path: `${OUT}/refused-${name}.png` });
        await page.clock.runFor(1100);
        if ((await answers()) !== 0) {
            found.push(`the answer to a refused ${name} stays`);
        }
    }
    await page.locator('.buy-amount-option').first().click();
    return found;
}

/**
 * The first screen of a new game, in the designs that frame it: every title whole in its border, run() in sight on a
 * small laptop, and blinking until the first click only. A skill out of reach has the faint colour of the shop rows.
 */
async function terminalFaults(open: () => Promise<Page>, home: string): Promise<string[]> {
    const found: string[] = [];
    for (const id of ['classic', 'desk']) {
        // A game of its own: a page saves on its way out, and the next design would open a started one.
        const page = await open();
        await page.goto(new URL(`/?design=${id}`, home).href);
        await page.waitForSelector('.code-run-new');
        await closeOpening(page);
        const hidden = await page.evaluate(() =>
            ['.status-title', '.editor-title', '.console-title', '.goal > .card-title'].filter((selector) => {
                const title = document.querySelector(selector);
                const box = title?.getBoundingClientRect();
                // The top and the bottom of a title are what its frame could cut.
                return ![2, (box?.height ?? 0) - 2].every(
                    (y) => box && document.elementFromPoint(box.left + box.width / 2, box.top + y) === title,
                );
            }),
        );
        if (hidden.length > 0) {
            found.push(`${id}: ${hidden.join(', ')} cut or covered in Era 1`);
        }
        const inSight = await page.evaluate(() => {
            const run = document.querySelector('.code-run')?.getBoundingClientRect();
            const pane = document.querySelector('.code')?.getBoundingClientRect();
            return run !== undefined && pane !== undefined && run.bottom <= pane.bottom;
        });
        if (!inSight) {
            found.push(`${id}: run() is out of sight in a new game`);
        }
        await page.screenshot({ path: `${OUT}/terminal-${id}.png` });
        await page.locator('.code-run').click();
        if ((await page.locator('.code-run-new').count()) > 0) {
            found.push(`${id}: run() still asks for its first click`);
        }
        const colour = (selector: string) =>
            page
                .locator(selector)
                .first()
                .evaluate((text) => getComputedStyle(text).color);
        const faint = await colour('.upgrade-requires .upgrade-signature');
        await page.locator('div.tabs button.tab').nth(1).click();
        if ((await colour('.skill-funds .skill-name')) !== faint) {
            found.push(`${id}: a skill out of reach looks like one to buy`);
        }
        await page.screenshot({ path: `${OUT}/terminal-${id}-git.png` });
        await page.close();
    }
    return found;
}

/** An instruction whose parent is missing, asked by its key from the Git tab: the shop opens on the parent. */
async function parentFaults(page: Page, home: string): Promise<string[]> {
    await page.goto(new URL('/?design=classic', home).href);
    await page.waitForSelector('.code-run');
    await closeOpening(page);
    const key = await page.locator('[data-upgrade="sleep_time"] button').getAttribute('aria-keyshortcuts');
    await page.locator('div.tabs button.tab').nth(1).click();
    await page.keyboard.press(key ?? '');
    const shown = await page
        .locator('[data-upgrade="while_loop"].upgrade-wanted')
        .evaluate(
            (row) => {
                const box = row.getBoundingClientRect();
                const top = document.querySelector('.buy-amount-bar')?.getBoundingClientRect().bottom ?? 0;
                const bottom = document.querySelector('.panel-body')?.getBoundingClientRect().bottom ?? 0;
                return box.top >= top - 1 && box.bottom <= bottom + 1;
            },
            undefined,
            { timeout: 2000 },
        )
        .catch(() => false);
    await page.screenshot({ path: `${OUT}/refused-parent.png` });
    return shown ? [] : ['the key of an instruction without its parent does not show the parent'];
}

async function main(): Promise<void> {
    const started = Date.now();
    const server = await createServer({ server: { port: 5199, strictPort: false }, logLevel: 'error' });
    await server.listen();
    const url = `${server.resolvedUrls?.local[0] ?? 'http://localhost:5199/'}?design=classic`;
    log(`dev server ${url}`);
    const browser = await chromium.launch({ channel: 'chrome' });
    const errors: string[] = [];
    const watch = (page: Page, tag: string) => {
        page.on('console', (m) => {
            if (m.type() === 'error') {
                errors.push(`[${tag}] console: ${m.text()}`);
            }
        });
        page.on('pageerror', (e) => errors.push(`[${tag}] pageerror: ${e.message}`));
    };
    const options = { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' as const, locale: 'en-US' };
    const shim = 'window.__name = (fn) => fn;';
    const context = await browser.newContext(options);
    await context.addInitScript(shim);
    const page = await context.newPage();
    watch(page, 'main');
    await page.clock.install({ time: T0 });
    // The bot plays through scripted clicks, which the game ignores otherwise.
    await page.goto(`${url}&scripted`);
    await page.waitForSelector('button.code-run');
    await pauseSoon(page);
    await closeStory(page);

    const shot = async (name: string) => {
        const path = `${OUT}/${name}.png`;
        await page.screenshot({ path });
        return path;
    };
    const readState = () => readGame(page);

    const rng = createSeededRng(7);
    let gameTime = 0;
    let clickDebt = 0;
    let anomaliesPatched = 0;
    let incidentSteps = 0;
    let anomalyAges: Record<string, number[]> = {};
    let refactors = 0;
    let releases = 0;
    let failedClicks = 0;
    let mismatches = 0;
    let era = 1;
    const eraTimes: Record<number, number> = { 1: 0 };
    const pricing: Record<string, string> = {};
    let nextLog = 0;

    const scrollProblems: string[] = [];
    const openingCapture = async (newEra: number) => {
        eraTimes[newEra] = gameTime;
        const extra = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
        if (extra > 0) {
            scrollProblems.push(`the page is ${extra} px too tall in era ${newEra}`);
        }
        await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('div.tabs button.tab')[0]?.click());
        const rows = await page.evaluate((n) => {
            const ul = document.querySelector(`#shop-era-${n}`);
            return [...(ul?.children ?? [])].map((li) => ({
                id: (li as HTMLElement).dataset.upgrade ?? '',
                signature: li.querySelector('.upgrade-signature')?.textContent ?? '',
                level: li.querySelector('.upgrade-level')?.textContent ?? '',
                cost: li.querySelector('.upgrade-cost')?.textContent ?? '',
                status: li.querySelector('.upgrade-status')?.textContent ?? '',
                cls: li.className,
            }));
        }, newEra);
        for (const r of rows) {
            pricing[`era${newEra}:${r.id}`] = r.cost || r.status;
        }
        log(
            `ERA ${newEra} opens at ${hms(gameTime)}; rows: ${rows.map((r) => `${r.id}=${r.cost || r.status}`).join(', ')}`,
        );
        const path = await shot(`era-${String(newEra).padStart(2, '0')}-opening`);
        log(`  screenshot ${path}`);
    };
    await openingCapture(1);

    let ended = false;
    while (!ended) {
        const chunk = gameTime < 600 ? 1 : gameTime < 3600 ? 2 : 5;
        await page.clock.fastForward(chunk * 1000);
        gameTime += chunk;
        clickDebt += policy.clicksPerSecond * chunk;
        const runs = Math.floor(clickDebt);
        clickDebt -= runs;
        await page.evaluate((n) => {
            const btn = document.querySelector<HTMLButtonElement>('button.code-run');
            for (let i = 0; i < n; i++) {
                btn?.click();
            }
        }, runs);

        // Live anomalies are not saved, so their age is tracked from the DOM, chunk after chunk.
        const labels = await page.evaluate(() =>
            [...document.querySelectorAll('section.console ul.anomalies li > button.anomaly')].map(
                (b) =>
                    `${b.querySelector('.anomaly-label')?.textContent}|${b.querySelector('.anomaly-penalty')?.textContent}`,
            ),
        );
        const seen = new Map<string, number>();
        const ages: Record<string, number[]> = {};
        const due: number[] = [];
        labels.forEach((label, i) => {
            const k = seen.get(label) ?? 0;
            seen.set(label, k + 1);
            const n = (anomalyAges[label]?.[k] ?? 0) + 1;
            ages[label] = [...(ages[label] ?? []), n];
            if ((n - 1) * chunk >= (policy.patchDelay ?? Number.POSITIVE_INFINITY)) {
                due.push(i);
            }
        });
        anomalyAges = ages;
        due.reverse();
        if (due.length > 0) {
            const clicked = await page.evaluate(async (indices) => {
                let n = 0;
                for (const i of indices) {
                    const btn = document.querySelectorAll<HTMLButtonElement>(
                        'section.console ul.anomalies li > button.anomaly',
                    )[i];
                    if (btn) {
                        btn.click();
                        n++;
                    }
                    for (let j = 0; j < 4; j++) {
                        await Promise.resolve();
                    }
                }
                return n;
            }, due);
            anomaliesPatched += clicked;
            anomalyAges = {};
        }
        // A critical anomaly: the bot runs the whole incident fix from the console card, one click per step.
        incidentSteps += await page.evaluate(async () => {
            let n = 0;
            for (let guard = 0; guard < 20; guard++) {
                const btn = document.querySelector<HTMLButtonElement>('section.console button.incident-fix');
                if (!btn) {
                    break;
                }
                btn.click();
                n++;
                for (let j = 0; j < 4; j++) {
                    await Promise.resolve();
                }
            }
            return n;
        });
        const state = await readState();

        const clone = deserializeState(JSON.stringify(state), T0);
        const actions = plan(clone, rng);
        let batch: Action[] = [];
        const flushBatch = async () => {
            if (batch.length > 0) {
                failedClicks += await perform(page, batch);
                batch = [];
            }
        };
        for (const action of actions) {
            if (action.t === 'refactor') {
                refactors++;
            }
            if (action.t !== 'ship') {
                batch.push(action);
                continue;
            }
            await flushBatch();
            await page.evaluate(async () => {
                document.querySelectorAll<HTMLButtonElement>('div.tabs button.tab')[0]?.click();
                for (let j = 0; j < 4; j++) {
                    await Promise.resolve();
                }
                document.querySelector<HTMLButtonElement>('section.card.goal button.btn-primary')?.click();
                for (let j = 0; j < 4; j++) {
                    await Promise.resolve();
                }
            });
            releases++;
            const after = await readState();
            if (after.singularityAt !== null) {
                log(`ENDING reached at ${hms(gameTime)} (save play time ${hms(after.singularityAt)})`);
                log(`  screenshot ${await shot('ending-story')}`);
                await closeStory(page);
                log(`  screenshot ${await shot('ending-celebration')}`);
                eraTimes[11] = gameTime;
                ended = true;
            }
            await closeStory(page);
            await page.evaluate(() =>
                document.querySelector<HTMLButtonElement>('.celebration-panel > button.btn-primary')?.click(),
            );
            if (after.era !== era) {
                era = after.era;
                await openingCapture(era);
            }
            if (ended || era >= UNTIL) {
                ended = true;
                break;
            }
        }
        if (ended) {
            break;
        }
        await flushBatch();

        if (actions.length > 0) {
            const real = await readState();
            const same = (a: GameState, b: GameState) =>
                JSON.stringify(a.upgrades) === JSON.stringify(b.upgrades) &&
                JSON.stringify(a.skills) === JSON.stringify(b.skills) &&
                a.refactorCount === b.refactorCount &&
                a.era === b.era;
            if (!same(real, clone)) {
                mismatches++;
                if (mismatches <= 5) {
                    log(`MISMATCH at ${hms(gameTime)} planned ${actions.length} actions; era ${real.era}/${clone.era}`);
                }
            }
        }
        if (gameTime >= nextLog) {
            nextLog = gameTime + 900;
            log(
                `t=${hms(gameTime)} era ${era} refactors ${refactors} patched ${anomaliesPatched} fix steps ${incidentSteps} wall ${((Date.now() - started) / 1000).toFixed(0)}s`,
            );
        }
        if (gameTime > 14 * 3600) {
            log('ABORT: over 14 h of game time');
            break;
        }
    }

    // Check 10: the number of a keyboard run(), on the longest script of this run.
    const numberProblems = await runNumberFaults(page);
    log(`CHECK10 keyboard run numbers: ${numberProblems.join(', ') || 'in the editor'}`);

    // Check 13: the panels scroll, never the page.
    log(`CHECK13 page height: ${scrollProblems.join(', ') || 'fits the window'}`);

    // Check 12: a purchase the player cannot make.
    const refusalProblems = await refusalFaults(page);
    const newcomer = await browser.newPage(options);
    watch(newcomer, 'new game');
    refusalProblems.push(...(await parentFaults(newcomer, url)));
    await newcomer.close();
    log(`CHECK12 refused purchases: ${refusalProblems.join(', ') || 'answered'}`);

    // Check 3 and offline setup, at the ending (or the stop era).
    await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('div.tabs button.tab')[1]?.click());
    await page.waitForSelector('ul.skill-list');
    const offlineText = await page.locator('li[data-skill="offline_calc"]').locator('.skill-description').textContent();
    log(`CHECK3 offline_calc description (en): "${offlineText}"`);
    log(`  screenshot ${await shot('git-tab-en')}`);
    const finalState = await readState();
    log(
        `offline_calc level ${finalState.skills.offline_calc}, offlineIncomePerSec ${finalState.offlineIncomePerSec}, lastSavedAt ${finalState.lastSavedAt}`,
    );
    const expected = finalState.offlineIncomePerSec * 0.25 * 7200;
    const stored = await context.storageState();

    // Check 8, first half: where scripts may play, the autoclicker works, so what stops it later is the game.
    const allowed = await autoclick(page);
    log(`CHECK8 autoclicker with ?scripted: ${allowed.presses} presses, ${allowed.runs} runs counted`);
    const scriptProblems = allowed.runs > 0 ? [] : ['the autoclicker did not run with ?scripted'];
    await page.close();

    // Check 5: reopen 2 h later.
    const context2 = await browser.newContext({ ...options, storageState: stored });
    await context2.addInitScript(shim);
    const page2 = await context2.newPage();
    watch(page2, 'offline');
    await page2.clock.install({ time: finalState.lastSavedAt + 7_200_000 });
    await page2.goto(url);
    await page2.waitForSelector('button.code-run');
    await pauseSoon(page2);
    const offlineLog = await page2.locator('li.log-success').allTextContents();
    log(
        `CHECK5 offline log lines: ${JSON.stringify(offlineLog)}; expected amount 0.25 x ${finalState.offlineIncomePerSec} x 7200 = ${expected}`,
    );
    log(
        `  screenshot ${await page2.screenshot({ path: `${OUT}/offline-catchup.png` }).then(() => `${OUT}/offline-catchup.png`)}`,
    );

    // Check 6: French.
    await page2.locator('div.tabs button.tab').nth(2).click();
    await page2.locator('label.field select').first().selectOption('fr');
    await page2.locator('div.tabs button.tab').nth(1).click();
    await page2.waitForSelector('ul.skill-list');
    const frText = await page2.locator('li[data-skill="offline_calc"]').locator('.skill-description').textContent();
    log(`CHECK6 offline_calc description (fr): "${frText}"`);
    await page2.screenshot({ path: `${OUT}/git-tab-fr.png` });
    log(`  screenshot ${OUT}/git-tab-fr.png`);

    // Check 8: a page that scripts may not play.
    scriptProblems.push(...(await scriptFaults(page2)));

    // Check 9: the autoclicker of the debug panel, on the same page, until the panel closes.
    await page2.keyboard.press('d');
    await page2.getByRole('button', { name: 'run autoclicker' }).click();
    await page2.clock.runFor(1000);
    const panelCount = await page2.locator('.debug .card-hint', { hasText: /^sent / }).textContent();
    log(`CHECK9 debug panel autoclicker: ${panelCount}`);
    log(`  screenshot ${OUT}/debug-autoclicker.png`);
    await page2.screenshot({ path: `${OUT}/debug-autoclicker.png` });
    if (!/^sent \d{3,}, counted 0$/.test(panelCount ?? '')) {
        scriptProblems.push(`the debug panel's autoclicker says "${panelCount}"`);
    }
    await page2.keyboard.press('d');
    const fakePresses = () => page2.evaluate(() => document.body.dataset.presses);
    // The key that closed the panel is a press too: count from here.
    const closedAt = await fakePresses();
    await page2.clock.runFor(100);
    if ((await fakePresses()) !== closedAt) {
        scriptProblems.push("the debug panel's autoclicker still runs once the panel is closed");
    }

    const page3 = await browser.newPage(options);
    watch(page3, 'artboards');
    const incidentProblems = await incidentFixFaults(page3, url);
    log(`CHECK11 incident fix button: ${incidentProblems.join(', ') || 'in sight and readable'}`);

    const newGame = async () => {
        const page4 = await browser.newPage({ ...options, viewport: { width: 1280, height: 720 } });
        watch(page4, 'terminal');
        return page4;
    };
    const terminalProblems = await terminalFaults(newGame, url);
    log(`CHECK15 terminal of a new game: ${terminalProblems.join(', ') || 'framed, run() in sight'}`);

    // Check 14: everything above plays without the animations.
    const storyProblems = await storyFaults(browser, url, (page) => watch(page, 'story'));
    log(`CHECK14 story screens in motion: ${storyProblems.join(', ') || 'come and go'}`);

    const distinct = [...new Set(errors)];
    log(`CHECK7 console/page errors: ${errors.length} total, ${distinct.length} distinct`);
    for (const e of distinct) {
        log(`  ${e}`);
    }
    log(
        `SUMMARY era times: ${Object.entries(eraTimes)
            .map(([e, t]) => `${e}:${hms(t)}`)
            .join(' | ')}`,
    );
    log(
        `refactors ${refactors}, ship clicks ${releases}, anomalies patched ${anomaliesPatched}, incident fix steps ${incidentSteps}, failed clicks ${failedClicks}, plan mismatches ${mismatches}, wall ${((Date.now() - started) / 1000).toFixed(0)}s`,
    );
    log(`pricing: ${JSON.stringify(pricing)}`);
    const problems = [
        ended ? '' : `stopped before ${UNTIL > 10 ? 'the ending' : `Era ${UNTIL}`}`,
        failedClicks > 0 ? `${failedClicks} failed clicks` : '',
        mismatches > 0 ? `${mismatches} plan mismatches` : '',
        errors.length > 0 ? `${errors.length} console errors` : '',
        ...scriptProblems,
        ...numberProblems,
        ...incidentProblems,
        ...refusalProblems,
        ...terminalProblems,
        ...scrollProblems,
        ...storyProblems,
    ].filter(Boolean);
    log(problems.length > 0 ? `FAIL: ${problems.join(', ')}` : 'PASS');
    writeFileSync(`${OUT}/run.log`, logLines.join('\n'));
    await browser.close();
    await server.close();
    // A failed run exits non-zero so that `npm run play:smoke` can stop a commit.
    process.exitCode = problems.length > 0 ? 1 : 0;
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
