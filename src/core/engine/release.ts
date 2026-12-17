import { BALANCE } from '../data/balance';
import { ERAS } from '../data/eras';
import { eraForCommits } from '../formulas';
import type { EraDef, EraId, GameState } from '../types';
import type { EngineContext } from './context';

/** A release is named after the era it completes: leaving era 1 ships v1.0, the Singularity is v4.0. */
export function releaseVersion(completedEra: EraId): string {
    return `v${completedEra}.0`;
}

/** Adds earned Commits and announces the next release when they unlock it. */
export function earnCommits(state: GameState, amount: number, ctx: EngineContext): void {
    const before = eraForCommits(state.lifetimeCommits);
    state.commits += amount;
    state.lifetimeCommits += amount;
    const next = nextRelease(state);
    if (next && before < next.id && eraForCommits(state.lifetimeCommits) >= next.id) {
        ctx.emit({ type: 'release-unlocked', era: next.id });
    }
}

/** The release that opens the next era; `null` in the last era. */
export function nextRelease(state: GameState): EraDef | null {
    return state.era < 4 ? ERAS[(state.era + 1) as EraDef['id']] : null;
}

export type ReleaseBlocker = 'last' | 'commits' | 'funds';

export function releaseBlocker(state: GameState): ReleaseBlocker | null {
    const next = nextRelease(state);
    if (!next) {
        return 'last';
    }
    if (state.lifetimeCommits < next.unlockLifetimeCommits) {
        return 'commits';
    }
    return state.money < next.releaseCost ? 'funds' : null;
}

/** Ships the next release: the only way to change era. Nothing is reset. */
export function shipRelease(state: GameState, ctx: EngineContext): boolean {
    const next = nextRelease(state);
    if (!next || releaseBlocker(state) !== null) {
        return false;
    }
    state.money -= next.releaseCost;
    state.era = next.id;
    ctx.emit({ type: 'released', era: next.id });
    return true;
}

export type SingularityBlocker = 'era' | 'done' | 'funds';

export function singularityBlocker(state: GameState): SingularityBlocker | null {
    if (state.singularityAt !== null) {
        return 'done';
    }
    if (state.era < 4) {
        return 'era';
    }
    return state.money < BALANCE.singularityCost ? 'funds' : null;
}

/** `ai.rewrite(self)`: the ending. Nothing is reset, the endless late game goes on. */
export function reachSingularity(state: GameState, ctx: EngineContext): boolean {
    if (singularityBlocker(state) !== null) {
        return false;
    }
    state.money -= BALANCE.singularityCost;
    state.singularityAt = state.stats.playSeconds;
    ctx.emit({ type: 'singularity', playSeconds: state.singularityAt });
    return true;
}
