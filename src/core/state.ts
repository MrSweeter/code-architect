import { UPGRADES } from './data/upgrades';
import { type GameState, SKILL_IDS, type SkillId, UPGRADE_IDS, type UpgradeId } from './types';

export const SAVE_VERSION = 3;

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
        upgrades: initialUpgradeLevels(),
        skills: initialSkillLevels(),
        time: 0,
        cycleProgress: 0,
        aiTimer: 0,
        anomalies: [],
        nextAnomalyUid: 1,
        buffs: [],
        session: { earned: 0, seconds: 0 },
        offlineIncomePerSec: 0,
        lastSavedAt: now,
        stats: { manualRuns: 0, crits: 0, quantumHits: 0, anomaliesPatched: 0, playSeconds: 0 },
        era: 1,
        singularityAt: null,
    };
}
