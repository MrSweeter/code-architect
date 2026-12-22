import { describe, expect, it } from 'vitest';
import { ERAS } from '../../src/core/data/eras';
import { eraOpening, LORE } from '../../src/core/data/lore';
import { checkLore, dueLore, markHintShown } from '../../src/core/engine/lore';
import { grandRefactor, shipRelease } from '../../src/core/engine/release';
import { manualRun } from '../../src/core/engine/tick';
import { deserializeState, serializeState } from '../../src/core/save/save';
import { ERA_IDS, type EraId, type GameEvent, LORE_IDS } from '../../src/core/types';
import { makeContext, makeState, NOW } from '../helpers';

const loreOf = (events: GameEvent[]) => events.flatMap((event) => (event.type === 'lore' ? [event.id] : []));

describe('lore', () => {
    it('starts with the initial commit and wakes the script on the first click', () => {
        const state = makeState();
        expect(state.lore).toEqual(['p1_init']);
        const ctx = makeContext();
        manualRun(state, ctx);
        expect(loreOf(ctx.events)).toEqual(['s1_ok']);
        expect(state.lore).toEqual(['p1_init', 's1_ok']);
    });

    it('unlocks each beat once, in story order', () => {
        const state = makeState({
            patch: { lifetimeCommits: 3, money: ERAS[2].releaseCost, refactorCount: 1, eraRefactors: 1 },
        });
        state.lore = [...state.lore, ...dueLore(state)];
        const ctx = makeContext();
        expect(shipRelease(state, ctx)).toBe(true);
        expect(loreOf(ctx.events)).toEqual(['s2_ready', 'p2_port']);
        checkLore(state, ctx);
        expect(loreOf(ctx.events)).toEqual(['s2_ready', 'p2_port']);
    });

    it('still unlocks a skipped beat once a later era is reached', () => {
        const state = makeState({ patch: { era: 3 } });
        expect(state.upgrades.goto_loop).toBe(0);
        expect(dueLore(state)).toContain('p2_goto');
        expect(dueLore(state)).not.toContain('s3_404');
    });

    it('gives every release a script line and a commit to quote', () => {
        for (const era of ERA_IDS.filter((id): id is Exclude<EraId, 1> => id !== 1)) {
            const { script, commit } = eraOpening(era);
            expect(script && LORE[script].voice).toBe('script');
            expect(commit && LORE[commit].voice).toBe('prev');
        }
    });

    it('keeps the story and the hints through the Grand Refactoring, then tells New Game+', () => {
        const state = makeState({ patch: { era: 10, singularityAt: 9000, lifetimeCommits: 5e6 } });
        state.lore = [...state.lore, ...dueLore(state)];
        state.hintsShown = ['start'];
        expect(state.lore).toContain('p_reveal');
        const ctx = makeContext();
        expect(grandRefactor(state, ctx)).toBe(true);
        expect(state.lore).toContain('p_reveal');
        expect(state.hintsShown).toEqual(['start']);
        expect(loreOf(ctx.events)).toEqual(['s_again']);
        state.era = 4;
        expect(dueLore(state)).toEqual(['n1_notes', 'n4_leaks']);
    });

    it('marks a hint once', () => {
        const state = makeState();
        markHintShown(state, 'start');
        markHintShown(state, 'start');
        expect(state.hintsShown).toEqual(['start']);
    });
});

describe('lore in saves', () => {
    it('backfills what a save from before the story already earned, silently', () => {
        const restored = deserializeState(
            JSON.stringify({ version: 4, era: 6, refactorCount: 40, lifetimeCommits: 2000, stats: { manualRuns: 5 } }),
            NOW,
        );
        expect(restored.version).toBe(6);
        expect(restored.lore.slice(0, 3)).toEqual(['p1_init', 's1_ok', 'p1_faster']);
        expect(restored.lore).toContain('p5_green');
        expect(restored.lore).toContain('s6_machines');
        expect(restored.lore).not.toContain('s6_spike');
        expect(restored.lore).not.toContain('p_reveal');
        expect(restored.hintsShown).toEqual([]);
    });

    it('keeps the saved order and drops unknown or repeated ids', () => {
        const state = makeState();
        const saved = JSON.parse(serializeState(state));
        saved.lore = ['p1_init', 's1_ok', 'nope', 's1_ok', 42];
        saved.hintsShown = ['start', 'start', 'later'];
        const restored = deserializeState(JSON.stringify(saved), NOW);
        expect(restored.lore).toEqual(['p1_init', 's1_ok']);
        expect(restored.hintsShown).toEqual(['start']);
    });

    it('lists every beat in the registry', () => {
        expect(Object.keys(LORE)).toEqual([...LORE_IDS]);
    });
});
