import type { ShortcutTab } from './shortcuts';

/** What a phone shows between the status bar and the console (plan/MOBILE.md): the script or the panel. */
export type PhoneView = 'script' | 'panel';

/** The items of the phone's bottom nav. The debug panel has none: its toggle stays by the game title. */
export type NavItemId = 'script' | 'shop' | 'git' | 'settings';

/** The nav item lit on a phone; none while the debug panel is open. */
export function navActive(view: PhoneView, tab: ShortcutTab): NavItemId | null {
    if (view === 'script') {
        return 'script';
    }
    return tab === 'debug' ? null : tab;
}
