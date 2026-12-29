import { describe, expect, it } from 'vitest';
import { ERAS } from '../../src/core/data/eras';
import { eraOpening, LORE } from '../../src/core/data/lore';
import { branchDue, checkLore, closeBranch, dueLore, markHintShown, markLoreRead } from '../../src/core/engine/lore';
import { grandRefactor, shipRelease } from '../../src/core/engine/release';
import { manualRun } from '../../src/core/engine/tick';
import { deserializeState, serializeState } from '../../src/core/save/save';
import { ERA_IDS, type EraId, type GameEvent, LORE_IDS, type UpgradeId } from '../../src/core/types';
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
            upgrades: { while_loop: 1, printf_x: 1, fork_proc: 1 },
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

    it('leaves a branch in every era, named after its second language', () => {
        const branches = LORE_IDS.filter((id) => LORE[id].branch !== undefined);
        expect(branches).toEqual(ERA_IDS.map((era) => `p${era}_${ERAS[era].languages[1]}`));
    });

    it('commits the branch once three instructions of its era are installed, levels aside', () => {
        const due = (upgrades: Partial<Record<UpgradeId, number>>) =>
            dueLore(makeState({ patch: { era: 3 }, upgrades })).includes('p3_perl');
        const twoOfThree = { var_x: 9, while_loop: 1, gosub: 3, html_page: 12, marquee: 5 };
        expect(due(twoOfThree)).toBe(false);
        expect(due({ ...twoOfThree, hit_counter: 1 })).toBe(true);
        // What a new game starts with was not installed by the player.
        const first = makeState({ upgrades: { while_loop: 1, fork_proc: 1 } });
        expect(dueLore(first)).not.toContain('p1_fortran');
        first.upgrades.var_x = 2;
        expect(dueLore(first)).toContain('p1_fortran');
    });

    it('offers the branch of an era until its line is closed, and again on the next run', () => {
        const third = { html_page: 1, marquee: 1, hit_counter: 1 };
        const state = makeState({ patch: { era: 3, lore: [...LORE_IDS] }, upgrades: third });
        expect(branchDue(state)).toBe(true);
        closeBranch(state);
        expect(branchDue(state)).toBe(false);
        state.era = 4;
        expect(branchDue(state)).toBe(false);
        Object.assign(state.upgrades, { var_mult: 1, if_crit: 1, try_catch: 1 });
        expect(branchDue(state)).toBe(true);

        Object.assign(state, { era: 10, singularityAt: 9000, branchClosed: 0 });
        Object.assign(state.upgrades, { dyson_sphere: 1, simulate: 1, rewrite_const: 1 });
        expect(branchDue(state)).toBe(false);
        state.branchClosed = 3;
        expect(grandRefactor(state, makeContext())).toBe(true);
        Object.assign(state, { era: 3 });
        Object.assign(state.upgrades, third);
        expect(branchDue(state)).toBe(true);
    });

    it('leaves a commit unread until the git log shows it, unless a full screen just did', () => {
        const state = makeState({
            patch: {
                lore: ['p1_init', 'p1_fortran'],
                lifetimeCommits: 3,
                money: ERAS[2].releaseCost,
                refactorCount: 1,
                eraRefactors: 1,
            },
        });
        const ctx = makeContext();
        checkLore(state, ctx);
        expect(state.loreUnread).toEqual(['p1_faster', 'p1_ready']);
        shipRelease(state, ctx);
        expect(state.lore).toContain('p2_port');
        expect(state.loreUnread).toEqual(['p1_faster', 'p1_ready']);
        markLoreRead(state);
        expect(state.loreUnread).toEqual([]);
    });

    it('has nothing unread in a save made before the unread mark, and drops what it does not hold', () => {
        const { loreUnread: _, ...older } = JSON.parse(serializeState(makeState({ patch: { lore: ['p1_faster'] } })));
        expect(deserializeState(JSON.stringify(older), NOW).loreUnread).toEqual([]);
        const damaged = JSON.stringify({ ...older, loreUnread: ['p1_faster', 'p2_tv', 'nope'] });
        expect(deserializeState(damaged, NOW).loreUnread).toEqual(['p1_faster']);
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
        state.loreUnread = ['p10_last'];
        expect(state.lore).toContain('p_reveal');
        const ctx = makeContext();
        expect(grandRefactor(state, ctx)).toBe(true);
        expect(state.lore).toContain('p_reveal');
        expect(state.hintsShown).toEqual(['start']);
        expect(state.loreUnread).toEqual(['p10_last']);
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
