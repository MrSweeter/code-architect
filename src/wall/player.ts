import type { WallEntry } from '../ui/lib/wall';

/** An entry as the page shows it. */
export interface Player extends WallEntry {
    /** Its place in order of arrival, from 1: the number printed on its card, whatever the ranking. */
    number: number;
    /** Its place in the ranking on screen, from 1. */
    position: number;
    /** "Anonymous", in the visitor's language, when the entry has no name. */
    shownName: string;
}
