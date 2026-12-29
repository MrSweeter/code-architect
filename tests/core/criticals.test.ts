import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/core/data/balance';
import { CRITICALS, criticalOfEra, incidentFixStepCount } from '../../src/core/data/criticals';
import { ERAS } from '../../src/core/data/eras';
import { patchAnomaly, spawnAnomaly } from '../../src/core/engine/anomalies';
import {
    criticalRatePerSecond,
    guaranteedCriticalMoney,
    incidentFixStep,
    maybeSpawnCritical,
    spawnCritical,
} from '../../src/core/engine/criticals';
import { applyOfflineProgress } from '../../src/core/engine/offline';
import { canRefactor, refactor } from '../../src/core/engine/prestige';
import { buyUpgrade } from '../../src/core/engine/purchase';
import {
    grandRefactor,
    reachSingularity,
    releaseBlocker,
    shipRelease,
    singularityBlocker,
} from '../../src/core/engine/release';
import { manualRun, tick } from '../../src/core/engine/tick';
import { anomalyChancePerSecond, cyclesPerSecond, incomePerSecond, level } from '../../src/core/formulas';
import { createSeededRng } from '../../src/core/rng';
import { deserializeState, serializeState } from '../../src/core/save/save';
import { CRITICAL_KINDS, ERA_IDS } from '../../src/core/types';
import { makeContext, makeState, NOW, sequenceRng } from '../helpers';

/** A mid-game Era 4 script that earns well. */
function busyState() {
    return makeState({
        upgrades: { while_loop: 1, var_x: 50, var_mult: 10, multi_thread: 0, gosub: 3, if_crit: 5 },
        patch: { era: 4, criticalEra: 4, lifetimeCommits: 1e6, commits: 1e6 },
    });
}

describe('critical anomaly data', () => {
    it('has one critical per era, with 3 fix steps in Era 1 up to 8 in Era 10', () => {
        expect(CRITICAL_KINDS).toHaveLength(ERA_IDS.length);
        for (const era of ERA_IDS) {
            const def = criticalOfEra(era);
            expect(def.steps).toHaveLength(incidentFixStepCount(era));
        }
        expect(CRITICALS.segfault.steps).toHaveLength(3);
        expect(CRITICALS.entropy.steps).toHaveLength(8);
    });
});

describe('critical anomaly effect', () => {
    it('stops every instruction, run() included, until the fix', () => {
        const state = busyState();
        const ctx = makeContext();
        expect(incomePerSecond(state)).toBeGreaterThan(0);
        spawnCritical(state, ctx);
        expect(level(state, 'var_x')).toBe(0);
        expect(level(state, 'while_loop')).toBe(0);
        expect(state.upgrades.var_x).toBe(50);
        expect(cyclesPerSecond(state)).toBe(0);
        expect(incomePerSecond(state)).toBe(0);
        expect(anomalyChancePerSecond(state)).toBe(0);
        const before = state.money;
        tick(state, 10, ctx);
        expect(manualRun(state, ctx)).toBe(0);
        expect(state.money).toBe(before);
        expect(state.stats.manualRuns).toBe(0);
        while (state.critical) {
            incidentFixStep(state, ctx);
        }
        expect(manualRun(state, ctx)).toBeGreaterThan(0);
        expect(state.stats.manualRuns).toBe(1);
    });

    it('holds Refactorings, releases, the ending and New Game+ until the fix', () => {
        const state = busyState();
        state.runMoneyEarned = 1e30;
        state.money = 1e30;
        const ctx = makeContext();
        expect(canRefactor(state)).toBe(true);
        spawnCritical(state, ctx);
        expect(canRefactor(state)).toBe(false);
        expect(refactor(state, ctx)).toBe(0);
        expect(releaseBlocker(state)).toBe('critical');
        expect(shipRelease(state, ctx)).toBe(false);
        expect(state.era).toBe(4);

        const last = makeState({ patch: { era: 10, money: 1e30, critical: null } });
        spawnCritical(last, ctx);
        expect(singularityBlocker(last)).toBe('critical');
        expect(reachSingularity(last, ctx)).toBe(false);
        last.singularityAt = 100;
        expect(grandRefactor(last, ctx)).toBe(false);
    });

    it('still lets the player buy, without effect until the fix', () => {
        const state = busyState();
        state.money = 1e12;
        spawnCritical(state, makeContext());
        expect(buyUpgrade(state, 'var_x', makeContext()).ok).toBe(true);
        expect(level(state, 'var_x')).toBe(0);
    });

    it('is never patched by the Garbage Collector', () => {
        const state = makeState({ upgrades: { while_loop: 1, var_x: 5 }, skills: { auto_patcher: 1 } });
        state.era = 2;
        state.criticalEra = 2;
        const ctx = makeContext();
        spawnCritical(state, ctx);
        tick(state, 60, ctx);
        expect(state.critical).not.toBeNull();
    });
});

describe('incident fix', () => {
    it('takes one click per step, then brings production back as a patch', () => {
        const state = busyState();
        const ctx = makeContext();
        const income = incomePerSecond(state);
        spawnCritical(state, ctx);
        tick(state, 30, ctx);
        const steps = CRITICALS.kernel_panic.steps.length;
        for (let step = 1; step < steps; step++) {
            expect(incidentFixStep(state, ctx)).toBe(true);
            expect(state.critical?.step).toBe(step);
        }
        expect(incidentFixStep(state, ctx)).toBe(true);
        expect(state.critical).toBeNull();
        expect(state.runPatches).toBe(1);
        const fixed = ctx.events.find((event) => event.type === 'critical-fixed');
        expect(fixed).toMatchObject({ type: 'critical-fixed', downtime: 30, version: 'v3.0.1' });
        expect(fixed?.type === 'critical-fixed' && fixed.lost).toBeCloseTo(income * 30);
        expect(incomePerSecond(state)).toBeCloseTo(income);
        expect(incidentFixStep(state, ctx)).toBe(false);
    });
});

