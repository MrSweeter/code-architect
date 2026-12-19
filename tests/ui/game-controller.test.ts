import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/core/data/balance';
import { ERAS } from '../../src/core/data/eras';
import { exportSave, serializeState } from '../../src/core/save/save';
import { GameController } from '../../src/ui/game.svelte';
import { memoryStore, STORAGE_KEYS } from '../../src/ui/storage';
import { makeState, NOW, sequenceRng } from '../helpers';

const options = (storage = memoryStore()) => ({ storage, rng: sequenceRng(0.99), now: () => NOW });

describe('GameController', () => {
    it('starts a new game in the browser language', () => {
        const game = new GameController({ ...options(), languages: ['fr-BE'] });
        expect(game.locale).toBe('fr');
        expect(game.state.money).toBe(0);
    });

    it('saves and reloads, with the stored language winning over the browser', () => {
        const storage = memoryStore();
        const game = new GameController(options(storage));
        game.run();
        game.setLocale('fr');
        game.save();
        const reloaded = new GameController({ ...options(storage), languages: ['en-US'] });
        expect(reloaded.state.money).toBe(1);
        expect(reloaded.locale).toBe('fr');
    });

    it('grants offline gains on load and logs them', () => {
        const state = makeState({
            skills: { offline_calc: 1 },
            patch: { offlineIncomePerSec: 8, lastSavedAt: NOW - 100_000 },
        });
        const storage = memoryStore({ [STORAGE_KEYS.save]: serializeState(state) });
        const game = new GameController(options(storage));
        expect(game.state.money).toBe(200);
        expect(game.log).toHaveLength(1);
    });

    it('keeps a damaged save aside and starts fresh', () => {
        const storage = memoryStore({ [STORAGE_KEYS.save]: '{broken' });
        const game = new GameController(options(storage));
        expect(game.state.money).toBe(0);
        expect(storage.getItem(STORAGE_KEYS.brokenSave)).toBe('{broken');
    });

    it('imports an exported save and refuses garbage', () => {
        const game = new GameController(options());
        expect(game.importSave('nope')).toBe(false);
        expect(game.importSave(exportSave(makeState({ patch: { money: 77 } })))).toBe(true);
        expect(game.state.money).toBe(77);
    });

    it('never writes fixtures to storage', () => {
        const storage = memoryStore();
        const game = new GameController({ ...options(storage), state: makeState(), persist: false });
        game.save();
        game.setLocale('fr');
        expect(storage.getItem(STORAGE_KEYS.save)).toBeNull();
        expect(storage.getItem(STORAGE_KEYS.locale)).toBeNull();
    });

    it('plays from the keyboard: run, buy the n-th shop row, patch, switch panel', () => {
        const game = new GameController(options());
        game.shortcut({ type: 'run' });
        expect(game.state.money).toBe(1);
        game.state.money = 30;
        game.shortcut({ type: 'buy', index: 1 });
        expect(game.state.upgrades.while_loop).toBe(1);
        game.state.anomalies.push({
            uid: 7,
            kind: 'mem_leak',
            spawnedAt: 0,
            expiresAt: 20,
            autoPatchAt: null,
            lockedSlots: 0,
        });
        game.shortcut({ type: 'patch' });
        expect(game.state.anomalies).toHaveLength(0);
        game.shortcut({ type: 'tab', tab: 'git' });
        expect(game.tab).toBe('git');
    });

    it('plays sounds only once enabled, and remembers the choice', () => {
        const played: string[] = [];
        const sound = { play: (cue: string) => played.push(cue), unlock: () => played.push('unlock') };
        const storage = memoryStore();
        const game = new GameController({ ...options(storage), sound });
        game.run();
        expect(played).toEqual([]);
        game.setSound(true);
        game.run();
        game.state.money = 30;
        game.buy('while_loop');
        expect(played).toEqual(['unlock', 'click', 'buy']);
        expect(new GameController(options(storage)).soundOn).toBe(true);
    });

    it('ships a release: next era, celebration screen and save', () => {
        const storage = memoryStore();
        const game = new GameController({
            ...options(storage),
            state: makeState({ patch: { lifetimeCommits: 3, money: ERAS[2].releaseCost } }),
        });
        game.ship();
        expect(game.celebration).toEqual({ kind: 'release', era: 2, version: 'v1.0.0' });
        expect(new GameController(options(storage)).state.era).toBe(2);
        game.closeCelebration();
        game.ship();
        expect(game.celebration).toBeNull();
    });

    it('reaches the Singularity in the last era, then free play goes on', () => {
        const game = new GameController({
            ...options(),
            state: makeState({ patch: { era: 10, lifetimeCommits: 5e6, money: BALANCE.singularityCost } }),
        });
        game.ship();
        expect(game.celebration).toEqual({ kind: 'singularity', version: 'v10.0.0' });
        expect(game.log.at(-1)?.tone).toBe('crit');
        expect(game.state.singularityAt).not.toBeNull();
    });

    it('logs purchases and a hard reset wipes everything', () => {
        const game = new GameController(options());
        game.state.money = 100;
        game.buy('while_loop');
        expect(game.state.upgrades.while_loop).toBe(1);
        expect(game.highlight).toBe('while_loop');
        expect(game.log).toHaveLength(1);
        game.hardReset();
        expect(game.state.upgrades.while_loop).toBe(0);
        expect(game.log).toHaveLength(0);
    });
});
