import type { WallEntry } from '../ui/lib/wall';

/** An entry as the page shows it. */
export interface Player extends WallEntry {
    /** Its place in the ranking on screen, from 1. */
    position: number;
    /** "Anonymous", in the visitor's language, when the entry has no name. */
    shownName: string;
}
