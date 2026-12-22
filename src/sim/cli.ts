import { BALANCE } from '../core/data/balance';
import { ERAS } from '../core/data/eras';
import { UPGRADES } from '../core/data/upgrades';
import { currentVersion, formatVersion } from '../core/engine/release';
import { incomePerSecond } from '../core/formulas';
import { ERA_IDS, type EraDef, type EraId, type UpgradeDef, type UpgradeId } from '../core/types';
import { formatDuration, formatMoney, formatNumber } from '../i18n/format';
import { type AggregateReport, aggregate, eraSpan, type Stats } from './aggregate';
import { HUMAN, type Policy, PROFILES, type ProfileName } from './policy';
import { type SimulationReport, simulate } from './simulate';

/** Seed of the first run; run i of `--runs` plays with seed FIRST_SEED + i. */
const FIRST_SEED = 42;

const USAGE = `Usage: npm run sim -- [profile|all] [hours] [--runs=<n>] [--eras] [--walls] [--spend=<share>] [--human] [--details]
Profiles: ${Object.keys(PROFILES).join(', ')}
--eras: time spent in each era, to compare with the targets in GAME.md (Eras 1-2 ~2 min, 3-4 20-30 min, 5 ~1 h,
  6-10 1-1.75 h, ending 10-12 h).
--walls: per era, release unlocked after / release wall / longest stretch without a purchase / all instructions installed after.
--runs=8: plays each profile 8 times (seeds 42-49) and prints means, the ending's range and how many runs finished.
  One run is only good to about ±30 min: judge a balance target on --runs=8.
--spend=0.3: overrides the share of Commits the profiles spend.
--human: the profiles play like people: they read new cards and the story, look away, click and shop unevenly.
Hours count play time: the weekender's breaks come on top, so its eras and ending are calendar times.
Tuning: SIM_BALANCE='{"marqueePerLevel":0.3}' SIM_UPGRADES='{"var_mult":{"costMult":1.45}}'
  SIM_ERAS='{"4":{"unlockLifetimeCommits":80}}' npm run sim`;

function eraCell(report: SimulationReport, era: (typeof ERA_IDS)[number]): string {
    const at = report.eraReachedAt[era];
    return at === undefined ? '-' : formatDuration(at);
}

/** Time spent in each era: from its release to the next one (or to the ending, or the end of the run). */
function eraSpans(report: SimulationReport): string[] {
    return ERA_IDS.map((era) => {
        const span = eraSpan(report, era);
        return span === null ? '-' : `${formatDuration(span.seconds)}${span.open ? '+' : ''}`;
    });
}

function duration(seconds: number | null): string {
    return seconds === null ? '-' : formatDuration(seconds);
}

/** One cell per era: `unlock / wall / idle / content`, see --walls in USAGE. */
function wallCells(report: SimulationReport): string[] {
    return ERA_IDS.map((era) => {
        const pacing = report.pacing[era];
        if (!pacing) {
            return '-';
        }
        return [pacing.releaseUnlockedAfter, pacing.releaseWall, pacing.longestIdle, pacing.contentInstalledAfter]
            .map(duration)
            .join(' / ')
            .concat(pacing.notInstalled.length > 0 ? ` (not installed: ${pacing.notInstalled.join(', ')})` : '');
    });
}

function summaryRow(name: string, report: SimulationReport): string[] {
    return [
        name,
        report.firstAutomationAt === null ? 'never' : `${report.firstAutomationAt} s`,
        ...ERA_IDS.slice(1).map((era) => eraCell(report, era)),
        report.singularityAt === null ? '-' : formatDuration(report.singularityAt),
        formatDuration(report.playedSeconds),
        String(report.refactors.length),
        formatVersion(currentVersion(report.final)),
        formatNumber(report.final.lifetimeCommits, 'en'),
        `${formatMoney(incomePerSecond(report.final), 'en')}/s`,
    ];
}

/** A mean time, with `k/N` when only k of the N runs have it. */
function meanCell(stats: Stats | null, runs: number): string {
    if (stats === null) {
        return '-';
    }
    return `${formatDuration(stats.mean)}${stats.count < runs ? ` (${stats.count}/${runs})` : ''}`;
}

function meanCount(stats: Stats | null, format: (value: number) => string): string {
    return stats === null ? '-' : format(stats.mean);
}

const AGGREGATE_HEADER = [
    'profile',
    'automation',
    ...ERA_IDS.slice(1).map((era) => `era ${era}`),
    'ending (min-max)',
    'finished',
    'played',
    'refactors',
    'commits',
];

function aggregateRow(name: string, agg: AggregateReport): string[] {
    const ending = agg.ending;
    return [
        name,
        meanCount(agg.firstAutomationAt, (value) => `${Math.round(value)} s`),
        ...ERA_IDS.slice(1).map((era) => meanCell(agg.eraReachedAt[era], agg.runs)),
        ending === null
            ? '-'
            : `${formatDuration(ending.mean)} (${formatDuration(ending.min)}-${formatDuration(ending.max)})`,
        `${ending?.count ?? 0}/${agg.runs}`,
        meanCount(agg.played, formatDuration),
        meanCount(agg.refactors, (value) => value.toFixed(1)),
        meanCount(agg.commits, (value) => formatNumber(value, 'en')),
    ];
}

