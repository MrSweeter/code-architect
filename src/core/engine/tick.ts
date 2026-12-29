import {
    autoClicksPerSecond,
    cyclesPerClick,
    cyclesPerSecond,
    hasCritical,
    qubitsPerSecond,
    starsPerSecond,
    visitorsPerSecond,
} from '../formulas';
import type { GameState } from '../types';
import { maybeSpawnAnomaly, updateAnomalies } from './anomalies';
import { runAiOptimizer, runReplication } from './automation';
import type { EngineContext } from './context';
import { markAction, maybeSpawnCritical } from './criticals';
import { runClick, runCycles } from './economy';
import { checkLore } from './lore';

/** Longest slice simulated at once, so buffs and anomalies expire close to their real time. */
const MAX_SLICE_SECONDS = 1;

function step(state: GameState, dt: number, ctx: EngineContext, allowAnomalies: boolean): void {
    state.time += dt;
    state.stats.playSeconds += dt;
    state.session.seconds += dt;
    updateAnomalies(state, ctx);

    // CGI forms turn visitors into run() clicks, each worth the GOSUB cycles too.
    const cycleRate = cyclesPerSecond(state) + autoClicksPerSecond(state) * cyclesPerClick(state);
    state.cycleProgress += cycleRate * dt;
    const cycles = Math.floor(state.cycleProgress);
    state.cycleProgress -= cycles;
    runCycles(state, ctx, cycles);

    state.visitors += visitorsPerSecond(state) * dt;
    state.stars += starsPerSecond(state) * dt;
    state.qubits += qubitsPerSecond(state) * dt;
    runAiOptimizer(state, dt, ctx);
    runReplication(state, dt, ctx);
    if (allowAnomalies) {
        maybeSpawnAnomaly(state, dt, ctx);
    }
    maybeSpawnCritical(state, dt, ctx);
    checkLore(state, ctx);
}

/**
 * Advances the game by `dt` seconds. Long ticks (a hidden tab coming back) are split in slices
 * and do not spawn anomalies: the player could not have patched them. Critical anomalies still
 * strike there: nobody playing is exactly what they stop.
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

/**
 * Advances `dt` seconds as if someone watched them go by: in slices short enough for anomalies to spawn,
 * where one long `tick()` would skip them. Used by the debug speed and time warp.
 */
export function tickLive(state: GameState, dt: number, ctx: EngineContext): void {
    let remaining = dt;
    while (remaining > 0) {
        const slice = Math.min(remaining, MAX_SLICE_SECONDS);
        tick(state, slice, ctx);
        remaining -= slice;
    }
}

/**
 * A click on run(): one cycle, plus the GOSUB cycles and the neural link. During a critical anomaly it does
 * nothing and does not count as a run.
 */
export function manualRun(state: GameState, ctx: EngineContext): number {
    if (hasCritical(state)) {
        return 0;
    }
    state.stats.manualRuns += 1;
    markAction(state);
    const gain = runClick(state, ctx);
    checkLore(state, ctx);
    return gain;
}
