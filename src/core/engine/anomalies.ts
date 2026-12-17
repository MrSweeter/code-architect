import { ANOMALIES } from '../data/anomalies';
import { BALANCE } from '../data/balance';
import { anomalyChancePerSecond, currentEra, ramFree } from '../formulas';
import { type ActiveAnomaly, ANOMALY_KINDS, type AnomalyKind, type GameState } from '../types';
import type { EngineContext } from './context';
import { grantProductionSeconds } from './economy';
import { currentVersion, earnCommits, formatVersion } from './release';

export function availableAnomalyKinds(state: GameState): AnomalyKind[] {
    const era = currentEra(state);
    const active = new Set(state.anomalies.map((anomaly) => anomaly.kind));
    return ANOMALY_KINDS.filter((kind) => ANOMALIES[kind].era <= era && !active.has(kind));
}

export function spawnAnomaly(state: GameState, kind: AnomalyKind, ctx: EngineContext): ActiveAnomaly {
    const def = ANOMALIES[kind];
    const anomaly: ActiveAnomaly = {
        uid: state.nextAnomalyUid++,
        kind,
        spawnedAt: state.time,
        expiresAt: def.duration === null ? null : state.time + def.duration,
        autoPatchAt: state.skills.auto_patcher > 0 ? state.time + BALANCE.autoPatchDelay : null,
        lockedSlots: kind === 'ddos_attack' ? Math.floor(ramFree(state) * BALANCE.ddosLockedShare) : 0,
    };
    state.anomalies.push(anomaly);
    ctx.emit({ type: 'anomaly-spawned', anomaly });
    return anomaly;
}

/** Rolls the spawn chance for a tick of `dt` seconds. */
export function maybeSpawnAnomaly(state: GameState, dt: number, ctx: EngineContext): ActiveAnomaly | null {
    if (dt > BALANCE.maxAnomalyTickSeconds) {
        return null;
    }
    const chance = 1 - (1 - anomalyChancePerSecond(state)) ** dt;
    if (chance <= 0 || ctx.rng() >= chance) {
        return null;
    }
    const kinds = availableAnomalyKinds(state);
    const kind = kinds[Math.floor(ctx.rng() * kinds.length)];
    return kind ? spawnAnomaly(state, kind, ctx) : null;
}

function applyReward(state: GameState, kind: AnomalyKind, share: number, ctx: EngineContext): void {
    switch (kind) {
        case 'mem_leak':
            state.buffs.push({ kind: 'overclock', expiresAt: state.time + BALANCE.overclockSeconds * share });
            break;
        case 'syntax_err':
            grantProductionSeconds(state, BALANCE.hotfixSeconds * share);
            break;
        case 'ddos_attack': {
            state.commitProgress += share;
            const whole = Math.floor(state.commitProgress);
            state.commitProgress -= whole;
            if (whole > 0) {
                earnCommits(state, whole, ctx);
            }
            break;
        }
    }
}

export function patchAnomaly(state: GameState, uid: number, ctx: EngineContext, auto = false): boolean {
    const index = state.anomalies.findIndex((anomaly) => anomaly.uid === uid);
    const anomaly = state.anomalies[index];
    if (!anomaly) {
        return false;
    }
    state.anomalies.splice(index, 1);
    state.stats.anomaliesPatched += 1;
    state.runPatches += 1;
    ctx.emit({ type: 'anomaly-patched', anomaly, auto, version: formatVersion(currentVersion(state)) });
    applyReward(state, anomaly.kind, auto ? BALANCE.autoPatchRewardShare : 1, ctx);
    return true;
}

/** Expires buffs and anomalies, and lets the Garbage Collector patch what is due. */
export function updateAnomalies(state: GameState, ctx: EngineContext): void {
    state.buffs = state.buffs.filter((buff) => buff.expiresAt > state.time);
    const isDue = (at: number | null) => at !== null && at <= state.time;
    // Chosen before acting: patching and expiring both remove anomalies from `state.anomalies`.
    const settled = state.anomalies.filter((anomaly) => isDue(anomaly.autoPatchAt) || isDue(anomaly.expiresAt));
    for (const anomaly of settled) {
        if (isDue(anomaly.autoPatchAt)) {
            patchAnomaly(state, anomaly.uid, ctx, true);
        } else {
            state.anomalies = state.anomalies.filter((other) => other.uid !== anomaly.uid);
            ctx.emit({ type: 'anomaly-expired', anomaly });
        }
    }
}
