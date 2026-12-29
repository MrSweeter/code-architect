import { describe, expect, it } from 'vitest';
import { dueLore } from '../../src/core/engine/lore';
import {
    deserializeState,
    exportSave,
    importSave,
    SAVE_FILE_FORMAT,
    SAVE_FILE_VERSION,
    SaveError,
    serializeState,
} from '../../src/core/save/save';
import { createInitialState, SAVE_VERSION } from '../../src/core/state';
import type { GameState } from '../../src/core/types';
import { makeState, NOW } from '../helpers';

/** Fields a reload leaves at a fresh game's value on purpose. */
const NOT_RESTORED: readonly (keyof GameState)[] = ['version', 'anomalies', 'buffs'];

/**
 * A save where every field differs from a fresh game. Typed in full, so a new `GameState` field must
 * be added here, and the tests below then check that a reload keeps it.
 */
function everyFieldSet(): GameState {
    const fresh = createInitialState(NOW);
    return {
        version: SAVE_VERSION,
        money: 1234.5,
        runMoneyEarned: 2000,
        lifetimeMoneyEarned: 9000,
        commits: 7,
        commitProgress: 0.5,
        lifetimeCommits: 12,
        refactorCount: 3,
        eraRefactors: 2,
        runPatches: 4,
        qubits: 5,
        visitors: 420,
        stars: 12,
        upgrades: { ...fresh.upgrades, var_x: 12, while_loop: 1 },
        skills: { ...fresh.skills, jit_compiler: 3 },
        time: 600,
        cycleProgress: 0.25,
        aiTimer: 1.5,
        replicateTimer: 2.5,
        lastPurchaseAt: 590,
        rewrites: { ...fresh.rewrites, base_delay: 2, crit_base: 1 },
        paradoxesPatched: 2,
        ngPlus: 1,
        anomalies: [],
        nextAnomalyUid: 9,
        critical: { kind: 'segfault', number: 2, spawnedAt: 580, step: 1, incomeBefore: 40 },
        criticalEra: 1,
        lastActionAt: 595,
        buffs: [],
        session: { earned: 300, seconds: 120 },
        offlineIncomePerSec: 3,
        lastSavedAt: NOW - 1000,
        stats: { manualRuns: 50, crits: 6, quantumHits: 1, anomaliesPatched: 8, playSeconds: 3600, incidents: 2 },
        era: 3,
        singularityAt: 8520,
        ending: {
            ngPlus: 1,
            playSeconds: 8520,
            refactors: 40,
            commits: 5e6,
            money: 3e28,
            manualRuns: 900,
            crits: 70,
            quantumHits: 20,
            patched: 30,
            incidents: 5,
            date: NOW - 5000,
        },
        lore: ['p1_init', 's1_ok', 'p1_fortran', 'p1_faster', 'p2_asm', 'p3_perl'],
        loreUnread: ['p1_faster'],
        branchClosed: 3,
        hintsShown: ['start', 'anomaly'],
    };
}

