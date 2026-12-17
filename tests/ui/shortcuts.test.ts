import { describe, expect, it } from 'vitest';
import { type KeyInput, shortcutFor } from '../../src/ui/lib/shortcuts';

const press = (key: string, extra: Partial<KeyInput> = {}) =>
    shortcutFor({ key, repeat: false, modifier: false, typing: false, interactive: false, ...extra });

describe('shortcutFor', () => {
    it('maps the game keys', () => {
        expect(press(' ')).toEqual({ type: 'run' });
        expect(press('Enter')).toEqual({ type: 'run' });
        expect(press('3')).toEqual({ type: 'buy', index: 2 });
        expect(press('P')).toEqual({ type: 'patch' });
        expect(press('g')).toEqual({ type: 'tab', tab: 'git' });
        expect(press('0')).toBeNull();
        expect(press('x')).toBeNull();
    });

    it('leaves typing, modified keys and focused buttons to the browser', () => {
        expect(press('1', { typing: true })).toBeNull();
        expect(press('s', { modifier: true })).toBeNull();
        expect(press(' ', { interactive: true })).toBeNull();
        expect(press('1', { interactive: true })).toEqual({ type: 'buy', index: 0 });
    });

    it('ignores a held run key so it cannot autoclick', () => {
        expect(press(' ', { repeat: true })).toBeNull();
    });
});
