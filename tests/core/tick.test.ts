import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/core/data/balance';
import { patchAnomaly, spawnAnomaly } from '../../src/core/engine/anomalies';
import { manualRun, tick } from '../../src/core/engine/tick';
import { commitMultiplier, cyclesPerSecond, incomePerSecond } from '../../src/core/formulas';
import { makeContext, makeState, sequenceRng } from '../helpers';

describe('manualRun', () => {
    it('runs one cycle of the script', () => {
        const state = makeState({ upgrades: { var_x: 3 } });
        const ctx = makeContext();
        expect(manualRun(state, ctx)).toBe(3);
        expect(state.money).toBe(3);
        expect(state.stats.manualRuns).toBe(1);
        expect(ctx.events).toContainEqual({ type: 'cycle', amount: 3, manual: true });
    });

    it('rolls lucky cycles', () => {
        const state = makeState({ upgrades: { var_x: 2, if_crit: 50 } });
        const ctx = makeContext(sequenceRng(0, 0.99));
        expect(manualRun(state, ctx)).toBe(200);
        expect(ctx.events[0]).toEqual({ type: 'crit', amount: 200, manual: true });
    });
});

describe('tick', () => {
    it('produces nothing without while(true)', () => {
        const state = makeState();
        tick(state, 10, makeContext());
        expect(state.money).toBe(0);
        expect(state.time).toBe(10);
    });

    it('keeps fractional cycles between ticks', () => {
        const state = makeState({ upgrades: { while_loop: 1, var_x: 2 } });
        const ctx = makeContext();
        tick(state, 0.6, ctx);
        expect(state.money).toBe(0);
        tick(state, 0.6, ctx);
        expect(state.money).toBe(2);
        expect(state.cycleProgress).toBeCloseTo(0.2);
    });

    it('uses the expected value when a tick holds many cycles', () => {
        const state = makeState({
            upgrades: { while_loop: 1, sleep_time: 100, dyson_sphere: 25, var_x: 10, if_crit: 10 },
        });
        expect(cyclesPerSecond(state)).toBeGreaterThan(BALANCE.maxRolledCyclesPerTick);
        const expected = incomePerSecond(state);
        tick(state, 1, makeContext());
        expect(state.money).toBeGreaterThan(expected * 0.95);
        expect(state.money).toBeLessThan(expected * 1.05);
    });

    it('produces Qubits with entangle()', () => {
        const state = makeState({ upgrades: { entangle: 3 }, patch: { era: 8, lifetimeCommits: 75_000 } });
        tick(state, 2, makeContext());
        expect(state.qubits).toBe(6);
    });

    it('lets the AI optimizer buy the cheapest installed level every 10 s', () => {
        const state = makeState({ upgrades: { ai_optimizer: 1, sleep_time: 1 }, patch: { money: 100 } });
        const ctx = makeContext();
        tick(state, 10, ctx);
        expect(state.upgrades.var_x).toBe(2);
        expect(ctx.events).toContainEqual({ type: 'purchase', target: 'var_x', level: 2, auto: true });
    });
});

describe('anomalies', () => {
    const era4 = () => makeState({ upgrades: { while_loop: 1 }, patch: { era: 4, lifetimeCommits: 50 } });

    it('never spawn in era 1', () => {
        const state = makeState({ upgrades: { while_loop: 1 } });
        tick(state, 1, makeContext(sequenceRng(0)));
        expect(state.anomalies).toHaveLength(0);
    });

    it('spawn from era 2 when the roll succeeds, one of each kind of the era at most', () => {
        const state = makeState({ upgrades: { while_loop: 1 }, patch: { era: 2, lifetimeCommits: 3 } });
        const ctx = makeContext(sequenceRng(0));
        tick(state, 1, ctx);
        tick(state, 1, ctx);
        expect(state.anomalies.map((anomaly) => anomaly.kind)).toEqual(['syntax_err']);
    });

    it('do not spawn during catch-up ticks', () => {
        const state = era4();
        tick(state, 30, makeContext(sequenceRng(0)));
        expect(state.anomalies).toHaveLength(0);
    });

    it('expire after their duration, except syntax errors', () => {
        const state = era4();
        const ctx = makeContext();
        spawnAnomaly(state, 'mem_leak', ctx);
        spawnAnomaly(state, 'syntax_err', ctx);
        tick(state, 21, ctx);
        expect(state.anomalies.map((anomaly) => anomaly.kind)).toEqual(['syntax_err']);
    });

    it('reward a manual patch: overclock, hotfix and Data Mining', () => {
        const state = makeState({ upgrades: { while_loop: 1, var_x: 5 }, patch: { era: 6, lifetimeCommits: 1500 } });
        const ctx = makeContext();
        const leak = spawnAnomaly(state, 'mem_leak', ctx);
        expect(patchAnomaly(state, leak.uid, ctx)).toBe(true);
        expect(state.buffs).toEqual([{ kind: 'overclock', expiresAt: 15 }]);
        const error = spawnAnomaly(state, 'syntax_err', ctx);
        patchAnomaly(state, error.uid, ctx);
        // The 1 500 Commits of the fixture count as spent: half of them still raise the income.
        expect(state.money).toBeCloseTo(5 * 2 * 30 * commitMultiplier(state));
        const ddos = spawnAnomaly(state, 'ddos_attack', ctx);
        patchAnomaly(state, ddos.uid, ctx);
        expect(state.commits).toBe(1);
        expect(state.lifetimeCommits).toBe(1501);
        expect(patchAnomaly(state, ddos.uid, ctx)).toBe(false);
    });

    it('pay half a Commit per DDoS patched by the Garbage Collector, accumulated', () => {
        const state = makeState({ skills: { auto_patcher: 1 }, patch: { era: 6, lifetimeCommits: 1500 } });
        const ctx = makeContext();
        for (const _round of [1, 2, 3]) {
            spawnAnomaly(state, 'ddos_attack', ctx);
            tick(state, 3, ctx);
        }
        expect(state.commits).toBe(1);
        expect(state.commitProgress).toBe(0.5);
    });

    it('lock half of the free RAM during a DDoS', () => {
        const state = makeState({ patch: { era: 6, lifetimeCommits: 1500 } });
        expect(spawnAnomaly(state, 'ddos_attack', makeContext()).lockedSlots).toBe(24);
    });

    it('are patched by the Garbage Collector after 3 s with half the reward', () => {
        const state = makeState({
            upgrades: { while_loop: 1 },
            skills: { auto_patcher: 1 },
            patch: { era: 4, lifetimeCommits: 50 },
        });
        const ctx = makeContext();
        spawnAnomaly(state, 'mem_leak', ctx);
        tick(state, 1, ctx);
        tick(state, 1, ctx);
        tick(state, 1, ctx);
        expect(state.anomalies).toHaveLength(0);
        expect(state.buffs[0]?.expiresAt).toBe(3 + 7.5);
        expect(ctx.events.some((event) => event.type === 'anomaly-patched' && event.auto)).toBe(true);
    });
});
