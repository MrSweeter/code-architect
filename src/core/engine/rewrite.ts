import { MAX_REWRITE_TIER } from '../data/rewrites';
import type { GameState, RewriteId } from '../types';
import type { EngineContext } from './context';
import { markAction } from './criticals';

/** Levels of edit(gameData) not spent on a constant yet. */
export function pendingRewrites(state: GameState): number {
    const spent = Object.values(state.rewrites).reduce((total, tier) => total + tier, 0);
    return Math.max(0, state.upgrades.rewrite_const - spent);
}

export function canRewrite(state: GameState, constant: RewriteId): boolean {
    return pendingRewrites(state) > 0 && state.rewrites[constant] < MAX_REWRITE_TIER;
}

/** Spends one level of edit(gameData) to move a game constant one tier up, for this run. */
export function applyRewrite(state: GameState, constant: RewriteId, ctx: EngineContext): boolean {
    if (!canRewrite(state, constant)) {
        return false;
    }
    markAction(state);
    state.rewrites[constant] += 1;
    ctx.emit({ type: 'rewrite', constant, tier: state.rewrites[constant] });
    return true;
}
