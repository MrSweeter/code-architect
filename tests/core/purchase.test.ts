import { describe, expect, it } from 'vitest';
import { buySkill, buyUpgrade } from '../../src/core/engine/purchase';
import { makeContext, makeState } from '../helpers';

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
            upgrades: { while_loop: 1, sleep_time: 1 },
            patch: { money: 1e9, era: 2, lifetimeCommits: 10 },
        });
        state.upgrades.var_mult = 1;
        state.upgrades.if_crit = 1;
        expect(buyUpgrade(state, 'func_compress', makeContext())).toEqual({ ok: false, reason: 'ram' });
        expect(buyUpgrade(state, 'var_mult', makeContext()).ok).toBe(true);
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

    it('pays qubitGate with Qubits', () => {
        const state = makeState({ patch: { era: 4, lifetimeCommits: 1000, money: 1e15, qubits: 150 } });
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
