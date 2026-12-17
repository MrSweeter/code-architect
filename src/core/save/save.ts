import { eraForCommits } from '../formulas';
import { createInitialState, SAVE_VERSION } from '../state';
import { ERA_IDS, type EraId, type GameState, SKILL_IDS, UPGRADE_IDS } from '../types';

export class SaveError extends Error {
    override name = 'SaveError';
}

type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;

/** Index n migrates a save of version n to version n + 1. */
const MIGRATIONS: Record<number, Migration> = {
    // v1 derived the era from the Commits earned; v2 stores it, as eras now change by shipping a release.
    1: (raw) => ({ ...raw, version: 2, era: eraForCommits(finiteOr(raw.lifetimeCommits, 0)) }),
    // v3 adds the MINOR and PATCH counters of the version; older saves start them at 0.
    2: (raw) => ({ ...raw, version: 3, eraRefactors: 0, runPatches: 0 }),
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
        'time',
        'cycleProgress',
        'aiTimer',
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
    // Live anomalies and buffs are short-lived and tied to the run clock: they are not restored.
    return state;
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
