import type { Browser, Page } from 'playwright';
import { collectingContext } from '../src/core/engine/context';
import { createSeededRng } from '../src/core/rng';
import type { GameState } from '../src/core/types';
import { arriveBeforeEnding, arriveInEra, makeShippable } from '../src/ui/debug/cheats';
import { STORAGE_KEYS } from '../src/ui/storage';

const SEED = 1;
const DATE = Date.UTC(2026, 11, 27, 12);
/** Longer than any story screen takes to come in or go out, in ms. */
const SETTLED = 1500;

/**
 * Plays the story screens with their animation, which the other checks turn off: what "The passage" does between the
 * game before and the game after. `watch` reports the errors of each page.
 */
export async function storyFaults(browser: Browser, url: string, watch: (page: Page) => void): Promise<string[]> {
    const open = async (state: GameState | null): Promise<Page> => {
        const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: 'en-US' });
        watch(page);
        await page.clock.install({ time: DATE });
        if (state) {
            // Once: a reload then finds what the game saved itself.
            await page.addInitScript(
                ([key, save]) => {
                    if (localStorage.getItem(key) === null) {
                        localStorage.setItem(key, save);
                    }
                },
                [STORAGE_KEYS.save, JSON.stringify(state)] as const,
            );
        }
        await page.goto(url);
        await page.waitForSelector('button.code-run');
        await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
        return page;
    };
    const ship = async (state: GameState): Promise<Page> => {
        const page = await open(state);
        await page.locator('section.goal button.btn-primary').click();
        await page.locator('.story-passage[data-phase="enter"]').waitFor();
        return page;
    };
    const shippable = arriveInEra(2, SEED, DATE);
    shippable.critical = null;
    makeShippable(shippable, collectingContext(createSeededRng(SEED)));
    const last = arriveBeforeEnding(SEED, DATE);
    const branched = arriveInEra(3, SEED, DATE);
    branched.critical = null;
    branched.lore = branched.lore.filter((id) => id !== 'p3_perl');
    Object.assign(branched.upgrades, { html_page: 1, marquee: 1, hit_counter: 1 });

    const gone = async (page: Page, selector: string) => (await page.locator(selector).count()) === 0;
    /** Past both ends of a modal screen, the focus never lands in the game behind. */
    const staysOut = async (page: Page): Promise<boolean> => {
        for (const key of [...Array(8).fill('Shift+Tab'), ...Array(16).fill('Tab')]) {
            await page.keyboard.press(key);
            if (await page.evaluate(() => document.activeElement?.closest('.bezel') !== null)) {
                return false;
            }
        }
        return true;
    };
    const check = async (fault: string, start: Promise<Page>, holds: (page: Page) => Promise<boolean>) => {
        const page = await start;
        const passed = await holds(page);
        await page.close();
        return passed ? [] : [`story: ${fault}`];
    };

    const found = await Promise.all([
        check('the opening does not come and go', open(null), async (page) => {
            await page.locator('.story-passage.story-at-opening').waitFor();
            await page.clock.runFor(SETTLED);
            await page.keyboard.press('Enter');
            await page.clock.runFor(SETTLED);
            return gone(page, '.story');
        }),
        check('Tab reaches the game behind a story screen', open(null), async (page) => {
            await page.locator('.story-passage.story-at-opening').waitFor();
            await page.clock.runFor(SETTLED);
            return staysOut(page);
        }),
        check('Tab reaches the game behind the page of the ending', ship(last), async (page) => {
            await page.clock.runFor(SETTLED);
            await page.keyboard.press('Enter');
            await page.locator('.celebration').waitFor();
            await page.clock.runFor(SETTLED);
            return staysOut(page);
        }),
        check('a branch is not checked out from the console, kept, then left', open(branched), async (page) => {
            const editor = page.locator('.area-editor');
            const perl = async () => (await editor.textContent())?.includes('my $') ?? false;
            const button = page.locator('.console-checkout');
            await page.clock.runFor(1000);
            await button.click();
            const switched = await perl();
            // The button keeps the focus of the click: Space still runs the script.
            await page.keyboard.press('Space');
            const kept = await perl();
            await page.reload();
            await page.waitForSelector('button.code-run');
            const reloaded = await perl();
            await page.clock.runFor(1000);
            await button.click();
            // The line stays after the way back: a click too many does not lose the branch.
            return switched && kept && reloaded && !(await perl()) && button.isVisible();
        }),
        check('Escape during the entrance brings the old era back', ship(shippable), async (page) => {
            const before = await page.locator('.story-ghost').count();
            await page.keyboard.press('Escape');
            await page.locator('.story[data-phase="leave"]').waitFor();
            const uncovered = await gone(page, '.story-ghost');
            await page.clock.runFor(SETTLED);
            return before === 1 && uncovered && (await gone(page, '.story'));
        }),
        check('the words come in again with the other drawing', ship(shippable), async (page) => {
            await page.clock.runFor(SETTLED);
            const covered = await gone(page, '.story-ghost');
            await page.locator('.story-switch button[aria-pressed="false"]').click();
            await page.locator('.story-line').waitFor();
            await page.locator('.story-switch button[aria-pressed="false"]').click();
            await page.locator('.story-passage').waitFor();
            const moving = await page.locator('.story-latest').evaluate((words) => words.getAnimations().length);
            return covered && moving === 0;
        }),
        check('a second Enter closes the page of the ending unseen', ship(last), async (page) => {
            await page.clock.runFor(SETTLED);
            await page.keyboard.press('Enter');
            await page.locator('.celebration').waitFor();
            await page.keyboard.press('Enter');
            await page.clock.runFor(SETTLED);
            const focused = await page.evaluate(() => document.activeElement?.closest('.celebration') !== null);
            return focused && (await gone(page, '.story')) && !(await gone(page, '.celebration'));
        }),
        ...['Escape', 'Enter'].map((key) =>
            check(`a held ${key} closes the page of the ending unseen`, ship(last), async (page) => {
                await page.clock.runFor(SETTLED);
                await page.keyboard.down(key);
                await page.clock.runFor(SETTLED);
                await page.keyboard.down(key);
                await page.clock.runFor(100);
                return (await gone(page, '.story')) && !(await gone(page, '.celebration'));
            }),
        ),
    ]);
    return found.flat();
}
