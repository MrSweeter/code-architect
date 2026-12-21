import { describe, expect, it } from 'vitest';
import { collectingContext } from '../../src/core/engine/context';
import { releaseBlocker } from '../../src/core/engine/release';
import { createSeededRng } from '../../src/core/rng';
import { arriveInEra, makeShippable, warp } from '../../src/ui/debug/cheats';
import { makeState, NOW } from '../helpers';

describe('debug cheats', () => {
    it('reaches an era through the simulator, the same way for the same seed', () => {
        const state = arriveInEra(5, 1, NOW);
        expect(state.era).toBe(5);
        expect(state.lastSavedAt).toBe(NOW);
        expect(arriveInEra(5, 1, NOW)).toEqual(state);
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
});
