import { UPGRADES } from '../../core/data/upgrades';
import { canRefactor } from '../../core/engine/prestige';
import { upgradeBlocker } from '../../core/engine/purchase';
import { nextRelease, releaseBlocker } from '../../core/engine/release';
import { pendingRewrites } from '../../core/engine/rewrite';
import { currentEra, isSkillMaxed, upgradeCost } from '../../core/formulas';
import { type GameState, HINT_IDS, type HintId, UPGRADE_IDS } from '../../core/types';
import type { Formatter } from './formatter';

/**
 * A stall hint: `stuck` says the player is held up, and the hint shows once that has lasted
 * `stallSeconds` of play. Rules read the state only, like the lore triggers.
 */
export interface HintRule {
    stallSeconds: number;
    stuck: (state: GameState) => boolean;
}

/** Instructions of the eras reached, not bought yet, that the player could pay for but has no RAM for. */
function ramBlocked(state: GameState): boolean {
    return UPGRADE_IDS.some(
        (id) =>
            upgradeBlocker(state, id) === 'ram' &&
            state[UPGRADES[id].currency] >= upgradeCost(state, id) &&
            !isSkillMaxed(state, 'ram_expansion'),
    );
}

/** Nothing in the shop can be bought right now. */
function nothingToBuy(state: GameState): boolean {
    return UPGRADE_IDS.every((id) => UPGRADES[id].era > currentEra(state) || upgradeBlocker(state, id) !== null);
}

export const HINTS: Record<HintId, HintRule> = {
    incident: { stallSeconds: 15, stuck: (state) => state.critical !== null && state.critical.step === 0 },
    start: { stallSeconds: 5, stuck: (state) => state.era === 1 && state.stats.manualRuns === 0 },
    // A memory leak fades after 20 s: the hint must come before it does.
    anomaly: { stallSeconds: 12, stuck: (state) => state.anomalies.length > 0 && state.stats.anomaliesPatched === 0 },
    release_ready: { stallSeconds: 30, stuck: (state) => releaseBlocker(state) === null },
    release_commits: {
        stallSeconds: 45,
        stuck: (state) => {
            const next = nextRelease(state);
            return next !== null && releaseBlocker(state) === 'commits' && state.money >= next.releaseCost;
        },
    },
    first_refactor: {
        stallSeconds: 60,
        stuck: (state) => state.refactorCount === 0 && canRefactor(state) && nothingToBuy(state),
    },
    ram_full: { stallSeconds: 30, stuck: ramBlocked },
    // Buying again within 5 s, for 30 s on end: the GOTO momentum never gets to build.
    goto_reset: {
        stallSeconds: 30,
        stuck: (state) => state.era === 2 && state.upgrades.goto_loop > 0 && state.time - state.lastPurchaseAt < 5,
    },
    visitors: {
        stallSeconds: 60,
        stuck: (state) =>
            state.era >= 3 && state.upgrades.html_page === 0 && upgradeBlocker(state, 'html_page') === null,
    },
    rewrite: { stallSeconds: 60, stuck: (state) => pendingRewrites(state) > 0 },
};

/** Play-time second at which each rule started to hold; a rule that stops holding is forgotten. */
export type StuckSince = Partial<Record<HintId, number>>;

/** The hint to show now: the first rule, in priority order, stuck long enough and never shown. */
export function activeHint(state: GameState, since: StuckSince, now: number): HintId | null {
    for (const id of HINT_IDS) {
        const start = since[id];
        if (start !== undefined && !state.hintsShown.includes(id) && now - start >= HINTS[id].stallSeconds) {
            return id;
        }
    }
    return null;
}

/**
 * Starts and forgets the stall timers for this frame. Returns the hints that were showing and whose
 * condition cleared: the player got past them, so they are done.
 */
export function updateStuck(state: GameState, since: StuckSince, now: number, showing: HintId | null): HintId[] {
    const cleared: HintId[] = [];
    for (const id of HINT_IDS) {
        if (state.hintsShown.includes(id)) {
            delete since[id];
            continue;
        }
        if (HINTS[id].stuck(state)) {
            since[id] ??= now;
            continue;
        }
        if (id === showing) {
            cleared.push(id);
        }
        delete since[id];
    }
    return cleared;
}

/** The pinned line, prompt included: `// hint: ...`. */
export function hintText(fmt: Formatter, id: HintId, state: GameState): string {
    const next = nextRelease(state);
    const text = fmt.t(`hint.${id}`, {
        missing: fmt.number(next ? Math.max(0, next.unlockLifetimeCommits - state.lifetimeCommits) : 0),
        skill: fmt.t('skill.ram_expansion.name'),
        page: UPGRADES.html_page.signature,
        counter: UPGRADES.hit_counter.signature,
    });
    return `${fmt.t('hint.prefix')} ${text}`;
}
