import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/core/data/balance';
import { ERAS } from '../../src/core/data/eras';
import {
    earnCommits,
    reachSingularity,
    releaseBlocker,
    releaseVersion,
    shipRelease,
    singularityBlocker,
} from '../../src/core/engine/release';
import { makeContext, makeState } from '../helpers';

describe('releases', () => {
    it('are named after the era they complete', () => {
        expect(releaseVersion(1)).toBe('v1.0');
        expect(releaseVersion(4)).toBe('v4.0');
    });

    it('never change era by themselves: Commits unlock a release, the run money pays it', () => {
        const state = makeState({ patch: { lifetimeCommits: 9, money: 1e30 } });
        expect(releaseBlocker(state)).toBe('commits');
        state.lifetimeCommits = 10;
        expect(state.era).toBe(1);
        state.money = ERAS[2].releaseCost - 1;
        expect(releaseBlocker(state)).toBe('funds');
        state.money = ERAS[2].releaseCost;
        expect(releaseBlocker(state)).toBeNull();
    });

    it('ships the next era and resets nothing', () => {
        const state = makeState({
            upgrades: { var_x: 40 },
            patch: { lifetimeCommits: 10, commits: 10, money: ERAS[2].releaseCost * 3 },
        });
        const ctx = makeContext();
        expect(shipRelease(state, ctx)).toBe(true);
        expect(state).toMatchObject({ era: 2, money: ERAS[2].releaseCost * 2, commits: 10 });
        expect(state.upgrades.var_x).toBe(40);
        expect(ctx.events).toEqual([{ type: 'released', era: 2 }]);
        expect(shipRelease(state, ctx)).toBe(false);
    });

    it('has none after the last era', () => {
        expect(releaseBlocker(makeState({ patch: { era: 4, lifetimeCommits: 5000, money: 1e30 } }))).toBe('last');
    });

    it('announces the release once the earned Commits unlock it', () => {
        const state = makeState({ patch: { lifetimeCommits: 8 } });
        const ctx = makeContext();
        earnCommits(state, 1, ctx);
        expect(ctx.events).toEqual([]);
        earnCommits(state, 5, ctx);
        expect(ctx.events).toEqual([{ type: 'release-unlocked', era: 2 }]);
        earnCommits(state, 5, ctx);
        expect(ctx.events).toHaveLength(1);
        expect(state).toMatchObject({ commits: 11, lifetimeCommits: 19, era: 1 });
    });
});

describe('singularity', () => {
    const era4 = { era: 4 as const, lifetimeCommits: 1000 };

    it('only opens in the last era, once the run has the money', () => {
        expect(singularityBlocker(makeState({ patch: { money: BALANCE.singularityCost } }))).toBe('era');
        expect(singularityBlocker(makeState({ patch: { ...era4, money: BALANCE.singularityCost / 2 } }))).toBe('funds');
        expect(singularityBlocker(makeState({ patch: { ...era4, money: BALANCE.singularityCost } }))).toBeNull();
    });

    it('ends the game once, records the play time and resets nothing', () => {
        const state = makeState({ patch: { ...era4, commits: 300, money: BALANCE.singularityCost * 3 } });
        state.stats.playSeconds = 9180;
        const ctx = makeContext();
        expect(reachSingularity(state, ctx)).toBe(true);
        expect(state).toMatchObject({ singularityAt: 9180, money: BALANCE.singularityCost * 2, commits: 300 });
        expect(ctx.events).toEqual([{ type: 'singularity', playSeconds: 9180 }]);
        expect(reachSingularity(state, ctx)).toBe(false);
        expect(singularityBlocker(state)).toBe('done');
    });
});
