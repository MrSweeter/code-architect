import { anomalyLabel } from '../../core/data/anomalies';
import { BALANCE } from '../../core/data/balance';
import { CRITICALS } from '../../core/data/criticals';
import { ERAS } from '../../core/data/eras';
import { LORE } from '../../core/data/lore';
import { REWRITES } from '../../core/data/rewrites';
import {
    type ActiveAnomaly,
    type CodeLanguageId,
    type EraId,
    type GameEvent,
    type RewriteId,
    SKILL_IDS,
    type SkillId,
    type UpgradeId,
} from '../../core/types';
import { CODE_LANGUAGES } from './code/languages';
import { signatureLine } from './code/render';
import { languageName } from './code/resolve';
import { anomalyDescriptionParams, anomalyReward } from './descriptions';
import type { Formatter } from './formatter';
import { commitAuthor } from './gitlog';

/**
 * `bonus`: a lucky cycle or quantum hit, green like a gain rather than yellow like a warning.
 * `incident`: a critical anomaly opening or its multi-line report once fixed.
 * `lore`: the script talking to itself (docs/lore.md).
 */
export type LogTone = 'info' | 'success' | 'bonus' | 'warn' | 'error' | 'crit' | 'incident' | 'lore';

/** Console line; text is rendered on display so switching language re-translates the history. */
export interface LogEntry {
    id: number;
    tone: LogTone;
    render: (fmt: Formatter, language: CodeLanguageId) => string;
}

export type LogDraft = Omit<LogEntry, 'id'>;

function signature(id: UpgradeId, language: CodeLanguageId, fmt: Formatter): string {
    return signatureLine(id, CODE_LANGUAGES[language], fmt.locale);
}

function purchaseName(fmt: Formatter, target: UpgradeId | SkillId, language: CodeLanguageId): string {
    return (SKILL_IDS as readonly string[]).includes(target)
        ? fmt.t(`skill.${target as SkillId}.name`)
        : signature(target as UpgradeId, language, fmt);
}

/** A rewritten constant's value at a tier, as the player reads it: `every 20 levels`, `x15`, `0.5 s`. */
export function rewriteLabel(fmt: Formatter, constant: RewriteId, tier: number): string {
    const value = REWRITES[constant][tier] ?? REWRITES[constant][0];
    return fmt.t(`rewrite.${constant}.value`, {
        value: fmt.number(constant === 'commit_bonus' ? value * 100 : value),
        exponent: fmt.number(BALANCE.commitBonusExponent),
    });
}

/** Penalty of an anomaly, naming the instruction a 404 disables or a mutation changes. */
export function anomalyPenalty(fmt: Formatter, anomaly: ActiveAnomaly, language: CodeLanguageId): string {
    const delta = anomaly.levelDelta ?? 0;
    return fmt.t(`anomaly.${anomaly.kind}.penalty`, {
        ...anomalyDescriptionParams(fmt, anomaly.kind),
        target: anomaly.target ? signature(anomaly.target, language, fmt) : '',
        delta: delta > 0 ? `+${delta}` : String(delta),
    });
}

/** The line announcing the two code languages an era brings, shown when its release ships. */
export function languagesUnlockedLog(era: EraId): LogDraft {
    const [native, second] = ERAS[era].languages;
    return {
        tone: 'info',
        render: (fmt) =>
            fmt.t('console.languages', { first: languageName(native, fmt), second: languageName(second, fmt) }),
    };
}

/** What git answers to a checkout; `null` is back on main. */
export function checkoutLog(branch: CodeLanguageId | null): LogDraft {
    return {
        tone: 'info',
        render: (fmt) => (branch ? fmt.t('story.onBranch', { branch }) : fmt.t('story.onMain')),
    };
}

/** The answer to a script that presses the keys or clicks run() for the player. */
export function scriptRefusedLog(): LogDraft {
    return { tone: 'warn', render: (fmt) => fmt.t('console.scriptRefused') };
}

/**
 * Maps a game event to a console line; frequent events (plain cycles) return `null`. `era` is the era
 * when it happened: anomaly labels belong to the machine of that era.
 */
