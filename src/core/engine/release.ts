import { BALANCE } from '../data/balance';
import { ERAS, LAST_ERA } from '../data/eras';
import { endingRecord, eraForCommits } from '../formulas';
import { createInitialState } from '../state';
import type { EraDef, EraId, GameState } from '../types';
import type { EngineContext } from './context';
import { checkLore } from './lore';

export interface Version {
    major: number;
    minor: number;
    patch: number;
}

/** Each Grand Refactoring adds 11 majors, so New Game+ never tags a version that already exists. */
export const MAJORS_PER_CYCLE = LAST_ERA + 1;

/**
 * A release is named after the era it completes: leaving era 1 ships v1.0.0, the ending is v10.0.0.
 * In New Game+ cycle n, majors start at 11 x n.
 */
export function releaseVersion(completedEra: EraId, ngPlus = 0): string {
    return formatVersion({ major: MAJORS_PER_CYCLE * ngPlus + completedEra, minor: 0, patch: 0 });
}

export function formatVersion({ major, minor, patch }: Version): string {
    return `v${major}.${minor}.${patch}`;
}

/**
 * The game's own version, flavour only. MAJOR counts releases shipped (era 1 plays as v0.x.y),
 * MINOR the Refactors since the last release, PATCH the bugs patched this run. It never goes
 * backward: each part only resets when the part above it goes up.
 */
export function currentVersion(state: GameState): Version {
    const major = state.singularityAt === null ? state.era - 1 : state.era;
    return { major: MAJORS_PER_CYCLE * state.ngPlus + major, minor: state.eraRefactors, patch: state.runPatches };
}

/** The tag the next Refactor will create. */
export function nextMinorVersion(state: GameState): string {
    const { major, minor } = currentVersion(state);
    return formatVersion({ major, minor: minor + 1, patch: 0 });
}

/** Adds earned Commits and announces the next release when they unlock it. */
export function earnCommits(state: GameState, amount: number, ctx: EngineContext): void {
    const before = eraForCommits(state.lifetimeCommits);
    state.commits += amount;
    state.lifetimeCommits += amount;
    const next = nextRelease(state);
    if (next && before < next.id && eraForCommits(state.lifetimeCommits) >= next.id) {
        ctx.emit({ type: 'release-unlocked', era: next.id, version: releaseVersion(state.era, state.ngPlus) });
    }
}

/** The release that opens the next era; `null` in the last era. */
export function nextRelease(state: GameState): EraDef | null {
    return state.era < LAST_ERA ? ERAS[(state.era + 1) as EraDef['id']] : null;
}

/** `critical`: ready, but nothing ships while production is down (checked last). */
export type ReleaseBlocker = 'last' | 'critical' | 'commits' | 'funds';

export function releaseBlocker(state: GameState): ReleaseBlocker | null {
    const next = nextRelease(state);
    if (!next) {
        return 'last';
    }
    if (state.lifetimeCommits < next.unlockLifetimeCommits) {
        return 'commits';
    }
    if (state.money < next.releaseCost) {
        return 'funds';
    }
    return state.critical ? 'critical' : null;
}

/** Ships the next release: the only way to change era. Nothing is reset. */
export function shipRelease(state: GameState, ctx: EngineContext): boolean {
    const next = nextRelease(state);
    if (!next || releaseBlocker(state) !== null) {
        return false;
    }
    const version = releaseVersion(state.era, state.ngPlus);
    state.lastActionAt = state.time;
    state.money -= next.releaseCost;
    state.era = next.id;
    state.eraRefactors = 0;
    state.runPatches = 0;
    ctx.emit({ type: 'released', era: next.id, version });
    checkLore(state, ctx);
    return true;
}

export type SingularityBlocker = 'era' | 'done' | 'critical' | 'funds';

export function singularityBlocker(state: GameState): SingularityBlocker | null {
    if (state.singularityAt !== null) {
        return 'done';
    }
    if (state.era < LAST_ERA) {
        return 'era';
    }
    if (state.money < BALANCE.singularityCost) {
        return 'funds';
    }
    return state.critical ? 'critical' : null;
}

/** The final release, `git tag v10.0.0 && print("Hello, World")`: the ending. Nothing is reset, free play goes on. */
export function reachSingularity(state: GameState, ctx: EngineContext): boolean {
    if (singularityBlocker(state) !== null) {
        return false;
    }
    state.lastActionAt = state.time;
    state.money -= BALANCE.singularityCost;
    state.singularityAt = state.stats.playSeconds;
    state.ending = endingRecord(state);
    state.eraRefactors = 0;
    state.runPatches = 0;
    ctx.emit({ type: 'singularity', playSeconds: state.singularityAt });
    checkLore(state, ctx);
    return true;
}

/**
 * The Grand Refactoring (optional New Game+), offered after the ending: everything starts over in
 * Era 1, Commits included, with Commits x2 per cycle for good. Play statistics, the ending's record, the
 * story and the hints already shown are kept.
 */
export function grandRefactor(state: GameState, ctx: EngineContext): boolean {
    if (state.singularityAt === null || state.critical) {
        return false;
    }
    const fresh = createInitialState(state.lastSavedAt);
    fresh.ngPlus = state.ngPlus + 1;
    fresh.stats = state.stats;
    fresh.session = state.session;
    fresh.offlineIncomePerSec = state.offlineIncomePerSec;
    fresh.ending = state.ending;
    fresh.lore = state.lore;
    fresh.loreUnread = state.loreUnread;
    fresh.hintsShown = state.hintsShown;
    Object.assign(state, fresh);
    ctx.emit({ type: 'grand-refactor', ngPlus: state.ngPlus, version: formatVersion(currentVersion(state)) });
    checkLore(state, ctx);
    return true;
}
