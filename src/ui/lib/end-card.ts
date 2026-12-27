import { LAST_ERA } from '../../core/data/eras';
import { UPGRADES } from '../../core/data/upgrades';
import { releaseVersion } from '../../core/engine/release';
import { createInitialState } from '../../core/state';
import { type EndingRecord, ERA_IDS, type EraId, UPGRADE_IDS } from '../../core/types';
import { nativeLanguage } from './code/resolve';
import type { Formatter } from './formatter';
import { buildScript } from './script';

export const END_CARD_DESIGNS = ['sphere', 'desk', 'machines', 'numbers', 'foil', 'tower'] as const;
export type EndCardDesign = (typeof END_CARD_DESIGNS)[number];
/** These two take the era theme the player picks; the others show all ten eras and never change. */
const THEMED: readonly EndCardDesign[] = ['sphere', 'desk'];

export function isThemed(design: EndCardDesign): boolean {
    return THEMED.includes(design);
}

export const END_CARD_FORMATS = ['landscape', 'portrait'] as const;
export type EndCardFormat = (typeof END_CARD_FORMATS)[number];

/** Pixels of the saved image. Designs place things in these units. */
export const END_CARD_SIZES: Record<EndCardFormat, { width: number; height: number }> = {
    landscape: { width: 1200, height: 630 },
    portrait: { width: 1080, height: 1920 },
};

export const FIGURE_IDS = [
    'playTime',
    'refactors',
    'commits',
    'money',
    'manualRuns',
    'crits',
    'quantumHits',
    'patched',
    'incidents',
    'date',
] as const;
export type FigureId = (typeof FIGURE_IDS)[number];

export interface Figure {
    label: string;
    value: string;
}

/** Everything an end card says, ready to draw. */
export interface EndCardContent {
    name: string;
    version: string;
    figures: Record<FigureId, Figure>;
    /** The game's title and the day of the ending. */
    byline: string;
    eraNames: Record<EraId, string>;
    /** The major version each era shipped as in that run: v1 to v10, v12 to v21 in the first New Game+. */
    eraVersions: Record<EraId, string>;
    /** The script of each era on one line, in the era's own language. */
    code: Record<EraId, string>;
    /** Same player, same numbers, same drawing. */
    seed: number;
}

function perEra<T>(value: (era: EraId) => T): Record<EraId, T> {
    return Object.fromEntries(ERA_IDS.map((era) => [era, value(era)])) as Record<EraId, T>;
}

/** A script with every instruction of the era, without its comments. Not the player's: New Game+ wipes theirs. */
function eraCode(era: EraId, fmt: Formatter): string {
    const state = createInitialState(0);
    state.era = era;
    for (const id of UPGRADE_IDS) {
        const { era: from, maxLevel, costMult } = UPGRADES[id];
        if (from <= era) {
            state.upgrades[id] =
                costMult === null ? 1 : Math.min(maxLevel ?? Number.POSITIVE_INFINITY, 5 * (era - from + 1));
        }
    }
    return buildScript(state, fmt, nativeLanguage(era))
        .flatMap((line) => [...line.tokens.filter((token) => token.kind !== 'comment').map((token) => token.text), ' '])
        .join('')
        .replace(/\s+/g, ' ')
        .trim();
}

/** FNV-1a: any stable hash will do. */
function hash(text: string): number {
    let value = 2_166_136_261;
    for (let index = 0; index < text.length; index++) {
        value = Math.imul(value ^ text.charCodeAt(index), 16_777_619);
    }
    return value >>> 0;
}

export function endCardContent(ending: EndingRecord, name: string, fmt: Formatter): EndCardContent {
    const date = new Intl.DateTimeFormat(fmt.locale, { dateStyle: 'medium' }).format(ending.date);
    return {
        name: name.trim() || fmt.t('endCard.anonymous'),
        version: releaseVersion(LAST_ERA, ending.ngPlus),
        figures: {
            playTime: { label: fmt.t('settings.playTime'), value: fmt.duration(ending.playSeconds) },
            refactors: { label: fmt.t('settings.refactors'), value: fmt.number(ending.refactors) },
            commits: { label: fmt.t('ending.commits'), value: fmt.number(ending.commits) },
            money: { label: fmt.t('settings.lifetimeMoney'), value: fmt.money(ending.money) },
            manualRuns: { label: fmt.t('settings.manualRuns'), value: fmt.number(ending.manualRuns) },
            crits: { label: fmt.t('settings.crits'), value: fmt.number(ending.crits) },
            quantumHits: { label: fmt.t('endCard.quantumHits'), value: fmt.number(ending.quantumHits) },
            patched: { label: fmt.t('settings.patched'), value: fmt.number(ending.patched) },
            incidents: { label: fmt.t('settings.incidents'), value: fmt.number(ending.incidents) },
            date: { label: fmt.t('endCard.lastUpdated'), value: date },
        },
        byline: `${fmt.t('app.title')}, ${date}`,
        eraNames: perEra((era) => fmt.t(`era.${era}.short`)),
        eraVersions: perEra((era) => releaseVersion(era, ending.ngPlus).replace(/\..*/, '')),
        code: perEra((era) => eraCode(era, fmt)),
        seed: hash(`${name.trim()}|${ending.playSeconds}|${ending.commits}`),
    };
}
