import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/core/data/balance';
import { canRefactor, refactor } from '../../src/core/engine/prestige';
import { makeContext, makeState, withoutLore } from '../helpers';

describe('refactor', () => {
    it('does nothing below one Commit', () => {
        const state = makeState({ patch: { runMoneyEarned: 300, money: 300 } });
        expect(canRefactor(state)).toBe(false);
        expect(refactor(state, makeContext())).toBe(0);
        expect(state.money).toBe(300);
    });

    it('converts the run into Commits and resets the script', () => {
        const state = makeState({
            upgrades: { while_loop: 1, var_x: 40, sleep_time: 30 },
            patch: {
                runMoneyEarned: 1e3 * BALANCE.prestigeMoneyDivisor,
                money: 1e5,
                lifetimeMoneyEarned: 4e5,
                qubits: 5,
                time: 900,
            },
        });
        const ctx = makeContext();
        expect(refactor(state, ctx)).toBe(10);
        expect(state).toMatchObject({
            money: 0,
            runMoneyEarned: 0,
            qubits: 0,
            time: 0,
            commits: 10,
            refactorCount: 1,
            era: 1,
        });
        expect(state.lifetimeMoneyEarned).toBe(4e5);
        expect(state.upgrades).toMatchObject({ manual_run: 1, var_x: 1, while_loop: 0, sleep_time: 0 });
        expect(withoutLore(ctx.events)).toEqual([
            { type: 'refactor', commits: 10, version: 'v0.1.0' },
            { type: 'release-unlocked', era: 2, version: 'v1.0.0' },
        ]);
    });

    it('keeps a share of levels with Code Legacy', () => {
        const state = makeState({
            upgrades: { while_loop: 1, var_x: 40, sleep_time: 30 },
            skills: { code_legacy: 5 },
            patch: { runMoneyEarned: 1e8 },
        });
        refactor(state, makeContext());
        expect(state.upgrades).toMatchObject({ var_x: 20, sleep_time: 15, while_loop: 0 });
    });
});
