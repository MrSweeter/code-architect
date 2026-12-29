import { describe, expect, it } from 'vitest';
import { collectingContext } from '../../src/core/engine/context';
import { releaseBlocker } from '../../src/core/engine/release';
import { createSeededRng } from '../../src/core/rng';
import type { EndingRecord } from '../../src/core/types';
import { arriveInEra, asOfNow, makeShippable, resetHints, unlockLore, warp } from '../../src/ui/debug/cheats';
import { makeState, NOW } from '../helpers';

describe('debug cheats', () => {
    it('reaches an era through the simulator, the same way for the same seed', () => {
        const state = arriveInEra(5, 1, NOW);
        expect(state.era).toBe(5);
        expect(state.lastSavedAt).toBe(NOW);
        expect(arriveInEra(5, 1, NOW)).toEqual(state);
    });

    it('dates a simulated ending today: the sim clock starts in 1970', () => {
        const ending = { date: 36_720_000 } as EndingRecord;
        expect(asOfNow(makeState({ patch: { ending } }), NOW).ending?.date).toBe(NOW);
    });

    it('warps in live slices, so anomalies still spawn', () => {
        const state = arriveInEra(3, 1, NOW);
        const ctx = collectingContext(createSeededRng(7));
        const before = state.time;
        warp(state, 600, ctx);
        expect(state.time).toBeCloseTo(before + 600);
        expect(ctx.events.some((event) => event.type === 'anomaly-spawned')).toBe(true);
    });

    it('makes the next release shippable', () => {
        const state = makeState();
        makeShippable(state, collectingContext(createSeededRng(1)));
        expect(releaseBlocker(state)).toBeNull();
    });

    it('arrives with the story of the eras played so far', () => {
        const state = arriveInEra(5, 1, NOW);
        expect(state.lore).toContain('p4_catch');
        expect(state.lore).toContain('p5_mit');
        expect(state.lore).not.toContain('p_reveal');
    });

    it('unlocks the lore of one era, then all of it, and resets the hints', () => {
        const state = makeState({ patch: { hintsShown: ['start'] } });
        const ctx = collectingContext(createSeededRng(1));
        unlockLore(state, 3, ctx);
        expect(state.lore).toEqual([
            'p1_init',
            's3_visitors',
            'p3_online',
            'p3_perl',
            's3_404',
            'p3_counter',
            'p3_guestbook',
        ]);
        unlockLore(state, 'all', ctx);
        expect(state.lore).toHaveLength(70);
        resetHints(state);
        expect(state.hintsShown).toEqual([]);
    });
});
