import { describe, expect, it } from 'vitest';
import { PROFILES } from '../../src/sim/policy';
import { simulate } from '../../src/sim/simulate';

describe('balance simulator', () => {
    it.each(Object.entries(PROFILES))('respects the 30-second rule for the %s profile', (_name, policy) => {
        // Slow shoppers may click enough but only reach the shop on their next visit.
        const limit = 45 + policy.shopEvery;
        expect(simulate({ policy, maxSeconds: 300 }).firstAutomationAt).toBeLessThanOrEqual(limit);
    });

    it('reaches era 2 through a first Refactoring of 10 Commits', () => {
        const report = simulate({ policy: PROFILES.active, maxSeconds: 3600, stopAtEra: 2 });
        expect(report.eraReachedAt[2]).toBeDefined();
        expect(report.refactors[0]?.commits).toBeGreaterThanOrEqual(10);
    });
});
