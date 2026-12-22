import { describe, expect, it } from 'vitest';
import { HUMAN, PROFILES, spendMoney, spendRewrites } from '../../src/sim/policy';
import { simulate } from '../../src/sim/simulate';
import { makeContext, makeState } from '../helpers';

describe('balance simulator', () => {
    it.each(Object.entries(PROFILES))('respects the 30-second rule for the %s profile', (_name, policy) => {
        // Slow shoppers may click enough but only reach the shop on their next visit.
        const limit = 45 + policy.shopEvery;
        const report = simulate({ policy, maxSeconds: Math.max(300, limit) });
        expect(report.firstAutomationAt).toBeLessThanOrEqual(limit);
    });

    it('reaches era 2 through a first Refactoring of 3 Commits', () => {
        const report = simulate({ policy: PROFILES.active, maxSeconds: 3600, stopAtEra: 2 });
        expect(report.eraReachedAt[2]).toBeDefined();
        expect(report.refactors[0]?.commits).toBeGreaterThanOrEqual(3);
    });

    it('plays slower like a person with the human traits, and replays the same with the same seed', () => {
        const human = { ...PROFILES.active, human: HUMAN };
        const bot = simulate({ policy: PROFILES.active, maxSeconds: 3600, stopAtEra: 2 });
        const first = simulate({ policy: human, maxSeconds: 3600, stopAtEra: 2 });
        const again = simulate({ policy: human, maxSeconds: 3600, stopAtEra: 2 });
        expect(first.eraReachedAt[2]).toBeGreaterThan(bot.eraReachedAt[2] ?? 0);
        expect(again.eraReachedAt[2]).toBe(first.eraReachedAt[2]);
        expect(again.final.money).toBe(first.final.money);
    });

    it('spends edit(gameData) levels: speed first, two tiers each', () => {
        const state = makeState({ upgrades: { rewrite_const: 3 } });
        spendRewrites(state, makeContext());
        expect(state.rewrites).toMatchObject({ base_delay: 2, milestone_every: 1, commit_bonus: 0 });
    });

    it('spends edit(gameData) levels on a shop visit with nothing left to buy', () => {
        const state = makeState({ upgrades: { rewrite_const: 3 } });
        spendMoney(state, makeContext());
        expect(state.rewrites).toMatchObject({ base_delay: 2, milestone_every: 1 });
    });

    it('reports the pace of each era: release unlock, release wall, idle stretches, content', () => {
        const report = simulate({ policy: PROFILES.active, maxSeconds: 3600, stopAtEra: 4 });
        const era2 = report.pacing[2];
        expect(era2?.releaseUnlockedAfter).toBeGreaterThan(0);
        expect(era2?.releaseWall).toBeGreaterThan(0);
        expect(era2?.longestIdle).toBeGreaterThan(0);
        expect(era2?.contentInstalledAfter).not.toBeNull();
        const total = (era2?.releaseUnlockedAfter ?? 0) + (era2?.releaseWall ?? 0);
        expect(total).toBe((report.eraReachedAt[3] ?? 0) - (report.eraReachedAt[2] ?? 0));
    });

    it('closes the tab between sessions and pays the breaks with the offline catch-up', () => {
        const { weekender } = PROFILES;
        const report = simulate({ policy: weekender, maxSeconds: 3 * 3600 });
        expect(report.playedSeconds).toBe(3 * 3600);
        expect(report.endedAt).toBe(3 * 3600 + 2 * weekender.session.breakSeconds);
        expect(report.final.skills.offline_calc).toBe(1);
        expect(report.offlineEarned).toBeGreaterThan(0);
    });

    it('records when the ending is reached and can stop there', () => {
        const report = simulate({ policy: PROFILES.speedrunner, maxSeconds: 14 * 3600, stopAtEnding: true });
        expect(report.eraReachedAt[10]).toBeDefined();
        expect(report.singularityAt).toBe(report.endedAt);
        expect(report.final.singularityAt).not.toBeNull();
    });
});
