export const UPGRADE_IDS = [
    'manual_run',
    'var_x',
    'while_loop',
    'sleep_time',
    'var_mult',
    'if_crit',
    'func_compress',
    'try_catch',
    'multi_thread',
    'cloud_workers',
    'cache_layer',
    'load_balancer',
    'quantum_sup',
    'ai_optimizer',
    'entangle',
    'qubit_gate',
] as const;
export type UpgradeId = (typeof UPGRADE_IDS)[number];

export const SKILL_IDS = [
    'jit_compiler',
    'auto_patcher',
    'code_legacy',
    'offline_calc',
    'ram_expansion',
    'commit_boost',
] as const;
export type SkillId = (typeof SKILL_IDS)[number];

export const ERA_IDS = [1, 2, 3, 4] as const;
export type EraId = (typeof ERA_IDS)[number];

export const ANOMALY_KINDS = ['mem_leak', 'syntax_err', 'ddos_attack'] as const;
export type AnomalyKind = (typeof ANOMALY_KINDS)[number];

export type Currency = 'money' | 'qubits';

export interface UpgradeDef {
    id: UpgradeId;
    era: EraId;
    /** Instruction as shown in the shop, e.g. `let x = [niv]`. */
    signature: string;
    baseCost: number;
    /** `null` for one-shot purchases. */
    costMult: number | null;
    ramCost: number;
    /** `null` for uncapped upgrades. */
    maxLevel: number | null;
    currency: Currency;
    initialLevel: number;
}

export interface SkillDef {
    id: SkillId;
    baseCost: number;
    costMult: number | null;
    maxLevel: number;
}

export interface EraDef {
    id: EraId;
    /** Commits earned in total that unlock the release opening this era. */
    unlockLifetimeCommits: number;
    /** Money of one run to ship that release. */
    releaseCost: number;
    baseRam: number;
    ramUnit: 'KB' | 'MB' | 'GB' | 'TB';
}

export interface AnomalyDef {
    kind: AnomalyKind;
    era: EraId;
    consoleLabel: string;
    /** Seconds before an unpatched anomaly disappears; `null` means it stays until patched. */
    duration: number | null;
}

export interface ActiveAnomaly {
    uid: number;
    kind: AnomalyKind;
    spawnedAt: number;
    expiresAt: number | null;
    autoPatchAt: number | null;
    /** RAM slots held by a DDoS attack. */
    lockedSlots: number;
}

export interface ActiveBuff {
    kind: 'overclock';
    expiresAt: number;
}

export interface GameStats {
    manualRuns: number;
    crits: number;
    quantumHits: number;
    anomaliesPatched: number;
    playSeconds: number;
}

export interface GameState {
    version: number;
    money: number;
    runMoneyEarned: number;
    lifetimeMoneyEarned: number;
    commits: number;
    /** Fractions of a Commit (Garbage Collector half rewards), paid out as whole Commits. */
    commitProgress: number;
    lifetimeCommits: number;
    refactorCount: number;
    /** Refactors since the last release: the MINOR part of the version. */
    eraRefactors: number;
    /** Bugs patched in the current run: the PATCH part of the version. */
    runPatches: number;
    qubits: number;
    upgrades: Record<UpgradeId, number>;
    skills: Record<SkillId, number>;
    /** Game clock in seconds since the start of the current run. */
    time: number;
    cycleProgress: number;
    aiTimer: number;
    anomalies: ActiveAnomaly[];
    nextAnomalyUid: number;
    buffs: ActiveBuff[];
    session: { earned: number; seconds: number };
    offlineIncomePerSec: number;
    lastSavedAt: number;
    stats: GameStats;
    /** Eras only change when the player ships a release, never by themselves. */
    era: EraId;
    /** Play time, in seconds, of the Singularity (the ending); `null` until then. Free play goes on after it. */
    singularityAt: number | null;
}

export type GameEvent =
    | { type: 'cycle'; amount: number; manual: boolean }
    | { type: 'crit'; amount: number }
    | { type: 'quantum'; amount: number }
    | { type: 'purchase'; target: UpgradeId | SkillId; level: number; auto: boolean }
    | { type: 'anomaly-spawned'; anomaly: ActiveAnomaly }
    | { type: 'anomaly-expired'; anomaly: ActiveAnomaly }
    | { type: 'anomaly-patched'; anomaly: ActiveAnomaly; auto: boolean; version: string }
    | { type: 'release-unlocked'; era: EraId }
    | { type: 'released'; era: EraId }
    | { type: 'refactor'; commits: number; version: string }
    | { type: 'offline'; seconds: number; amount: number }
    | { type: 'singularity'; playSeconds: number };

export type Rng = () => number;

export type PurchaseFailure = 'locked' | 'maxed' | 'ram' | 'funds';
export type PurchaseResult = { ok: true; level: number } | { ok: false; reason: PurchaseFailure };
