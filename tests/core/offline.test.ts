import { describe, expect, it } from 'vitest';
import { applyOfflineProgress, recordSessionAverage } from '../../src/core/engine/offline';
import { makeContext, makeState, NOW } from '../helpers';

describe('offline progress', () => {
    it('grants nothing without Cloud Deployment', () => {
        const state = makeState({ patch: { offlineIncomePerSec: 100 } });
        expect(applyOfflineProgress(state, NOW + 3600_000, makeContext())).toBe(0);
        expect(state.lastSavedAt).toBe(NOW + 3600_000);
    });

    it('pays a quarter of the last session average, capped at 8 hours', () => {
        const state = makeState({ skills: { offline_calc: 1 }, patch: { offlineIncomePerSec: 10 } });
        const ctx = makeContext();
        expect(applyOfflineProgress(state, NOW + 24 * 3600_000, ctx)).toBe(10 * 0.25 * 8 * 3600);
        expect(ctx.events).toEqual([{ type: 'offline', seconds: 8 * 3600, amount: 72_000 }]);
        expect(state.session).toEqual({ earned: 0, seconds: 0 });
    });

    it('records the session average, or the current rate for short sessions', () => {
        const state = makeState({ upgrades: { while_loop: 1, var_x: 4 } });
        recordSessionAverage(state);
        expect(state.offlineIncomePerSec).toBe(4);
        state.session = { earned: 600, seconds: 60 };
        recordSessionAverage(state);
        expect(state.offlineIncomePerSec).toBe(10);
    });
});
