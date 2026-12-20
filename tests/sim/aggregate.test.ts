import { describe, expect, it } from 'vitest';
import { aggregate, eraSpan, statsOf } from '../../src/sim/aggregate';
import { PROFILES } from '../../src/sim/policy';
import { type EraPacing, type SimulationReport, simulate } from '../../src/sim/simulate';
import { makeState } from '../helpers';

function pacing(patch: Partial<EraPacing> = {}): EraPacing {
    return {
        releaseUnlockedAfter: 100,
        releaseWall: 20,
        longestIdle: 10,
        contentInstalledAfter: 50,
        notInstalled: [],
        ...patch,
    };
}

function report(patch: Partial<SimulationReport>): SimulationReport {
    return {
        firstAutomationAt: 5,
        eraReachedAt: { 1: 0 },
        singularityAt: null,
        refactors: [],
        anomaliesPatched: 0,
        incidents: 0,
        downtime: 0,
        pacing: { 1: pacing() },
        endedAt: 1000,
        playedSeconds: 1000,
        offlineEarned: 0,
        final: makeState({ patch: { lifetimeCommits: 10 } }),
        ...patch,
    };
}

describe('simulator run averages', () => {
    it('averages the known values and leaves the missing ones out', () => {
        expect(statsOf([10, null, 30, undefined])).toEqual({ mean: 20, min: 10, max: 30, count: 2 });
        expect(statsOf([null, undefined])).toBeNull();
    });

    it('measures an era up to the next one, the ending or the end of the run', () => {
        const run = report({ eraReachedAt: { 1: 0, 2: 300 }, endedAt: 900 });
        expect(eraSpan(run, 1)).toEqual({ seconds: 300, open: false });
        expect(eraSpan(run, 2)).toEqual({ seconds: 600, open: true });
        expect(eraSpan(run, 3)).toBeNull();
        expect(eraSpan({ ...run, singularityAt: 800 }, 2)).toEqual({ seconds: 500, open: false });
    });

    it('counts the runs that finish, reach an era or leave an instruction out', () => {
        const finished = report({
            eraReachedAt: { 1: 0, 2: 200 },
            singularityAt: 600,
            refactors: [{ at: 100, commits: 3, runSeconds: 100 }],
            pacing: { 1: pacing(), 2: pacing({ notInstalled: ['goto_loop'] }) },
        });
        const stuck = report({ pacing: { 1: pacing({ notInstalled: ['var_x'], contentInstalledAfter: null }) } });
        const agg = aggregate([finished, stuck]);
        expect(agg.runs).toBe(2);
        expect(agg.ending).toEqual({ mean: 600, min: 600, max: 600, count: 1 });
        expect(agg.eraReachedAt[2]).toMatchObject({ mean: 200, count: 1 });
        expect(agg.eraSpent[1]).toEqual({ stats: { mean: 600, min: 200, max: 1000, count: 2 }, open: true });
        expect(agg.refactors?.mean).toBe(0.5);
        expect(agg.pacing[1]?.runs).toBe(2);
        expect(agg.pacing[1]?.contentInstalledAfter?.count).toBe(1);
        expect([...(agg.pacing[1]?.notInstalled ?? [])]).toEqual([['var_x', 1]]);
        expect(agg.pacing[2]).toMatchObject({ runs: 1, notInstalled: new Map([['goto_loop', 1]]) });
        expect(agg.pacing[3]).toBeNull();
    });

    it('plays a different game on another seed', () => {
        const play = (seed: number) => simulate({ policy: PROFILES.active, maxSeconds: 1800, seed });
        expect(play(42).final.money).toBe(play(42).final.money);
        expect(play(43).final.money).not.toBe(play(42).final.money);
    });
});
