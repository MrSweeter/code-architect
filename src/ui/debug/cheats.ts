import { BALANCE } from '../../core/data/balance';
import type { EngineContext } from '../../core/engine/context';
import { unlockBeat } from '../../core/engine/lore';
import { earnCommits, grandRefactor, nextRelease } from '../../core/engine/release';
import { tickLive } from '../../core/engine/tick';
import { createInitialState } from '../../core/state';
import { type EraId, type GameState, LORE_IDS, type LoreId } from '../../core/types';
import { PROFILES } from '../../sim/policy';
import { simulate } from '../../sim/simulate';

/** Longer than the `active` bot needs for the ending (about 10 h), whatever the seed. */
const SIM_MAX_SECONDS = 20 * 3600;

/**
 * The state of a real player entering `era`: the seeded `active` bot plays the engine from a fresh
 * install until the release that opens it ships. Era 1 is the fresh install itself.
 */
export function arriveInEra(era: EraId, seed: number, now: number): GameState {
    if (era === 1) {
        return createInitialState(now);
    }
    const { final } = simulate({ policy: PROFILES.active, maxSeconds: SIM_MAX_SECONDS, seed, stopAtEra: era });
    return asOfNow(final, now);
}

/** The state right after the Singularity, the Grand Refactoring on offer. */
export function arriveAtEnding(seed: number, now: number): GameState {
    const { final } = simulate({ policy: PROFILES.active, maxSeconds: SIM_MAX_SECONDS, seed, stopAtEnding: true });
    return asOfNow(final, now);
}

/** The seconds before the Singularity, which only has to ship: the game itself reaches it, and opens its screens. */
export function arriveBeforeEnding(seed: number, now: number): GameState {
    const state = arriveAtEnding(seed, now);
    state.singularityAt = null;
    state.ending = null;
    state.critical = null;
    state.money = BALANCE.singularityCost;
    state.lore = state.lore.filter((id) => id !== 's_hello' && id !== 'p_reveal');
    return state;
}

/**
 * The sim's clock starts at 0: left as is, the next load would pay decades of offline progress, and the end card would
 * be dated 1970.
 */
export function asOfNow(state: GameState, now: number): GameState {
    state.lastSavedAt = now;
    if (state.ending) {
        state.ending.date = now;
    }
    return state;
}

/** Skips ahead in live slices: anomalies spawn and criticals strike as they would with nobody playing. */
export function warp(state: GameState, seconds: number, ctx: EngineContext): void {
    tickLive(state, seconds, ctx);
}

/**
 * Tops up what the goal of the moment lacks: Commits and money of the next release, or the money of
 * the Singularity. Money is set directly, not earned, so it does not set off the guaranteed critical.
 */
export function makeShippable(state: GameState, ctx: EngineContext): void {
    const next = nextRelease(state);
    if (next) {
        const missing = next.unlockLifetimeCommits - state.lifetimeCommits;
        if (missing > 0) {
            earnCommits(state, missing, ctx);
        }
        state.money = Math.max(state.money, next.releaseCost);
        return;
    }
    if (state.singularityAt === null) {
        state.money = Math.max(state.money, BALANCE.singularityCost);
    }
}

/** New Game+ from anywhere: counts the ending as reached if it was not. Refused during an incident, like the real one. */
export function grandRefactorNow(state: GameState, ctx: EngineContext): boolean {
    if (state.critical) {
        return false;
    }
    state.singularityAt ??= state.stats.playSeconds;
    return grandRefactor(state, ctx);
}

/** The era a beat belongs to, read from its id (`s4_dark`, `n7_night`); the ending and New Game+ have none. */
function loreEra(id: LoreId): EraId | null {
    const era = /^[spn](\d+)_/.exec(id)?.[1];
    return era ? (Number(era) as EraId) : null;
}

/** Unlocks the beats of one era, or all of them, in story order, as if their moment had come. */
export function unlockLore(state: GameState, scope: EraId | 'all', ctx: EngineContext): void {
    for (const id of LORE_IDS) {
        if (!state.lore.includes(id) && (scope === 'all' || loreEra(id) === scope)) {
            unlockBeat(state, id, ctx);
        }
    }
}

/** Every stall hint can show again. */
export function resetHints(state: GameState): void {
    state.hintsShown = [];
}
