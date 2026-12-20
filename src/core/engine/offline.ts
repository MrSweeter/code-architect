import { BALANCE } from '../data/balance';
import { incomePerSecond } from '../formulas';
import type { GameState } from '../types';
import type { EngineContext } from './context';
import { addMoney } from './economy';

/** Session average when the session was long enough to mean something, else the current rate. */
export function sessionAverageIncome(state: GameState): number {
    if (state.session.seconds >= 30) {
        return state.session.earned / state.session.seconds;
    }
    return incomePerSecond(state);
}

/** Remembers the income rate used by the next offline catch-up; call it before saving. */
export function recordSessionAverage(state: GameState): void {
    state.offlineIncomePerSec = sessionAverageIncome(state);
}

/** Grants offline gains with Deploiement Cloud, a share of the session average; returns the amount earned. */
export function applyOfflineProgress(state: GameState, now: number, ctx: EngineContext): number {
    const elapsed = Math.max(0, (now - state.lastSavedAt) / 1000);
    state.lastSavedAt = now;
    let amount = 0;
    // Production stays down through the absence while a critical anomaly waits for its fix.
    if (state.skills.offline_calc > 0 && elapsed >= 1 && state.critical === null) {
        const seconds = Math.min(elapsed, BALANCE.offlineMaxSeconds);
        amount = state.offlineIncomePerSec * BALANCE.offlineIncomeShare * seconds;
        if (amount > 0) {
            addMoney(state, amount);
            ctx.emit({ type: 'offline', seconds, amount });
        }
    }
    // Reset after the grant so offline gains never inflate the next session average.
    state.session = { earned: 0, seconds: 0 };
    return amount;
}
