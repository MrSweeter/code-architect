import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/core/data/balance';
import { ERAS } from '../../src/core/data/eras';
import { patchAnomaly } from '../../src/core/engine/anomalies';
import { refactor } from '../../src/core/engine/prestige';
import {
    currentVersion,
    earnCommits,
    formatVersion,
    grandRefactor,
    nextMinorVersion,
    reachSingularity,
    releaseBlocker,
    releaseVersion,
    shipRelease,
    singularityBlocker,
} from '../../src/core/engine/release';
import type { GameState } from '../../src/core/types';
import { makeContext, makeState, NOW, withoutLore } from '../helpers';

describe('releases', () => {
    it('are named after the era they complete', () => {
        expect(releaseVersion(1)).toBe('v1.0.0');
        expect(releaseVersion(10)).toBe('v10.0.0');
    });

    it('never change era by themselves: Commits unlock a release, the run money pays it', () => {
        const state = makeState({ patch: { lifetimeCommits: 2, money: 1e30 } });
        expect(releaseBlocker(state)).toBe('commits');
        state.lifetimeCommits = 3;
        expect(state.era).toBe(1);
        state.money = ERAS[2].releaseCost - 1;
        expect(releaseBlocker(state)).toBe('funds');
        state.money = ERAS[2].releaseCost;
        expect(releaseBlocker(state)).toBeNull();
    });

    it('ships the next era and resets nothing', () => {
        const state = makeState({
            upgrades: { var_x: 40 },
            patch: { lifetimeCommits: 3, commits: 3, money: ERAS[2].releaseCost * 3 },
        });
        const ctx = makeContext();
        expect(shipRelease(state, ctx)).toBe(true);
        expect(state).toMatchObject({ era: 2, money: ERAS[2].releaseCost * 2, commits: 3 });
        expect(state.upgrades.var_x).toBe(40);
        expect(withoutLore(ctx.events)).toEqual([{ type: 'released', era: 2, version: 'v1.0.0' }]);
        expect(shipRelease(state, ctx)).toBe(false);
    });

    it('has none after the last era', () => {
        expect(releaseBlocker(makeState({ patch: { era: 10, lifetimeCommits: 5e6, money: 1e30 } }))).toBe('last');
    });

    it('announces the release once the earned Commits unlock it', () => {
        const state = makeState({ patch: { lifetimeCommits: 1 } });
        const ctx = makeContext();
        earnCommits(state, 1, ctx);
        expect(ctx.events).toEqual([]);
        earnCommits(state, 5, ctx);
        expect(ctx.events).toEqual([{ type: 'release-unlocked', era: 2, version: 'v1.0.0' }]);
        earnCommits(state, 5, ctx);
        expect(ctx.events).toHaveLength(1);
        expect(state).toMatchObject({ commits: 11, lifetimeCommits: 12, era: 1 });
    });
});

describe('singularity', () => {
    const era10 = { era: 10 as const, lifetimeCommits: 5e6 };

    it('only opens in the last era, once the run has the money', () => {
        expect(singularityBlocker(makeState({ patch: { money: BALANCE.singularityCost } }))).toBe('era');
        expect(singularityBlocker(makeState({ patch: { ...era10, money: BALANCE.singularityCost / 2 } }))).toBe(
            'funds',
        );
        expect(singularityBlocker(makeState({ patch: { ...era10, money: BALANCE.singularityCost } }))).toBeNull();
    });

    it('ends the game once, records the play time and resets nothing', () => {
        const state = makeState({ patch: { ...era10, commits: 300, money: BALANCE.singularityCost * 3 } });
        state.stats.playSeconds = 9180;
        const ctx = makeContext();
        expect(reachSingularity(state, ctx)).toBe(true);
        expect(state).toMatchObject({ singularityAt: 9180, commits: 300 });
        expect(state.money / BALANCE.singularityCost).toBeCloseTo(2);
        expect(withoutLore(ctx.events)).toEqual([{ type: 'singularity', playSeconds: 9180 }]);
        expect(reachSingularity(state, ctx)).toBe(false);
        expect(singularityBlocker(state)).toBe('done');
    });

    it("keeps the ending's own numbers through free play and New Game+", () => {
        const state = makeState({
            patch: { ...era10, refactorCount: 40, lifetimeMoneyEarned: 3e28, money: BALANCE.singularityCost },
        });
        state.stats = {
            manualRuns: 900,
            crits: 70,
            quantumHits: 20,
            anomaliesPatched: 30,
            playSeconds: 9180,
            incidents: 5,
        };
        const ctx = makeContext();
        expect(state.ending).toBeNull();
        reachSingularity(state, ctx);
        const ending = {
            ngPlus: 0,
            playSeconds: 9180,
            refactors: 40,
            commits: 5e6,
            money: 3e28,
            manualRuns: 900,
            crits: 70,
            quantumHits: 20,
            patched: 30,
            incidents: 5,
            date: NOW,
        };
        expect(state.ending).toEqual(ending);

        state.stats.manualRuns++;
        state.runMoneyEarned = 1e3 * BALANCE.prestigeMoneyDivisor;
        expect(refactor(state, ctx)).toBeGreaterThan(0);
        expect(grandRefactor(state, ctx)).toBe(true);
        expect(state.ending).toEqual(ending);
    });
});

