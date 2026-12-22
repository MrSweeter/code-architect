import { describe, expect, it } from 'vitest';
import { UPGRADES } from '../../src/core/data/upgrades';
import { buySkill, buyUpgrade, upgradeBlocker, upgradeCount } from '../../src/core/engine/purchase';
import { upgradeBatchCost } from '../../src/core/formulas';
import { UPGRADE_IDS } from '../../src/core/types';
import { makeContext, makeState } from '../helpers';

describe('instructions that need a parent', () => {
    it('point to an instruction of the same era or an earlier one', () => {
        for (const id of UPGRADE_IDS) {
            const parent = UPGRADES[id].requires;
            if (parent !== undefined) {
                expect(parent, id).not.toBe(id);
                expect(UPGRADES[parent].era, id).toBeLessThanOrEqual(UPGRADES[id].era);
            }
        }
    });

    it('form chains that end on an instruction without a parent', () => {
        for (const id of UPGRADE_IDS) {
            const seen = new Set<string>([id]);
            for (let parent = UPGRADES[id].requires; parent !== undefined; parent = UPGRADES[parent].requires) {
                expect(seen.has(parent), `${id} loops back to ${parent}`).toBe(false);
                seen.add(parent);
            }
        }
    });

    it('never cost more to install than the child, in the same currency', () => {
        // A child behind a dearer parent would unlock later than its own price says: a hidden pacing wall.
        for (const id of UPGRADE_IDS) {
            const parent = UPGRADES[id].requires;
            if (parent !== undefined && UPGRADES[parent].currency === UPGRADES[id].currency) {
                expect(UPGRADES[parent].baseCost, id).toBeLessThanOrEqual(UPGRADES[id].baseCost);
            }
        }
    });

    it('refuses sleep() until while(true) is installed', () => {
        const state = makeState({ patch: { money: 1e3 } });
        expect(buyUpgrade(state, 'sleep_time', makeContext())).toEqual({ ok: false, reason: 'requires' });
        expect(buyUpgrade(state, 'while_loop', makeContext()).ok).toBe(true);
        expect(buyUpgrade(state, 'sleep_time', makeContext()).ok).toBe(true);
    });

    it('stays open while a 404 disables the parent', () => {
        const state = makeState({ upgrades: { while_loop: 1 }, patch: { money: 1e3 } });
        state.anomalies.push({
            uid: 1,
            kind: 'not_found',
            spawnedAt: 0,
            expiresAt: null,
            autoPatchAt: null,
            lockedSlots: 0,
            target: 'while_loop',
        });
        expect(upgradeBlocker(state, 'sleep_time')).toBeNull();
    });

    it('reports a maxed child as maxed, even without its parent after a Refactoring', () => {
        const state = makeState({ upgrades: { sleep_time: 100 }, patch: { money: 1e9 } });
        expect(upgradeBlocker(state, 'sleep_time')).toBe('maxed');
    });
});

