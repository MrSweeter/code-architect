/**
 * Tuning constants of the design document (Partie 4 and 5), tuned with the simulator (`npm run sim`).
 * The constants that edit(gameData) can rewrite (base delay, milestone interval, Commit bonus coefficient,
 * crit base, anomaly cap) live in rewrites.ts, tier 0 being the default.
 */
export const BALANCE = {
    /** var_x income bonus at each milestone (every 25 levels by default). x2 on three instructions made income grow faster than costs. */
    milestoneVarX: 1.5,
    sleepFactor: 0.985,
    multPerLevel: 0.1,
    /**
     * Income bonus = coefficient x commits^exponent: a linear bonus snowballed into billions of Commits.
     * 0.56 rather than 0.65 slows the late eras, where Commits count in millions, and barely the first ones.
     */
    commitBonusExponent: 0.56,
    /**
     * Share of the spent Commits that still counts in the income bonus. At 0, every skill bought cost
     * more income than it gave past the first hours, so spending a tenth of the Commits beat spending half.
     */
    commitBonusSpentShare: 0.5,
    /**
     * Lucky cycles ("criticals" in the code) roll once per cycle, and the loop runs dozens of cycles a second
     * from Era 4: rare and big (2 % at most, x100) rather than frequent and small, for about the same average gain.
     */
    critChancePerLevel: 0.002,
    critMultPerCacheLevel: 5,
    quantumChancePerLevel: 0.0002,
    quantumMult: 1000,
    jitPerLevel: 0.25,
    loadBalancerPerLevel: 0.1,
    cloudWorkerPerLevel: 0.02,
    legacyKeepPerLevel: 0.1,
    ramPerExpansion: 2,
    /** Git Optimization: +5% Commits per level; at +20% its 50 levels cut the late eras' Commit phases to minutes. */
    commitBoostPerLevel: 0.05,
    /** Money per Commit scale: 2000 rather than 400 lengthens every Commit phase, so eras end on Commits, not on a long run. */
    prestigeMoneyDivisor: 2000,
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
    /*
     * Era 1, Terminal: flat bonuses, outside every multiplier, so they carry Era 1 and fade after it.
     * As multipliers (+50 % per click and level, x1.5 speed) they lasted all game, compounded through
     * the Commit bonus and cut the ending from about 10 h to 6 h.
     */
    /** printf(x): each manual run() click also earns this share of x per level. */
    printfXPerLevel: 0.5,
    /** #define K: flat base gain per level, added after the milestone bonus of x. */
    defineGainPerLevel: 2,
    /** fork(): a second process adds these cycles per second, outside the speed multipliers. */
    forkCyclesPerLevel: 0.5,
    // Era 2, 8-bit: momentum, free-RAM bonus, precomputed tables.
    momentumPerSecond: 0.005,
    momentumCapPerLevel: 0.1,
    pokePerFreeSlot: 0.01,
    dataReadPerLevel: 0.05,
    // Era 3, Web 1.0: visitors, hit counter, CGI clicks, Bookmark reward.
    marqueePerLevel: 0.2,
    hitCounterPerLevel: 0.05,
    cgiClickSharePerLevel: 0.002,
    bookmarkVisitorFactor: 3,
    bookmarkSeconds: 20,
    // Era 5, Open Source: dependencies, merges, continuous integration.
    importGainFactor: 1.1,
    importBugPerLevel: 0.03,
    pullRequestGainFactor: 1.05,
    ciCostReductionPerLevel: 0.02,
    /** Purchases always cost something: the reduction stops at -40%. */
    ciCostReductionMax: 0.4,
    depBreakStars: 50,
    // Era 7, AI: GPUs, training, fine-tuning, hallucinations.
    gpuSpeedPerLevel: 0.1,
    neuralNetPerLevel: 0.2,
    fineTunePeriodFactor: 0.85,
    hallucinationGainFactor: 0.5,
    trainingDataGainFactor: 3,
    trainingDataSeconds: 20,
    // Era 8, Quantum.
    groverMultPerLevel: 25,
    // Era 9, Organic: DNA storage, replication, mutations, neural link.
    dnaRamPerLevel: 2,
    replicatePeriod: 10,
    replicateChancePerLevel: 0.02,
    mutationLevelShare: 0.1,
    naturalSelectPerLevel: 0.1,
    neuralLinkPerLevel: 0.01,
    // Era 10, Singularity: Dyson sphere, nested universes, paradoxes, New Game+.
    dysonSpeedPerLevel: 0.5,
    simulateGainFactor: 1.4,
    paradoxCommitBonus: 0.01,
    ngPlusCommitFactor: 2,
    /**
     * The final release, `git tag v10.0.0 && print("Hello, World")`. Era 10 income doubles every few
     * minutes once edit(gameData) is spent, so the price sets the era's length on a log scale: 3e24 left
     * 37 min, 1e28 gives the active player ~1 h 10, and 1e29 would push the ending 2 h further.
     */
    singularityCost: 1e28,
    offlineMaxSeconds: 8 * 3600,
    /**
     * Share of the session average paid offline. At the full average, a player of 1 h sessions and 8 h
     * breaks finished ahead of the active player: closing the game must help, never beat playing.
     */
    offlineIncomeShare: 0.25,
    /** Above this many cycles in one tick, gains use the expected value instead of one roll per cycle. */
    maxRolledCyclesPerTick: 32,
    // Critical anomalies: one guaranteed per era, else rare, and likelier the longer nobody plays.
    /** First era where criticals strike: Era 1 is for learning the game, not for losing production. */
    criticalFirstEra: 2,
    /** The era's guaranteed critical strikes once the run has earned this share of the next release price. */
    criticalGuaranteeShare: 0.5,
    /** Random criticals while someone plays: one every 3 h on average. */
    criticalBaseRate: 1 / (3 * 3600),
    /** Seconds without any action before the idle risk starts to climb. */
    criticalIdleGrace: 120,
    /** Growth of the rate per idle second past the grace: half the idle players are hit within ~20 min. */
    criticalIdleRamp: (2 * Math.LN2) / 1200 ** 2,
    /** Money of one run() click while production is down. */
    criticalGain: 1,
    /** Ticks longer than this are catch-up ticks: no anomaly spawns. */
    maxAnomalyTickSeconds: 5,
} as const;
