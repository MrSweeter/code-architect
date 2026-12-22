import { CRITICALS } from '../data/criticals';
import { MAX_REWRITE_TIER } from '../data/rewrites';
import { dueLore } from '../engine/lore';
import { createInitialState, SAVE_VERSION } from '../state';
import {
    type ActiveCritical,
    CRITICAL_KINDS,
    ERA_IDS,
    type EraId,
    type GameState,
    HINT_IDS,
    LORE_IDS,
    REWRITE_IDS,
    SKILL_IDS,
    UPGRADE_IDS,
} from '../types';

export class SaveError extends Error {
    override name = 'SaveError';
}

type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;

/**
 * Saves of the 4-era game (v1 to v3) are not migrated: eras, costs and the ending all moved, and the
 * game is not released yet, so they start a new game. The player's storage keeps
 * them aside as a broken save.
 */
export const OLDEST_SUPPORTED_SAVE = 4;

/**
 * Index n migrates a save of version n to version n + 1.
 * 4 -> 5: the story and the hints. `lore` stays missing, so `normalizeState` backfills the beats the
 * save already earned.
 * 5 -> 6: Era 1 gains printf(x), #define K and fork(). Nothing to move: `normalizeState` starts the
 * upgrades a save lacks at their initial level.
 */
const MIGRATIONS: Record<number, Migration> = {
    4: (raw) => ({ ...raw, version: 5, hintsShown: [] }),
    5: (raw) => ({ ...raw, version: 6 }),
};

