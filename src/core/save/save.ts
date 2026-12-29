import { CRITICALS } from '../data/criticals';
import { LORE } from '../data/lore';
import { MAX_REWRITE_TIER } from '../data/rewrites';
import { endingRecord } from '../formulas';
import { createInitialState, SAVE_VERSION } from '../state';
import {
    type ActiveCritical,
    CRITICAL_KINDS,
    type EndingRecord,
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

/** The top-level numbers of the state that only need to be finite and not negative; the other four have their own checks. */
type RestoredNumber = Exclude<
    { [K in keyof GameState]-?: GameState[K] extends number ? K : never }[keyof GameState],
    'version' | 'era' | 'criticalEra' | 'branchClosed'
>;
const CHECKED_APART: readonly (keyof GameState)[] = ['version', 'era', 'criticalEra', 'branchClosed'];

/**
 * The plain numbers of a fresh state, so a new field is restored without being listed here.
 * `tests/core/save.test.ts` checks that every field survives a reload.
 */
function restoredNumbers(state: GameState): RestoredNumber[] {
    return (Object.keys(state) as (keyof GameState)[]).filter(
        (key): key is RestoredNumber => typeof state[key] === 'number' && !CHECKED_APART.includes(key),
    );
}

function finiteOr(value: unknown, fallback: number): number {
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/**
 * Rebuilds a valid state from untrusted JSON: unknown keys are dropped, missing or invalid
 * numbers fall back to a fresh game's values, so a damaged save degrades instead of crashing.
 */
export function normalizeState(raw: unknown, now = Date.now()): GameState {
    if (typeof raw !== 'object' || raw === null) {
        throw new SaveError('Save is not an object.');
    }
    const data = raw as Record<string, unknown>;
    // Not migrated before the first release: a save of another shape starts a new game.
    if (data.version !== SAVE_VERSION) {
        throw new SaveError(`Save version ${String(data.version)} is not this game's (${SAVE_VERSION}).`);
    }
    const state = createInitialState(now);
    for (const key of restoredNumbers(state)) {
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
    // An ending reached before the game kept its numbers: the current ones are the closest there are.
    state.ending = normalizeEnding(data.ending) ?? (state.singularityAt === null ? null : endingRecord(state));
    const session = (data.session ?? {}) as Record<string, unknown>;
    state.session = { earned: finiteOr(session.earned, 0), seconds: finiteOr(session.seconds, 0) };
    const criticalEra = finiteOr(data.criticalEra, 0);
    state.criticalEra = (ERA_IDS as readonly number[]).includes(criticalEra) ? (criticalEra as EraId) : 0;
    const branchClosed = finiteOr(data.branchClosed, 0);
    state.branchClosed = (ERA_IDS as readonly number[]).includes(branchClosed) ? (branchClosed as EraId) : 0;
    state.critical = normalizeCritical(data.critical, state.time);
    state.hintsShown = knownIds(data.hintsShown, HINT_IDS);
    // A save without its story keeps a fresh game's: the git log is never empty.
    if (Array.isArray(data.lore)) {
        state.lore = knownIds(data.lore, LORE_IDS);
        addPastBranches(state);
    }
    state.loreUnread = knownIds(data.loreUnread, LORE_IDS).filter((id) => state.lore.includes(id));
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

/**
 * A story saved before prev left branches (v0.1.2-beta.1) gets those of the past eras at their place, and all of them
 * once the game is finished. Unlocked by the engine, they would be announced at once, with nothing left to check out.
 */
function addPastBranches(state: GameState): void {
    const last = state.singularityAt === null ? state.era - 1 : state.era;
    for (const [order, id] of LORE_IDS.entries()) {
        const { branch } = LORE[id];
        if (branch === undefined || branch > last || state.lore.includes(id)) {
            continue;
        }
        const next = state.lore.findIndex((other) => LORE_IDS.indexOf(other) > order);
        state.lore.splice(next < 0 ? state.lore.length : next, 0, id);
    }
}

/** All or nothing: an ending with a made-up number would be shown to other players. */
function normalizeEnding(raw: unknown): EndingRecord | null {
    if (typeof raw !== 'object' || raw === null) {
        return null;
    }
    const data = raw as Record<string, unknown>;
    const count = (key: keyof EndingRecord) => finiteOr(data[key], -1);
    const record: EndingRecord = {
        ngPlus: count('ngPlus'),
        playSeconds: count('playSeconds'),
        refactors: count('refactors'),
        commits: count('commits'),
        money: count('money'),
        manualRuns: count('manualRuns'),
        crits: count('crits'),
        quantumHits: count('quantumHits'),
        patched: count('patched'),
        incidents: count('incidents'),
        date: count('date'),
    };
    return Object.values(record).every((value) => value >= 0) ? record : null;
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

/** What marks an exported file as a save of this game. */
export const SAVE_FILE_FORMAT = 'code-architect-save';
/** Version of the file around the save; the save inside has its own, `SAVE_VERSION`. */
export const SAVE_FILE_VERSION = 1;

/** The exported save file: the state, and what a bug report needs to know about it. */
export interface SaveFile {
    format: typeof SAVE_FILE_FORMAT;
    formatVersion: number;
    /** The game release that wrote it (`package.json` version). */
    release: string;
    /** ISO date of the export. */
    exportedAt: string;
    state: GameState;
}

/** The save file to download, as readable JSON. */
export function exportSave(state: GameState, release: string, exportedAt: Date): string {
    const file: SaveFile = {
        format: SAVE_FILE_FORMAT,
        formatVersion: SAVE_FILE_VERSION,
        release,
        exportedAt: exportedAt.toISOString(),
        state,
    };
    return JSON.stringify(file, null, 2);
}

/** Loads an exported save file; anything else, a bare state included, is refused. */
export function importSave(text: string, now = Date.now()): GameState {
    let file: unknown;
    try {
        file = JSON.parse(text);
    } catch {
        throw new SaveError('Save file is not valid JSON.');
    }
    if (typeof file !== 'object' || file === null || (file as Partial<SaveFile>).format !== SAVE_FILE_FORMAT) {
        throw new SaveError('Not a Code Architect save file.');
    }
    const formatVersion = finiteOr((file as Partial<SaveFile>).formatVersion, 0);
    if (formatVersion > SAVE_FILE_VERSION) {
        throw new SaveError(`Save file format ${formatVersion} is newer than this game (${SAVE_FILE_VERSION}).`);
    }
    return normalizeState((file as Partial<SaveFile>).state, now);
}
