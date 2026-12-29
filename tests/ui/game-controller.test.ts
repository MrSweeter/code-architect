import { afterEach, describe, expect, it, vi } from 'vitest';
import { BALANCE } from '../../src/core/data/balance';
import { ERAS } from '../../src/core/data/eras';
import { LORE } from '../../src/core/data/lore';
import { unlockBeat } from '../../src/core/engine/lore';
import { exportSave, serializeState } from '../../src/core/save/save';
import { type EraId, type GameState, LORE_IDS, type LoreId } from '../../src/core/types';
import { GameController } from '../../src/ui/game.svelte';
import { currencyChoices } from '../../src/ui/lib/currency';
import { pinSeconds } from '../../src/ui/lib/story';
import { memoryStore, STORAGE_KEYS } from '../../src/ui/storage';
import { makeState, NOW, sequenceRng } from '../helpers';

const options = (storage = memoryStore()) => ({ storage, rng: sequenceRng(0.99), now: () => NOW });

describe('GameController', () => {
    it('starts a new game in the browser language', () => {
        const game = new GameController({ ...options(), languages: ['fr-BE'] });
        expect(game.locale).toBe('fr');
        expect(game.state.money).toBe(0);
    });

    it('saves and reloads, with the stored language winning over the browser', () => {
        const storage = memoryStore();
        const game = new GameController(options(storage));
        game.run();
        game.setLocale('fr');
        game.save();
        const reloaded = new GameController({ ...options(storage), languages: ['en-US'] });
        expect(reloaded.state.money).toBe(1);
        expect(reloaded.locale).toBe('fr');
    });

    it('guesses the currency from the browser until the player picks one', () => {
        const storage = memoryStore({ [STORAGE_KEYS.currency]: 'doubloon' });
        const load = () => new GameController({ ...options(storage), locale: 'en', languages: ['en-GB'] });
        const game = load();
        expect(game.fmt.money(5)).toBe('£5');
        game.setCurrency('JPY');
        expect(load().fmt.money(5)).toBe('¥5');
    });

    it('shows dollars until the era of the currency, and keeps the choice', () => {
        const game = new GameController({ ...options(), locale: 'en', languages: ['fr-BE'] });
        const shownIn = (era: EraId) => {
            game.state.era = era;
            return game.fmt.money(5);
        };
        expect([shownIn(3), shownIn(4)]).toEqual(['$5', '€5']);
        game.state.era = 5;
        game.setCurrency('BTC');
        // Back to Era 1, as a Grand Refactoring does.
        expect([shownIn(5), shownIn(1), shownIn(4), shownIn(5)]).toEqual(['₿5', '$5', '$5', '₿5']);
    });

    it('lets a player keep dollars before their currency appears', () => {
        const game = new GameController({ ...options(), locale: 'en', languages: ['fr-BE'] });
        expect(currencyChoices(game.ownCurrency, 1)).toEqual(['USD', 'EUR', 'GBP', 'JPY']);
        game.setCurrency('USD');
        expect(currencyChoices(game.ownCurrency, 1)).toEqual(['USD', 'GBP', 'JPY']);
        game.state.era = 4;
        expect(game.fmt.money(5)).toBe('$5');
    });

    it('grants offline gains on load and logs them', () => {
        const state = makeState({
            skills: { offline_calc: 1 },
            patch: { offlineIncomePerSec: 8, lastSavedAt: NOW - 100_000 },
        });
        const storage = memoryStore({ [STORAGE_KEYS.save]: serializeState(state) });
        const game = new GameController(options(storage));
        expect(game.state.money).toBe(200);
        expect(game.log).toHaveLength(1);
    });

    it('keeps a damaged save aside and starts fresh', () => {
        const storage = memoryStore({ [STORAGE_KEYS.save]: '{broken' });
        const game = new GameController(options(storage));
        expect(game.state.money).toBe(0);
        expect(storage.getItem(STORAGE_KEYS.brokenSave)).toBe('{broken');
    });

    it('imports an exported save and refuses garbage', () => {
        const game = new GameController(options());
        expect(game.importSave('nope')).toBe(false);
        expect(game.importSave(game.exportSave().text)).toBe(true);
        expect(game.importSave(exportSave(makeState({ patch: { money: 77 } }), '0.1.0', new Date(NOW)))).toBe(true);
        expect(game.state.money).toBe(77);
    });

    it('never writes fixtures to storage', () => {
        const storage = memoryStore();
        const game = new GameController({ ...options(storage), state: makeState(), persist: false });
        game.save();
        game.setLocale('fr');
        game.setCurrency('EUR');
        expect(storage.getItem(STORAGE_KEYS.save)).toBeNull();
        expect(storage.getItem(STORAGE_KEYS.locale)).toBeNull();
        expect(storage.getItem(STORAGE_KEYS.currency)).toBeNull();
    });

    it('plays from the keyboard: run, buy the n-th shop row or a lettered one, patch, switch panel', () => {
        const game = new GameController(options());
        game.shortcut({ type: 'run' });
        expect(game.state.money).toBe(1);
        game.state.money = 30;
        game.shortcut({ type: 'buyUpgrade', id: 'while_loop' });
        expect(game.state.upgrades.while_loop).toBe(1);
        game.state.money = 1000;
        game.shortcut({ type: 'buy', index: 0 });
        expect(game.state.upgrades.sleep_time).toBe(1);
        const x = game.state.upgrades.var_x;
        game.shortcut({ type: 'buyUpgrade', id: 'var_x' });
        expect(game.state.upgrades.var_x).toBe(x + 1);
        game.state.anomalies.push({
            uid: 7,
            kind: 'mem_leak',
            spawnedAt: 0,
            expiresAt: 20,
            autoPatchAt: null,
            lockedSlots: 0,
        });
        game.shortcut({ type: 'patch' });
        expect(game.state.anomalies).toHaveLength(0);
        game.shortcut({ type: 'tab', tab: 'git' });
        expect(game.tab).toBe('git');
    });

    it('plays sounds only once enabled, and remembers the choice', () => {
        const played: string[] = [];
        const sound = { play: (cue: string) => played.push(cue), unlock: () => played.push('unlock') };
        const storage = memoryStore();
        const game = new GameController({ ...options(storage), sound });
        game.run();
        expect(played).toEqual([]);
        game.setSound(true);
        game.run();
        game.state.money = 30;
        game.buy('while_loop');
        expect(played).toEqual(['unlock', 'click', 'buy']);
        expect(new GameController(options(storage)).soundOn).toBe(true);
    });

    it('shows keyboard hints until turned off, and remembers the choice', () => {
        const storage = memoryStore();
        const game = new GameController(options(storage));
        expect(game.keyHintsOn).toBe(true);
        game.setKeyHints(false);
        expect(new GameController(options(storage)).keyHintsOn).toBe(false);
    });

    it('buys the chosen amount, by click or shortcut, and remembers it', () => {
        const storage = memoryStore();
        const game = new GameController({ ...options(storage), state: makeState({ patch: { money: 1e9 } }) });
        expect(game.buyAmount).toBe(1);
        game.setBuyAmount(10);
        game.buy('var_x');
        expect(game.state.upgrades.var_x).toBe(11);
        game.shortcut({ type: 'buyUpgrade', id: 'var_x' });
        expect(game.state.upgrades.var_x).toBe(21);
        expect(new GameController(options(storage)).buyAmount).toBe(10);
        game.setBuyAmount('max');
        expect(new GameController(options(storage)).buyAmount).toBe('max');
        storage.setItem(STORAGE_KEYS.buyAmount, 'bogus');
        expect(new GameController(options(storage)).buyAmount).toBe(1);
    });

    describe('refused purchases', () => {
        afterEach(() => {
            vi.useRealTimers();
        });

        it('shows a refusal for a second, once however long the key is held', () => {
            vi.useFakeTimers();
            const game = new GameController(options());
            game.buy('var_x');
            const shown = game.refused;
            expect(shown).toEqual({ source: 'var_x', target: { type: 'stat', stat: 'money' } });
            vi.advanceTimersByTime(600);
            game.shortcut({ type: 'buyUpgrade', id: 'var_x' });
            expect(game.refused).toBe(shown);
            vi.advanceTimersByTime(400);
            expect(game.refused).toBeNull();
            game.buySkill('jit_compiler');
            expect(game.refused).toEqual({ source: 'jit_compiler', target: { type: 'stat', stat: 'commits' } });
        });

        it('stops at the next purchase', () => {
            const game = new GameController(options());
            game.buy('var_x');
            game.state.money = 1000;
            game.buy('var_x');
            expect(game.refused).toBeNull();
        });

        it('opens the shop and unfolds the era of the missing parent', () => {
            const game = new GameController({ ...options(), state: makeState({ patch: { era: 7, money: 1e30 } }) });
            game.setTab('git');
            // By hand: an era with instructions left to buy starts open.
            game.toggleEra(3);
            expect(game.eraFolds[3]).toBe(false);
            game.buy('cgi_form');
            expect(game.refused?.target).toEqual({ type: 'upgrade', id: 'html_page' });
            expect(game.eraFolds[3]).toBe(true);
            expect(game.tab).toBe('shop');
        });

        it('stays on the tab when what lacks shows in all of them', () => {
            const game = new GameController(options());
            game.setTab('git');
            game.shortcut({ type: 'buyUpgrade', id: 'var_x' });
            expect(game.refused?.target).toEqual({ type: 'stat', stat: 'money' });
            expect(game.tab).toBe('git');
        });
    });

    it('ships a release: next era, story screen and save', () => {
        const storage = memoryStore();
        const game = new GameController({
            ...options(storage),
            state: makeState({ patch: { lifetimeCommits: 3, money: ERAS[2].releaseCost } }),
        });
        game.ship();
        expect(game.story).toEqual({ kind: 'release', era: 2, version: 'v1.0.0' });
        expect(new GameController(options(storage)).state.era).toBe(2);
        game.closeStory();
        expect(game.storyLeaving).toBe(true);
        game.endStory();
        game.ship();
        expect(game.story).toBeNull();
    });

    it('reaches the Singularity in the last era, then free play goes on', () => {
        const game = new GameController({
            ...options(),
            state: makeState({ patch: { era: 10, lifetimeCommits: 5e6, money: BALANCE.singularityCost } }),
        });
        game.ship();
        expect(game.story).toEqual({ kind: 'ending', version: 'v10.0.0' });
        expect(game.celebration).toEqual({ version: 'v10.0.0' });
        expect(game.log.some((entry) => entry.tone === 'crit')).toBe(true);
        expect(game.state.singularityAt).not.toBeNull();
    });

    it('goes straight to the page of a New Game+ ending', () => {
        const game = new GameController({
            ...options(),
            state: makeState({ patch: { era: 10, ngPlus: 1, lifetimeCommits: 5e6, money: BALANCE.singularityCost } }),
        });
        game.ship();
        expect(game.story).toBeNull();
        expect(game.celebration).not.toBeNull();
    });

    it('opens on the story in a new game only', () => {
        const storage = memoryStore();
        const game = new GameController(options(storage));
        expect(game.story).toEqual({ kind: 'opening' });
        game.closeStory();
        game.endStory();
        game.run();
        game.save();
        const played = new GameController(options(storage));
        expect(played.story).toBeNull();
        played.hardReset();
        expect(played.story).toEqual({ kind: 'opening' });
        played.importSave(exportSave(makeState({ patch: { era: 2 } }), '0.1.0', new Date(NOW)));
        expect(played.story).toBeNull();
    });

    it('starts the clock of a new game once its opening is closed', () => {
        const game = new GameController(options());
        game.advance(60);
        expect(game.state.stats.playSeconds).toBe(0);
        expect(game.hint).toBeNull();
        game.closeStory();
        game.endStory();
        game.advance(1);
        expect(game.state.stats.playSeconds).toBe(1);
    });

    it('starts the console of a reloaded game with the last words of the script', () => {
        const state = makeState({ patch: { lore: ['p1_init', 's1_ok', 's1_again', 'p1_faster'] } });
        const storage = memoryStore({ [STORAGE_KEYS.save]: serializeState(state) });
        const game = new GameController(options(storage));
        expect(game.log.map((entry) => entry.render(game.fmt, 'c'))).toEqual([game.fmt.t('lore.s1_again')]);
    });

    it('keeps the story drawing the player picked', () => {
        const storage = memoryStore();
        const game = new GameController(options(storage));
        expect(game.drawing).toBeNull();
        game.setDrawing('line');
        expect(new GameController(options(storage)).drawing).toBe('line');
    });

    describe('pinned story lines', () => {
        const pinned = (...lines: LoreId[]) => {
            const game = new GameController({
                ...options(),
                state: makeState({ patch: { lore: ['p1_init', 's1_ok'] } }),
            });
            game.cheat((state, ctx) => {
                for (const id of lines) {
                    unlockBeat(state, id, ctx);
                }
            });
            return game;
        };
        const lore = (game: GameController) =>
            game.log.filter((entry) => entry.tone === 'lore' || entry.tone === 'info');

        it('shows them one at a time for their reading time, then logs them', () => {
            const game = pinned('p1_faster', 'p1_ready');
            expect(game.pins).toEqual(['p1_faster', 'p1_ready']);
            expect(lore(game)).toHaveLength(0);
            const seconds = Math.ceil(pinSeconds(game.fmt.t('lore.p1_faster')));
            for (let second = 1; second < seconds; second++) {
                game.advance(1);
            }
            expect(game.pins[0]).toBe('p1_faster');
            game.advance(1);
            expect(game.pins).toEqual(['p1_ready']);
            expect(lore(game)).toHaveLength(1);
            game.unpin();
            expect(game.pins).toEqual([]);
            expect(lore(game)).toHaveLength(2);
        });

        it('waits while an incident, an anomaly or a full screen hides them, and through a hidden tab', () => {
            const game = pinned('p1_faster');
            game.forceStory({ kind: 'release', era: 2, version: '1.0.0' });
            for (let second = 0; second < 60; second++) {
                game.advance(1);
            }
            game.endStory();
            game.triggerIncident();
            expect(game.state.critical).not.toBeNull();
            for (let second = 0; second < 60; second++) {
                game.advance(1);
            }
            game.state.critical = null;
            // The ticker of phones, taken by an anomaly.
            game.pinWaits = true;
            for (let second = 0; second < 60; second++) {
                game.advance(1);
            }
            game.pinWaits = false;
            game.advance(3600);
            expect(game.pins[0]).toBe('p1_faster');
        });

        it('never pins what a full screen shows, and logs the oldest when too many wait', () => {
            const game = pinned(
                's2_ready',
                'p2_port',
                's1_ok',
                's1_again',
                'p1_faster',
                's1_commit',
                'p1_ready',
                'p2_tv',
            );
            expect(game.pins).toEqual(['s1_ok', 'p1_faster', 's1_commit', 'p1_ready', 'p2_tv']);
        });
    });

    describe("prev's branches", () => {
        /** Era 3, played from a save so that a second controller can reload it, where prev's Perl commit is already in the git log. */
        const offered = (patch: Partial<GameState> = {}) => {
            const state = makeState({
                patch: { era: 3, money: ERAS[4].releaseCost, lifetimeCommits: 1e6, ...patch },
                upgrades: { html_page: 1, marquee: 1, hit_counter: 1 },
            });
            state.lore = LORE_IDS.filter((id) => LORE[id].when(state));
            const storage = memoryStore({ [STORAGE_KEYS.save]: serializeState(state) });
            const game = new GameController(options(storage));
            game.advance(0);
            return { game, storage };
        };
        const said = (game: GameController) => game.log.at(-1)?.render(game.fmt, game.language);

        it('checks out the branch from its commit, then main', () => {
            const { game } = offered();
            expect([game.language, game.checkout]).toEqual(['javascript', 'perl']);
            game.switchBranch();
            expect([game.language, game.checkout]).toEqual(['perl', 'main']);
            game.switchBranch();
            // The line stays: a double click, or a change of mind, loses nothing.
            expect([game.language, game.checkout]).toEqual(['javascript', 'perl']);
        });

        it('gives the time to choose, then as much to come back', () => {
            const { game } = offered();
            const wait = (seconds: number) => {
                for (let second = 0; second < seconds; second++) {
                    game.advance(1);
                }
            };
            wait(29);
            expect(game.checkout).toBe('perl');
            game.switchBranch();
            wait(29);
            expect(game.checkout).toBe('main');
            wait(1);
            expect(game.pins).toEqual([]);
            expect(game.language).toBe('perl');
            expect(said(game)).toBe("Switched to branch 'perl'. Back on main at the next release.");
        });

        it('keeps the button through a reload, until the line is closed', () => {
            const { game, storage } = offered();
            const reload = () => {
                const reloaded = new GameController(options(storage));
                reloaded.advance(0);
                return reloaded;
            };
            game.save();
            expect(reload().checkout).toBe('perl');
            game.switchBranch();
            // On the branch, the way back returns even after "Got it".
            game.unpin();
            game.save();
            const away = reload();
            expect([away.language, away.checkout]).toEqual(['perl', 'main']);
            away.switchBranch();
            away.unpin();
            away.save();
            expect([reload().language, reload().checkout]).toEqual(['javascript', null]);
        });

        it('offers the branch again in New Game+, without a second new commit', () => {
            const { game } = offered({ ngPlus: 1 });
            expect(game.checkout).toBe('perl');
            const lines = game.log.length;
            game.unpin();
            expect(game.log).toHaveLength(lines);
            game.advance(1);
            expect(game.pins).toEqual([]);
        });

        it('logs a new branch commit, even one the git log showed first', () => {
            const state = makeState({
                patch: { era: 3, lore: LORE_IDS.filter((id) => id !== 'p3_perl') },
                upgrades: { html_page: 1, marquee: 1, hit_counter: 1 },
            });
            const game = new GameController({ ...options(), state });
            game.advance(1);
            expect([game.pins, game.state.loreUnread]).toEqual([['p3_perl'], ['p3_perl']]);
            const lines = game.log.length;
            game.readGitLog();
            game.unpin();
            expect(game.log).toHaveLength(lines + 1);
        });

        it('keeps the branch when too many lines wait', () => {
            const { game } = offered();
            game.pins = ['s1_ok', 'p3_perl', 's1_again', 'p1_faster', 's1_commit'];
            game.cheat((_state, ctx) => ctx.emit({ type: 'lore', id: 'p1_ready' }));
            expect(game.pins).toEqual(['s1_ok', 'p3_perl', 'p1_faster', 's1_commit', 'p1_ready']);
        });

        it('is back on main at the next release, for good', () => {
            const { game, storage } = offered();
            game.setCodeLanguage('basic');
            game.switchBranch();
            expect(game.language).toBe('perl');
            game.ship();
            expect(game.state.era).toBe(4);
            expect(game.language).toBe('basic');
            expect(game.pins).not.toContain('p3_perl');
            expect(storage.getItem(STORAGE_KEYS.checkout)).toBeNull();
        });

        it('leaves the branch for a language picked in the settings, a new game or another save', () => {
            const leave = (act: (game: GameController) => void) => {
                const { game, storage } = offered();
                game.switchBranch();
                act(game);
                return [game.onBranch, storage.getItem(STORAGE_KEYS.checkout)];
            };
            expect(leave((game) => game.setCodeLanguage('auto'))).toEqual([false, null]);
            expect(leave((game) => game.hardReset())).toEqual([false, null]);
            expect(leave((game) => game.importSave(exportSave(game.state, '1.0.0', new Date(NOW))))).toEqual([
                false,
                null,
            ]);
        });

        it('has nothing to check out for a player already on that language, or in a later era', () => {
            const { game } = offered();
            game.setCodeLanguage('perl');
            expect(game.checkout).toBeNull();
            game.setCodeLanguage('auto');
            game.forcePin('p2_asm');
            expect(game.checkout).toBeNull();
        });
    });

    it('shows a lucky click every 2 s at most, without flash or shake', () => {
        let now = NOW;
        const game = new GameController({
            ...options(),
            rng: sequenceRng(0),
            now: () => now,
            state: makeState({ upgrades: { var_x: 1, if_crit: 10 } }),
        });
        const critFloaters = () => game.floaters.filter((floater) => floater.tone === 'crit').length;
        game.run();
        game.run();
        expect(game.state.stats.crits).toBe(2);
        expect(critFloaters()).toBe(1);
        expect(game.flash).toBeNull();
        expect(game.shaking).toBe(false);
        now += 2000;
        game.run();
        expect(critFloaters()).toBe(2);
        expect(game.log.at(-1)?.render(game.fmt, game.language)).toBe('BONUS! +$100');
    });

    it("keeps the loop's lucky cycles silent", () => {
        const game = new GameController({
            ...options(),
            rng: sequenceRng(0),
            state: makeState({ upgrades: { var_x: 1, while_loop: 1, if_crit: 10 }, patch: { era: 4 } }),
        });
        game.advance(1);
        expect(game.state.stats.crits).toBeGreaterThan(0);
        expect(game.floaters.filter((floater) => floater.tone === 'crit')).toHaveLength(0);
        expect(game.log.filter((entry) => entry.tone === 'bonus')).toHaveLength(0);
    });

    it('flashes and shakes the screen on a quantum hit', () => {
        const game = new GameController({
            ...options(),
            rng: sequenceRng(0),
            state: makeState({ upgrades: { var_x: 1, quantum_sup: 1 } }),
        });
        game.run();
        expect(game.flash).toBe('quantum');
        expect(game.shaking).toBe(true);
    });

    it("keeps the loop's quantum hits silent", () => {
        const game = new GameController({
            ...options(),
            rng: sequenceRng(0),
            state: makeState({ upgrades: { var_x: 1, while_loop: 1, quantum_sup: 1 }, patch: { era: 8 } }),
        });
        game.advance(1);
        expect(game.state.stats.quantumHits).toBeGreaterThan(0);
        expect(game.flash).toBeNull();
        expect(game.floaters.filter((floater) => floater.tone === 'quantum')).toHaveLength(0);
        expect(game.log.filter((entry) => entry.tone === 'bonus')).toHaveLength(0);
    });

    it('logs purchases and a hard reset wipes everything', () => {
        const game = new GameController(options());
        game.state.money = 100;
        game.buy('while_loop');
        expect(game.state.upgrades.while_loop).toBe(1);
        expect(game.highlight).toBe('while_loop');
        expect(game.log).toHaveLength(1);
        game.hardReset();
        expect(game.state.upgrades.while_loop).toBe(0);
        expect(game.log).toHaveLength(0);
    });

    it('answers a script once and gives it nothing', () => {
        const game = new GameController(options());
        game.refuseScript();
        game.refuseScript();
        expect(game.log).toHaveLength(1);
        expect(game.log[0]?.render(game.fmt, game.language)).toContain('Nice script');
        expect(game.state.stats.manualRuns).toBe(0);
        expect(game.state.money).toBe(0);
    });

    it('keeps the save from before the first cheat and restores it', () => {
        const storage = memoryStore();
        const game = new GameController(options(storage));
        game.run();
        game.cheat((state) => {
            state.money = 1e6;
        });
        game.cheat((state) => {
            state.money = 2e6;
        });
        expect(game.hasPrecheat).toBe(true);
        game.restorePrecheat();
        expect(game.state.money).toBe(1);
        expect(game.hasPrecheat).toBe(false);
        expect(storage.getItem(STORAGE_KEYS.precheatSave)).toBeNull();
        expect(new GameController(options(storage)).state.money).toBe(1);
    });

    it('opens the debug panel over the tabs and goes back to the tab it replaced', () => {
        const game = new GameController(options());
        game.setTab('git');
        game.shortcut({ type: 'tab', tab: 'debug' });
        expect(game.tab).toBe('debug');
        game.toggleDebug();
        expect(game.tab).toBe('git');
    });
});
