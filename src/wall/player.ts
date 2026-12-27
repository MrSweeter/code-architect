import type { WallEntry } from '../ui/lib/wall';

/** An ending as the page shows it. */
export interface Run extends WallEntry {
    /** The place of the player in order of arrival, from 1: printed on all their cards, whatever the ranking. */
    number: number;
    /** The place of the player in the ranking on screen, from 1. */
    position: number;
    /** "Anonymous", in the visitor's language, when the entry has no name. */
    shownName: string;
}

/** A player, as their best ending. */
export interface Player extends Run {
    /** All their endings on the wall, the best one included, oldest first. A version they didn't send has none. */
    runs: readonly Run[];
}
