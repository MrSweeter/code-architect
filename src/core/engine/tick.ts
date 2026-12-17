import { cyclesPerSecond, qubitsPerSecond } from '../formulas';
import type { GameState } from '../types';
import { maybeSpawnAnomaly, updateAnomalies } from './anomalies';
import { runAiOptimizer } from './automation';
import type { EngineContext } from './context';
import { runCycles, runOneCycle } from './economy';

/** Longest slice simulated at once, so buffs and anomalies expire close to their real time. */
const MAX_SLICE_SECONDS = 1;

function step(state: GameState, dt: number, ctx: EngineContext, allowAnomalies: boolean): void {
    state.time += dt;
    state.stats.playSeconds += dt;
    state.session.seconds += dt;
    updateAnomalies(state, ctx);

    state.cycleProgress += cyclesPerSecond(state) * dt;
    const cycles = Math.floor(state.cycleProgress);
    state.cycleProgress -= cycles;
    runCycles(state, ctx, cycles);

    state.qubits += qubitsPerSecond(state) * dt;
    runAiOptimizer(state, dt, ctx);
    if (allowAnomalies) {
        maybeSpawnAnomaly(state, dt, ctx);
    }
}

/**
 * Advances the game by `dt` seconds. Long ticks (a hidden tab coming back) are split in slices
 * and do not spawn anomalies: the player could not have patched them.
 */
export function tick(state: GameState, dt: number, ctx: EngineContext): void {
    if (!(dt > 0)) {
        return;
    }
    const allowAnomalies = dt <= MAX_SLICE_SECONDS;
    let remaining = dt;
    while (remaining > 0) {
        const slice = Math.min(remaining, MAX_SLICE_SECONDS);
        step(state, slice, ctx, allowAnomalies);
        remaining -= slice;
    }
}

export function manualRun(state: GameState, ctx: EngineContext): number {
    state.stats.manualRuns += 1;
    return runOneCycle(state, ctx, true);
}
