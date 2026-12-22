import { BALANCE } from '../core/data/balance';
import { ERAS } from '../core/data/eras';
import { UPGRADES } from '../core/data/upgrades';
import type { EngineContext } from '../core/engine/context';
import { canRefactor } from '../core/engine/prestige';
import { buySkill, buyUpgrade, skillBlocker, upgradeBlocker } from '../core/engine/purchase';
import { nextRelease, reachSingularity, releaseBlocker, shipRelease, singularityBlocker } from '../core/engine/release';
import { applyRewrite, canRewrite } from '../core/engine/rewrite';
import { currentEra, incomePerSecond, prestigeGain, ramMax, skillCost, upgradeCost } from '../core/formulas';
import { ERA_IDS, type GameState, type RewriteId, type SkillId, UPGRADE_IDS, type UpgradeId } from '../core/types';

export interface Policy {
    /** Manual clicks per second while the bot is at the keyboard. */
    clicksPerSecond: number;
    /** Seconds between two visits to the shop; 1 means always watching. */
    shopEvery: number;
    /** Seconds before an anomaly is patched by hand; `null` never patches. */
    patchDelay: number | null;
    /**
     * Seconds before the bot starts the incident fix of a critical anomaly, then one step per second;
     * `null` fixes it at its next shop visit.
     */
    incidentFixDelay: number | null;
    /** Clicks only while visiting: all the clicks of a visit period come in one burst, idle in between. */
    clicksAtVisits?: boolean;
    /** Share of the Commits the bot may spend after a Refactoring (0 hoards them all). */
    commitSpendShare: number;
    /** Refactor once the gain reaches this share of the lifetime Commits (1 = doubling). */
    refactorRatio: number;
    /** Refactor anyway after this many seconds in a run, if it earns at least one Commit. */
    maxRunSeconds: number;
    /** Skills bought in this order once the era RAM needs are met. */
    skillPriority: SkillId[];
    /** Plays in sessions: the tab is closed during each break, with the offline catch-up on return. */
    session?: { playSeconds: number; breakSeconds: number };
    /** Plays like a person: reads, looks away, clicks and shops unevenly (`npm run sim -- ... --human`). */
    human?: HumanTraits;
}

/**
 * What makes a bot play like a person. While reading or looking away it neither clicks nor shops; anomaly
 * patches and incident fixes keep their own delays.
 */
export interface HumanTraits {
    /** Seconds spent reading the card of an instruction just installed. */
    readInstallSeconds: number;
    /** Seconds per instruction of an era a release just opened: the celebration, then the new cards. */
    readEraInstructionSeconds: number;
    /** Seconds spent on each story beat of the console and the git log. */
    readLoreSeconds: number;
    /** Seconds spent working out the first Refactoring: what it resets and what it gives. */
    readFirstRefactorSeconds: number;
    /** Each second's clicks vary by up to this share of the profile rate, either way. */
    clickJitter: number;
    /** Chance per second of looking away from the game. */
    lookAwayChance: number;
    /** Shortest and longest look-away, in seconds. */
    lookAwaySeconds: [number, number];
    /** Each wait until the next shop visit varies by up to this share of `shopEvery`, either way. */
    shopJitter: number;
}

/** A first-time player: guesses, to be checked against timed playtests. */
export const HUMAN: HumanTraits = {
    readInstallSeconds: 4,
    readEraInstructionSeconds: 6,
    readLoreSeconds: 3,
    readFirstRefactorSeconds: 15,
    clickJitter: 0.4,
    lookAwayChance: 0.02,
    lookAwaySeconds: [3, 10],
    shopJitter: 0.5,
};

const DEFAULT_SKILLS: SkillId[] = ['auto_patcher', 'jit_compiler', 'commit_boost', 'code_legacy', 'offline_calc'];

