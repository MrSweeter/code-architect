import { describe, expect, it } from 'vitest';
import { fromPlayer } from '../../src/ui/lib/input';
import { describeElement, type KeyInput, shortcutFor, upgradeKey } from '../../src/ui/lib/shortcuts';

const press = (key: string, extra: Partial<KeyInput> = {}) =>
    shortcutFor({ key, repeat: false, modifier: false, typing: false, interactive: false, ...extra });

describe('shortcutFor', () => {
    it('maps the game keys', () => {
        expect(press(' ')).toEqual({ type: 'run' });
        expect(press('Enter')).toEqual({ type: 'run' });
        expect(press('4')).toEqual({ type: 'buy', index: 3 });
        expect(press('5')).toBeNull();
        expect(press('P')).toEqual({ type: 'patch' });
        expect(press('g')).toEqual({ type: 'tab', tab: 'git' });
        expect(press('d')).toEqual({ type: 'tab', tab: 'debug' });
        expect(press('X')).toEqual({ type: 'buyUpgrade', id: 'var_x' });
        expect(press('l')).toEqual({ type: 'buyUpgrade', id: 'while_loop' });
        expect(press('0')).toBeNull();
        expect(press('z')).toBeNull();
    });

    it('leaves typing, modified keys and focused buttons to the browser', () => {
        expect(press('1', { typing: true })).toBeNull();
        expect(press('s', { modifier: true })).toBeNull();
        expect(press(' ', { interactive: true })).toBeNull();
        expect(press('1', { interactive: true })).toEqual({ type: 'buy', index: 0 });
    });

    it('names the letter of an instruction that keeps one in every era', () => {
        expect(upgradeKey('var_x')).toBe('X');
        expect(upgradeKey('while_loop')).toBe('L');
        expect(upgradeKey('sleep_time')).toBeNull();
    });

    it('ignores a held run key so it cannot autoclick', () => {
        expect(press(' ', { repeat: true })).toBeNull();
    });
});

describe('fromPlayer', () => {
    it('refuses an event made by a script, unless scripts may play', () => {
        expect(fromPlayer({ isTrusted: true }, false)).toBe(true);
        expect(fromPlayer({ isTrusted: false }, false)).toBe(false);
        expect(fromPlayer({ isTrusted: false }, true)).toBe(true);
    });
});

describe('describeElement', () => {
    const button = { tagName: 'BUTTON', isContentEditable: false };
    const checkbox = { tagName: 'INPUT', type: 'checkbox', isContentEditable: false };
    const select = { tagName: 'SELECT', isContentEditable: false };
    const text = { tagName: 'INPUT', type: 'text', isContentEditable: false };
    const textarea = { tagName: 'TEXTAREA', isContentEditable: false };

    it('gives Space back to the game on a clicked control', () => {
        for (const element of [button, checkbox, select]) {
            expect(describeElement(element, true)).toEqual({ typing: false, interactive: false });
        }
        expect(press(' ', describeElement(button, true))).toEqual({ type: 'run' });
    });

    it('lets a control reached with Tab keep its keys', () => {
        expect(describeElement(button, false)).toEqual({ typing: false, interactive: true });
        expect(describeElement(checkbox, false)).toEqual({ typing: false, interactive: true });
        expect(describeElement(select, false)).toEqual({ typing: true, interactive: false });
    });

    it('always leaves text fields to typing', () => {
        for (const element of [text, textarea, { tagName: 'DIV', isContentEditable: true }]) {
            expect(describeElement(element, true).typing).toBe(true);
            expect(describeElement(element, false).typing).toBe(true);
        }
    });
});
