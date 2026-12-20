import { ANOMALIES } from '../data/anomalies';
import { BALANCE } from '../data/balance';
import { UPGRADES } from '../data/upgrades';
import { anomalyChancePerSecond, currentEra, level, ramFree } from '../formulas';
import {
    type ActiveAnomaly,
    ANOMALY_KINDS,
    type AnomalyKind,
    type BuffKind,
    type GameState,
    type Rng,
    UPGRADE_IDS,
    type UpgradeId,
} from '../types';
import type { EngineContext } from './context';
import { markAction } from './criticals';
import { grantProductionSeconds } from './economy';
import { currentVersion, earnCommits, formatVersion } from './release';

/**
 * Instructions a 404 can disable: installed ones, except those that would stop the game
 * (run(), while(true), and let x, the base gain every other factor multiplies) or take back RAM and
 * constants already spent (dna_store, rewrite_const).
 */
const NEVER_DISABLED: ReadonlySet<UpgradeId> = new Set<UpgradeId>([
    'manual_run',
    'var_x',
    'while_loop',
    'dna_store',
    'rewrite_const',
]);

function notFoundTargets(state: GameState): UpgradeId[] {
    return UPGRADE_IDS.filter((id) => state.upgrades[id] > 0 && !NEVER_DISABLED.has(id));
}

/** Instructions a mutation can change: installed ones with more than one level. */
function mutationTargets(state: GameState): UpgradeId[] {
    return UPGRADE_IDS.filter((id) => state.upgrades[id] > 0 && UPGRADES[id].costMult !== null);
}

function pick<T>(items: readonly T[], rng: Rng): T | undefined {
    return items[Math.floor(rng() * items.length)];
}

export function availableAnomalyKinds(state: GameState): AnomalyKind[] {
    const era = currentEra(state);
    const active = new Set(state.anomalies.map((anomaly) => anomaly.kind));
    return ANOMALY_KINDS.filter((kind) => {
        if (ANOMALIES[kind].era > era || active.has(kind)) {
            return false;
        }
        switch (kind) {
            case 'dep_break':
                return state.upgrades.import_lib > 0;
            case 'not_found':
                return notFoundTargets(state).length > 0;
            case 'mutation':
                return mutationTargets(state).length > 0;
            default:
                return true;
        }
    });
}

/** Rolls a mutation on `target` and applies it: +-10% of its levels, at least 1, within [1, max]. */
function mutate(state: GameState, target: UpgradeId, rng: Rng): number {
    const before = state.upgrades[target];
    const size = Math.max(1, Math.round(before * BALANCE.mutationLevelShare));
    const goodOdds = 0.5 + 0.5 * Math.min(1, BALANCE.naturalSelectPerLevel * level(state, 'natural_select'));
    const max = UPGRADES[target].maxLevel ?? Number.POSITIVE_INFINITY;
    const after = Math.min(max, Math.max(1, before + (rng() < goodOdds ? size : -size)));
    state.upgrades[target] = after;
    return after - before;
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
    if (kind === 'not_found') {
        const target = pick(notFoundTargets(state), ctx.rng);
        if (target) {
            anomaly.target = target;
        }
    }
    if (kind === 'mutation') {
        const target = pick(mutationTargets(state), ctx.rng);
        if (target) {
            anomaly.target = target;
            anomaly.levelDelta = mutate(state, target, ctx.rng);
        }
    }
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
    const kind = pick(availableAnomalyKinds(state), ctx.rng);
    return kind ? spawnAnomaly(state, kind, ctx) : null;
}

function addBuff(state: GameState, kind: BuffKind, seconds: number): void {
    state.buffs.push({ kind, expiresAt: state.time + seconds });
}

function applyReward(state: GameState, anomaly: ActiveAnomaly, share: number, ctx: EngineContext): void {
    switch (anomaly.kind) {
        case 'syntax_err':
            grantProductionSeconds(state, BALANCE.hotfixSeconds * share);
            break;
        case 'not_found':
            addBuff(state, 'bookmark', BALANCE.bookmarkSeconds * share);
            break;
        case 'mem_leak':
            addBuff(state, 'overclock', BALANCE.overclockSeconds * share);
            break;
        case 'dep_break':
            state.stars += BALANCE.depBreakStars * share;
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
        case 'hallucination':
            addBuff(state, 'training_data', BALANCE.trainingDataSeconds * share);
            break;
        case 'mutation':
            // Patching keeps a good mutation and undoes a bad one, by hand or by the Garbage Collector.
            // Levels bought back meanwhile still count, within the instruction's max.
            if (anomaly.target && (anomaly.levelDelta ?? 0) < 0) {
                const max = UPGRADES[anomaly.target].maxLevel ?? Number.POSITIVE_INFINITY;
                state.upgrades[anomaly.target] = Math.min(
                    max,
                    state.upgrades[anomaly.target] - (anomaly.levelDelta ?? 0),
                );
            }
            break;
        case 'paradox':
            state.paradoxesPatched += share;
            break;
    }
}

export function patchAnomaly(state: GameState, uid: number, ctx: EngineContext, auto = false): boolean {
    const index = state.anomalies.findIndex((anomaly) => anomaly.uid === uid);
    const anomaly = state.anomalies[index];
    if (!anomaly) {
        return false;
    }
    if (!auto) {
        markAction(state);
    }
    state.anomalies.splice(index, 1);
    state.stats.anomaliesPatched += 1;
    state.runPatches += 1;
    ctx.emit({ type: 'anomaly-patched', anomaly, auto, version: formatVersion(currentVersion(state)) });
    applyReward(state, anomaly, auto ? BALANCE.autoPatchRewardShare : 1, ctx);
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
