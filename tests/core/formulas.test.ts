import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/core/data/balance';
import { REWRITES } from '../../src/core/data/rewrites';
import {
    affordableLevels,
    anomalyChancePerSecond,
    bonusCommits,
    commitMultiplier,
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
    upgradeBatchCost,
    upgradeCost,
    upgradeLevelsLeft,
} from '../../src/core/formulas';
import { makeState } from '../helpers';

describe('costs', () => {
    it('uses each upgrade own multiplier', () => {
        expect(upgradeCost(makeState({ upgrades: { var_x: 2 } }), 'var_x')).toBeCloseTo(11.8);
        expect(upgradeCost(makeState({ upgrades: { sleep_time: 2 } }), 'sleep_time')).toBeCloseTo(25 * 1.35 ** 2);
    });

    it('does not count the free starting level in the price', () => {
        expect(upgradeCost(makeState(), 'var_x')).toBe(10);
        expect(upgradeCost(makeState({ upgrades: { var_x: 0 } }), 'var_x')).toBe(10);
    });

    it('charges the base cost for one-shot purchases', () => {
        expect(upgradeCost(makeState(), 'while_loop')).toBe(25);
    });

    it('prices a batch as the sum of its levels, CI discount included', () => {
        const sumOf = (base: ReturnType<typeof makeState>, id: 'var_x' | 'while_loop', count: number) => {
            const state = structuredClone(base);
            let total = 0;
            for (let step = 0; step < count; step += 1) {
                total += upgradeCost(state, id);
                state.upgrades[id] += 1;
            }
            return total;
        };
        const plain = makeState({ upgrades: { var_x: 7 } });
        expect(upgradeBatchCost(plain, 'var_x', 10)).toBeCloseTo(sumOf(plain, 'var_x', 10), 6);
        expect(upgradeBatchCost(plain, 'var_x', 1)).toBe(upgradeCost(plain, 'var_x'));
        const discounted = makeState({ upgrades: { var_x: 3, ci_pipeline: 4 } });
        expect(upgradeBatchCost(discounted, 'var_x', 25)).toBeCloseTo(sumOf(discounted, 'var_x', 25), 6);
        expect(upgradeBatchCost(makeState(), 'while_loop', 1)).toBe(25);
    });

    it('counts the levels left, unlimited for uncapped instructions', () => {
        expect(upgradeLevelsLeft(makeState(), 'var_x')).toBe(Number.POSITIVE_INFINITY);
        expect(upgradeLevelsLeft(makeState({ upgrades: { while_loop: 1 } }), 'while_loop')).toBe(0);
    });

    it('affords as many levels as the funds pay for, never one more, up to the cap', () => {
        const base = makeState({ upgrades: { var_x: 5 } });
        for (const count of [1, 2, 9, 10, 40]) {
            const exact = upgradeBatchCost(base, 'var_x', count);
            expect(affordableLevels({ ...base, money: exact }, 'var_x')).toBe(count);
            expect(affordableLevels({ ...base, money: exact * (1 - 1e-12) }, 'var_x')).toBe(count - 1);
        }
        expect(affordableLevels(makeState({ patch: { money: 1e9 } }), 'while_loop')).toBe(1);
        expect(affordableLevels(makeState({ upgrades: { while_loop: 1 }, patch: { money: 1e9 } }), 'while_loop')).toBe(
            0,
        );
        expect(
            affordableLevels(makeState({ upgrades: { sleep_time: 95 }, patch: { money: 1e99 } }), 'sleep_time'),
        ).toBe(5);
    });

    it('rounds skill costs up to whole Commits', () => {
        expect(skillCost(makeState({ skills: { jit_compiler: 1 } }), 'jit_compiler')).toBe(6);
        expect(skillCost(makeState({ skills: { ram_expansion: 3 } }), 'ram_expansion')).toBe(41);
    });
});

describe('eras and RAM', () => {
    it.each([
        [0, 1],
        [2, 1],
        [3, 2],
        [10, 3],
        [79, 3],
        [80, 4],
        [250, 5],
        [1500, 6],
        [10_000, 7],
        [75_000, 8],
        [600_000, 9],
        [4_999_999, 9],
        [5_000_000, 10],
    ])('%i lifetime Commits is era %i', (commits, era) => {
        expect(eraForCommits(commits)).toBe(era);
    });

    it('starts with run() and let x installed in 8 slots', () => {
        const state = makeState();
        expect(ramUsed(state)).toBe(2);
        expect(ramMax(state)).toBe(8);
    });

    it('adds base RAM per era and 2 slots per expansion', () => {
        expect(ramMax(makeState({ patch: { era: 3, lifetimeCommits: 10 }, skills: { ram_expansion: 3 } }))).toBe(24);
    });

    it('charges RAM once per instruction, whatever its level', () => {
        expect(ramUsed(makeState({ upgrades: { var_x: 80 } }))).toBe(2);
    });

    it('removes slots held by a DDoS from the free RAM', () => {
        const state = makeState({ patch: { era: 6, lifetimeCommits: 1500 } });
        state.anomalies.push({
            uid: 1,
            kind: 'ddos_attack',
            spawnedAt: 0,
            expiresAt: 30,
            autoPatchAt: null,
            lockedSlots: 5,
        });
        expect(ramFree(state)).toBe(54 - 2 - 5);
    });
});

