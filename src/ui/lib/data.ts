import { cyclesPerSecond, incomePerSecond, ramMax, ramUsed } from '../../core/formulas';
import type { GameState } from '../../core/types';
import type { ManifestDoc, ManifestEntry, ManifestValue } from './code/formats';
import type { Formatter } from './formatter';

/** Hours, minutes and seconds of a clock, as log lines stamp them. */
function clock(seconds: number): string {
    const whole = Math.max(0, Math.floor(seconds));
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${pad(Math.floor(whole / 3600))}:${pad(Math.floor((whole % 3600) / 60))}:${pad(whole % 60)}`;
}

/** Two decimals are enough for a rate; past a million, the decimals are noise. */
const amount = (value: number): number => (Math.abs(value) >= 1e6 ? Math.round(value) : Number(value.toFixed(2)));

const entry = (key: string, value: ManifestValue): ManifestEntry => ({ key, value });

/**
 * The live data file: the run as it goes, refreshed on every tick while the file is open. A resource
 * only shows once its instruction is installed, so the file spoils no later era.
 */
export function dataDoc(state: GameState, fmt: Formatter): ManifestDoc {
    const resources = [
        entry('ram_used', ramUsed(state)),
        entry('ram_max', ramMax(state)),
        ...(state.upgrades.html_page > 0 ? [entry('visitors', amount(state.visitors))] : []),
        ...(state.upgrades.publish_pkg > 0 ? [entry('stars', amount(state.stars))] : []),
        ...(state.upgrades.entangle > 0 ? [entry('qubits', amount(state.qubits))] : []),
    ];
    const left = (expiresAt: number) => `${Math.max(0, Math.ceil(expiresAt - state.time))}s`;
    const alerts = [
        ...(state.critical ? [entry(state.critical.kind, 'down')] : []),
        ...state.anomalies.map((anomaly) =>
            entry(anomaly.kind, anomaly.expiresAt === null ? 'open' : left(anomaly.expiresAt)),
        ),
        ...state.buffs.map((buff) => entry(buff.kind, left(buff.expiresAt))),
    ];
    return {
        title: 'code-architect',
        comment: fmt.t('script.dataComment'),
        none: fmt.t('script.dataNone'),
        clock: clock(state.time),
        sections: [
            {
                kind: 'run',
                comment: fmt.t('script.dataRun'),
                entries: [
                    entry('clock', clock(state.time)),
                    entry('money', amount(state.money)),
                    entry('income_per_second', amount(incomePerSecond(state))),
                    entry('cycles_per_second', amount(cyclesPerSecond(state))),
                    entry('earned', amount(state.runMoneyEarned)),
                ],
            },
            { kind: 'resources', comment: fmt.t('script.dataResources'), entries: resources },
            {
                kind: 'stats',
                comment: fmt.t('script.dataStats'),
                entries: [
                    entry('manual_runs', state.stats.manualRuns),
                    entry('lucky_cycles', state.stats.crits),
                    ...(state.upgrades.quantum_sup > 0 ? [entry('quantum_hits', state.stats.quantumHits)] : []),
                    entry('anomalies_patched', state.stats.anomaliesPatched),
                    entry('incidents', state.stats.incidents),
                    entry('play_time', clock(state.stats.playSeconds)),
                ],
            },
            { kind: 'alerts', comment: fmt.t('script.dataAlerts'), entries: alerts },
        ],
    };
}
