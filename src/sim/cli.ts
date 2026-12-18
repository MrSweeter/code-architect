import { BALANCE } from '../core/data/balance';
import { UPGRADES } from '../core/data/upgrades';
import { currentVersion, formatVersion } from '../core/engine/release';
import { incomePerSecond } from '../core/formulas';
import { ERA_IDS, type UpgradeDef, type UpgradeId } from '../core/types';
import { formatDuration, formatMoney, formatNumber } from '../i18n/format';
import { PROFILES, type ProfileName } from './policy';
import { type SimulationReport, simulate } from './simulate';

const USAGE = `Usage: npm run sim -- [profile|all] [hours] [--eras] [--details]
Profiles: ${Object.keys(PROFILES).join(', ')}
--eras: time spent in each era, to compare with the targets (Era 1 ~10 min, 2-6 ~45 min, 7-10 ~1.5-2 h).
Tuning: SIM_BALANCE='{"marqueePerLevel":0.3}' SIM_UPGRADES='{"var_mult":{"costMult":1.45}}' npm run sim`;

function eraCell(report: SimulationReport, era: (typeof ERA_IDS)[number]): string {
    const at = report.eraReachedAt[era];
    return at === undefined ? '-' : formatDuration(at);
}

/** Time spent in each era: from its release to the next one (or to the ending, or the end of the run). */
function eraSpans(report: SimulationReport): string[] {
    return ERA_IDS.map((era) => {
        const start = report.eraReachedAt[era];
        if (start === undefined) {
            return '-';
        }
        const next = report.eraReachedAt[(era + 1) as (typeof ERA_IDS)[number]];
        const end = next ?? report.singularityAt ?? report.endedAt;
        const open = next === undefined && report.singularityAt === null;
        return `${formatDuration(end - start)}${open ? '+' : ''}`;
    });
}

function summaryRow(name: string, report: SimulationReport): string[] {
    return [
        name,
        report.firstAutomationAt === null ? 'never' : `${report.firstAutomationAt} s`,
        ...ERA_IDS.slice(1).map((era) => eraCell(report, era)),
        report.singularityAt === null ? '-' : formatDuration(report.singularityAt),
        String(report.refactors.length),
        formatVersion(currentVersion(report.final)),
        formatNumber(report.final.lifetimeCommits, 'en'),
        `${formatMoney(incomePerSecond(report.final), 'en')}/s`,
    ];
}

function printTable(rows: string[][]): void {
    const widths = rows[0]?.map((_cell, column) => Math.max(...rows.map((row) => row[column]?.length ?? 0))) ?? [];
    for (const [index, row] of rows.entries()) {
        console.log(row.map((cell, column) => cell.padEnd(widths[column] ?? 0)).join(' | '));
        if (index === 0) {
            console.log(widths.map((width) => '-'.repeat(width)).join('-|-'));
        }
    }
}

function printDetails(name: string, report: SimulationReport): void {
    console.log(`\n=== ${name} ===`);
    for (const [index, entry] of report.refactors.entries()) {
        if (index < 10 || index === report.refactors.length - 1) {
            const commits = formatNumber(entry.commits, 'en');
            console.log(
                `  #${index + 1} at ${formatDuration(entry.at)}: +${commits} Commits (run ${formatDuration(entry.runSeconds)})`,
            );
        }
    }
    console.log(`  Anomalies patched: ${report.anomaliesPatched}`);
    console.log(`  Skills: ${JSON.stringify(report.final.skills)}`);
    console.log(`  Upgrades: ${JSON.stringify(report.final.upgrades)}`);
}

function main(argv: string[]): void {
    if (argv.includes('--help')) {
        console.log(USAGE);
        return;
    }
    if (process.env.SIM_BALANCE) {
        Object.assign(BALANCE as Record<string, number>, JSON.parse(process.env.SIM_BALANCE));
    }
    if (process.env.SIM_UPGRADES) {
        const overrides = JSON.parse(process.env.SIM_UPGRADES) as Record<UpgradeId, Partial<UpgradeDef>>;
        for (const [id, patch] of Object.entries(overrides)) {
            Object.assign(UPGRADES[id as UpgradeId], patch);
        }
    }
    const [selection = 'all', hoursArg = '14'] = argv.filter((arg) => !arg.startsWith('--'));
    const names = (selection === 'all' ? Object.keys(PROFILES) : [selection]) as ProfileName[];
    const unknown = names.find((name) => !(name in PROFILES));
    if (unknown) {
        console.error(`Unknown profile "${unknown}".\n${USAGE}`);
        process.exitCode = 1;
        return;
    }
    const hours = Number(hoursArg);
    const header = [
        'profile',
        'automation',
        ...ERA_IDS.slice(1).map((era) => `era ${era}`),
        'ending',
        'refactors',
        'version',
        'commits',
        'final income',
    ];
    const rows = [header];
    const spans = [['profile', ...ERA_IDS.map((era) => `in era ${era}`)]];
    const reports: [string, SimulationReport][] = [];
    for (const name of names) {
        const report = simulate({ policy: PROFILES[name], maxSeconds: hours * 3600, stopAtEnding: true });
        reports.push([name, report]);
        rows.push(summaryRow(name, report));
        spans.push([name, ...eraSpans(report)]);
    }
    console.log(`Simulated ${hours} h per profile: when each era opens, and the ending.\n`);
    printTable(rows);
    if (argv.includes('--eras')) {
        console.log('\nTime spent in each era (+ means still there when the simulation stopped).\n');
        printTable(spans);
    }
    if (argv.includes('--details')) {
        for (const [name, report] of reports) {
            printDetails(name, report);
        }
    }
}

main(process.argv.slice(2));