describe('save', () => {
    it('sets every field in the fixture of the next test', () => {
        const fresh = createInitialState(NOW);
        const fixture = everyFieldSet();
        for (const key of Object.keys(fresh) as (keyof GameState)[]) {
            if (!NOT_RESTORED.includes(key)) {
                expect(fixture[key], key).not.toEqual(fresh[key]);
            }
        }
    });

    it('keeps every field through a reload', () => {
        const fixture = everyFieldSet();
        expect(deserializeState(serializeState(fixture), NOW)).toEqual(fixture);
    });

    it('round-trips through the save file', () => {
        const state = everyFieldSet();
        expect(importSave(exportSave(state, '0.1.0', new Date(NOW)), NOW)).toEqual(state);
    });

    it('says in the save file what it is, which release wrote it and when', () => {
        const file = JSON.parse(exportSave(makeState(), '0.1.0', new Date(NOW)));
        expect(file).toMatchObject({
            format: SAVE_FILE_FORMAT,
            formatVersion: SAVE_FILE_VERSION,
            release: '0.1.0',
            exportedAt: new Date(NOW).toISOString(),
            state: { version: SAVE_VERSION },
        });
    });

    it('imports only a save file of this game', () => {
        const file = (patch: object) =>
            JSON.stringify({ ...JSON.parse(exportSave(makeState(), '0.1.0', new Date(NOW))), ...patch });
        expect(() => importSave('{oops', NOW)).toThrow(SaveError);
        expect(() => importSave(serializeState(makeState()), NOW)).toThrow(SaveError);
        expect(() => importSave(file({ format: 'other-game' }), NOW)).toThrow(SaveError);
        expect(() => importSave(file({ formatVersion: SAVE_FILE_VERSION + 1 }), NOW)).toThrow(SaveError);
        expect(() => importSave(file({ state: 42 }), NOW)).toThrow(SaveError);
    });

    it('drops live anomalies and buffs', () => {
        const state = makeState();
        state.anomalies.push({
            uid: 1,
            kind: 'mem_leak',
            spawnedAt: 0,
            expiresAt: 20,
            autoPatchAt: null,
            lockedSlots: 0,
        });
        state.buffs.push({ kind: 'overclock', expiresAt: 10 });
        const restored = deserializeState(serializeState(state), NOW);
        expect(restored.anomalies).toEqual([]);
        expect(restored.buffs).toEqual([]);
    });

    it('repairs damaged values instead of crashing', () => {
        const restored = deserializeState(
            JSON.stringify({
                version: SAVE_VERSION,
                money: 'lots',
                commits: -5,
                upgrades: { var_x: 3.7, unknown: 9 },
                era: 'seven',
                singularityAt: 'soon',
                ending: { ...everyFieldSet().ending, refactors: 'many' },
                extra: true,
            }),
            NOW,
        );
        expect(restored.money).toBe(0);
        expect(restored.commits).toBe(0);
        expect(restored.upgrades.var_x).toBe(3);
        expect(restored.era).toBe(1);
        expect(restored.singularityAt).toBeNull();
        expect(restored.ending).toBeNull();
        expect('extra' in restored).toBe(false);
    });

    it('gives a record to an ending reached before the game kept one, once', () => {
        const { ending: _, ...save } = everyFieldSet();
        const restored = deserializeState(JSON.stringify(save), NOW);
        expect(restored.ending).toEqual({
            ngPlus: save.ngPlus,
            playSeconds: 8520,
            refactors: save.refactorCount,
            commits: save.lifetimeCommits,
            money: save.lifetimeMoneyEarned,
            manualRuns: 50,
            crits: 6,
            quantumHits: 1,
            patched: 8,
            incidents: 2,
            date: NOW - 1000,
        });
        const later = { ...restored, refactorCount: 999, lastSavedAt: NOW + 5000 };
        expect(deserializeState(serializeState(later), NOW).ending).toEqual(restored.ending);
    });

    it('puts the branches of the past eras in a story saved before them, silently', () => {
        const lore = ['p1_init', 's1_ok', 'p1_faster', 's2_ready', 'p2_port', 'p2_goto', 's3_visitors', 'p3_online'];
        const save = { version: SAVE_VERSION, era: 3, upgrades: { html_page: 1, marquee: 1, hit_counter: 1 }, lore };
        const restored = deserializeState(JSON.stringify(save), NOW);
        expect(restored.lore).toEqual([
            'p1_init',
            's1_ok',
            'p1_fortran',
            'p1_faster',
            's2_ready',
            'p2_port',
            'p2_asm',
            'p2_goto',
            's3_visitors',
            'p3_online',
        ]);
        expect(restored.loreUnread).toEqual([]);
        // The branch of the current era is still to come, with its button.
        expect(dueLore(restored)).toContain('p3_perl');
        expect(deserializeState(serializeState(restored), NOW).lore).toEqual(restored.lore);
        // A finished game has no button left: its last branch is as silent as the others, even with the instructions of
        // Era 10 gone in a Refactoring.
        const finished = makeState({
            patch: { era: 10, singularityAt: 9000, lore: ['p1_init', 'p10_keys', 'p_reveal'] },
        });
        const { lore: ended } = deserializeState(serializeState(finished), NOW);
        expect(ended.slice(-3)).toEqual(['p10_keys', 'p10_lisp', 'p_reveal']);
    });

    it.each([0, 2, 99, undefined])('refuses a save of another version (%s): it is not migrated', (version) => {
        expect(() => deserializeState(JSON.stringify({ version, era: 2, lifetimeCommits: 150 }), NOW)).toThrow(
            SaveError,
        );
    });

    it("starts a save's missing fields and ids at a fresh game's value", () => {
        const restored = deserializeState(
            JSON.stringify({ version: SAVE_VERSION, era: 2, upgrades: { var_x: 12, while_loop: 1 } }),
            NOW,
        );
        expect(restored).toMatchObject({ visitors: 0, stars: 0, paradoxesPatched: 0, ngPlus: 0, lore: ['p1_init'] });
        expect(restored.upgrades).toMatchObject({ var_x: 12, while_loop: 1, printf_x: 0, fork_proc: 0 });
        expect(Object.values(restored.rewrites)).toEqual([0, 0, 0, 0, 0]);
    });

    it('repairs damaged rewrite tiers and New Game+ counts', () => {
        const restored = deserializeState(
            JSON.stringify({
                version: SAVE_VERSION,
                rewrites: { base_delay: 7, crit_base: -1, milestone_every: 1.6 },
                ngPlus: 2.5,
            }),
            NOW,
        );
        expect(restored.rewrites).toMatchObject({ base_delay: 2, crit_base: 0, milestone_every: 1 });
        expect(restored.ngPlus).toBe(2);
    });

    it('repairs damaged version counters', () => {
        const restored = deserializeState(
            JSON.stringify({ version: SAVE_VERSION, eraRefactors: 'x', runPatches: -2 }),
            NOW,
        );
        expect(restored).toMatchObject({ eraRefactors: 0, runPatches: 0 });
    });

    it('rejects garbage', () => {
        expect(() => deserializeState('{oops', NOW)).toThrow(SaveError);
        expect(() => deserializeState('42', NOW)).toThrow(SaveError);
    });
});
