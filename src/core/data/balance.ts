/**
 * Tuning constants of the design document (Partie 4 and 5), tuned with the simulator (`npm run sim`).
 */
export const BALANCE = {
    milestoneEvery: 25,
    /** var_x income bonus every 25 levels. x2 on three instructions made income grow faster than costs. */
    milestoneVarX: 1.75,
    sleepFactor: 0.95,
    baseCycleSeconds: 1,
    multPerLevel: 0.25,
    commitIncomeBonus: 0.2,
    /** Income bonus = commitIncomeBonus x commits^exponent: a linear bonus snowballed into billions of Commits. */
    commitBonusExponent: 0.65,
    critChancePerLevel: 0.02,
    critBaseMult: 10,
    critMultPerCacheLevel: 2,
    quantumChancePerLevel: 0.02,
    quantumMult: 1000,
    jitPerLevel: 0.25,
    loadBalancerPerLevel: 0.1,
    cloudWorkerPerLevel: 0.02,
    legacyKeepPerLevel: 0.1,
    ramPerExpansion: 2,
    commitBoostPerLevel: 0.2,
    prestigeMoneyDivisor: 400,
    /** Cube root rather than the square root of the design doc: each era needs 10x the Commits, so 1000x the money. */
    prestigeExponent: 1 / 3,
    bugChancePerRamSlot: 1 / 1000,
    tryCatchReductionPerLevel: 0.04,
    memLeakSpeedFactor: 0.7,
    overclockSpeedFactor: 2,
    overclockSeconds: 15,
    hotfixSeconds: 30,
    ddosLockedShare: 0.5,
    autoPatchDelay: 3,
    autoPatchRewardShare: 0.5,
    aiOptimizerPeriod: 10,
    /**
     * Money of one run for the Singularity, the ending. Era 4 income grows so fast that 1e15 or 1e21 only
     * moves it by minutes (simulator: ~25 min after Era 4 for an active player); 1e18 reads as $1Qi.
     */
    singularityCost: 1e18,
    offlineMaxSeconds: 8 * 3600,
    /** Above this many cycles in one tick, gains use the expected value instead of one roll per cycle. */
    maxRolledCyclesPerTick: 32,
    /** Ticks longer than this are catch-up ticks: no anomaly spawns. */
    maxAnomalyTickSeconds: 5,
} as const;
