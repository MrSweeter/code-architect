import type { AnomalyDef, AnomalyKind, EraId } from '../types';

export const ANOMALIES: Record<AnomalyKind, AnomalyDef> = {
    syntax_err: {
        kind: 'syntax_err',
        era: 2,
        consoleLabel: 'ERR: Uncaught Exception',
        earlyLabel: { untilEra: 3, label: '?SYNTAX ERROR' },
        duration: null,
    },
    not_found: {
        kind: 'not_found',
        era: 3,
        consoleLabel: '404 Not Found',
        duration: null,
    },
    mem_leak: {
        kind: 'mem_leak',
        era: 4,
        consoleLabel: 'WARN: Memory Leak',
        duration: 20,
    },
    dep_break: {
        kind: 'dep_break',
        era: 5,
        consoleLabel: 'ERR! Dependency not found',
        duration: null,
    },
    ddos_attack: {
        kind: 'ddos_attack',
        era: 6,
        consoleLabel: 'ALERT: Traffic Spike',
        duration: 30,
    },
    hallucination: {
        kind: 'hallucination',
        era: 7,
        consoleLabel: 'WARN: Model Hallucination',
        duration: 25,
    },
    mutation: {
        kind: 'mutation',
        era: 9,
        consoleLabel: 'MUTATION: Unstable sequence',
        duration: 30,
    },
    paradox: {
        kind: 'paradox',
        era: 10,
        consoleLabel: 'PARADOX: Recursive self-reference',
        duration: 10,
    },
};

/** The machine's message: `?SYNTAX ERROR` on the 8-bit and Web 1.0 screens, then the modern one. */
export function anomalyLabel(kind: AnomalyKind, era: EraId): string {
    const def = ANOMALIES[kind];
    return def.earlyLabel && era <= def.earlyLabel.untilEra ? def.earlyLabel.label : def.consoleLabel;
}