function aggregateSpans(agg: AggregateReport): string[] {
    return ERA_IDS.map((era) => {
        const spent = agg.eraSpent[era];
        return spent === null ? '-' : `${formatDuration(spent.stats.mean)}${spent.open ? '+' : ''}`;
    });
}

/** Mean `unlock / wall / idle / content` per era, and how many runs left each instruction out. */
function aggregateWalls(agg: AggregateReport): string[] {
    return ERA_IDS.map((era) => {
        const pacing = agg.pacing[era];
        if (!pacing) {
            return '-';
        }
        const means = [
            pacing.releaseUnlockedAfter,
            pacing.releaseWall,
            pacing.longestIdle,
            pacing.contentInstalledAfter,
        ]
            .map((stats) => (stats === null ? '-' : formatDuration(stats.mean)))
            .join(' / ');
        const missed = [...pacing.notInstalled].map(([id, count]) => `${id} ${count}/${pacing.runs}`);
        return missed.length > 0 ? `${means} (not installed: ${missed.join(', ')})` : means;
    });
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
    if (process.env.SIM_ERAS) {
        const overrides = JSON.parse(process.env.SIM_ERAS) as Record<string, Partial<EraDef>>;
        for (const [id, patch] of Object.entries(overrides)) {
            Object.assign(ERAS[Number(id) as EraId], patch);
        }
    }
    const human = argv.includes('--human');
    const [selection = 'all', hoursArg = '20'] = argv.filter((arg) => !arg.startsWith('--'));
    const spendArg = argv.find((arg) => arg.startsWith('--spend='));
    const spend = spendArg === undefined ? null : Number(spendArg.slice('--spend='.length));
    const runsArg = argv.find((arg) => arg.startsWith('--runs='));
    const runs = runsArg === undefined ? 1 : Number(runsArg.slice('--runs='.length));
    if (!Number.isInteger(runs) || runs < 1) {
        console.error(`--runs needs a whole number of runs, at least 1.\n${USAGE}`);
        process.exitCode = 1;
        return;
    }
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
        'played',
        'refactors',
        'version',
        'commits',
        'final income',
    ];
    const rows = [runs === 1 ? header : AGGREGATE_HEADER];
    const spans = [['profile', ...ERA_IDS.map((era) => `in era ${era}`)]];
    const walls = [['profile', ...ERA_IDS.map((era) => `era ${era}: unlock / wall / idle / content`)]];
    const reports: [string, SimulationReport][] = [];
    for (const name of names) {
        const policy: Policy = {
            ...PROFILES[name],
            ...(spend === null ? {} : { commitSpendShare: spend }),
            ...(human ? { human: HUMAN } : {}),
        };
        const runReports = Array.from({ length: runs }, (_run, index) =>
            simulate({ policy, maxSeconds: hours * 3600, stopAtEnding: true, seed: FIRST_SEED + index }),
        );
        const [report] = runReports as [SimulationReport];
        reports.push([name, report]);
        if (runs === 1) {
            rows.push(summaryRow(name, report));
            spans.push([name, ...eraSpans(report)]);
            walls.push([name, ...wallCells(report)]);
        } else {
            const agg = aggregate(runReports);
            rows.push(aggregateRow(name, agg));
            spans.push([name, ...aggregateSpans(agg)]);
            walls.push([name, ...aggregateWalls(agg)]);
        }
    }
    if (human) {
        console.log('Human play (--human): reading pauses, look-aways, uneven clicks and shop visits.');
    }
    console.log(
        runs === 1
            ? `Simulated ${hours} h of play per profile: when each era opens and the ending, in calendar time (breaks included).\n`
            : `Simulated ${hours} h of play per profile, ${runs} runs each (seeds ${FIRST_SEED}-${FIRST_SEED + runs - 1}): ` +
                  'mean times, (k/N) when only k runs got there, the ending with its range.\n',
    );
    printTable(rows);
    if (argv.includes('--eras')) {
        console.log('\nTime spent in each era (+ means still there when the simulation stopped).\n');
        printTable(spans);
    }
    if (argv.includes('--walls')) {
        console.log(
            '\nPer era: release unlocked after / release wall / longest without a purchase / all installed after.\n',
        );
        for (const row of walls.slice(1)) {
            console.log(row[0]);
            for (const [index, cell] of row.slice(1).entries()) {
                console.log(`  era ${index + 1}: ${cell}`);
            }
        }
    }
    if (argv.includes('--details')) {
        if (runs > 1) {
            console.log(`\nDetails of the first run (seed ${FIRST_SEED}) only.`);
        }
        for (const [name, report] of reports) {
            printDetails(name, report);
        }
    }
}

main(process.argv.slice(2));
