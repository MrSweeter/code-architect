import { describe, expect, it } from 'vitest';
import { releaseVersion } from '../../src/core/engine/release';
import type { WallEntry } from '../../src/ui/lib/wall';
import { EDITIONS, editionOf, nameSize, rosette } from '../../src/wall/foil';
import type { Player } from '../../src/wall/player';
import { grandRefactorings, groupPlayers, rank } from '../../src/wall/ranking';
import { RINGS, ringed, ringText } from '../../src/wall/sphere';

describe("a collector's card", () => {
    it('has the gem of its Grand Refactorings, and the last one from the fifth on', () => {
        const edition = (ngPlus: number) => editionOf({ version: releaseVersion(10, ngPlus) }).id;
        expect([0, 1, 2, 3, 4, 5, 6, 40].map(edition)).toEqual([
            ...['gold', 'emerald', 'amethyst', 'copper', 'sapphire', 'prism'],
            ...['prism', 'prism'],
        ]);
        expect(grandRefactorings({ version: 'v109.0.0' })).toBe(9);
        // An entry is only checked for its shape: an odd version still gets a card.
        expect(editionOf({ version: 'v0.0.0' })).toBe(EDITIONS[0]);
    });

    it('is drawn from the entry: always the same, and unlike the others', () => {
        const entry = { issue: 4, playSeconds: 88_695 };
        expect(rosette(entry)).toEqual(rosette(entry));
        expect(rosette(entry)).not.toEqual(rosette({ ...entry, issue: 5 }));
        expect(rosette(entry)).not.toEqual(rosette({ ...entry, playSeconds: 88_696 }));
        expect(rosette(entry).join()).not.toContain('NaN');
    });

    it('keeps the longest name on one line', () => {
        expect(nameSize('Ada')).toBe(46);
        expect(nameSize('W'.repeat(24)) * 0.61 * 24).toBeLessThanOrEqual(420);
    });
});

describe('the endings of a player', () => {
    const entry = (issue: number, date: string, ngPlus: number, playSeconds: number, player?: number) =>
        ({
            issue,
            name: '',
            date,
            version: releaseVersion(10, ngPlus),
            playSeconds,
            ...(player && { player }),
        }) as WallEntry;
    const versions = (entries: WallEntry[]) => entries.map(({ version }) => version);
    const issues = (entries: WallEntry[]) => entries.map(({ issue }) => issue);

    it('are the ones on the wall, under the best, with none made up in between', () => {
        const players = groupPlayers([
            entry(4, '2026-12-27', 0, 900),
            entry(6, '2027-01-02', 0, 500),
            entry(8, '2027-02-14', 2, 2000, 4),
        ]);
        expect(versions(players)).toEqual(['v32.0.0', 'v10.0.0']);
        expect(players.map(({ runs }) => versions(runs))).toEqual([['v10.0.0', 'v32.0.0'], ['v10.0.0']]);
    });

    it('go from the oldest to the newest, by issue on the same day', () => {
        const [player] = groupPlayers([
            entry(12, '2027-02-14', 2, 2000, 4),
            entry(9, '2027-02-14', 1, 1500, 4),
            entry(4, '2026-12-27', 0, 900),
        ]);
        expect(issues(player?.runs ?? [])).toEqual([4, 9, 12]);
    });

    it('stay together without the first one, which gave the player its number', () => {
        const players = groupPlayers([entry(8, '2027-01-02', 1, 1500, 4), entry(9, '2027-02-14', 2, 2000, 4)]);
        expect(players.map(({ runs }) => issues(runs))).toEqual([[8, 9]]);
    });

    it('never join two anonymous players', () => {
        const players = groupPlayers([entry(4, '2026-12-27', 0, 900), entry(5, '2026-12-28', 1, 1800)]);
        expect(players.map(({ runs }) => issues(runs))).toEqual([[4], [5]]);
    });

    it('rank the player by the best one, and a slower new game never replaces it', () => {
        const players = groupPlayers([
            entry(4, '2026-12-27', 0, 900),
            entry(5, '2026-12-28', 0, 700),
            entry(6, '2026-12-29', 1, 1800),
            entry(7, '2026-12-30', 0, 600, 4),
            entry(9, '2026-12-31', 0, 5000, 5),
        ]);
        expect(issues(rank(players, 'arrival'))).toEqual([7, 5, 6]);
        expect(issues(rank(players, 'top'))).toEqual([6, 7, 5]);
    });
});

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
