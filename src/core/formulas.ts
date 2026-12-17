import type { ANOMALIES } from './data/anomalies';
import { BALANCE } from './data/balance';
import { ERAS } from './data/eras';
import { SKILLS } from './data/skills';
import { UPGRADES } from './data/upgrades';
import { ERA_IDS, type EraId, type GameState, type SkillId, UPGRADE_IDS, type UpgradeId } from './types';

//#region Costs

export function levelCost(baseCost: number, costMult: number | null, level: number): number {
    return baseCost * (costMult ?? 1) ** level;
}

export function upgradeCost(state: GameState, id: UpgradeId): number {
    const def = UPGRADES[id];
    return levelCost(def.baseCost, def.costMult, state.upgrades[id]);
}

export function skillCost(state: GameState, id: SkillId): number {
    const def = SKILLS[id];
    return Math.ceil(levelCost(def.baseCost, def.costMult, state.skills[id]));
}

export function isUpgradeMaxed(state: GameState, id: UpgradeId): boolean {
    const max = UPGRADES[id].maxLevel;
    return max !== null && state.upgrades[id] >= max;
}

export function isSkillMaxed(state: GameState, id: SkillId): boolean {
    return state.skills[id] >= SKILLS[id].maxLevel;
}

//#endregion
//#region Eras and RAM

/** The latest era whose release these Commits unlock; the player still has to ship it. */
export function eraForCommits(lifetimeCommits: number): EraId {
    let era: EraId = 1;
    for (const id of ERA_IDS) {
        if (lifetimeCommits >= ERAS[id].unlockLifetimeCommits) {
            era = id;
        }
    }
    return era;
}

export function currentEra(state: GameState): EraId {
    return state.era;
}

export function ramMax(state: GameState): number {
    return ERAS[currentEra(state)].baseRam + BALANCE.ramPerExpansion * state.skills.ram_expansion;
}

export function ramUsed(state: GameState): number {
    let used = 0;
    for (const id of UPGRADE_IDS) {
        if (state.upgrades[id] > 0) {
            used += UPGRADES[id].ramCost;
        }
    }
    return used;
}

export function ramLocked(state: GameState): number {
    let locked = 0;
    for (const anomaly of state.anomalies) {
        locked += anomaly.lockedSlots;
    }
    return locked;
}

export function ramFree(state: GameState): number {
    return Math.max(0, ramMax(state) - ramUsed(state) - ramLocked(state));
}

//#endregion
//#region Production

export function milestoneMultiplier(level: number, factor: number): number {
    return factor ** Math.floor(level / BALANCE.milestoneEvery);
}

function hasAnomaly(state: GameState, kind: keyof typeof ANOMALIES): boolean {
    return state.anomalies.some((anomaly) => anomaly.kind === kind);
}

function hasOverclock(state: GameState): boolean {
    return state.buffs.some((buff) => buff.kind === 'overclock' && buff.expiresAt > state.time);
}

/** Cycles per second of the main loop, 0 until `while(true)` is installed. */
export function cyclesPerSecond(state: GameState): number {
    if (state.upgrades.while_loop === 0) {
        return 0;
    }
    const sleep = state.upgrades.sleep_time;
    let speed =
        (1 + BALANCE.jitPerLevel * state.skills.jit_compiler) /
        (BALANCE.baseCycleSeconds * BALANCE.sleepFactor ** sleep);
    if (hasOverclock(state)) {
        speed *= BALANCE.overclockSpeedFactor;
    }
    if (hasAnomaly(state, 'mem_leak')) {
        speed *= BALANCE.memLeakSpeedFactor;
    }
    return speed;
}

/** Displayed `sleep()` value of the script, in milliseconds. */
export function sleepMs(state: GameState): number {
    const speed = cyclesPerSecond(state);
    return speed > 0 ? 1000 / speed : 1000;
}

export function baseGain(state: GameState): number {
    const x = state.upgrades.var_x;
    return x * milestoneMultiplier(x, BALANCE.milestoneVarX);
}

