import { BALANCE } from '../data/balance';
import { UPGRADES } from '../data/upgrades';
import { aiOptimizerPeriod, isUpgradeMaxed, level, upgradeCost } from '../formulas';
import { type GameState, UPGRADE_IDS, type UpgradeId } from '../types';
import type { EngineContext } from './context';
import { buyUpgrade, upgradeBlocker } from './purchase';

/** Cheapest next level of an installed money instruction; the AI never spends RAM, stars or Qubits. */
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
    if (level(state, 'ai_optimizer') === 0) {
        return;
    }
    const period = aiOptimizerPeriod(state);
    state.aiTimer += dt;
    while (state.aiTimer >= period) {
        state.aiTimer -= period;
        const target = cheapestAiTarget(state);
        if (target) {
            buyUpgrade(state, target, ctx, true);
        }
    }
}

/** Instructions that can replicate: installed, with more than one level, not maxed. */
function replicable(state: GameState): UpgradeId[] {
    return UPGRADE_IDS.filter(
        (id) => state.upgrades[id] > 0 && UPGRADES[id].costMult !== null && !isUpgradeMaxed(state, id),
    );
}

/** replicate(): every 10 s, each instruction may gain a free level (2% per level), never past its max. */
export function runReplication(state: GameState, dt: number, ctx: EngineContext): void {
    const chance = BALANCE.replicateChancePerLevel * level(state, 'replicate');
    if (chance <= 0) {
        return;
    }
    state.replicateTimer += dt;
    while (state.replicateTimer >= BALANCE.replicatePeriod) {
        state.replicateTimer -= BALANCE.replicatePeriod;
        const targets = replicable(state).filter(() => ctx.rng() < chance);
        for (const id of targets) {
            state.upgrades[id] += 1;
        }
        if (targets.length > 0) {
            ctx.emit({ type: 'replicated', targets });
        }
    }
}