export const PROFILES = {
    speedrunner: {
        clicksPerSecond: 10,
        shopEvery: 1,
        patchDelay: 1,
        incidentFixDelay: 1,
        commitSpendShare: 0.3,
        refactorRatio: 0.5,
        maxRunSeconds: 10 * 60,
        skillPriority: ['jit_compiler', 'commit_boost', 'auto_patcher', 'code_legacy'],
    },
    active: {
        clicksPerSecond: 5,
        shopEvery: 1,
        patchDelay: 2,
        incidentFixDelay: 2,
        commitSpendShare: 0.5,
        refactorRatio: 1,
        maxRunSeconds: 20 * 60,
        skillPriority: DEFAULT_SKILLS,
    },
    casual: {
        clicksPerSecond: 2,
        shopEvery: 30,
        patchDelay: 8,
        incidentFixDelay: 8,
        commitSpendShare: 0.5,
        refactorRatio: 1,
        maxRunSeconds: 30 * 60,
        skillPriority: DEFAULT_SKILLS,
    },
    idle: {
        clicksPerSecond: 1,
        shopEvery: 120,
        patchDelay: null,
        incidentFixDelay: null,
        clicksAtVisits: true,
        commitSpendShare: 0.5,
        refactorRatio: 2,
        maxRunSeconds: 60 * 60,
        skillPriority: ['auto_patcher', 'offline_calc', 'jit_compiler', 'commit_boost', 'code_legacy'],
    },
    /** Active play with the best Commit share found by `npm run sim -- active 30 --spend=<share>`. */
    optimizer: {
        clicksPerSecond: 5,
        shopEvery: 1,
        patchDelay: 2,
        incidentFixDelay: 2,
        commitSpendShare: 0.25,
        refactorRatio: 1,
        maxRunSeconds: 20 * 60,
        skillPriority: DEFAULT_SKILLS,
    },
    hoarder: {
        clicksPerSecond: 5,
        shopEvery: 1,
        patchDelay: 2,
        incidentFixDelay: 2,
        commitSpendShare: 0,
        refactorRatio: 1,
        maxRunSeconds: 20 * 60,
        skillPriority: DEFAULT_SKILLS,
    },
    spender: {
        clicksPerSecond: 5,
        shopEvery: 1,
        patchDelay: 2,
        incidentFixDelay: 2,
        commitSpendShare: 1,
        refactorRatio: 1,
        maxRunSeconds: 20 * 60,
        skillPriority: ['jit_compiler', 'code_legacy', 'commit_boost', 'auto_patcher'],
    },
    /** Plays one hour in the evening, then closes the tab until the next day. */
    weekender: {
        clicksPerSecond: 3,
        shopEvery: 5,
        patchDelay: 4,
        incidentFixDelay: 4,
        commitSpendShare: 0.5,
        refactorRatio: 1,
        maxRunSeconds: 20 * 60,
        skillPriority: ['offline_calc', 'auto_patcher', 'jit_compiler', 'commit_boost', 'code_legacy'],
        session: { playSeconds: 3600, breakSeconds: 8 * 3600 },
    },
    /** Leaves the tab open, glances at it every 10 minutes and hardly ever clicks. */
    afk: {
        clicksPerSecond: 0.5,
        shopEvery: 600,
        patchDelay: null,
        incidentFixDelay: null,
        clicksAtVisits: true,
        commitSpendShare: 0.5,
        refactorRatio: 2,
        maxRunSeconds: 90 * 60,
        skillPriority: ['auto_patcher', 'offline_calc', 'jit_compiler', 'commit_boost', 'code_legacy'],
    },
    /** Active play, but dislikes losing the run: refactors only for four times the Commits. */
    reluctant: {
        clicksPerSecond: 5,
        shopEvery: 1,
        patchDelay: 2,
        incidentFixDelay: 2,
        commitSpendShare: 0.5,
        refactorRatio: 4,
        maxRunSeconds: 2 * 3600,
        skillPriority: DEFAULT_SKILLS,
    },
} satisfies Record<string, Policy>;

export type ProfileName = keyof typeof PROFILES;

/**
 * Installs new instructions first, then buys the cheapest level; loops until nothing is affordable.
 * Bots buy as soon as they can, so GOTO momentum only builds between shop visits, as for most players.
 */
