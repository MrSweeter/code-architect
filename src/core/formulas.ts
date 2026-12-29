import { BALANCE } from './data/balance';
import { ERAS } from './data/eras';
import { REWRITES } from './data/rewrites';
import { SKILLS } from './data/skills';
import { UPGRADES } from './data/upgrades';
import {
    type AnomalyKind,
    type BuffKind,
    type EndingRecord,
    ERA_IDS,
    type EraId,
    type GameState,
    type RewriteId,
    type SkillId,
    UPGRADE_IDS,
    type UpgradeId,
} from './types';

/** The ending was reached in this cycle or a previous one (the Grand Refactoring clears `singularityAt`). */
export function hasEnded(state: GameState): boolean {
    return state.singularityAt !== null || state.ngPlus >= 1;
}

/** The ending with the numbers of this moment, but the play time of the Singularity when it is known. */
export function endingRecord(state: GameState): EndingRecord {
    return {
        ngPlus: state.ngPlus,
        playSeconds: state.singularityAt ?? state.stats.playSeconds,
        refactors: state.refactorCount,
        commits: state.lifetimeCommits,
        money: state.lifetimeMoneyEarned,
        manualRuns: state.stats.manualRuns,
        crits: state.stats.crits,
        quantumHits: state.stats.quantumHits,
        patched: state.stats.anomaliesPatched,
        incidents: state.stats.incidents,
        date: state.lastSavedAt,
    };
}

//#region Levels, anomalies and buffs

export function hasAnomaly(state: GameState, kind: AnomalyKind): boolean {
    return state.anomalies.some((anomaly) => anomaly.kind === kind);
}

export function hasBuff(state: GameState, kind: BuffKind): boolean {
    return state.buffs.some((buff) => buff.kind === kind && buff.expiresAt > state.time);
}

/** The instruction a 404 disables, while it is shown. */
export function disabledUpgrade(state: GameState): UpgradeId | null {
    return state.anomalies.find((anomaly) => anomaly.kind === 'not_found')?.target ?? null;
}

/** True while a critical anomaly stops production, until the player's incident fix. */
export function hasCritical(state: GameState): boolean {
    return state.critical !== null;
}

/**
 * Level an instruction works at: 0 while a 404 disables it, and 0 for all of them during a critical
 * anomaly. Costs and RAM use the bought level (`state.upgrades`); every effect goes through this.
 */
export function level(state: GameState, id: UpgradeId): number {
    if (hasCritical(state)) {
        return 0;
    }
    return disabledUpgrade(state) === id ? 0 : state.upgrades[id];
}

/** Current value of a constant that edit(gameData) can rewrite. */
export function rewriteValue(state: GameState, id: RewriteId): number {
    const tiers = REWRITES[id];
    return tiers[Math.min(state.rewrites[id], tiers.length - 1)] ?? tiers[0];
}

//#endregion
//#region Costs

export function levelCost(baseCost: number, costMult: number | null, currentLevel: number): number {
    return baseCost * (costMult ?? 1) ** currentLevel;
}

/** Share of every instruction cost that continuous integration removes, capped so nothing gets free. */
export function costReduction(state: GameState): number {
    return Math.min(BALANCE.ciCostReductionMax, BALANCE.ciCostReductionPerLevel * level(state, 'ci_pipeline'));
}

export function upgradeCost(state: GameState, id: UpgradeId): number {
    const def = UPGRADES[id];
    // Only bought levels raise the price: `x` starts at level 1 for free. A damaged save can hold less than that.
    const bought = Math.max(0, state.upgrades[id] - def.initialLevel);
    return levelCost(def.baseCost, def.costMult, bought) * (1 - costReduction(state));
}

/** Price of the next `count` levels of an instruction, bought at once: the sum of each level's cost. */
export function upgradeBatchCost(state: GameState, id: UpgradeId, count: number): number {
    if (count <= 1) {
        return count === 1 ? upgradeCost(state, id) : 0;
    }
    const def = UPGRADES[id];
    const ratio = def.costMult ?? 1;
    const first = upgradeCost(state, id);
    return ratio === 1 ? first * count : (first * (ratio ** count - 1)) / (ratio - 1);
}

