import { UPGRADES } from '../data/upgrades';
import { currentEra, isSkillMaxed, isUpgradeMaxed, ramFree, skillCost, upgradeCost } from '../formulas';
import type { GameState, PurchaseFailure, PurchaseResult, SkillId, UpgradeId } from '../types';
import type { EngineContext } from './context';

export function upgradeBlocker(state: GameState, id: UpgradeId): PurchaseFailure | null {
    const def = UPGRADES[id];
    if (def.era > currentEra(state)) {
        return 'locked';
    }
    if (isUpgradeMaxed(state, id)) {
        return 'maxed';
    }
    if (state.upgrades[id] === 0 && def.ramCost > ramFree(state)) {
        return 'ram';
    }
    const wallet = def.currency === 'qubits' ? state.qubits : state.money;
    if (wallet < upgradeCost(state, id)) {
        return 'funds';
    }
    return null;
}

export function buyUpgrade(state: GameState, id: UpgradeId, ctx: EngineContext, auto = false): PurchaseResult {
    const blocker = upgradeBlocker(state, id);
    if (blocker) {
        return { ok: false, reason: blocker };
    }
    const cost = upgradeCost(state, id);
    if (UPGRADES[id].currency === 'qubits') {
        state.qubits -= cost;
    } else {
        state.money -= cost;
    }
    state.upgrades[id] += 1;
    const level = state.upgrades[id];
    ctx.emit({ type: 'purchase', target: id, level, auto });
    return { ok: true, level };
}

export function skillBlocker(state: GameState, id: SkillId): PurchaseFailure | null {
    if (isSkillMaxed(state, id)) {
        return 'maxed';
    }
    if (state.commits < skillCost(state, id)) {
        return 'funds';
    }
    return null;
}

export function buySkill(state: GameState, id: SkillId, ctx: EngineContext): PurchaseResult {
    const blocker = skillBlocker(state, id);
    if (blocker) {
        return { ok: false, reason: blocker };
    }
    state.commits -= skillCost(state, id);
    state.skills[id] += 1;
    const level = state.skills[id];
    ctx.emit({ type: 'purchase', target: id, level, auto: false });
    return { ok: true, level };
}
