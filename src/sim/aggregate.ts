import { ERA_IDS, type EraId, type UpgradeId } from '../core/types';
import type { SimulationReport } from './simulate';

/** Mean and range of the runs that have a value; `count` says how many did. */
export interface Stats {
    mean: number;
    min: number;
    max: number;
    count: number;
}

/** Stats of the known values, missing ones (an era never reached, a release never unlocked) left out. */
export function statsOf(values: readonly (number | null | undefined)[]): Stats | null {
    const known = values.filter((value): value is number => value !== null && value !== undefined);
    if (known.length === 0) {
        return null;
    }
    return {
        mean: known.reduce((sum, value) => sum + value, 0) / known.length,
        min: Math.min(...known),
        max: Math.max(...known),
        count: known.length,
    };
}

/** Time spent in an era: from its release to the next one, the ending or the end of the run (`open`). */
export function eraSpan(report: SimulationReport, era: EraId): { seconds: number; open: boolean } | null {
    const start = report.eraReachedAt[era];
    if (start === undefined) {
        return null;
    }
    const next = report.eraReachedAt[(era + 1) as EraId];
    const end = next ?? report.singularityAt ?? report.endedAt;
    return { seconds: end - start, open: next === undefined && report.singularityAt === null };
}

export interface PacingStats {
    /** Runs that reached the era. */
    runs: number;
    releaseUnlockedAfter: Stats | null;
    releaseWall: Stats | null;
    longestIdle: Stats | null;
    contentInstalledAfter: Stats | null;
    /** For each instruction left out of its era, in how many of those runs. */
    notInstalled: Map<UpgradeId, number>;
}

export interface AggregateReport {
    runs: number;
    firstAutomationAt: Stats | null;
    eraReachedAt: Record<EraId, Stats | null>;
    eraSpent: Record<EraId, { stats: Stats; open: boolean } | null>;
    /** The ending's time; its `count` is the number of runs that finished. */
    ending: Stats | null;
    played: Stats | null;
    refactors: Stats | null;
    commits: Stats | null;
    pacing: Record<EraId, PacingStats | null>;
}

function perEra<T>(build: (era: EraId) => T): Record<EraId, T> {
    return Object.fromEntries(ERA_IDS.map((era) => [era, build(era)])) as Record<EraId, T>;
}

function pacingStats(reports: readonly SimulationReport[], era: EraId): PacingStats | null {
    const pacings = reports.flatMap((report) => report.pacing[era] ?? []);
    if (pacings.length === 0) {
        return null;
    }
    const notInstalled = new Map<UpgradeId, number>();
    for (const id of pacings.flatMap((pacing) => pacing.notInstalled)) {
        notInstalled.set(id, (notInstalled.get(id) ?? 0) + 1);
    }
    return {
        runs: pacings.length,
        releaseUnlockedAfter: statsOf(pacings.map((pacing) => pacing.releaseUnlockedAfter)),
        releaseWall: statsOf(pacings.map((pacing) => pacing.releaseWall)),
        longestIdle: statsOf(pacings.map((pacing) => pacing.longestIdle)),
        contentInstalledAfter: statsOf(pacings.map((pacing) => pacing.contentInstalledAfter)),
        notInstalled,
    };
}

/** Folds the runs of one profile (one per seed) into means and ranges. */
export function aggregate(reports: readonly SimulationReport[]): AggregateReport {
    return {
        runs: reports.length,
        firstAutomationAt: statsOf(reports.map((report) => report.firstAutomationAt)),
        eraReachedAt: perEra((era) => statsOf(reports.map((report) => report.eraReachedAt[era]))),
        eraSpent: perEra((era) => {
            const spans = reports.flatMap((report) => eraSpan(report, era) ?? []);
            const stats = statsOf(spans.map((span) => span.seconds));
            return stats && { stats, open: spans.some((span) => span.open) };
        }),
        ending: statsOf(reports.map((report) => report.singularityAt)),
        played: statsOf(reports.map((report) => report.playedSeconds)),
        refactors: statsOf(reports.map((report) => report.refactors.length)),
        commits: statsOf(reports.map((report) => report.final.lifetimeCommits)),
        pacing: perEra((era) => pacingStats(reports, era)),
    };
}
