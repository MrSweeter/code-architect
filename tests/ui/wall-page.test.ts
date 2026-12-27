import { describe, expect, it } from 'vitest';
import type { Player } from '../../src/wall/player';
import { RINGS, ringed, ringText } from '../../src/wall/sphere';

describe('the sphere', () => {
    const players = Array.from({ length: 9 }, (_, index) => ({ issue: index + 1 }) as Player);
    const issues = (seen: number | null) => ringed(players, seen).map(({ issue }) => issue);

    it('has a ring for the first six, and lends the outer one to the player being looked at', () => {
        expect(issues(null)).toEqual([1, 2, 3, 4, 5, 6]);
        expect(issues(3)).toEqual([1, 2, 3, 4, 5, 6]);
        expect(issues(8)).toEqual([1, 2, 3, 4, 5, 8]);
        expect(ringed(players.slice(0, 2), 2)).toHaveLength(2);
    });

    it('repeats the text of a ring to go around it, at least once', () => {
        const [inner, outer] = [RINGS[0].radius, RINGS[5].radius];
        expect(ringText('#1 Ada // ', inner)).toMatch(/^(#1\u00a0Ada\u00a0\/\/\u00a0){8}$/);
        expect(ringText('#1 Ada // ', outer).length).toBeGreaterThan(ringText('#1 Ada // ', inner).length);
        expect(ringText('x'.repeat(200), inner)).toHaveLength(200);
    });
});
