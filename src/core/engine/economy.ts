import { BALANCE } from '../data/balance';
import {
    critChance,
    critMultiplier,
    expectedRollMultiplier,
    gainPerCycle,
    incomePerSecond,
    quantumChance,
} from '../formulas';
import type { GameState } from '../types';
import type { EngineContext } from './context';

export function addMoney(state: GameState, amount: number): void {
    state.money += amount;
    state.runMoneyEarned += amount;
    state.lifetimeMoneyEarned += amount;
    state.session.earned += amount;
}

/** Runs one cycle with its own critical and quantum rolls, and returns the amount earned. */
export function runOneCycle(state: GameState, ctx: EngineContext, manual: boolean): number {
    let amount = gainPerCycle(state);
    if (ctx.rng() < critChance(state)) {
        amount *= critMultiplier(state);
        state.stats.crits += 1;
        ctx.emit({ type: 'crit', amount });
    }
    if (ctx.rng() < quantumChance(state)) {
        amount *= BALANCE.quantumMult;
        state.stats.quantumHits += 1;
        ctx.emit({ type: 'quantum', amount });
    }
    addMoney(state, amount);
    ctx.emit({ type: 'cycle', amount, manual });
    return amount;
}

/**
 * Runs `count` automatic cycles. Few cycles are rolled one by one so every critical shows up;
 * many cycles use the expected value, with one visual roll so fast scripts still flash.
 */
export function runCycles(state: GameState, ctx: EngineContext, count: number): number {
    if (count <= 0) {
        return 0;
    }
    if (count <= BALANCE.maxRolledCyclesPerTick) {
        let total = 0;
        for (let index = 0; index < count; index++) {
            total += runOneCycle(state, ctx, false);
        }
        return total;
    }
    const amount = gainPerCycle(state) * expectedRollMultiplier(state) * count;
    addMoney(state, amount);
    const critOdds = 1 - (1 - critChance(state)) ** count;
    if (ctx.rng() < critOdds) {
        ctx.emit({ type: 'crit', amount: gainPerCycle(state) * critMultiplier(state) });
    }
    const quantumOdds = 1 - (1 - quantumChance(state)) ** count;
    if (ctx.rng() < quantumOdds) {
        ctx.emit({ type: 'quantum', amount: gainPerCycle(state) * BALANCE.quantumMult });
    }
    ctx.emit({ type: 'cycle', amount, manual: false });
    return amount;
}

export function grantProductionSeconds(state: GameState, seconds: number): number {
    const amount = incomePerSecond(state) * seconds;
    addMoney(state, amount);
    return amount;
}