describe('critical anomaly trigger', () => {
    it('never strikes in Era 1, where the player is still learning', () => {
        const state = makeState({ upgrades: { while_loop: 1, var_x: 1 } });
        state.runMoneyEarned = guaranteedCriticalMoney(state);
        state.time = BALANCE.criticalIdleGrace + 3600;
        expect(criticalRatePerSecond(state)).toBe(0);
        const night = makeContext(sequenceRng(0));
        expect(maybeSpawnCritical(state, 8 * 3600, night)).toBeNull();
        tick(state, 8 * 3600, night);
        expect(state.critical).toBeNull();
        expect(state.criticalEra).toBe(0);
    });

    it('strikes once per era when the run has earned half of the next release', () => {
        const state = makeState({ upgrades: { while_loop: 1, var_x: 1 }, patch: { era: 2 } });
        const ctx = makeContext(sequenceRng(0.999999));
        expect(guaranteedCriticalMoney(state)).toBe(BALANCE.criticalGuaranteeShare * ERAS[3].releaseCost);
        state.runMoneyEarned = guaranteedCriticalMoney(state) * 0.99;
        expect(maybeSpawnCritical(state, 1, ctx)).toBeNull();
        state.runMoneyEarned = guaranteedCriticalMoney(state);
        expect(maybeSpawnCritical(state, 1, ctx)?.kind).toBe('out_of_memory');
        expect(state.criticalEra).toBe(2);
        while (state.critical) {
            incidentFixStep(state, ctx);
        }
        expect(maybeSpawnCritical(state, 1, ctx)).toBeNull();
        state.era = 3;
        state.runMoneyEarned = guaranteedCriticalMoney(state);
        expect(maybeSpawnCritical(state, 1, ctx)?.kind).toBe('y2k');
    });

    it('strikes again in each era of New Game+', () => {
        const state = makeState({ patch: { era: 10, criticalEra: 10, singularityAt: 100 } });
        expect(grandRefactor(state, makeContext())).toBe(true);
        expect(state.criticalEra).toBe(0);
    });

    it('grows likelier the longer nobody plays', () => {
        const state = makeState({ upgrades: { while_loop: 1, var_x: 1 }, patch: { era: 2 } });
        expect(criticalRatePerSecond(makeState({ patch: { era: 2 } }))).toBe(0);
        expect(criticalRatePerSecond(state)).toBe(BALANCE.criticalBaseRate);
        state.time = BALANCE.criticalIdleGrace;
        expect(criticalRatePerSecond(state)).toBe(BALANCE.criticalBaseRate);
        state.time = BALANCE.criticalIdleGrace + 1200;
        expect(criticalRatePerSecond(state)).toBeCloseTo(BALANCE.criticalBaseRate + BALANCE.criticalIdleRamp * 1200);
        manualRun(state, makeContext());
        expect(criticalRatePerSecond(state)).toBe(BALANCE.criticalBaseRate);
    });

    it('counts manual actions, not the Garbage Collector', () => {
        const state = makeState({ upgrades: { while_loop: 1, var_x: 1 }, patch: { era: 2, time: 500 } });
        const ctx = makeContext();
        const anomaly = spawnAnomaly(state, 'mem_leak', ctx);
        patchAnomaly(state, anomaly.uid, ctx, true);
        expect(state.lastActionAt).toBe(0);
        const other = spawnAnomaly(state, 'mem_leak', ctx);
        patchAnomaly(state, other.uid, ctx);
        expect(state.lastActionAt).toBe(500);
    });

    it('stops a tab left open all night', () => {
        const state = busyState();
        for (const seed of [1, 2, 3, 4, 5]) {
            const night = structuredClone(state);
            tick(night, 8 * 3600, makeContext(createSeededRng(seed)));
            expect(night.critical).not.toBeNull();
            expect(night.critical?.spawnedAt).toBeLessThan(2 * 3600);
        }
    });
});

describe('critical anomaly saves and offline', () => {
    it('survives a reload, step included', () => {
        const state = busyState();
        const ctx = makeContext();
        spawnCritical(state, ctx);
        incidentFixStep(state, ctx);
        const loaded = deserializeState(serializeState(state), NOW);
        expect(loaded.critical).toEqual(state.critical);
        expect(loaded.criticalEra).toBe(4);
        expect(loaded.stats.incidents).toBe(1);
    });

    it('drops a damaged critical', () => {
        const raw = JSON.parse(serializeState(busyState()));
        raw.critical = { kind: 'nope', step: 2 };
        expect(deserializeState(JSON.stringify(raw), NOW).critical).toBeNull();
    });

    it('pays nothing offline while production is down', () => {
        const state = busyState();
        state.skills.offline_calc = 1;
        state.offlineIncomePerSec = 100;
        state.lastSavedAt = NOW;
        spawnCritical(state, makeContext());
        expect(applyOfflineProgress(state, NOW + 3600_000, makeContext())).toBe(0);
    });
});
