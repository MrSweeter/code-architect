import type { AnomalyDef, AnomalyKind } from '../types';

export const ANOMALIES: Record<AnomalyKind, AnomalyDef> = {
    mem_leak: {
        kind: 'mem_leak',
        era: 2,
        consoleLabel: 'WARN: Memory Leak',
        duration: 20,
    },
    syntax_err: {
        kind: 'syntax_err',
        era: 2,
        consoleLabel: 'ERR: Uncaught Exception',
        duration: null,
    },
    ddos_attack: {
        kind: 'ddos_attack',
        era: 3,
        consoleLabel: 'ALERT: Traffic Spike',
        duration: 30,
    },
};
