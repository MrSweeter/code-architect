import { describe, expect, it } from 'vitest';
import { ERAS } from '../../src/core/data/eras';
import { upgradeBlocker } from '../../src/core/engine/purchase';
import { GameController } from '../../src/ui/game.svelte';
import { createFormatter } from '../../src/ui/lib/formatter';
import { activeHint, HINTS, hintText, type StuckSince, updateStuck } from '../../src/ui/lib/hints';
import { memoryStore, STORAGE_KEYS } from '../../src/ui/storage';
import { makeState, NOW, sequenceRng } from '../helpers';

const en = createFormatter('en');
const options = (storage = memoryStore()) => ({ storage, rng: sequenceRng(0.99), now: () => NOW });

describe('hint rules', () => {
    it('asks for a first click, and only until it comes', () => {
        const state = makeState();
        expect(HINTS.start.stuck(state)).toBe(true);
        state.stats.manualRuns = 1;
        expect(HINTS.start.stuck(state)).toBe(false);
    });

    it('points to the Refactor when nothing is left to buy', () => {
        const state = makeState({ patch: { runMoneyEarned: 20_000, money: 0 } });
        expect(HINTS.first_refactor.stuck(state)).toBe(true);
        state.money = 1e6;
        expect(HINTS.first_refactor.stuck(state)).toBe(false);
    });

    it('says how many Commits a paid-for release still lacks', () => {
        const state = makeState({ patch: { money: ERAS[2].releaseCost, lifetimeCommits: 1 } });
        expect(HINTS.release_commits.stuck(state)).toBe(true);
        expect(hintText(en, 'release_commits', state)).toBe(
            "// hint: the next release needs 2 more Commits: Refactor to earn them, money alone won't ship it",
        );
        state.lifetimeCommits = 3;
        expect(HINTS.release_commits.stuck(state)).toBe(false);
        expect(HINTS.release_ready.stuck(state)).toBe(true);
    });

    it('notices an instruction held back by RAM alone', () => {
        const state = makeState({
            upgrades: { while_loop: 1, sleep_time: 1, printf_x: 1, define_k: 1, fork_proc: 1, gosub: 1, peek_poke: 1 },
            patch: { era: 2, money: 1e6 },
        });
        expect(upgradeBlocker(state, 'goto_loop')).toBe('ram');
        expect(HINTS.ram_full.stuck(state)).toBe(true);
    });

    it('sees the GOTO momentum reset again and again', () => {
        const state = makeState({ upgrades: { goto_loop: 1 }, patch: { era: 2, time: 100, lastPurchaseAt: 98 } });
        expect(HINTS.goto_reset.stuck(state)).toBe(true);
        state.lastPurchaseAt = 80;
        expect(HINTS.goto_reset.stuck(state)).toBe(false);
    });
});

describe('hint timing', () => {
    it('shows a hint once stuck long enough, by priority, never one already shown', () => {
        const state = makeState({ patch: { runMoneyEarned: 20_000 } });
        const since: StuckSince = {};
        updateStuck(state, since, 0, null);
        expect(activeHint(state, since, 4)).toBeNull();
        expect(activeHint(state, since, 5)).toBe('start');
        state.hintsShown.push('start');
        expect(activeHint(state, since, 60)).toBe('first_refactor');
    });

    it('retires a showing hint once the player gets past it, and restarts the others', () => {
        const state = makeState({ patch: { runMoneyEarned: 20_000 } });
        const since: StuckSince = {};
        updateStuck(state, since, 0, null);
        state.stats.manualRuns = 1;
        state.money = 100;
        expect(updateStuck(state, since, 10, 'start')).toEqual(['start']);
        expect(since).toEqual({});
    });
});

describe('hints in the game', () => {
    it('pins the start hint after 5 s, and a dismissed hint never returns', () => {
        const storage = memoryStore();
        const game = new GameController(options(storage));
        game.endStory();
        game.advance(1);
        game.advance(5);
        expect(game.hint).toBe('start');
        game.dismissHint();
        expect(game.hint).toBeNull();
        expect(game.state.hintsShown).toEqual(['start']);
        game.advance(10);
        expect(game.hint).toBeNull();
    });

    it('stays quiet when the player turns hints off, and remembers it', () => {
        const storage = memoryStore();
        const game = new GameController(options(storage));
        game.endStory();
        game.setHints(false);
        game.advance(1);
        game.advance(10);
        expect(game.hint).toBeNull();
        expect(storage.getItem(STORAGE_KEYS.hints)).toBe('off');
        expect(new GameController(options(storage)).hintsOn).toBe(false);
    });
});
