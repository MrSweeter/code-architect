import { BALANCE } from '../../core/data/balance';
import { LAST_ERA } from '../../core/data/eras';
import { nextRelease, releaseBlocker, releaseVersion, singularityBlocker } from '../../core/engine/release';
import type { CodeLanguageId, EraId, GameState } from '../../core/types';
import type { Locale } from '../../i18n';
import { CODE_LANGUAGES } from './code/languages';
import { helloWorld } from './code/render';
import type { Formatter } from './formatter';

/** The card on top of the shop: the next release once unlocked, then the Singularity. */
export interface GoalCard {
    kind: 'release' | 'singularity';
    title: string;
    description: string;
    /** Shell command shown on the button: code, so never translated. */
    command: string;
    money: number;
    cost: number;
    progressLabel: string;
    ready: boolean;
    /** Ready but for a critical anomaly: nothing ships while production is down. */
    held: boolean;
}

export function goalCard(state: GameState, fmt: Formatter, language: CodeLanguageId): GoalCard | null {
    const next = nextRelease(state);
    const progress = (cost: number) => ({
        money: state.money,
        cost,
        progressLabel: fmt.t('release.cost', { money: fmt.money(state.money), cost: fmt.money(cost) }),
    });
    if (next) {
        const blocker = releaseBlocker(state);
        if (blocker === 'commits') {
            return null;
        }
        const version = releaseVersion(state.era, state.ngPlus);
        return {
            kind: 'release',
            title: fmt.t('release.title', { version }),
            description: fmt.t('release.description', { version, era: fmt.t(`era.${next.id}.name`) }),
            command: `git tag ${version} && deploy --prod`,
            ...progress(next.releaseCost),
            ready: blocker === null,
            held: blocker === 'critical',
        };
    }
    const blocker = singularityBlocker(state);
    if (blocker === 'done') {
        return null;
    }
    return {
        kind: 'singularity',
        title: fmt.t('singularity.title'),
        description: fmt.t('singularity.description'),
        command: endingCommand(releaseVersion(LAST_ERA, state.ngPlus), language, fmt.locale),
        ...progress(BALANCE.singularityCost),
        ready: blocker === null,
        held: blocker === 'critical',
    };
}

/**
 * Whether the shop tab shows a badge: a release waits from its unlock, the Singularity only once
 * affordable, or the badge would never leave the last era.
 */
export function goalNeedsAttention(goal: GoalCard | null): boolean {
    return goal !== null && (goal.kind === 'release' || goal.ready);
}

/** The final release: the game's last line of code, in the code language shown. */
export function endingCommand(version: string, language: CodeLanguageId, locale: Locale): string {
    return `git tag ${version} && ${helloWorld(CODE_LANGUAGES[language], locale)}`;
}

/** What the celebration screen shows: a shipped release opening an era, or the ending. */
export type Celebration = { kind: 'release'; era: EraId; version: string } | { kind: 'singularity'; version: string };

export function celebrationCommand(celebration: Celebration, language: CodeLanguageId, locale: Locale): string {
    return celebration.kind === 'release'
        ? `git tag ${celebration.version} && deploy --prod`
        : endingCommand(celebration.version, language, locale);
}
