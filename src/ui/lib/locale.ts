import { detectLocale, isLocale, type Locale } from '../../i18n';
import { type KeyValueStore, STORAGE_KEYS } from '../storage';

/** The language picked in the settings, else the browser's: the game and the wall of fame read the same choice. */
export function storedLocale(storage: KeyValueStore, languages: readonly string[]): Locale {
    const stored = storage.getItem(STORAGE_KEYS.locale);
    return isLocale(stored) ? stored : detectLocale(languages);
}
