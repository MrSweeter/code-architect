import { UPGRADES } from '../data/upgrades';
import {
    affordableLevels,
    currentEra,
    isSkillMaxed,
    isUpgradeMaxed,
    ramFree,
    skillCost,
    upgradeBatchCost,
    upgradeLevelsLeft,
} from '../formulas';
import type { BuyAmount, GameState, PurchaseFailure, PurchaseResult, SkillId, UpgradeId } from '../types';
import type { EngineContext } from './context';
import { markAction } from './criticals';

/**
 * Levels one click buys at this buy amount: capped by the levels left, and never below one, so a
 * blocked row still prices a single level. `max` buys what the player can afford. Installing takes
 * RAM, a choice of its own, so the first level is always bought alone.
 */
export function upgradeCount(state: GameState, id: UpgradeId, amount: BuyAmount): number {
    if (state.upgrades[id] === 0) {
        return 1;
    }
    const wanted = amount === 'max' ? affordableLevels(state, id) : Math.min(amount, upgradeLevelsLeft(state, id));
    return Math.max(1, wanted);
}

/** Why `count` levels of an instruction cannot be bought at once, or `null` when they can. */
export function upgradeBlocker(state: GameState, id: UpgradeId, count = 1): PurchaseFailure | null {
    const def = UPGRADES[id];
    if (def.era > currentEra(state)) {
        return 'locked';
    }
    if (isUpgradeMaxed(state, id)) {
        return 'maxed';
    }
    // The bought level, not `level()`: a 404 or a critical on the parent never locks the shop.
    if (def.requires !== undefined && state.upgrades[def.requires] === 0) {
        return 'requires';
    }
    if (state.upgrades[id] === 0 && def.ramCost > ramFree(state)) {
        return 'ram';
    }
    if (state[def.currency] < upgradeBatchCost(state, id, count)) {
        return 'funds';
    }
    return null;
}

/** Buys `count` levels at once (see `upgradeCount`), with a single `purchase` event for the batch. */
export function buyUpgrade(
    state: GameState,
    id: UpgradeId,
    ctx: EngineContext,
    auto = false,
    count = 1,
): PurchaseResult {
    const levels = Math.min(Math.max(1, Math.floor(count)), Math.max(1, upgradeLevelsLeft(state, id)));
    const blocker = upgradeBlocker(state, id, levels);
    if (blocker) {
        return { ok: false, reason: blocker };
    }
    state[UPGRADES[id].currency] -= upgradeBatchCost(state, id, levels);
    state.upgrades[id] += levels;
    if (!auto) {
        // The player's purchases break the GOTO momentum; the AI optimizer's do not.
        state.lastPurchaseAt = state.time;
        markAction(state);
    }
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
    markAction(state);
    state.commits -= skillCost(state, id);
    state.skills[id] += 1;
    const level = state.skills[id];
    ctx.emit({ type: 'purchase', target: id, level, auto: false });
    return { ok: true, level };
}
