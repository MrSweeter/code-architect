import { anomalyLabel } from '../../core/data/anomalies';
import { REWRITES } from '../../core/data/rewrites';
import { UPGRADES } from '../../core/data/upgrades';
import {
    type ActiveAnomaly,
    type EraId,
    type GameEvent,
    type RewriteId,
    SKILL_IDS,
    type SkillId,
    type UpgradeId,
} from '../../core/types';
import type { Formatter } from './formatter';

export type LogTone = 'info' | 'success' | 'warn' | 'error' | 'crit';

/** Console line; text is rendered on display so switching language re-translates the history. */
export interface LogEntry {
    id: number;
    tone: LogTone;
    render: (fmt: Formatter) => string;
}

export type LogDraft = Omit<LogEntry, 'id'>;

function purchaseName(fmt: Formatter, target: UpgradeId | SkillId): string {
    return (SKILL_IDS as readonly string[]).includes(target)
        ? fmt.t(`skill.${target as SkillId}.name`)
        : UPGRADES[target as UpgradeId].signature;
}

/** A rewritten constant's value at a tier, as the player reads it: `every 20 levels`, `x15`, `0.5 s`. */
export function rewriteLabel(fmt: Formatter, constant: RewriteId, tier: number): string {
    const value = REWRITES[constant][tier] ?? REWRITES[constant][0];
    return fmt.t(`rewrite.${constant}.value`, { value: fmt.number(constant === 'commit_bonus' ? value * 100 : value) });
}

/** Penalty of an anomaly, naming the instruction a 404 disables or a mutation changes. */
export function anomalyPenalty(fmt: Formatter, anomaly: ActiveAnomaly): string {
    const delta = anomaly.levelDelta ?? 0;
    return fmt.t(`anomaly.${anomaly.kind}.penalty`, {
        target: anomaly.target ? UPGRADES[anomaly.target].signature : '',
        delta: delta > 0 ? `+${delta}` : String(delta),
    });
}

/**
 * Maps a game event to a console line; frequent events (plain cycles) return `null`. `era` is the era
 * when it happened: anomaly labels belong to the machine of that era.
 */
export function logForEvent(event: GameEvent, era: EraId): LogDraft | null {
    switch (event.type) {
        case 'crit':
            return { tone: 'crit', render: (fmt) => fmt.t('console.crit', { amount: fmt.money(event.amount) }) };
        case 'quantum':
            return { tone: 'crit', render: (fmt) => fmt.t('console.quantum', { amount: fmt.money(event.amount) }) };
        case 'purchase':
            return {
                tone: event.auto ? 'info' : 'success',
                render: (fmt) =>
                    fmt.t(event.auto ? 'console.aiPurchase' : 'console.purchase', {
                        name: purchaseName(fmt, event.target),
                        level: event.level,
                    }),
            };
        case 'anomaly-spawned': {
            const label = anomalyLabel(event.anomaly.kind, era);
            const tone = event.anomaly.kind === 'mem_leak' ? 'warn' : 'error';
            return { tone, render: (fmt) => `${label} - ${anomalyPenalty(fmt, event.anomaly)}` };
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
                              reward: fmt.t(`anomaly.${event.anomaly.kind}.reward`),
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
                render: (fmt) =>
                    fmt.t('console.replicated', {
                        names: event.targets.map((id) => UPGRADES[id].signature).join(', '),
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
        case 'cycle':
            return null;
    }
}