export function logForEvent(event: GameEvent, era: EraId): LogDraft | null {
    switch (event.type) {
        case 'crit':
            return {
                tone: 'bonus',
                render: (fmt) => fmt.t(`console.crit.${era}`, { amount: fmt.money(event.amount) }),
            };
        case 'quantum':
            return { tone: 'bonus', render: (fmt) => fmt.t('console.quantum', { amount: fmt.money(event.amount) }) };
        case 'purchase':
            return {
                tone: event.auto ? 'info' : 'success',
                render: (fmt, language) =>
                    fmt.t(event.auto ? 'console.aiPurchase' : 'console.purchase', {
                        name: purchaseName(fmt, event.target, language),
                        level: event.level,
                    }),
            };
        case 'anomaly-spawned': {
            const label = anomalyLabel(event.anomaly.kind, era);
            const tone = event.anomaly.kind === 'mem_leak' ? 'warn' : 'error';
            return { tone, render: (fmt, language) => `${label} - ${anomalyPenalty(fmt, event.anomaly, language)}` };
        }
        case 'anomaly-patched': {
            const label = anomalyLabel(event.anomaly.kind, era);
            return {
                tone: 'success',
                render: (fmt) =>
                    event.auto
                        ? fmt.t('console.autoPatched', { label, version: event.version })
                        : fmt.t('console.patched', {
                              label,
                              reward: anomalyReward(fmt, event.anomaly.kind),
                              version: event.version,
                          }),
            };
        }
        case 'anomaly-expired': {
            const label = anomalyLabel(event.anomaly.kind, era);
            return { tone: 'info', render: (fmt) => fmt.t('console.expired', { label }) };
        }
        case 'release-unlocked':
            return { tone: 'warn', render: (fmt) => fmt.t('console.releaseReady', { version: event.version }) };
        case 'released':
            return {
                tone: 'success',
                render: (fmt) =>
                    fmt.t('console.released', { version: event.version, era: fmt.t(`era.${event.era}.name`) }),
            };
        case 'refactor':
            return {
                tone: 'success',
                render: (fmt) =>
                    fmt.t('console.refactor', { commits: fmt.number(event.commits), version: event.version }),
            };
        case 'offline':
            return {
                tone: 'success',
                render: (fmt) =>
                    fmt.t('console.offline', {
                        amount: fmt.money(event.amount),
                        duration: fmt.duration(event.seconds),
                    }),
            };
        case 'singularity':
            return {
                tone: 'crit',
                render: (fmt) => fmt.t('console.singularity', { duration: fmt.duration(event.playSeconds) }),
            };
        case 'replicated':
            return {
                tone: 'info',
                render: (fmt, language) =>
                    fmt.t('console.replicated', {
                        names: event.targets.map((id) => signature(id, language, fmt)).join(', '),
                    }),
            };
        case 'rewrite':
            return {
                tone: 'success',
                render: (fmt) =>
                    fmt.t('console.rewrite', {
                        constant: fmt.t(`rewrite.${event.constant}.name`),
                        value: rewriteLabel(fmt, event.constant, event.tier),
                    }),
            };
        case 'grand-refactor':
            return { tone: 'crit', render: (fmt) => fmt.t('console.grandRefactor', { version: event.version }) };
        case 'critical-spawned': {
            const { number, kind } = event.critical;
            return {
                tone: 'incident',
                render: (fmt) => fmt.t('incident.opened', { number, label: CRITICALS[kind].consoleLabel }),
            };
        }
        case 'incident-fix-step': {
            const command = CRITICALS[event.critical.kind].steps[event.critical.step - 1] ?? '';
            return { tone: 'info', render: (fmt) => fmt.t('incident.step', { command }) };
        }
        case 'critical-fixed': {
            const { number, kind } = event.critical;
            const def = CRITICALS[kind];
            return {
                tone: 'incident',
                render: (fmt) =>
                    fmt.t('incident.report', {
                        number,
                        label: def.consoleLabel,
                        duration: fmt.duration(event.downtime),
                        steps: def.steps.length,
                        version: event.version,
                        amount: fmt.money(event.lost),
                    }),
            };
        }
        case 'lore': {
            const { id } = event;
            if (LORE[id].voice === 'script') {
                // Every console line already opens with the `> ` prompt: the script's voice is its tone.
                return { tone: 'lore', render: (fmt) => fmt.t(`lore.${id}`) };
            }
            // prev speaks in the git log only: the console just points there.
            return {
                tone: 'info',
                render: (fmt) => fmt.t('console.loreCommit', { author: commitAuthor(fmt, id, id === 'p_reveal') }),
            };
        }
        case 'cycle':
            return null;
    }
}
