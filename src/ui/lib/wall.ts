import { LAST_ERA } from '../../core/data/eras';
import { releaseVersion } from '../../core/engine/release';
import type { EndingRecord } from '../../core/types';
import type { Formatter } from './formatter';

/** The wall of fame page (`wall/index.html`), next to the game. */
export const WALL_URL = './wall/';

const NEW_ISSUE_URL = 'https://github.com/MrSweeter/code-architect/issues/new';
export const WALL_FORM = 'wall-of-fame.yml';
/** Field ids of the form that the game fills in. */
export const WALL_FORM_FIELDS = { name: 'name', entry: 'entry' } as const;

/** One player on the wall: a line of `src/wall/entries.ts`. */
export interface WallEntry {
    /** Also names the end card: `public/wall/cards/<id>.png`. */
    id: string;
    /** Empty for an anonymous player: the wall says so in the visitor's language. */
    name: string;
    /** Day of the ending, `YYYY-MM-DD`. */
    date: string;
    version: string;
    playSeconds: number;
    refactors: number;
    commits: number;
}

function isoDay(time: number): string {
    const date = new Date(time);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
        .map((part) => String(part).padStart(2, '0'))
        .join('-');
}

export function wallEntry(ending: EndingRecord, name: string): WallEntry {
    const slug = name
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    const date = isoDay(ending.date);
    return {
        id: `${slug || 'player'}-${date}`,
        name,
        date,
        version: releaseVersion(LAST_ERA, ending.ngPlus),
        playSeconds: Math.floor(ending.playSeconds),
        refactors: ending.refactors,
        commits: Math.floor(ending.commits),
    };
}

/** The submission form with the name and the entry filled in. Nothing is sent before the player submits it. */
export function wallFormUrl(ending: EndingRecord, name: string, fmt: Formatter): string {
    const shownName = name || fmt.t('endCard.anonymous');
    const url = new URL(NEW_ISSUE_URL);
    url.searchParams.set('template', WALL_FORM);
    url.searchParams.set('title', `Wall of fame: ${shownName}`);
    url.searchParams.set(WALL_FORM_FIELDS.name, shownName);
    url.searchParams.set(WALL_FORM_FIELDS.entry, JSON.stringify(wallEntry(ending, name)));
    return url.href;
}
