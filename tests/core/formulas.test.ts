import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/core/data/balance';
import {
    anomalyChancePerSecond,
    critChance,
    cyclesPerSecond,
    eraForCommits,
    expectedRollMultiplier,
    gainPerCycle,
    incomePerSecond,
    milestoneMultiplier,
    moneyForCommits,
    prestigeGain,
    ramFree,
    ramMax,
    ramUsed,
    skillCost,
    upgradeCost,
} from '../../src/core/formulas';
import { makeState } from '../helpers';

describe('costs', () => {
    it('uses each upgrade own multiplier', () => {
        expect(upgradeCost(makeState({ upgrades: { var_x: 1 } }), 'var_x')).toBeCloseTo(11.8);
        expect(upgradeCost(makeState({ upgrades: { sleep_time: 2 } }), 'sleep_time')).toBeCloseTo(25 * 1.35 ** 2);
    });

    it('charges the base cost for one-shot purchases', () => {
        expect(upgradeCost(makeState(), 'while_loop')).toBe(25);
    });

    it('rounds skill costs up to whole Commits', () => {
        expect(skillCost(makeState({ skills: { jit_compiler: 1 } }), 'jit_compiler')).toBe(6);
        expect(skillCost(makeState({ skills: { ram_expansion: 3 } }), 'ram_expansion')).toBe(80);
    });
});

describe('eras and RAM', () => {
    it.each([
        [0, 1],
        [9, 1],
        [10, 2],
        [99, 2],
        [100, 3],
        [1000, 4],
    ])('%i lifetime Commits is era %i', (commits, era) => {
        expect(eraForCommits(commits)).toBe(era);
    });

    it('starts with run() and let x installed in 4 slots', () => {
        const state = makeState();
        expect(ramUsed(state)).toBe(2);
        expect(ramMax(state)).toBe(4);
    });

    it('adds base RAM per era and 2 slots per expansion', () => {
        expect(ramMax(makeState({ patch: { era: 3, lifetimeCommits: 100 }, skills: { ram_expansion: 3 } }))).toBe(32);
    });

    it('charges RAM once per instruction, whatever its level', () => {
        expect(ramUsed(makeState({ upgrades: { var_x: 80 } }))).toBe(2);
    });

    it('removes slots held by a DDoS from the free RAM', () => {
        const state = makeState({ patch: { era: 3, lifetimeCommits: 100 } });
        state.anomalies.push({
            uid: 1,
            kind: 'ddos_attack',
            spawnedAt: 0,
            expiresAt: 30,
            autoPatchAt: null,
            lockedSlots: 5,
        });
        expect(ramFree(state)).toBe(26 - 2 - 5);
    });
});

describe('speed', () => {
    it('is zero until while(true) is installed', () => {
        expect(cyclesPerSecond(makeState({ upgrades: { sleep_time: 10 } }))).toBe(0);
    });

    it('applies sleep levels and JIT', () => {
        expect(cyclesPerSecond(makeState({ upgrades: { while_loop: 1 } }))).toBe(1);
        expect(cyclesPerSecond(makeState({ upgrades: { while_loop: 1, sleep_time: 25 } }))).toBeCloseTo(
            1 / BALANCE.sleepFactor ** 25,
        );
        const jit = makeState({ upgrades: { while_loop: 1 }, skills: { jit_compiler: 4 } });
        expect(cyclesPerSecond(jit)).toBeCloseTo(1 + 4 * BALANCE.jitPerLevel);
    });

    it('doubles with overclock and slows down with a memory leak', () => {
        const state = makeState({ upgrades: { while_loop: 1 } });
        state.buffs.push({ kind: 'overclock', expiresAt: 10 });
        expect(cyclesPerSecond(state)).toBe(2);
        state.anomalies.push({
            uid: 1,
            kind: 'mem_leak',
            spawnedAt: 0,
            expiresAt: 20,
            autoPatchAt: null,
            lockedSlots: 0,
        });
        expect(cyclesPerSecond(state)).toBeCloseTo(1.4);
    });
});

describe('gains', () => {
    it('multiplies every factor of the design formula', () => {
        const state = makeState({
            upgrades: {
                var_x: 4,
                var_mult: 2,
                func_compress: 1,
                multi_thread: 1,
                load_balancer: 5,
                qubit_gate: 1,
                cloud_workers: 10,
            },
            patch: { commits: 100 },
        });
        const commitBonus = 1 + BALANCE.commitIncomeBonus * 100 ** BALANCE.commitBonusExponent;
        expect(gainPerCycle(state)).toBeCloseTo(4 * 1.5 * 2 * 2 * 1.5 * 2 * 1.2 * commitBonus);
    });

    it('multiplies base gain every 25 levels', () => {
        expect(milestoneMultiplier(24, 2)).toBe(1);
        expect(milestoneMultiplier(50, 2)).toBe(4);
        expect(gainPerCycle(makeState({ upgrades: { var_x: 25 } }))).toBe(25 * BALANCE.milestoneVarX);
    });

    it('averages criticals and superposition in the expected income', () => {
        const state = makeState({ upgrades: { if_crit: 5, cache_layer: 1, quantum_sup: 1 } });
        expect(expectedRollMultiplier(state)).toBeCloseTo((1 + 0.1 * 11) * (1 + 0.02 * 999));
        const looping = makeState({ upgrades: { while_loop: 1, var_x: 3 } });
        expect(incomePerSecond(looping)).toBe(3);
    });

    it('blocks criticals during a syntax error', () => {
        const state = makeState({ upgrades: { if_crit: 10 } });
        state.anomalies.push({
            uid: 1,
            kind: 'syntax_err',
            spawnedAt: 0,
            expiresAt: null,
            autoPatchAt: null,
            lockedSlots: 0,
        });
        expect(critChance(state)).toBe(0);
    });
});

describe('prestige', () => {
    it.each([
        [0, 0],
        [399, 0],
        [400, 1],
        [4e5, 10],
        [4e8, 100],
        [4e11, 1000],
    ])('%d earned gives %i Commits (each era needs 1000x the money)', (money, commits) => {
        expect(prestigeGain(makeState({ patch: { runMoneyEarned: money } }))).toBe(commits);
    });

    it('tells how much money the next Commit needs', () => {
        const state = makeState({ skills: { commit_boost: 5 } });
        expect(moneyForCommits(state, 20)).toBeCloseTo(4e5);
        state.runMoneyEarned = moneyForCommits(state, 20);
        expect(prestigeGain(state)).toBe(20);
    });

    it('boosts Commits by 20% per Git Optimization level', () => {
        expect(prestigeGain(makeState({ patch: { runMoneyEarned: 4e5 }, skills: { commit_boost: 5 } }))).toBe(20);
    });
});

describe('anomaly chance', () => {
    it('is zero in era 1 and grows with the RAM in use', () => {
        expect(anomalyChancePerSecond(makeState({ upgrades: { while_loop: 1 } }))).toBe(0);
        const state = makeState({ upgrades: { while_loop: 1 }, patch: { era: 2, lifetimeCommits: 10 } });
        expect(anomalyChancePerSecond(state)).toBeCloseTo(3 / 1000);
        state.upgrades.try_catch = 5;
        expect(anomalyChancePerSecond(state)).toBeCloseTo((5 / 1000) * 0.8);
    });
});
