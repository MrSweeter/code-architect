import type { UpgradeId } from '../../core/types';
import { DEBUG_ENABLED } from '../debug/flag';

/** `debug` only exists in debug builds (`DEBUG_ENABLED`): the panel of the debug toggle next to the game title, not a tab. */
export type ShortcutTab = 'shop' | 'git' | 'settings' | 'debug';

export type ShortcutAction =
    | { type: 'run' }
    | { type: 'buy'; index: number }
    | { type: 'buyUpgrade'; id: UpgradeId }
    | { type: 'patch' }
    | { type: 'tab'; tab: ShortcutTab };

export interface KeyInput {
    key: string;
    repeat: boolean;
    modifier: boolean;
    /** Focus is in a field: every key belongs to it. */
    typing: boolean;
    /** Focus is on a button or link: Space and Enter already activate it. */
    interactive: boolean;
}

const TAB_KEYS: Record<string, ShortcutTab> = {
    i: 'shop',
    g: 'git',
    s: 'settings',
    ...(DEBUG_ENABLED ? { d: 'debug' as const } : {}),
};

/**
 * The script's own core, `let x` and its loop, keeps one letter in every era, outside the 1-4 keys that
 * follow the current era's instructions. The shop pins them on top.
 */
export const UPGRADE_KEYS: Readonly<Record<string, UpgradeId>> = { x: 'var_x', l: 'while_loop' };

/** The letter of an instruction in `UPGRADE_KEYS`, as its key cap shows it. */
export function upgradeKey(id: UpgradeId): string | null {
    const entry = Object.entries(UPGRADE_KEYS).find(([, upgrade]) => upgrade === id);
    return entry ? entry[0].toUpperCase() : null;
}

/** Maps a key press to a game action; `null` lets the browser handle it. */
export function shortcutFor(input: KeyInput): ShortcutAction | null {
    if (input.modifier || input.typing) {
        return null;
    }
    const key = input.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
        // Held keys would turn run() into a free autoclicker.
        return input.interactive || input.repeat ? null : { type: 'run' };
    }
    if (/^[1-4]$/.test(key)) {
        return { type: 'buy', index: Number(key) - 1 };
    }
    if (key === 'p') {
        return { type: 'patch' };
    }
    const upgrade = UPGRADE_KEYS[key];
    if (upgrade) {
        return { type: 'buyUpgrade', id: upgrade };
    }
    const tab = TAB_KEYS[key];
    return tab ? { type: 'tab', tab } : null;
}

export interface FocusedElement {
    tagName: string;
    /** The `type` of an input; ignored for other tags. */
    type?: string;
    isContentEditable: boolean;
}

type TargetKind = Pick<KeyInput, 'typing' | 'interactive'>;

const NOTHING: TargetKind = { typing: false, interactive: false };
const TOGGLE_INPUTS = ['checkbox', 'radio', 'button', 'submit', 'reset'];

/**
 * Text fields always own their keys. Other controls only keep Space and Enter
 * when reached with the keyboard: one focused by a mouse click would otherwise
 * be pressed again by the next Space meant for run().
 */
export function describeElement(element: FocusedElement, focusedByPointer: boolean): TargetKind {
    const { tagName, isContentEditable } = element;
    const toggle = tagName === 'INPUT' && TOGGLE_INPUTS.includes((element.type ?? '').toLowerCase());
    if (isContentEditable || tagName === 'TEXTAREA' || (tagName === 'INPUT' && !toggle)) {
        return { typing: true, interactive: false };
    }
    if (focusedByPointer) {
        return NOTHING;
    }
    if (tagName === 'SELECT') {
        // Letters jump to options.
        return { typing: true, interactive: false };
    }
    return { typing: false, interactive: toggle || ['BUTTON', 'A', 'SUMMARY'].includes(tagName) };
}

export function describeTarget(target: EventTarget | null, focusedByPointer: boolean): TargetKind {
    if (!(target instanceof HTMLElement)) {
        return NOTHING;
    }
    const type = target instanceof HTMLInputElement ? target.type : undefined;
    return describeElement(
        { tagName: target.tagName, type, isContentEditable: target.isContentEditable },
        focusedByPointer,
    );
}
