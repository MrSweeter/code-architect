/** The 42 instructions, in era order: 7 in Era 1 (the tutorial), 4 per era after it, 3 in Era 10 (it ends on a release). */
export const UPGRADE_IDS = [
    // Era 1, Raw Terminal
    'manual_run',
    'var_x',
    'while_loop',
    'sleep_time',
    'printf_x',
    'define_k',
    'fork_proc',
    // Era 2, 8-bit Home Computer
    'goto_loop',
    'gosub',
    'peek_poke',
    'data_read',
    // Era 3, Web 1.0
    'html_page',
    'marquee',
    'hit_counter',
    'cgi_form',
    // Era 4, Dark IDE
    'var_mult',
    'if_crit',
    'func_compress',
    'try_catch',
    // Era 5, Open Source
    'import_lib',
    'publish_pkg',
    'pull_request',
    'ci_pipeline',
    // Era 6, Cloud & Big Data
    'multi_thread',
    'cloud_workers',
    'cache_layer',
    'load_balancer',
    // Era 7, Generative AI
    'gpu_cluster',
    'neural_net',
    'ai_optimizer',
    'fine_tune',
    // Era 8, Quantum
    'quantum_sup',
    'entangle',
    'qubit_gate',
    'grover',
    // Era 9, Organic Code
    'dna_store',
    'replicate',
    'natural_select',
    'neural_link',
    // Era 10, The Singularity
    'dyson_sphere',
    'simulate',
    'rewrite_const',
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

export const ERA_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
export type EraId = (typeof ERA_IDS)[number];

/** In the order their era brings them. */
export const ANOMALY_KINDS = [
    'syntax_err',
    'not_found',
    'mem_leak',
    'dep_break',
    'ddos_attack',
    'hallucination',
    'mutation',
    'paradox',
] as const;
export type AnomalyKind = (typeof ANOMALY_KINDS)[number];

/** Story beats of docs/lore.md, in story order: the order breaks ties when several unlock at once. */
export const LORE_IDS = [
    // Era 1, Terminal
    'p1_init',
    's1_ok',
    's1_again',
    'p1_fortran',
    'p1_faster',
    's1_commit',
    'p1_ready',
    // Era 2, home computer
    's2_ready',
    'p2_port',
    'p2_asm',
    's2_fixed',
    'p2_goto',
    'p2_tv',
    // Era 3, web
    's3_visitors',
    'p3_online',
    'p3_perl',
    's3_404',
    'p3_counter',
    'p3_guestbook',
    // Era 4, dark IDE
    's4_dark',
    'p4_ide',
    'p4_csharp',
    's4_leak',
    'p4_leaks',
    'p4_catch',
    // Era 5, open source
    's5_stars',
    'p5_mit',
    'p5_ruby',
    's5_strangers',
    'p5_pr',
    'p5_green',
    // Era 6, cloud
    's6_machines',
    'p6_cloud',
    'p6_scala',
    's6_spike',
    'p6_cache',
    'p6_oncall',
    // Era 7, generative AI
    's7_model',
    'p7_model',
    'p7_rust',
    's7_optimizer',
    'p7_night',
    'p7_next',
    // Era 8, quantum
    's8_every',
    'p8_port',
    'p8_qsharp',
    's8_branch',
    'p8_stop',
    'p8_hi',
    // Era 9, organic code
    's9_dream',
    'p9_dna',
    'p9_synapse',
    's9_mutation',
    'p9_author',
    'p9_junk',
    // Era 10, Singularity
    's10_game',
    'p10_keys',
    'p10_lisp',
    's10_remember',
    's10_paradox',
    'p10_last',
    // The ending, any era, New Game+
    's_hello',
    'p_reveal',
    's_incident',
    's_again',
    'n1_notes',
    'n4_leaks',
    'n7_night',
    'n10_loop',
    'n_third',
] as const;
export type LoreId = (typeof LORE_IDS)[number];
/** `script` speaks in the console; `prev` and `you` (prev once revealed, and New Game+) in the git log. */
export type LoreVoice = 'script' | 'prev' | 'you';

/** Stall hints, in priority order: when several apply, the first one shows. */
export const HINT_IDS = [
    'incident',
    'start',
    'anomaly',
    'release_ready',
    'release_commits',
    'first_refactor',
    'ram_full',
    'goto_reset',
    'visitors',
    'rewrite',
] as const;
export type HintId = (typeof HINT_IDS)[number];

/** One critical anomaly per era, in era order: it stops production until the player fixes it by hand. */
export const CRITICAL_KINDS = [
    'segfault',
    'out_of_memory',
    'y2k',
    'kernel_panic',
    'supply_chain',
    'region_down',
    'rogue_model',
    'decoherence',
    'autoimmune',
    'entropy',
] as const;
export type CriticalKind = (typeof CRITICAL_KINDS)[number];

export type Currency = 'money' | 'qubits' | 'stars';

/** Game constants that `edit(gameData)` (rewrite_const) can improve, two tiers each. */
export const REWRITE_IDS = ['base_delay', 'milestone_every', 'commit_bonus', 'crit_base', 'anomaly_cap'] as const;
export type RewriteId = (typeof REWRITE_IDS)[number];

/** Code languages, two per era, the native one first. Cosmetic only. */
export const CODE_LANGUAGE_IDS = [
    'c',
    'fortran',
    'basic',
    'asm',
    'javascript',
    'perl',
    'java',
    'csharp',
    'python',
    'ruby',
    'go',
    'scala',
    'prompt',
    'rust',
    'qasm',
    'qsharp',
    'helix',
    'synapse',
    'typescript',
    'lisp',
] as const;
export type CodeLanguageId = (typeof CODE_LANGUAGE_IDS)[number];

export type RamUnit = 'KB' | 'MB' | 'GB' | 'TB' | 'PB' | 'EB' | 'YB';

export interface UpgradeDef {
    id: UpgradeId;
    era: EraId;
    /** Instruction as shown in the shop, e.g. `let x = [niv]`. */
    signature: string;
    /** Price of the first level bought, on top of `initialLevel`. */
    baseCost: number;
    /** `null` for one-shot purchases. */
    costMult: number | null;
    ramCost: number;
    /** `null` for uncapped upgrades. */
    maxLevel: number | null;
    currency: Currency;
    initialLevel: number;
    /**
     * Instruction without which this one has no effect (`sleep()` needs `while (true)`): it cannot be bought
     * until the parent is installed. GAME.md "Instruction tree" draws them all.
     */
    requires?: UpgradeId;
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
    ramUnit: RamUnit;
    /** Code languages this era brings, the native one (used by "Auto") first. */
    languages: readonly [CodeLanguageId, CodeLanguageId];
}

export interface AnomalyDef {
    kind: AnomalyKind;
    era: EraId;
    consoleLabel: string;
    /** Older message shown up to an era, e.g. `?SYNTAX ERROR` on the 8-bit and Web 1.0 screens. */
    earlyLabel?: { untilEra: EraId; label: string };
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
    /** Instruction disabled by a 404, or changed by a mutation. */
    target?: UpgradeId;
    /** Levels a mutation added (positive) or removed (negative) from its target. */
    levelDelta?: number;
}

export interface CriticalDef {
    kind: CriticalKind;
    era: EraId;
    consoleLabel: string;
    /** Commands of the incident fix, one per click. */
    steps: readonly string[];
}

/** The critical anomaly under way: every instruction stops until the incident fix is done. */
export interface ActiveCritical {
    kind: CriticalKind;
    /** Incident number, counted over the whole game (`stats.incidents`). */
    number: number;
    /** Run clock when it struck. */
    spawnedAt: number;
    /** Fix steps done so far. */
    step: number;
    /** Income per second just before it struck, for the estimated loss. */
    incomeBefore: number;
}

export type BuffKind = 'overclock' | 'bookmark' | 'training_data';

export interface ActiveBuff {
    kind: BuffKind;
    expiresAt: number;
}

export interface GameStats {
    manualRuns: number;
    crits: number;
    quantumHits: number;
    anomaliesPatched: number;
    playSeconds: number;
    /** Critical anomalies that struck, fixed or not. */
    incidents: number;
}

/** The run's numbers at the ending, which free play and New Game+ then move on from. */
export interface EndingRecord {
    /** Grand Refactorings done before this ending: 0 for the first one. */
    ngPlus: number;
    playSeconds: number;
    refactors: number;
    commits: number;
    money: number;
    manualRuns: number;
    crits: number;
    quantumHits: number;
    patched: number;
    incidents: number;
    /** Wall clock in milliseconds, as of the last autosave. */
    date: number;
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
    /** Web 1.0 hit counter, reset at each Refactor. */
    visitors: number;
    /** Open Source stars (★), reset at each Refactor. */
    stars: number;
    upgrades: Record<UpgradeId, number>;
    skills: Record<SkillId, number>;
    /** Game clock in seconds since the start of the current run. */
    time: number;
    cycleProgress: number;
    aiTimer: number;
    replicateTimer: number;
    /** Run clock of the player's last purchase: GOTO momentum builds from there. */
    lastPurchaseAt: number;
    /** Tier (0 to 2) of each constant rewritten by edit(gameData) this run. */
    rewrites: Record<RewriteId, number>;
    /** Paradoxes patched this run: each adds 1% to the next Refactoring. */
    paradoxesPatched: number;
    /** Grand Refactorings (New Game+) done: Commits x2 each, kept forever. */
    ngPlus: number;
    anomalies: ActiveAnomaly[];
    nextAnomalyUid: number;
    /** The critical anomaly under way, if any. Saved: a reload must not skip the fix. */
    critical: ActiveCritical | null;
    /** Last era whose guaranteed critical anomaly struck (0: none yet). */
    criticalEra: EraId | 0;
    /** Run clock of the player's last action: critical anomalies grow likelier the longer nobody plays. */
    lastActionAt: number;
    buffs: ActiveBuff[];
    session: { earned: number; seconds: number };
    offlineIncomePerSec: number;
    lastSavedAt: number;
    stats: GameStats;
    /** Eras only change when the player ships a release, never by themselves. */
    era: EraId;
    /** Play time, in seconds, of the Singularity (the ending); `null` until then. Free play goes on after it. */
    singularityAt: number | null;
    /** The latest ending, kept through New Game+; `null` until the first one. */
    ending: EndingRecord | null;
    /** Story beats unlocked, in the order they came: the git log and the console follow it. Kept forever. */
    lore: LoreId[];
    /** The commits among them that the player has not had on screen yet: a dot on the Git tab until then. */
    loreUnread: LoreId[];
    /** Last era of this run whose branch line the player is done with (0: none yet): it is not offered again. */
    branchClosed: EraId | 0;
    /** Stall hints already shown once: they never come back. Kept forever. */
    hintsShown: HintId[];
}

export type GameEvent =
    | { type: 'cycle'; amount: number; manual: boolean }
    /** A lucky cycle; `manual` when it came from the player's own run() click. */
    | { type: 'crit'; amount: number; manual: boolean }
    | { type: 'quantum'; amount: number; manual: boolean }
    | { type: 'purchase'; target: UpgradeId | SkillId; level: number; auto: boolean }
    | { type: 'anomaly-spawned'; anomaly: ActiveAnomaly }
    | { type: 'anomaly-expired'; anomaly: ActiveAnomaly }
    | { type: 'anomaly-patched'; anomaly: ActiveAnomaly; auto: boolean; version: string }
    | { type: 'critical-spawned'; critical: ActiveCritical }
    | { type: 'incident-fix-step'; critical: ActiveCritical }
    | {
          type: 'critical-fixed';
          critical: ActiveCritical;
          /** Seconds production stayed down. */
          downtime: number;
          /** Income the downtime cost, at the rate before the incident. */
          lost: number;
          version: string;
      }
    | { type: 'release-unlocked'; era: EraId; version: string }
    | { type: 'released'; era: EraId; version: string }
    | { type: 'refactor'; commits: number; version: string }
    | { type: 'offline'; seconds: number; amount: number }
    | { type: 'singularity'; playSeconds: number }
    | { type: 'replicated'; targets: UpgradeId[] }
    | { type: 'rewrite'; constant: RewriteId; tier: number }
    | { type: 'grand-refactor'; ngPlus: number; version: string }
    | { type: 'lore'; id: LoreId };

export type Rng = () => number;

/** `requires`: the instruction's parent (`UpgradeDef.requires`) is not installed yet. */
export type PurchaseFailure = 'locked' | 'maxed' | 'requires' | 'ram' | 'funds';
/** How many levels one click on an instruction buys; `max` is as many as the player can afford. */
export type BuyAmount = 1 | 10 | 100 | 'max';
export const BUY_AMOUNTS: readonly BuyAmount[] = [1, 10, 100, 'max'];
export type PurchaseResult = { ok: true; level: number } | { ok: false; reason: PurchaseFailure };
