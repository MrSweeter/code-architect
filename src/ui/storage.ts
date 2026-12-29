export interface KeyValueStore {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}

export const STORAGE_KEYS = {
    save: 'code-architect/save',
    brokenSave: 'code-architect/save-broken',
    /** Debug builds only: the save as it was before the first cheat, until restored. */
    precheatSave: 'code-architect/save-precheat',
    locale: 'code-architect/locale',
    /** The currency the player picked, even in an era where it does not exist. Unset, it follows the browser's region. */
    currency: 'code-architect/currency',
    sound: 'code-architect/sound',
    /** Keyboard hints on the screen: shown unless set to `off`. */
    keyHints: 'code-architect/key-hints',
    /** Stall hints pinned in the console: shown unless set to `off`. */
    hints: 'code-architect/hints',
    design: 'code-architect/design',
    /** The drawing of the story screens, once the player picked one. */
    storyDrawing: 'code-architect/story-drawing',
    /** A UI preference like the locale: `auto` or a language id, never part of the save. */
    codeLanguage: 'code-architect/code-language',
    /** The branch of prev's checked out from the console, a language id: gone at the next release. */
    checkout: 'code-architect/checkout',
    /** Levels one click buys in the shop: `1`, `10`, `100` or `max`. */
    buyAmount: 'code-architect/buy-amount',
    /** The name on the end card, typed once. */
    playerName: 'code-architect/player-name',
} as const;

export function memoryStore(initial: Record<string, string> = {}): KeyValueStore {
    const data = new Map(Object.entries(initial));
    return {
        getItem: (key) => data.get(key) ?? null,
        setItem: (key, value) => void data.set(key, value),
        removeItem: (key) => void data.delete(key),
    };
}

/**
 * localStorage, falling back to memory when it is unavailable (private mode, blocked cookies,
 * full quota): the game keeps running, it just cannot persist.
 */
export function browserStore(): KeyValueStore {
    const fallback = memoryStore();
    const attempt = <T>(action: () => T, onError: () => T): T => {
        try {
            return action();
        } catch (error) {
            console.warn('[code-architect] localStorage unavailable, using memory only.', error);
            return onError();
        }
    };
    return {
        getItem: (key) =>
            attempt(
                () => localStorage.getItem(key),
                () => fallback.getItem(key),
            ),
        setItem: (key, value) =>
            attempt(
                () => localStorage.setItem(key, value),
                () => fallback.setItem(key, value),
            ),
        removeItem: (key) =>
            attempt(
                () => localStorage.removeItem(key),
                () => fallback.removeItem(key),
            ),
    };
}