function finiteOr(value: unknown, fallback: number): number {
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function migrate(raw: Record<string, unknown>): Record<string, unknown> {
    let current = raw;
    let version = finiteOr(current.version, 1);
    if (version > SAVE_VERSION) {
        throw new SaveError(`Save version ${version} is newer than this game (${SAVE_VERSION}).`);
    }
    if (version < OLDEST_SUPPORTED_SAVE) {
        throw new SaveError(`Save version ${version} comes from the 4-era game and cannot be loaded.`);
    }
    while (version < SAVE_VERSION) {
        const migration = MIGRATIONS[version];
        if (!migration) {
            throw new SaveError(`No migration from save version ${version}.`);
        }
        current = migration(current);
        version += 1;
    }
    return current;
}

/**
 * Rebuilds a valid state from untrusted JSON: unknown keys are dropped, missing or invalid
 * numbers fall back to a fresh game's values, so a damaged save degrades instead of crashing.
 */
export function normalizeState(raw: unknown, now = Date.now()): GameState {
    if (typeof raw !== 'object' || raw === null) {
        throw new SaveError('Save is not an object.');
    }
    const data = migrate(raw as Record<string, unknown>);
    const state = createInitialState(now);
    const numericKeys = [
        'money',
        'runMoneyEarned',
        'lifetimeMoneyEarned',
        'commits',
        'commitProgress',
        'lifetimeCommits',
        'refactorCount',
        'eraRefactors',
        'runPatches',
        'qubits',
        'visitors',
        'stars',
        'time',
        'cycleProgress',
        'aiTimer',
        'replicateTimer',
        'lastPurchaseAt',
        'lastActionAt',
        'paradoxesPatched',
        'ngPlus',
        'nextAnomalyUid',
        'offlineIncomePerSec',
        'lastSavedAt',
    ] as const;
    for (const key of numericKeys) {
        state[key] = Math.max(0, finiteOr(data[key], state[key]));
    }
    const upgrades = (data.upgrades ?? {}) as Record<string, unknown>;
    for (const id of UPGRADE_IDS) {
        state.upgrades[id] = Math.max(0, Math.floor(finiteOr(upgrades[id], state.upgrades[id])));
    }
    const skills = (data.skills ?? {}) as Record<string, unknown>;
    for (const id of SKILL_IDS) {
        state.skills[id] = Math.max(0, Math.floor(finiteOr(skills[id], state.skills[id])));
    }
    const rewrites = (data.rewrites ?? {}) as Record<string, unknown>;
    for (const id of REWRITE_IDS) {
        state.rewrites[id] = Math.min(MAX_REWRITE_TIER, Math.max(0, Math.floor(finiteOr(rewrites[id], 0))));
    }
    state.ngPlus = Math.floor(state.ngPlus);
    const stats = (data.stats ?? {}) as Record<string, unknown>;
    for (const key of Object.keys(state.stats) as (keyof GameState['stats'])[]) {
        state.stats[key] = Math.max(0, finiteOr(stats[key], state.stats[key]));
    }
    const era = finiteOr(data.era, 1);
    state.era = (ERA_IDS as readonly number[]).includes(era) ? (era as EraId) : 1;
    const singularityAt = finiteOr(data.singularityAt, -1);
    state.singularityAt = singularityAt >= 0 ? singularityAt : null;
    const session = (data.session ?? {}) as Record<string, unknown>;
    state.session = { earned: finiteOr(session.earned, 0), seconds: finiteOr(session.seconds, 0) };
    const criticalEra = finiteOr(data.criticalEra, 0);
    state.criticalEra = (ERA_IDS as readonly number[]).includes(criticalEra) ? (criticalEra as EraId) : 0;
    state.critical = normalizeCritical(data.critical, state.time);
    state.hintsShown = knownIds(data.hintsShown, HINT_IDS);
    if (Array.isArray(data.lore)) {
        state.lore = knownIds(data.lore, LORE_IDS);
    } else {
        // A save from before the story: the beats it already earned, silently, so its git log is not empty.
        state.lore = [...state.lore, ...dueLore(state)];
    }
    // Live anomalies and buffs are short-lived and tied to the run clock: they are not restored.
    // A critical anomaly is: reloading the page must not skip its incident fix.
    return state;
}

/** The known ids of a saved list, each once, in their saved order. */
function knownIds<T extends string>(raw: unknown, ids: readonly T[]): T[] {
    if (!Array.isArray(raw)) {
        return [];
    }
    return [...new Set(raw)].filter((id): id is T => ids.includes(id as T));
}

function normalizeCritical(raw: unknown, time: number): ActiveCritical | null {
    if (typeof raw !== 'object' || raw === null) {
        return null;
    }
    const data = raw as Record<string, unknown>;
    const kind = CRITICAL_KINDS.find((candidate) => candidate === data.kind);
    if (!kind) {
        return null;
    }
    const lastStep = CRITICALS[kind].steps.length - 1;
    return {
        kind,
        number: Math.max(1, Math.floor(finiteOr(data.number, 1))),
        spawnedAt: Math.min(time, Math.max(0, finiteOr(data.spawnedAt, time))),
        step: Math.min(lastStep, Math.max(0, Math.floor(finiteOr(data.step, 0)))),
        incomeBefore: Math.max(0, finiteOr(data.incomeBefore, 0)),
    };
}

export function serializeState(state: GameState): string {
    return JSON.stringify(state);
}

export function deserializeState(json: string, now = Date.now()): GameState {
    let raw: unknown;
    try {
        raw = JSON.parse(json);
    } catch {
        throw new SaveError('Save is not valid JSON.');
    }
    return normalizeState(raw, now);
}

const EXPORT_PREFIX = 'ADC1:';

/** Text a player can copy and paste: a prefixed base64 of the JSON save. */
export function exportSave(state: GameState): string {
    const bytes = new TextEncoder().encode(serializeState(state));
    let binary = '';
    for (const byte of bytes) {
        binary += String.fromCharCode(byte);
    }
    return EXPORT_PREFIX + btoa(binary);
}

export function importSave(text: string, now = Date.now()): GameState {
    const trimmed = text.trim();
    if (!trimmed.startsWith(EXPORT_PREFIX)) {
        throw new SaveError('Unknown save format.');
    }
    let binary: string;
    try {
        binary = atob(trimmed.slice(EXPORT_PREFIX.length));
    } catch {
        throw new SaveError('Save text is damaged.');
    }
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return deserializeState(new TextDecoder().decode(bytes), now);
}