/** Levels an instruction can still take: unlimited ones never run out. */
export function upgradeLevelsLeft(state: GameState, id: UpgradeId): number {
    const max = UPGRADES[id].maxLevel;
    return max === null ? Number.POSITIVE_INFINITY : Math.max(0, max - state.upgrades[id]);
}

/** Most levels of an instruction its currency pays for right now, capped by the levels it has left. */
export function affordableLevels(state: GameState, id: UpgradeId): number {
    const def = UPGRADES[id];
    const funds = state[def.currency];
    const first = upgradeCost(state, id);
    const left = upgradeLevelsLeft(state, id);
    if (left === 0 || funds < first) {
        return 0;
    }
    const ratio = def.costMult ?? 1;
    const estimate = ratio === 1 ? funds / first : Math.log(1 + (funds * (ratio - 1)) / first) / Math.log(ratio);
    // The closed form drifts by a level near exact prices; the batch cost has the last word.
    let count = Math.min(left, Math.max(1, Math.floor(estimate)));
    while (count > 1 && upgradeBatchCost(state, id, count) > funds) {
        count -= 1;
    }
    while (count < left && upgradeBatchCost(state, id, count + 1) <= funds) {
        count += 1;
    }
    return count;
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
    return (
        ERAS[currentEra(state)].baseRam +
        BALANCE.ramPerExpansion * state.skills.ram_expansion +
        BALANCE.dnaRamPerLevel * state.upgrades.dna_store
    );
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
//#region Speed

/** Cycles per second of the main loop and of fork(): 0 until `while(true)` or `fork()` is installed. */
export function cyclesPerSecond(state: GameState): number {
    let speed = 0;
    if (level(state, 'while_loop') > 0) {
        const delay = rewriteValue(state, 'base_delay') * BALANCE.sleepFactor ** level(state, 'sleep_time');
        speed =
            ((1 + BALANCE.jitPerLevel * state.skills.jit_compiler) / delay) *
            (1 + BALANCE.dataReadPerLevel * level(state, 'data_read')) *
            (1 + BALANCE.gpuSpeedPerLevel * level(state, 'gpu_cluster')) *
            (1 + BALANCE.dysonSpeedPerLevel * level(state, 'dyson_sphere'));
    }
    // fork(): a second process at a fixed pace, with or without the loop, which no speed-up multiplies.
    speed += BALANCE.forkCyclesPerLevel * level(state, 'fork_proc');
    if (hasBuff(state, 'overclock')) {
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

/** Seconds between two purchases of the AI optimizer. */
export function aiOptimizerPeriod(state: GameState): number {
    return BALANCE.aiOptimizerPeriod * BALANCE.fineTunePeriodFactor ** level(state, 'fine_tune');
}

//#endregion
//#region Web 1.0 and Open Source resources

export function visitorsPerSecond(state: GameState): number {
    const bookmark = hasBuff(state, 'bookmark') ? BALANCE.bookmarkVisitorFactor : 1;
    return level(state, 'html_page') * (1 + BALANCE.marqueePerLevel * level(state, 'marquee')) * bookmark;
}

/** run() clicks per second that CGI forms make from the visitors. */
export function autoClicksPerSecond(state: GameState): number {
    return BALANCE.cgiClickSharePerLevel * level(state, 'cgi_form') * visitorsPerSecond(state);
}

/** Cycles one click runs: itself, plus one per GOSUB level. */
export function cyclesPerClick(state: GameState): number {
    return 1 + level(state, 'gosub');
}

export function starsPerSecond(state: GameState): number {
    return level(state, 'publish_pkg');
}

export function qubitsPerSecond(state: GameState): number {
    return level(state, 'entangle');
}

//#endregion
//#region Gain

export function milestoneMultiplier(currentLevel: number, factor: number, every: number): number {
    return factor ** Math.floor(currentLevel / every);
}

/** Milestone bonus of `x`: x1.5 every 25 levels (fewer with the rewrite). */
export function varXBoost(state: GameState): number {
    return milestoneMultiplier(level(state, 'var_x'), BALANCE.milestoneVarX, rewriteValue(state, 'milestone_every'));
}

/** `#define K`: a flat gain added to `x`, outside its milestone bonus. */
export function defineGain(state: GameState): number {
    return BALANCE.defineGainPerLevel * level(state, 'define_k');
}

export function baseGain(state: GameState): number {
    return level(state, 'var_x') * varXBoost(state) + defineGain(state);
}

export function gainMultiplier(state: GameState): number {
    return 1 + BALANCE.multPerLevel * level(state, 'var_mult');
}

/** Income bonus of unspent Commits, as a fraction (0.89 = +89%). */
export function commitBonus(commits: number, coefficient: number = REWRITES.commit_bonus[0]): number {
    return coefficient * commits ** BALANCE.commitBonusExponent;
}

/** Commits behind the income bonus: the unspent ones, plus a share of those spent on skills. */
export function bonusCommits(state: GameState): number {
    const spent = Math.max(0, state.lifetimeCommits - state.commits);
    return state.commits + BALANCE.commitBonusSpentShare * spent;
}

export function commitMultiplier(state: GameState): number {
    return 1 + commitBonus(bonusCommits(state), rewriteValue(state, 'commit_bonus'));
}

export function callsPerCycle(state: GameState): number {
    return 1 + level(state, 'func_compress');
}

export function threadFactor(state: GameState): number {
    return (1 + level(state, 'multi_thread')) * (1 + BALANCE.loadBalancerPerLevel * level(state, 'load_balancer'));
}

export function superpositionFactor(state: GameState): number {
    return 1 + level(state, 'qubit_gate');
}

export function cloudFactor(state: GameState): number {
    return 1 + BALANCE.cloudWorkerPerLevel * level(state, 'cloud_workers');
}

/** GOTO momentum: grows with the seconds since the player's last purchase, up to +10% per level. */
export function momentumFactor(state: GameState): number {
    const seconds = Math.max(0, state.time - state.lastPurchaseAt);
    const cap = BALANCE.momentumCapPerLevel * level(state, 'goto_loop');
    return 1 + Math.min(BALANCE.momentumPerSecond * seconds, cap);
}

/** POKE: a lean script pays, +5% per level for each free RAM slot. */
export function pokeFactor(state: GameState): number {
    return 1 + BALANCE.pokePerFreeSlot * level(state, 'peek_poke') * ramFree(state);
}

export function hitCounterFactor(state: GameState): number {
    return 1 + BALANCE.hitCounterPerLevel * level(state, 'hit_counter') * Math.log10(Math.max(state.visitors, 1));
}

/** Imported packages and merged pull requests; a broken dependency cancels the imports. */
export function openSourceFactor(state: GameState): number {
    const imports = hasAnomaly(state, 'dep_break') ? 0 : level(state, 'import_lib');
    return BALANCE.importGainFactor ** imports * BALANCE.pullRequestGainFactor ** level(state, 'pull_request');
}

export function aiFactor(state: GameState): number {
    let factor = 1 + BALANCE.neuralNetPerLevel * level(state, 'neural_net');
    if (hasAnomaly(state, 'hallucination')) {
        factor *= BALANCE.hallucinationGainFactor;
    }
    if (hasBuff(state, 'training_data')) {
        factor *= BALANCE.trainingDataGainFactor;
    }
    return factor;
}

/** Nested universes: each simulate() level doubles the gain. */
export function simulationFactor(state: GameState): number {
    return BALANCE.simulateGainFactor ** level(state, 'simulate');
}

/**
 * Gain of one cycle before the random critical and quantum rolls: nothing during a paradox, the bare
 * minimum during a critical anomaly (no multiplier counts, Commits included).
 */
export function gainPerCycle(state: GameState): number {
    if (hasCritical(state)) {
        return BALANCE.criticalGain;
    }
    if (hasAnomaly(state, 'paradox')) {
        return 0;
    }
    return (
        baseGain(state) *
        gainMultiplier(state) *
        commitMultiplier(state) *
        callsPerCycle(state) *
        threadFactor(state) *
        superpositionFactor(state) *
        cloudFactor(state) *
        momentumFactor(state) *
        pokeFactor(state) *
        hitCounterFactor(state) *
        openSourceFactor(state) *
        aiFactor(state) *
        simulationFactor(state)
    );
}

export function critChance(state: GameState): number {
    if (hasAnomaly(state, 'syntax_err')) {
        return 0;
    }
    return Math.min(1, BALANCE.critChancePerLevel * level(state, 'if_crit'));
}

export function critMultiplier(state: GameState): number {
    return rewriteValue(state, 'crit_base') + BALANCE.critMultPerCacheLevel * level(state, 'cache_layer');
}

export function quantumChance(state: GameState): number {
    return Math.min(1, BALANCE.quantumChancePerLevel * level(state, 'quantum_sup'));
}

/** What a superposed cycle pays: x1000, +500 per Grover level. */
export function quantumMultiplier(state: GameState): number {
    return BALANCE.quantumMult + BALANCE.groverMultPerLevel * level(state, 'grover');
}

/** Average multiplier brought by critical and quantum rolls. */
export function expectedRollMultiplier(state: GameState): number {
    const crit = 1 + critChance(state) * (critMultiplier(state) - 1);
    const quantum = 1 + quantumChance(state) * (quantumMultiplier(state) - 1);
    return crit * quantum;
}

export function expectedGainPerCycle(state: GameState): number {
    return gainPerCycle(state) * expectedRollMultiplier(state);
}

/** Money per second of the loop and of the CGI clicks, without the player's own clicks. */
export function incomePerSecond(state: GameState): number {
    const cycles = cyclesPerSecond(state) + autoClicksPerSecond(state) * cyclesPerClick(state);
    return expectedGainPerCycle(state) * cycles;
}

/**
 * printf(x): what a manual run() click also earns, a share of x per level outside every multiplier, so it
 * carries Era 1 and fades later. Nothing during a paradox, like the cycle itself (`level` already gives 0
 * during a critical).
 */
export function printfBonus(state: GameState): number {
    if (hasAnomaly(state, 'paradox')) {
        return 0;
    }
    return BALANCE.printfXPerLevel * level(state, 'printf_x') * level(state, 'var_x');
}

/** Extra money of a manual click through the neural link: a share of the income per second. */
export function neuralLinkBonus(state: GameState): number {
    return BALANCE.neuralLinkPerLevel * level(state, 'neural_link') * incomePerSecond(state);
}

//#endregion
//#region Prestige and anomalies

/** Multiplier on Commits earned: Git Optimization, patched paradoxes and New Game+. */
export function commitGainFactor(state: GameState): number {
    return (
        (1 + BALANCE.commitBoostPerLevel * state.skills.commit_boost) *
        (1 + BALANCE.paradoxCommitBonus * state.paradoxesPatched) *
        BALANCE.ngPlusCommitFactor ** state.ngPlus
    );
}

export function prestigeGain(state: GameState): number {
    const raw = (state.runMoneyEarned / BALANCE.prestigeMoneyDivisor) ** BALANCE.prestigeExponent;
    // Float roots fall just short of whole numbers (1000 ** (1 / 3) is 9.999...): without the epsilon,
    // earning exactly moneyForCommits(n) would give n - 1.
    return Math.floor(raw * commitGainFactor(state) + 1e-9);
}

/** Money to earn in a run for the Refactoring to give `commits` Commits. */
export function moneyForCommits(state: GameState, commits: number): number {
    return BALANCE.prestigeMoneyDivisor * (commits / commitGainFactor(state)) ** (1 / BALANCE.prestigeExponent);
}

export function legacyKeepShare(state: GameState): number {
    return BALANCE.legacyKeepPerLevel * state.skills.code_legacy;
}

/** Anomaly rate: grows with the RAM in use and the imports, capped at one every 15 s (or rewritten cap). */
export function anomalyChancePerSecond(state: GameState): number {
    if (currentEra(state) < 2 || state.upgrades.while_loop === 0 || hasCritical(state)) {
        return 0;
    }
    const reduction = Math.max(0, 1 - BALANCE.tryCatchReductionPerLevel * level(state, 'try_catch'));
    const imports = 1 + BALANCE.importBugPerLevel * level(state, 'import_lib');
    const rate = ramUsed(state) * BALANCE.bugChancePerRamSlot * reduction * imports;
    return Math.min(rate, 1 / rewriteValue(state, 'anomaly_cap'));
}

//#endregion
