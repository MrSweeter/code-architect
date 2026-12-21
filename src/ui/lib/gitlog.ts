import { LAST_ERA } from '../../core/data/eras';
import { eraOpening, LORE } from '../../core/data/lore';
import { releaseVersion } from '../../core/engine/release';
import type { GameState, LoreId } from '../../core/types';
import type { Formatter } from './formatter';
import type { Celebration } from './goal';

/** One commit of the git log card: prev's (or, once revealed, the player's) side of the story. */
export interface GitLogRow {
    id: LoreId;
    hash: string;
    author: string;
    /** Signed by the player: after the reveal, and every New Game+ commit. */
    own: boolean;
    message: string;
}

/** A short hash that never changes for a commit, so the log looks the same after a reload. FNV-1a. */
export function commitHash(id: LoreId): string {
    let hash = 0x811c9dc5;
    for (const char of id) {
        hash ^= char.charCodeAt(0);
        hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash.toString(16).padStart(8, '0').slice(0, 7);
}

/**
 * `prev` until the ending fixes the author, then `you`. New Game+ commits are signed by the run that
 * wrote them: the one that ended on v10.0.0 for the first Grand Refactoring, v21.0.0 for the second.
 */
export function commitAuthor(fmt: Formatter, id: LoreId, revealed: boolean): string {
    const { voice, ngPlus } = LORE[id];
    if (ngPlus !== undefined) {
        return fmt.t('git.log.youTagged', { version: releaseVersion(LAST_ERA, ngPlus - 1) });
    }
    return voice === 'you' || revealed ? fmt.t('git.log.you') : fmt.t('git.log.prev');
}

/** The commits unlocked so far, newest first. Script lines are left out: they belong to the console. */
export function gitLogRows(state: GameState, fmt: Formatter): GitLogRow[] {
    const revealed = state.lore.includes('p_reveal');
    return state.lore
        .filter((id) => LORE[id].voice !== 'script')
        .reverse()
        .map((id) => ({
            id,
            hash: commitHash(id),
            author: commitAuthor(fmt, id, revealed),
            own: revealed || LORE[id].voice === 'you',
            message: fmt.t(`lore.${id}`),
        }));
}

/** The two voices quoted on a celebration screen: the script's line, then the commit that goes with it. */
export interface StoryQuote {
    script: string;
    commit: GitLogRow;
}

/** A release quotes the two beats that open its era; the ending quotes `Hello, World` and the author fix. */
export function storyQuote(celebration: Celebration, state: GameState, fmt: Formatter): StoryQuote | null {
    const { script, commit } =
        celebration.kind === 'release'
            ? eraOpening(celebration.era)
            : { script: 's_hello' as const, commit: 'p_reveal' as const };
    if (!script || !commit) {
        return null;
    }
    const revealed = state.lore.includes('p_reveal');
    return {
        script: fmt.t(`lore.${script}`),
        commit: {
            id: commit,
            hash: commitHash(commit),
            author: commitAuthor(fmt, commit, revealed),
            own: revealed || LORE[commit].voice === 'you',
            message: fmt.t(`lore.${commit}`),
        },
    };
}
