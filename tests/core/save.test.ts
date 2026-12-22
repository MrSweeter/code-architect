import { describe, expect, it } from 'vitest';
import { deserializeState, exportSave, importSave, SaveError, serializeState } from '../../src/core/save/save';
import { makeState, NOW } from '../helpers';

describe('save', () => {
    it('round-trips a state through JSON', () => {
        const state = makeState({
            upgrades: { var_x: 12 },
            skills: { jit_compiler: 3 },
            patch: {
                money: 1234.5,
                commits: 7,
                era: 3,
                lifetimeCommits: 12,
                singularityAt: 8520,
                visitors: 420,
                stars: 12,
                ngPlus: 1,
            },
        });
        expect(deserializeState(serializeState(state), NOW)).toEqual(state);
    });

    it('round-trips through the export text', () => {
        const state = makeState({ patch: { money: 42, lifetimeCommits: 150 } });
        const text = exportSave(state);
        expect(text.startsWith('ADC1:')).toBe(true);
        expect(importSave(`  ${text}\n`, NOW)).toEqual(state);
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
                version: 4,
                money: 'lots',
                commits: -5,
                upgrades: { var_x: 3.7, unknown: 9 },
                era: 'seven',
                singularityAt: 'soon',
                extra: true,
            }),
            NOW,
        );
        expect(restored.money).toBe(0);
        expect(restored.commits).toBe(0);
        expect(restored.upgrades.var_x).toBe(3);
        expect(restored.era).toBe(1);
        expect(restored.singularityAt).toBeNull();
        expect('extra' in restored).toBe(false);
    });

    it.each([1, 2, 3])('refuses a save of the 4-era game (version %i): it starts a new game', (version) => {
        expect(() => deserializeState(JSON.stringify({ version, era: 2, lifetimeCommits: 150 }), NOW)).toThrow(
            SaveError,
        );
    });

    it('starts missing fields of a save at zero', () => {
        const restored = deserializeState(JSON.stringify({ version: 4, era: 1 }), NOW);
        expect(restored).toMatchObject({ visitors: 0, stars: 0, paradoxesPatched: 0, ngPlus: 0 });
        expect(Object.values(restored.rewrites)).toEqual([0, 0, 0, 0, 0]);
    });

    it('repairs damaged rewrite tiers and New Game+ counts', () => {
        const restored = deserializeState(
            JSON.stringify({
                version: 4,
                rewrites: { base_delay: 7, crit_base: -1, milestone_every: 1.6 },
                ngPlus: 2.5,
            }),
            NOW,
        );
        expect(restored.rewrites).toMatchObject({ base_delay: 2, crit_base: 0, milestone_every: 1 });
        expect(restored.ngPlus).toBe(2);
    });

    it('repairs damaged version counters', () => {
        const restored = deserializeState(JSON.stringify({ version: 4, eraRefactors: 'x', runPatches: -2 }), NOW);
        expect(restored).toMatchObject({ eraRefactors: 0, runPatches: 0 });
    });

    it('loads a version 5 save without the new Era 1 instructions', () => {
        const restored = deserializeState(
            JSON.stringify({ version: 5, era: 2, upgrades: { var_x: 12, while_loop: 1, sleep_time: 4 } }),
            NOW,
        );
        expect(restored.upgrades).toMatchObject({ var_x: 12, printf_x: 0, define_k: 0, fork_proc: 0 });
    });

    it('rejects garbage and saves from a newer game', () => {
        expect(() => deserializeState('{oops', NOW)).toThrow(SaveError);
        expect(() => deserializeState('42', NOW)).toThrow(SaveError);
        expect(() => deserializeState(JSON.stringify({ version: 99 }), NOW)).toThrow(SaveError);
        expect(() => importSave('hello', NOW)).toThrow(SaveError);
        expect(() => importSave('ADC1:%%%', NOW)).toThrow(SaveError);
    });
});
