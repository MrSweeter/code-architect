import { LAST_ERA } from '../../core/data/eras';
import { releaseVersion } from '../../core/engine/release';
import type { EndingRecord } from '../../core/types';
import type { Formatter } from './formatter';
import { hash } from './hash';

/** The wall of fame page (`wall/index.html`), next to the game. */
export const WALL_URL = './wall/';
/** The `wall` branch, where `.github/workflows/wall.yml` writes the players: a new one needs no new build. */
export const WALL_DATA = 'https://raw.githubusercontent.com/MrSweeter/code-architect/wall';

const NEW_ISSUE_URL = 'https://github.com/MrSweeter/code-architect/issues/new';
export const WALL_FORM = 'wall-of-fame.yml';
/** Field ids of the form that the game fills in. */
export const WALL_FORM_FIELDS = { name: 'name', entry: 'entry' } as const;

/** Longest name on a card and on the wall. */
export const NAME_LENGTH = 24;

/** One player on the wall, in `entries.json` on the `wall` branch. */
export interface WallEntry {
    /** The GitHub issue the player sent. Also names the end card: `<issue>.png`. */
    issue: number;
    /**
     * The issue that stands for the player, on every entry they sent after their first one: the same GitHub account is
     * the same player. The branch is public: it says which entries go together, never whose account they come from.
     */
    player?: number;
    /** Empty for an anonymous player: the wall says so in the visitor's language. */
    name: string;
    /** Day of the ending, `YYYY-MM-DD`. */
    date: string;
    version: string;
    playSeconds: number;
    refactors: number;
    commits: number;
}

export function isoDay(time: number): string {
    const date = new Date(time);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
        .map((part) => String(part).padStart(2, '0'))
        .join('-');
}

/** What the game knows of an entry: the issue doesn't exist yet. */
export function wallEntry(ending: EndingRecord, name: string): Omit<WallEntry, 'issue'> {
    return {
        name,
        date: isoDay(ending.date),
        version: releaseVersion(LAST_ERA, ending.ngPlus),
        playSeconds: Math.floor(ending.playSeconds),
        refactors: ending.refactors,
        commits: Math.floor(ending.commits),
    };
}

/**
 * Goes with the entry in the issue, where GitHub lets anyone edit it: a number changed by hand no longer matches. It
 * proves nothing more, as this code is public. The name is left out: the player may change it in the form.
 */
export function entryCheck(entry: Omit<WallEntry, 'issue' | 'name' | 'player'>): string {
    const { date, version, playSeconds, refactors, commits } = entry;
    const text = ['code-architect-wall', date, version, playSeconds, refactors, commits].join('|');
    return hash(text).toString(16).padStart(8, '0');
}

/** The submission form with the name and the entry filled in. Nothing is sent before the player submits it. */
export function wallFormUrl(ending: EndingRecord, name: string, fmt: Formatter): string {
    const shownName = name || fmt.t('endCard.anonymous');
    const entry = wallEntry(ending, name);
    const url = new URL(NEW_ISSUE_URL);
    url.searchParams.set('template', WALL_FORM);
    url.searchParams.set('title', `Wall of fame: ${shownName}`);
    url.searchParams.set(WALL_FORM_FIELDS.name, shownName);
    url.searchParams.set(WALL_FORM_FIELDS.entry, JSON.stringify({ ...entry, check: entryCheck(entry) }));
    return url.href;
}