describe('speed', () => {
    it('is zero until while(true) or fork() is installed', () => {
        expect(cyclesPerSecond(makeState({ upgrades: { sleep_time: 10 } }))).toBe(0);
    });

    it('runs fork() without while(true), at its fixed pace', () => {
        expect(cyclesPerSecond(makeState({ upgrades: { fork_proc: 1, sleep_time: 10 } }))).toBe(
            BALANCE.forkCyclesPerLevel,
        );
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
        const commitBonus = 1 + REWRITES.commit_bonus[0] * 100 ** BALANCE.commitBonusExponent;
        expect(gainPerCycle(state)).toBeCloseTo(
            4 *
                (1 + BALANCE.multPerLevel * 2) *
                2 *
                (2 * (1 + BALANCE.loadBalancerPerLevel * 5)) *
                2 *
                (1 + BALANCE.cloudWorkerPerLevel * 10) *
                commitBonus,
        );
    });

    it('keeps a share of the spent Commits in the income bonus', () => {
        const state = makeState({ patch: { commits: 100, lifetimeCommits: 300 } });
        expect(bonusCommits(state)).toBe(100 + BALANCE.commitBonusSpentShare * 200);
        const hoarded = makeState({ patch: { commits: 300, lifetimeCommits: 300 } });
        expect(commitMultiplier(state)).toBeLessThan(commitMultiplier(hoarded));
        expect(commitMultiplier(state)).toBeGreaterThan(commitMultiplier(makeState({ patch: { commits: 100 } })));
    });

    it('multiplies base gain every 25 levels', () => {
        expect(milestoneMultiplier(24, 2, 25)).toBe(1);
        expect(milestoneMultiplier(50, 2, 25)).toBe(4);
        expect(gainPerCycle(makeState({ upgrades: { var_x: 25 } }))).toBe(25 * BALANCE.milestoneVarX);
    });

    it('averages criticals and superposition in the expected income', () => {
        const state = makeState({ upgrades: { if_crit: 5, cache_layer: 1, quantum_sup: 1 } });
        expect(expectedRollMultiplier(state)).toBeCloseTo(
            (1 + BALANCE.critChancePerLevel * 5 * (REWRITES.crit_base[0] + BALANCE.critMultPerCacheLevel - 1)) *
                (1 + BALANCE.quantumChancePerLevel * (BALANCE.quantumMult - 1)),
        );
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
    const divisor = BALANCE.prestigeMoneyDivisor;
    it.each([
        [0, 0],
        [0.999, 0],
        [1, 1],
        [1e3, 10],
        [1e6, 100],
        [1e9, 1000],
    ])('%d x the divisor earned gives %i Commits (each era needs 1000x the money)', (share, commits) => {
        expect(prestigeGain(makeState({ patch: { runMoneyEarned: share * divisor } }))).toBe(commits);
    });

    it('tells how much money the next Commit needs', () => {
        const state = makeState({ skills: { commit_boost: 5 } });
        const boost = 1 + 5 * BALANCE.commitBoostPerLevel;
        expect(moneyForCommits(state, 20)).toBeCloseTo(divisor * (20 / boost) ** 3);
        state.runMoneyEarned = moneyForCommits(state, 20);
        expect(prestigeGain(state)).toBe(20);
    });

    it('boosts Commits per Git Optimization level', () => {
        const state = makeState({ patch: { runMoneyEarned: 1e3 * divisor }, skills: { commit_boost: 5 } });
        expect(prestigeGain(state)).toBe(Math.floor(10 * (1 + 5 * BALANCE.commitBoostPerLevel)));
    });
});

describe('anomaly chance', () => {
    it('is zero in era 1 and grows with the RAM in use', () => {
        expect(anomalyChancePerSecond(makeState({ upgrades: { while_loop: 1 } }))).toBe(0);
        const state = makeState({ upgrades: { while_loop: 1 }, patch: { era: 2, lifetimeCommits: 3 } });
        expect(anomalyChancePerSecond(state)).toBeCloseTo(3 / 1000);
        state.upgrades.try_catch = 5;
        expect(anomalyChancePerSecond(state)).toBeCloseTo((5 / 1000) * 0.8);
    });
});
