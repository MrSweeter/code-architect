import { ANOMALIES } from '../../core/data/anomalies';
import { UPGRADES } from '../../core/data/upgrades';
import { releaseVersion } from '../../core/engine/release';
import { type EraId, type GameEvent, SKILL_IDS, type SkillId, type UpgradeId } from '../../core/types';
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

/** Maps a game event to a console line; frequent events (plain cycles) return `null`. */
export function logForEvent(event: GameEvent): LogDraft | null {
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
            const def = ANOMALIES[event.anomaly.kind];
            const tone = event.anomaly.kind === 'mem_leak' ? 'warn' : 'error';
            return { tone, render: (fmt) => `${def.consoleLabel} - ${fmt.t(`anomaly.${def.kind}.penalty`)}` };
        }
        case 'anomaly-patched': {
            const def = ANOMALIES[event.anomaly.kind];
            return {
                tone: 'success',
                render: (fmt) =>
                    event.auto
                        ? fmt.t('console.autoPatched', { label: def.consoleLabel, version: event.version })
                        : fmt.t('console.patched', {
                              label: def.consoleLabel,
                              reward: fmt.t(`anomaly.${def.kind}.reward`),
                              version: event.version,
                          }),
            };
        }
        case 'anomaly-expired': {
            const label = ANOMALIES[event.anomaly.kind].consoleLabel;
            return { tone: 'info', render: (fmt) => fmt.t('console.expired', { label }) };
        }
        case 'release-unlocked': {
            const version = releaseVersion((event.era - 1) as EraId);
            return { tone: 'warn', render: (fmt) => fmt.t('console.releaseReady', { version }) };
        }
        case 'released': {
            const version = releaseVersion((event.era - 1) as EraId);
            return {
                tone: 'success',
                render: (fmt) => fmt.t('console.released', { version, era: fmt.t(`era.${event.era}.name`) }),
            };
        }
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
        case 'cycle':
            return null;
    }
}
