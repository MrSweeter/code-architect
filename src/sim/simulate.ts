import { patchAnomaly } from '../core/engine/anomalies';
import { collectingContext, type EngineContext } from '../core/engine/context';
import { refactor } from '../core/engine/prestige';
import { manualRun, tick } from '../core/engine/tick';
import { currentEra } from '../core/formulas';
import { createSeededRng } from '../core/rng';
import { createInitialState } from '../core/state';
import type { EraId, GameState } from '../core/types';
import { type Policy, savingForGoal, shipGoals, shouldRefactor, spendCommits, spendMoney } from './policy';

export interface SimulationReport {
    firstAutomationAt: number | null;
    eraReachedAt: Partial<Record<EraId, number>>;
    /** When the Singularity, the ending, was reached. */
    singularityAt: number | null;
    refactors: { at: number; commits: number; runSeconds: number }[];
    anomaliesPatched: number;
    endedAt: number;
    final: GameState;
}

export interface SimulationOptions {
    policy: Policy;
    maxSeconds: number;
    step?: number;
    seed?: number;
    /** Stop as soon as this era is reached. */
    stopAtEra?: EraId;
    /** Stop at the ending: free play after it says nothing about the pace. */
    stopAtEnding?: boolean;
}

function patchDue(state: GameState, policy: Policy, ctx: ReturnType<typeof collectingContext>): void {
    const delay = policy.patchDelay;
    if (delay === null) {
        return;
    }
    // Chosen before acting: patching removes anomalies from `state.anomalies`.
    const due = state.anomalies.filter((anomaly) => state.time - anomaly.spawnedAt >= delay);
    for (const anomaly of due) {
        patchAnomaly(state, anomaly.uid, ctx);
    }
}

function shop(state: GameState, policy: Policy, ctx: EngineContext, report: SimulationReport, clock: number): void {
    spendMoney(state, ctx);
    if (shouldRefactor(state, policy)) {
        const runSeconds = state.time;
        const commits = refactor(state, ctx);
        report.refactors.push({ at: clock, commits, runSeconds });
        spendCommits(state, ctx, policy);
        spendMoney(state, ctx);
    }
}

/** Plays the game with a bot so the design numbers (eras, run length, total time) can be checked. */
export function simulate({
    policy,
    maxSeconds,
    step = 1,
    seed = 42,
    stopAtEra,
    stopAtEnding = false,
}: SimulationOptions): SimulationReport {
    const state = createInitialState(0);
    const ctx = collectingContext(createSeededRng(seed));
    const report: SimulationReport = {
        firstAutomationAt: null,
        eraReachedAt: { 1: 0 },
        singularityAt: null,
        refactors: [],
        anomaliesPatched: 0,
        endedAt: 0,
        final: state,
    };
    let clock = 0;
    let clickDebt = 0;
    let nextShopAt = 0;
    while (clock < maxSeconds) {
        clock += step;
        clickDebt += policy.clicksPerSecond * step;
        for (; clickDebt >= 1; clickDebt--) {
            manualRun(state, ctx);
        }
        tick(state, step, ctx);
        patchDue(state, policy, ctx);
        if (clock >= nextShopAt) {
            nextShopAt = clock + policy.shopEvery;
            shipGoals(state, ctx);
            if (!savingForGoal(state)) {
                shop(state, policy, ctx, report, clock);
                shipGoals(state, ctx);
            }
        }
        report.firstAutomationAt ??= state.upgrades.while_loop > 0 ? clock : null;
        const era = currentEra(state);
        report.eraReachedAt[era] ??= clock;
        report.singularityAt ??= state.singularityAt === null ? null : clock;
        ctx.events.length = 0;
        if ((stopAtEra !== undefined && era >= stopAtEra) || (stopAtEnding && report.singularityAt !== null)) {
            break;
        }
    }
    report.anomaliesPatched = state.stats.anomaliesPatched;
    report.endedAt = clock;
    return report;
}
