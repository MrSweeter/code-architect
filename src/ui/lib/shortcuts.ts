export type ShortcutTab = 'shop' | 'git' | 'settings';

export type ShortcutAction =
    { type: 'run' } | { type: 'buy'; index: number } | { type: 'patch' } | { type: 'tab'; tab: ShortcutTab };

export interface KeyInput {
    key: string;
    repeat: boolean;
    modifier: boolean;
    /** Focus is in a field: every key belongs to it. */
    typing: boolean;
    /** Focus is on a button or link: Space and Enter already activate it. */
    interactive: boolean;
}

const TAB_KEYS: Record<string, ShortcutTab> = { i: 'shop', g: 'git', s: 'settings' };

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
    if (/^[1-9]$/.test(key)) {
        return { type: 'buy', index: Number(key) - 1 };
    }
    if (key === 'p') {
        return { type: 'patch' };
    }
    const tab = TAB_KEYS[key];
    return tab ? { type: 'tab', tab } : null;
}

export function describeTarget(target: EventTarget | null): Pick<KeyInput, 'typing' | 'interactive'> {
    if (!(target instanceof HTMLElement)) {
        return { typing: false, interactive: false };
    }
    const typing = target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
    const interactive = ['BUTTON', 'A', 'SUMMARY'].includes(target.tagName);
    return { typing, interactive };
}