export function gainMultiplier(state: GameState): number {
    const mult = state.upgrades.var_mult;
    return 1 + BALANCE.multPerLevel * mult;
}

/** Income bonus of unspent Commits, as a fraction (0.89 = +89%). */
export function commitBonus(commits: number): number {
    return BALANCE.commitIncomeBonus * commits ** BALANCE.commitBonusExponent;
}

export function commitMultiplier(state: GameState): number {
    return 1 + commitBonus(state.commits);
}

export function callsPerCycle(state: GameState): number {
    return 1 + state.upgrades.func_compress;
}

export function threadFactor(state: GameState): number {
    return (1 + state.upgrades.multi_thread) * (1 + BALANCE.loadBalancerPerLevel * state.upgrades.load_balancer);
}

export function superpositionFactor(state: GameState): number {
    return 1 + state.upgrades.qubit_gate;
}

export function cloudFactor(state: GameState): number {
    return 1 + BALANCE.cloudWorkerPerLevel * state.upgrades.cloud_workers;
}

export function critChance(state: GameState): number {
    if (hasAnomaly(state, 'syntax_err')) {
        return 0;
    }
    return Math.min(1, BALANCE.critChancePerLevel * state.upgrades.if_crit);
}

export function critMultiplier(state: GameState): number {
    return BALANCE.critBaseMult + BALANCE.critMultPerCacheLevel * state.upgrades.cache_layer;
}

export function quantumChance(state: GameState): number {
    return Math.min(1, BALANCE.quantumChancePerLevel * state.upgrades.quantum_sup);
}

/** Gain of one cycle before the random critical and quantum rolls. */
export function gainPerCycle(state: GameState): number {
    return (
        baseGain(state) *
        gainMultiplier(state) *
        commitMultiplier(state) *
        callsPerCycle(state) *
        threadFactor(state) *
        superpositionFactor(state) *
        cloudFactor(state)
    );
}

/** Average multiplier brought by critical and quantum rolls. */
export function expectedRollMultiplier(state: GameState): number {
    const crit = 1 + critChance(state) * (critMultiplier(state) - 1);
    const quantum = 1 + quantumChance(state) * (BALANCE.quantumMult - 1);
    return crit * quantum;
}

export function expectedGainPerCycle(state: GameState): number {
    return gainPerCycle(state) * expectedRollMultiplier(state);
}

export function incomePerSecond(state: GameState): number {
    return expectedGainPerCycle(state) * cyclesPerSecond(state);
}

export function qubitsPerSecond(state: GameState): number {
    return state.upgrades.entangle;
}

//#endregion
//#region Prestige and anomalies

export function prestigeGain(state: GameState): number {
    const raw = (state.runMoneyEarned / BALANCE.prestigeMoneyDivisor) ** BALANCE.prestigeExponent;
    // Float roots fall just short of whole numbers (1000 ** (1 / 3) is 9.999...): without the epsilon,
    // earning exactly moneyForCommits(n) would give n - 1.
    return Math.floor(raw * (1 + BALANCE.commitBoostPerLevel * state.skills.commit_boost) + 1e-9);
}

/** Money to earn in a run for the Refactoring to give `commits` Commits. */
export function moneyForCommits(state: GameState, commits: number): number {
    const boost = 1 + BALANCE.commitBoostPerLevel * state.skills.commit_boost;
    return BALANCE.prestigeMoneyDivisor * (commits / boost) ** (1 / BALANCE.prestigeExponent);
}

export function legacyKeepShare(state: GameState): number {
    return BALANCE.legacyKeepPerLevel * state.skills.code_legacy;
}

export function anomalyChancePerSecond(state: GameState): number {
    if (currentEra(state) < 2 || state.upgrades.while_loop === 0) {
        return 0;
    }
    const reduction = 1 - BALANCE.tryCatchReductionPerLevel * state.upgrades.try_catch;
    return ramUsed(state) * BALANCE.bugChancePerRamSlot * Math.max(0, reduction);
}

//#endregion
