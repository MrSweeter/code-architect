import { BALANCE } from '../data/balance';
import { UPGRADES } from '../data/upgrades';
import { upgradeCost } from '../formulas';
import { type GameState, UPGRADE_IDS, type UpgradeId } from '../types';
import type { EngineContext } from './context';
import { buyUpgrade, upgradeBlocker } from './purchase';

/** Cheapest next level of an installed money instruction; the AI never spends RAM or Qubits for the player. */
export function cheapestAiTarget(state: GameState): UpgradeId | null {
    let best: UpgradeId | null = null;
    let bestCost = Number.POSITIVE_INFINITY;
    for (const id of UPGRADE_IDS) {
        if (state.upgrades[id] === 0 || UPGRADES[id].currency !== 'money') {
            continue;
        }
        if (upgradeBlocker(state, id) !== null) {
            continue;
        }
        const cost = upgradeCost(state, id);
        if (cost < bestCost) {
            best = id;
            bestCost = cost;
        }
    }
    return best;
}

export function runAiOptimizer(state: GameState, dt: number, ctx: EngineContext): void {
    if (state.upgrades.ai_optimizer === 0) {
        return;
    }
    state.aiTimer += dt;
    while (state.aiTimer >= BALANCE.aiOptimizerPeriod) {
        state.aiTimer -= BALANCE.aiOptimizerPeriod;
        const target = cheapestAiTarget(state);
        if (target) {
            buyUpgrade(state, target, ctx, true);
        }
    }
}
