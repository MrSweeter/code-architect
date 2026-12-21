import { UPGRADES } from '../data/upgrades';
import { legacyKeepShare, prestigeGain } from '../formulas';
import { initialRewrites, initialUpgradeLevels } from '../state';
import { type GameState, UPGRADE_IDS } from '../types';
import type { EngineContext } from './context';
import { checkLore } from './lore';
import { currentVersion, earnCommits, formatVersion } from './release';

/** A Refactoring would wipe a critical anomaly: it waits for the incident fix. */
export function canRefactor(state: GameState): boolean {
    return state.critical === null && prestigeGain(state) >= 1;
}

/** Levels kept by Heritage de Code: never below the starting level of an instruction. */
export function keptUpgradeLevels(state: GameState): GameState['upgrades'] {
    const share = legacyKeepShare(state);
    const levels = initialUpgradeLevels();
    for (const id of UPGRADE_IDS) {
        const kept = Math.floor(state.upgrades[id] * share);
        levels[id] = Math.max(UPGRADES[id].initialLevel, kept);
    }
    return levels;
}

/** The Refactoring: converts the run into Commits and resets the script. Returns the Commits gained. */
export function refactor(state: GameState, ctx: EngineContext): number {
    if (!canRefactor(state)) {
        return 0;
    }
    const gain = prestigeGain(state);
    state.upgrades = keptUpgradeLevels(state);
    state.refactorCount += 1;
    state.eraRefactors += 1;
    state.runPatches = 0;
    state.money = 0;
    state.runMoneyEarned = 0;
    state.qubits = 0;
    state.visitors = 0;
    state.stars = 0;
    state.time = 0;
    state.cycleProgress = 0;
    state.aiTimer = 0;
    state.replicateTimer = 0;
    state.lastPurchaseAt = 0;
    state.lastActionAt = 0;
    state.rewrites = initialRewrites();
    // The causal loop pays on this Refactoring (prestigeGain above), then starts again.
    state.paradoxesPatched = 0;
    state.anomalies = [];
    state.buffs = [];
    ctx.emit({ type: 'refactor', commits: gain, version: formatVersion(currentVersion(state)) });
    earnCommits(state, gain, ctx);
    checkLore(state, ctx);
    return gain;
}
