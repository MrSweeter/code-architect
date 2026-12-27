import { LAST_ERA } from '../core/data/eras';
import { MAJORS_PER_CYCLE } from '../core/engine/release';
import type { WallEntry } from '../ui/lib/wall';

export const RANKINGS = ['arrival', 'top'] as const;
export type Ranking = (typeof RANKINGS)[number];

/** Read from the version of the ending: v10 is the first one, each Grand Refactoring adds a cycle of majors. */
export function grandRefactorings({ version }: Pick<WallEntry, 'version'>): number {
    const major = Number(version.match(/^v(\d+)/)?.[1] ?? 0);
    return Math.max(0, Math.floor((major - LAST_ERA) / MAJORS_PER_CYCLE));
}

/** Order of arrival: by day, then by issue for the same day. */
export function inOrder(entries: readonly WallEntry[]): WallEntry[] {
    return [...entries].sort((a, b) => a.date.localeCompare(b.date) || a.issue - b.issue);
}

/**
 * `top` puts the most Grand Refactorings first, then the shortest play time, which adds up over all the runs and so
 * only compares players who did as many. Commits and Refactorings don't count: the first grow with idling and New
 * Game+, the others start over with each run. `entries` are in order of arrival, which settles a tie.
 */
export function rank<T extends WallEntry>(entries: readonly T[], ranking: Ranking): T[] {
    return ranking === 'arrival'
        ? [...entries]
        : [...entries].sort((a, b) => grandRefactorings(b) - grandRefactorings(a) || a.playSeconds - b.playSeconds);
}
