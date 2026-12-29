import { UPGRADES } from './data/upgrades';
import {
    type GameState,
    REWRITE_IDS,
    type RewriteId,
    SKILL_IDS,
    type SkillId,
    UPGRADE_IDS,
    type UpgradeId,
} from './types';

/**
 * Shape of the saved state. Stays 1 until the first release: before it, saves are not migrated and a save of
 * another version starts a new game.
 */
export const SAVE_VERSION = 1;

export function initialUpgradeLevels(): Record<UpgradeId, number> {
    const levels = {} as Record<UpgradeId, number>;
    for (const id of UPGRADE_IDS) {
        levels[id] = UPGRADES[id].initialLevel;
    }
    return levels;
}

export function initialSkillLevels(): Record<SkillId, number> {
    const levels = {} as Record<SkillId, number>;
    for (const id of SKILL_IDS) {
        levels[id] = 0;
    }
    return levels;
}

export function initialRewrites(): Record<RewriteId, number> {
    const tiers = {} as Record<RewriteId, number>;
    for (const id of REWRITE_IDS) {
        tiers[id] = 0;
    }
    return tiers;
}

export function createInitialState(now = Date.now()): GameState {
    return {
        version: SAVE_VERSION,
        money: 0,
        runMoneyEarned: 0,
        lifetimeMoneyEarned: 0,
        commits: 0,
        commitProgress: 0,
        lifetimeCommits: 0,
        refactorCount: 0,
        eraRefactors: 0,
        runPatches: 0,
        qubits: 0,
        visitors: 0,
        stars: 0,
        upgrades: initialUpgradeLevels(),
        skills: initialSkillLevels(),
        time: 0,
        cycleProgress: 0,
        aiTimer: 0,
        replicateTimer: 0,
        lastPurchaseAt: 0,
        rewrites: initialRewrites(),
        paradoxesPatched: 0,
        ngPlus: 0,
        anomalies: [],
        nextAnomalyUid: 1,
        critical: null,
        criticalEra: 0,
        lastActionAt: 0,
        buffs: [],
        session: { earned: 0, seconds: 0 },
        offlineIncomePerSec: 0,
        lastSavedAt: now,
        stats: { manualRuns: 0, crits: 0, quantumHits: 0, anomaliesPatched: 0, playSeconds: 0, incidents: 0 },
        era: 1,
        singularityAt: null,
        ending: null,
        // The project comes with its first commit: the git log is never empty.
        lore: ['p1_init'],
        loreUnread: [],
        branchClosed: 0,
        hintsShown: [],
    };
}