export function spendMoney(state: GameState, ctx: EngineContext): void {
    for (let guard = 0; guard < 500; guard++) {
        const candidates = UPGRADE_IDS.filter((id) => upgradeBlocker(state, id) === null);
        if (candidates.length === 0) {
            break;
        }
        const install = candidates.find((id) => state.upgrades[id] === 0);
        buyUpgrade(state, install ?? cheapest(state, candidates), ctx);
    }
    spendRewrites(state, ctx);
}

function cheapest(state: GameState, ids: UpgradeId[]): UpgradeId {
    let best = ids[0] as UpgradeId;
    for (const id of ids) {
        if (upgradeCost(state, id) < upgradeCost(state, best)) {
            best = id;
        }
    }
    return best;
}

function eraRamNeeded(state: GameState): number {
    let needed = 0;
    for (const id of UPGRADE_IDS) {
        if (UPGRADES[id].era <= currentEra(state)) {
            needed += UPGRADES[id].ramCost;
        }
    }
    return needed;
}

/** Order in which bots spend edit(gameData): speed first, then income, then comfort. */
const REWRITE_ORDER: RewriteId[] = ['base_delay', 'milestone_every', 'commit_bonus', 'crit_base', 'anomaly_cap'];

/** Spends every pending edit(gameData) level, maxing each constant in the bot order. */
export function spendRewrites(state: GameState, ctx: EngineContext): void {
    for (const constant of REWRITE_ORDER) {
        while (canRewrite(state, constant)) {
            applyRewrite(state, constant, ctx);
        }
    }
}

/**
 * RAM first when the era needs it, whatever the budget (no player stays locked out of an era's
 * instructions to keep a bonus), then skills in the profile order, within the spending budget.
 */
export function spendCommits(state: GameState, ctx: EngineContext, policy: Policy): void {
    const floor = state.commits * (1 - policy.commitSpendShare);
    for (let guard = 0; guard < 500; guard++) {
        const needsRam = ramMax(state) < eraRamNeeded(state);
        const wanted: SkillId[] = needsRam ? ['ram_expansion'] : policy.skillPriority;
        const target = wanted.find(
            (id) => skillBlocker(state, id) === null && (needsRam || state.commits - skillCost(state, id) >= floor),
        );
        if (!target) {
            return;
        }
        buySkill(state, target, ctx);
    }
}

function nextEraCommits(state: GameState): number {
    for (const id of ERA_IDS) {
        if (ERAS[id].unlockLifetimeCommits > state.lifetimeCommits) {
            return ERAS[id].unlockLifetimeCommits;
        }
    }
    return Number.POSITIVE_INFINITY;
}

/** How far ahead a player looks to save for a goal instead of buying levels and refactoring. */
const GOAL_SAVING_SECONDS = 5 * 60;

/** The money goal in sight: the unlocked release, or the Singularity in the last era. */
function moneyGoal(state: GameState): number | null {
    const release = releaseBlocker(state);
    if (release === 'funds') {
        return nextRelease(state)?.releaseCost ?? null;
    }
    return release === 'last' && singularityBlocker(state) === 'funds' ? BALANCE.singularityCost : null;
}

export function savingForGoal(state: GameState): boolean {
    const goal = moneyGoal(state);
    return goal !== null && goal - state.money <= incomePerSecond(state) * GOAL_SAVING_SECONDS;
}

/** Ships whatever goal is affordable; returns the event to report, if any. */
export function shipGoals(state: GameState, ctx: EngineContext): 'release' | 'singularity' | null {
    if (shipRelease(state, ctx)) {
        return 'release';
    }
    return reachSingularity(state, ctx) ? 'singularity' : null;
}

/** Refactor when the run reaches the next era, hits the profile ratio, or drags on too long. */
export function shouldRefactor(state: GameState, policy: Policy): boolean {
    // An unlocked release is shipped first: it resets nothing, a Refactoring would throw its money away.
    if (!canRefactor(state) || releaseBlocker(state) === 'funds') {
        return false;
    }
    const gain = prestigeGain(state);
    const toNextEra = nextEraCommits(state) - state.lifetimeCommits;
    const target = Math.max(10, state.lifetimeCommits * policy.refactorRatio);
    return gain >= Math.min(toNextEra, target) || state.time >= policy.maxRunSeconds;
}
