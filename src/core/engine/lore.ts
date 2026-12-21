import { LORE } from '../data/lore';
import { type GameState, type HintId, LORE_IDS, type LoreId } from '../types';
import type { EngineContext } from './context';

/**
 * The beats still locked, per `lore` array, rebuilt only when it grows: the check runs on every tick
 * slice, and the simulator runs hours of them.
 */
const pendingCache = new WeakMap<LoreId[], { size: number; pending: LoreId[] }>();

function pendingLore(lore: LoreId[]): LoreId[] {
    const cached = pendingCache.get(lore);
    if (cached && cached.size === lore.length) {
        return cached.pending;
    }
    const unlocked = new Set(lore);
    const pending = LORE_IDS.filter((id) => !unlocked.has(id));
    pendingCache.set(lore, { size: lore.length, pending });
    return pending;
}

/** The beats whose moment has come and that are not unlocked yet, in story order. */
export function dueLore(state: GameState): LoreId[] {
    return pendingLore(state.lore).filter((id) => LORE[id].when(state));
}

/** Unlocks the beats whose moment has come and announces each one. Cheap enough to run every tick slice. */
export function checkLore(state: GameState, ctx: EngineContext): void {
    for (const id of dueLore(state)) {
        state.lore.push(id);
        ctx.emit({ type: 'lore', id });
    }
}

/** A stall hint was shown, dismissed or made pointless: it never comes back. */
export function markHintShown(state: GameState, id: HintId): void {
    if (!state.hintsShown.includes(id)) {
        state.hintsShown.push(id);
    }
}
