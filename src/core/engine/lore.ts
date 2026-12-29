import { eraBranch, hasOwnScreen, LORE } from '../data/lore';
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
        unlockBeat(state, id, ctx);
    }
}

/** Unlocks one beat. A commit stays unread until the git log shows it, unless a full screen just did. */
export function unlockBeat(state: GameState, id: LoreId, ctx: EngineContext): void {
    state.lore.push(id);
    if (LORE[id].voice !== 'script' && !hasOwnScreen(id)) {
        state.loreUnread.push(id);
    }
    ctx.emit({ type: 'lore', id });
}

/** The git log is on screen: nothing left to point at. */
export function markLoreRead(state: GameState): void {
    if (state.loreUnread.length > 0) {
        state.loreUnread = [];
    }
}

/**
 * The branch of the current era is still to offer: on every run, and after a reload, until the player is done with its
 * line. Its commit joins the git log only once.
 */
export function branchDue(state: GameState): boolean {
    return state.branchClosed !== state.era && state.singularityAt === null && LORE[eraBranch(state.era)].when(state);
}

/** The player is done with the branch line of the current era. */
export function closeBranch(state: GameState): void {
    state.branchClosed = state.era;
}

/** A stall hint was shown, dismissed or made pointless: it never comes back. */
export function markHintShown(state: GameState, id: HintId): void {
    if (!state.hintsShown.includes(id)) {
        state.hintsShown.push(id);
    }
}