describe('buyUpgrade', () => {
    it('installs an instruction and spends money', () => {
        const state = makeState({ patch: { money: 30 } });
        const ctx = makeContext();
        expect(buyUpgrade(state, 'while_loop', ctx)).toEqual({ ok: true, level: 1 });
        expect(state.money).toBe(5);
        expect(ctx.events).toEqual([{ type: 'purchase', target: 'while_loop', level: 1, auto: false }]);
    });

    it('refuses instructions of a later era', () => {
        expect(buyUpgrade(makeState({ patch: { money: 1e9 } }), 'var_mult', makeContext())).toEqual({
            ok: false,
            reason: 'locked',
        });
    });

    it('refuses a new instruction when the RAM is full, but still levels installed ones', () => {
        const state = makeState({
            upgrades: { while_loop: 1, sleep_time: 1, printf_x: 1, define_k: 1, fork_proc: 1 },
            patch: { money: 1e9, era: 2, lifetimeCommits: 3 },
        });
        state.upgrades.goto_loop = 1;
        state.upgrades.gosub = 1;
        expect(buyUpgrade(state, 'peek_poke', makeContext())).toEqual({ ok: false, reason: 'ram' });
        expect(buyUpgrade(state, 'gosub', makeContext()).ok).toBe(true);
    });

    it('refuses maxed and unaffordable upgrades', () => {
        expect(
            buyUpgrade(makeState({ upgrades: { while_loop: 1 }, patch: { money: 1e9 } }), 'while_loop', makeContext()),
        ).toEqual({
            ok: false,
            reason: 'maxed',
        });
        expect(buyUpgrade(makeState({ patch: { money: 5 } }), 'var_x', makeContext())).toEqual({
            ok: false,
            reason: 'funds',
        });
    });

    it('buys a batch at once: one payment, one event, the final level', () => {
        const priced = makeState({ upgrades: { var_x: 4 } });
        const cost = upgradeBatchCost(priced, 'var_x', 10);
        const state = makeState({ upgrades: { var_x: 4 }, patch: { money: cost + 1 } });
        const ctx = makeContext();
        expect(buyUpgrade(state, 'var_x', ctx, false, 10)).toEqual({ ok: true, level: 14 });
        expect(state.money).toBeCloseTo(1, 6);
        expect(ctx.events).toEqual([{ type: 'purchase', target: 'var_x', level: 14, auto: false }]);
    });

    it('refuses a batch it cannot pay in full', () => {
        const cost = upgradeBatchCost(makeState(), 'var_x', 10);
        const state = makeState({ patch: { money: cost * 0.99 } });
        expect(buyUpgrade(state, 'var_x', makeContext(), false, 10)).toEqual({ ok: false, reason: 'funds' });
        expect(state.upgrades.var_x).toBe(1);
    });

    it('caps a batch at the levels left', () => {
        const state = makeState({ upgrades: { while_loop: 1, sleep_time: 97 }, patch: { money: 1e99 } });
        expect(upgradeCount(state, 'sleep_time', 10)).toBe(3);
        expect(upgradeCount(state, 'sleep_time', 'max')).toBe(3);
        expect(buyUpgrade(state, 'sleep_time', makeContext(), false, 100)).toEqual({ ok: true, level: 100 });
    });

    it('installs one level at a time, whatever the amount', () => {
        const state = makeState({ patch: { money: 1e99 } });
        expect(state.upgrades.sleep_time).toBe(0);
        expect(upgradeCount(state, 'sleep_time', 10)).toBe(1);
        expect(upgradeCount(state, 'sleep_time', 'max')).toBe(1);
    });

    it('counts max as the affordable levels, at least one', () => {
        const priced = makeState({ upgrades: { var_x: 2 } });
        const state = makeState({ upgrades: { var_x: 2 }, patch: { money: upgradeBatchCost(priced, 'var_x', 6) } });
        expect(upgradeCount(state, 'var_x', 'max')).toBe(6);
        expect(upgradeCount(makeState({ patch: { money: 0 } }), 'var_x', 'max')).toBe(1);
        expect(upgradeCount(state, 'var_x', 100)).toBe(100);
    });

    it('pays qubitGate with Qubits', () => {
        const state = makeState({ patch: { era: 8, lifetimeCommits: 75_000, money: 1e15, qubits: 150 } });
        expect(buyUpgrade(state, 'qubit_gate', makeContext()).ok).toBe(true);
        expect(state.qubits).toBe(50);
        expect(state.money).toBe(1e15);
    });
});

describe('buySkill', () => {
    it('spends Commits and refuses when short or maxed', () => {
        const state = makeState({ patch: { commits: 20 } });
        expect(buySkill(state, 'auto_patcher', makeContext())).toEqual({ ok: true, level: 1 });
        expect(state.commits).toBe(5);
        expect(buySkill(state, 'auto_patcher', makeContext())).toEqual({ ok: false, reason: 'maxed' });
        expect(buySkill(state, 'jit_compiler', makeContext())).toEqual({ ok: true, level: 1 });
        expect(buySkill(state, 'jit_compiler', makeContext())).toEqual({ ok: false, reason: 'funds' });
    });
});