describe('version', () => {
    const version = (state: GameState) => formatVersion(currentVersion(state));

    function spawnAndPatch(state: GameState, ctx: ReturnType<typeof makeContext>) {
        const uid = state.nextAnomalyUid++;
        state.anomalies.push({ uid, kind: 'mem_leak', spawnedAt: 0, expiresAt: 20, autoPatchAt: null, lockedSlots: 0 });
        expect(patchAnomaly(state, uid, ctx)).toBe(true);
    }

    function refactorOnce(state: GameState, ctx: ReturnType<typeof makeContext>) {
        state.runMoneyEarned = 1e3 * BALANCE.prestigeMoneyDivisor;
        expect(refactor(state, ctx)).toBeGreaterThan(0);
    }

    it('starts at v0.0.0: era 1 is still in development', () => {
        expect(version(makeState())).toBe('v0.0.0');
    });

    it('bumps PATCH per bug patched, MINOR per Refactor, MAJOR per release', () => {
        const state = makeState();
        const ctx = makeContext();
        spawnAndPatch(state, ctx);
        expect(version(state)).toBe('v0.0.1');
        expect(ctx.events.at(-1)).toMatchObject({ type: 'anomaly-patched', version: 'v0.0.1' });
        expect(nextMinorVersion(state)).toBe('v0.1.0');
        refactorOnce(state, ctx);
        expect(version(state)).toBe('v0.1.0');
        expect(ctx.events).toContainEqual({ type: 'refactor', commits: 10, version: 'v0.1.0' });
        spawnAndPatch(state, ctx);
        expect(version(state)).toBe('v0.1.1');
        state.money = ERAS[2].releaseCost;
        expect(shipRelease(state, ctx)).toBe(true);
        expect(version(state)).toBe('v1.0.0');
    });

    it('becomes the last era at the Singularity, then free play keeps adding minors', () => {
        const state = makeState({
            patch: { era: 10, lifetimeCommits: 5e6, money: BALANCE.singularityCost, eraRefactors: 6, runPatches: 2 },
        });
        const ctx = makeContext();
        expect(version(state)).toBe('v9.6.2');
        expect(reachSingularity(state, ctx)).toBe(true);
        expect(version(state)).toBe('v10.0.0');
        refactorOnce(state, ctx);
        expect(version(state)).toBe('v10.1.0');
    });

    it('never goes backward', () => {
        const state = makeState();
        const ctx = makeContext();
        // Every part stays below 1000 here, so one number orders versions like tuples.
        const rank = () => {
            const { major, minor, patch } = currentVersion(state);
            return major * 1e6 + minor * 1e3 + patch;
        };
        const steps = [
            () => spawnAndPatch(state, ctx),
            () => spawnAndPatch(state, ctx),
            () => refactorOnce(state, ctx),
            () => spawnAndPatch(state, ctx),
            () => refactorOnce(state, ctx),
            () => {
                state.money = ERAS[2].releaseCost;
                shipRelease(state, ctx);
            },
            () => spawnAndPatch(state, ctx),
            () => refactorOnce(state, ctx),
        ];
        let previous = rank();
        for (const step of steps) {
            step();
            expect(rank()).toBeGreaterThan(previous);
            previous = rank();
        }
        expect(version(state)).toBe('v1.1.0');
    });
});
