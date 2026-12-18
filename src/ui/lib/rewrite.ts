import { MAX_REWRITE_TIER, REWRITES } from '../../core/data/rewrites';
import { canRewrite } from '../../core/engine/rewrite';
import { type GameState, REWRITE_IDS, type RewriteId } from '../../core/types';
import type { Formatter } from './formatter';
import { rewriteLabel } from './log';

export interface RewriteRow {
    id: RewriteId;
    name: string;
    current: string;
    /** Value after the next pick; null once the constant is at its last tier. */
    next: string | null;
    enabled: boolean;
}

export function rewriteRows(state: GameState, fmt: Formatter): RewriteRow[] {
    return REWRITE_IDS.map((id) => {
        const tier = state.rewrites[id];
        const maxed = tier >= Math.min(MAX_REWRITE_TIER, REWRITES[id].length - 1);
        return {
            id,
            name: fmt.t(`rewrite.${id}.name`),
            current: rewriteLabel(fmt, id, tier),
            next: maxed ? null : rewriteLabel(fmt, id, tier + 1),
            enabled: canRewrite(state, id),
        };
    });
}
