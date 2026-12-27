import { describe, expect, it } from 'vitest';
import { grandRefactor, reachSingularity } from '../../src/core/engine/release';
import { deserializeState, serializeState } from '../../src/core/save/save';
import type { EndingRecord } from '../../src/core/types';
import { endCardContent } from '../../src/ui/lib/end-card';
import { createFormatter } from '../../src/ui/lib/formatter';
import { wallEntry, wallFormUrl } from '../../src/ui/lib/wall';
import { makeContext, makeState, NOW } from '../helpers';

const ENDING: EndingRecord = {
    ngPlus: 1,
    playSeconds: 36_720.4,
    refactors: 84,
    commits: 5_200_000.7,
    money: 3.4e28,
    manualRuns: 3412,
    crits: 48_210,
    quantumHits: 1350,
    patched: 212,
    incidents: 9,
    date: new Date(2026, 11, 27, 12).getTime(),
};

describe('wall of fame', () => {
    it('fills the form with an entry ready to paste', () => {
        const params = new URL(wallFormUrl(ENDING, 'Zoé & Co', createFormatter('en'))).searchParams;
        expect(params.get('template')).toBe('wall-of-fame.yml');
        expect(params.get('name')).toBe('Zoé & Co');
        expect(JSON.parse(params.get('entry') ?? '')).toEqual({
            id: 'zoe-co-2026-12-27',
            name: 'Zoé & Co',
            date: '2026-12-27',
            version: 'v21.0.0',
            playSeconds: 36_720,
            refactors: 84,
            commits: 5_200_000,
        });
    });

    it('leaves an anonymous entry nameless, so the wall can translate it', () => {
        const params = new URL(wallFormUrl(ENDING, '', createFormatter('fr'))).searchParams;
        expect(params.get('name')).toBe('Anonyme');
        expect(JSON.parse(params.get('entry') ?? '')).toMatchObject({ id: 'player-2026-12-27', name: '' });
    });

    it('names the image file even when the name has no latin letter', () => {
        expect(wallEntry(ENDING, '建築家').id).toBe('player-2026-12-27');
    });
});

describe('end card', () => {
    it('keeps the numbers and version of the ending when made in the middle of the next run', () => {
        const state = makeState({ patch: { era: 10, lifetimeCommits: 5e6, refactorCount: 40, money: 1e30 } });
        const ctx = makeContext();
        const card = () => {
            const loaded = deserializeState(serializeState(state), NOW);
            if (!loaded.ending) {
                throw new Error('no ending in the save');
            }
            return [
                endCardContent(loaded.ending, 'Ada', createFormatter('en')),
                wallEntry(loaded.ending, 'Ada'),
            ] as const;
        };
        reachSingularity(state, ctx);
        const atTheEnding = card();
        grandRefactor(state, ctx);
        Object.assign(state, { era: 4, refactorCount: 3, lifetimeCommits: 120, lastSavedAt: NOW + 9e8 });
        state.stats.playSeconds += 7200;
        state.stats.manualRuns += 500;
        expect(card()).toEqual(atTheEnding);
        expect(atTheEnding[0].version).toBe('v10.0.0');

        Object.assign(state, { era: 10, money: 1e30 });
        reachSingularity(state, ctx);
        const [content, entry] = card();
        expect([content.version, content.eraVersions[1], content.eraVersions[10]]).toEqual(['v21.0.0', 'v12', 'v21']);
        expect(entry).toMatchObject({ version: 'v21.0.0', refactors: 3, commits: 120 });
    });

    it('writes each era in its own language, without comments', () => {
        const { code } = endCardContent(ENDING, 'Ada', createFormatter('en'));
        expect(code[1]).toContain('while (1)');
        expect(code[1]).not.toContain('/*');
        expect(code[5]).toContain('def earn():');
        expect(code[10]).toContain('const x: number');
    });

    it('draws the same card for the same player and ending, another one for someone else', () => {
        const seed = (name: string) => endCardContent(ENDING, name, createFormatter('en')).seed;
        expect(seed('Ada')).toBe(seed(' Ada '));
        expect(seed('Ada')).not.toBe(seed('Grace'));
    });

    it('calls a player without a name anonymous, in their language', () => {
        expect(endCardContent(ENDING, '  ', createFormatter('en')).name).toBe('Anonymous');
        expect(endCardContent(ENDING, '  ', createFormatter('fr')).name).toBe('Anonyme');
    });
});
