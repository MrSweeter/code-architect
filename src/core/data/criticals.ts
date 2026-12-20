import type { CriticalDef, CriticalKind, EraId } from '../types';

/** Steps of an era's incident fix: 3 in Era 1, one more every two eras or so, 8 in Era 10. */
export function incidentFixStepCount(era: EraId): number {
    return 3 + Math.round(((era - 1) * 5) / 9);
}

/**
 * One critical anomaly per era. Labels and fix steps are machine text, like the anomaly labels:
 * they stay untranslated.
 */
export const CRITICALS: Record<CriticalKind, CriticalDef> = {
    segfault: {
        kind: 'segfault',
        era: 1,
        consoleLabel: 'Segmentation fault (core dumped)',
        steps: ['gdb ./a.out', 'bt', 'make && ./a.out'],
    },
    out_of_memory: {
        kind: 'out_of_memory',
        era: 2,
        consoleLabel: '?OUT OF MEMORY ERROR',
        steps: ['LIST 10-90', 'CLR', '10 DIM A(64)', 'RUN'],
    },
    y2k: {
        kind: 'y2k',
        era: 3,
        consoleLabel: 'Y2K: date rolled back to 1900',
        steps: [
            'grep -rn "19$yy" cgi-bin/',
            "sed -i 's/yy/yyyy/g' *.pl",
            'perl -c guestbook.pl',
            'ftp> put index.html',
        ],
    },
    kernel_panic: {
        kind: 'kernel_panic',
        era: 4,
        consoleLabel: 'Kernel panic - not syncing',
        steps: ['dmesg | tail', 'git checkout -b fix/incident-panic', 'git revert HEAD', 'make test', 'make deploy'],
    },
    supply_chain: {
        kind: 'supply_chain',
        era: 5,
        consoleLabel: 'CVE 9.8: compromised dependency',
        steps: ['npm audit', 'git checkout -b fix/incident-cve', 'npm uninstall left-trim', 'npm test', 'npm publish'],
    },
    region_down: {
        kind: 'region_down',
        era: 6,
        consoleLabel: 'OUTAGE: region unavailable',
        steps: [
            'kubectl get pods -A',
            'git checkout -b fix/incident-region',
            'terraform plan -var region=eu-west',
            'terraform apply',
            'kubectl rollout restart deploy',
            'curl -f https://status/health',
        ],
    },
    rogue_model: {
        kind: 'rogue_model',
        era: 7,
        consoleLabel: 'ALIGNMENT: model refuses every instruction',
        steps: [
            'tail -f prompts.log',
            'git checkout -b fix/incident-alignment',
            'rollback --model last-good',
            'eval --suite safety',
            'deploy --canary 5%',
            'deploy --all',
        ],
    },
    decoherence: {
        kind: 'decoherence',
        era: 8,
        consoleLabel: 'DECOHERENCE: every qubit collapsed',
        steps: [
            'measure q[0..n]',
            'git checkout -b fix/incident-decoherence',
            'cool --kelvin 0.01',
            'reset q',
            'apply error_correction',
            'run --shots 1024',
            'deploy',
        ],
    },
    autoimmune: {
        kind: 'autoimmune',
        era: 9,
        consoleLabel: 'AUTOIMMUNE: host rejects the code',
        steps: [
            'sequence --sample host',
            'git checkout -b fix/incident-immune',
            'splice --remove antigen',
            'culture --hours 1',
            'test --tissue',
            'transplant',
            'monitor --vitals',
        ],
    },
    entropy: {
        kind: 'entropy',
        era: 10,
        consoleLabel: 'ENTROPY: heat death in progress',
        steps: [
            'observe --universe',
            'git checkout -b fix/incident-entropy',
            'reverse --arrow-of-time',
            'let there = light',
            'compile universe.src',
            'test --big-bang',
            'git merge fix/incident-entropy',
            'deploy --all-realities',
        ],
    },
};

/** The critical anomaly of an era. */
export function criticalOfEra(era: EraId): CriticalDef {
    const def = Object.values(CRITICALS).find((candidate) => candidate.era === era);
    if (!def) {
        throw new Error(`No critical anomaly for era ${era}.`);
    }
    return def;
}
