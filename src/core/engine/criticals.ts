import { BALANCE } from '../data/balance';
import { CRITICALS, criticalOfEra } from '../data/criticals';
import { currentEra, incomePerSecond } from '../formulas';
import type { ActiveCritical, GameState } from '../types';
import type { EngineContext } from './context';
import { currentVersion, formatVersion, nextRelease } from './release';

/** Every action of the player resets the idle clock behind the random critical anomalies. */
export function markAction(state: GameState): void {
    state.lastActionAt = state.time;
}

/** Seconds since the player last did anything in this run. */
export function idleSeconds(state: GameState): number {
    return Math.max(0, state.time - state.lastActionAt);
}

/** True in the eras where critical anomalies strike on their own: never in Era 1. */
export function criticalsActive(state: GameState): boolean {
    return currentEra(state) >= BALANCE.criticalFirstEra;
}

/** Rate of random critical anomalies, per second: rare while someone plays, climbing once nobody does. */
export function criticalRatePerSecond(state: GameState): number {
    if (state.critical || state.upgrades.while_loop === 0 || !criticalsActive(state)) {
        return 0;
    }
    const idle = Math.max(0, idleSeconds(state) - BALANCE.criticalIdleGrace);
    return BALANCE.criticalBaseRate + BALANCE.criticalIdleRamp * idle;
}

/** Run money that sets off the era's guaranteed critical: half of what the next release costs. */
export function guaranteedCriticalMoney(state: GameState): number {
    const price = nextRelease(state)?.releaseCost ?? BALANCE.singularityCost;
    return BALANCE.criticalGuaranteeShare * price;
}

/** True once this era's guaranteed critical is due and has not struck yet. */
export function guaranteedCriticalDue(state: GameState): boolean {
    return (
        state.critical === null &&
        criticalsActive(state) &&
        state.criticalEra < currentEra(state) &&
        state.runMoneyEarned >= guaranteedCriticalMoney(state)
    );
}

/**
 * Starts the current era's critical anomaly. `drill`: started by the player from the settings; it
 * does not count as the era's guaranteed one, which would otherwise be dodged while income is low.
 */
export function spawnCritical(state: GameState, ctx: EngineContext, drill = false): ActiveCritical {
    const era = currentEra(state);
    // Measured before the incident: the rate drops to nothing as soon as it strikes.
    const incomeBefore = incomePerSecond(state);
    state.stats.incidents += 1;
    const critical: ActiveCritical = {
        kind: criticalOfEra(era).kind,
        number: state.stats.incidents,
        spawnedAt: state.time,
        step: 0,
        incomeBefore,
    };
    state.critical = critical;
    if (!drill) {
        // A random critical also counts as the era's guaranteed one.
        state.criticalEra = era;
    }
    ctx.emit({ type: 'critical-spawned', critical });
    return critical;
}

/**
 * Rolls the critical anomaly of a tick slice. Unlike anomalies it also strikes in catch-up ticks:
 * a tab left open all night must not keep producing at full rate.
 */
export function maybeSpawnCritical(state: GameState, dt: number, ctx: EngineContext): ActiveCritical | null {
    if (state.critical) {
        return null;
    }
    if (guaranteedCriticalDue(state)) {
        return spawnCritical(state, ctx);
    }
    const chance = 1 - Math.exp(-criticalRatePerSecond(state) * dt);
    if (chance <= 0 || ctx.rng() >= chance) {
        return null;
    }
    return spawnCritical(state, ctx);
}

/** Steps of the incident fix under way. */
export function incidentFixSteps(critical: ActiveCritical): readonly string[] {
    return CRITICALS[critical.kind].steps;
}

/**
 * One click of the incident fix: only the player can do it, no skill does it for them. The last
 * step brings production back, and the fix counts as a patch in the version.
 */
export function incidentFixStep(state: GameState, ctx: EngineContext): boolean {
    const critical = state.critical;
    if (!critical) {
        return false;
    }
    markAction(state);
    critical.step += 1;
    ctx.emit({ type: 'incident-fix-step', critical: { ...critical } });
    if (critical.step < incidentFixSteps(critical).length) {
        return true;
    }
    state.critical = null;
    state.runPatches += 1;
    const downtime = Math.max(0, state.time - critical.spawnedAt);
    ctx.emit({
        type: 'critical-fixed',
        critical,
        downtime,
        lost: critical.incomeBefore * downtime,
        version: formatVersion(currentVersion(state)),
    });
    return true;
}
