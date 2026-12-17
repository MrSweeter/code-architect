import type { Locale } from './locales';
import { en, type Messages } from './messages/en';
import { fr } from './messages/fr';

const CATALOGS: Record<Locale, Messages> = { en, fr };

type Leaves<T, Prefix extends string = ''> = {
    [K in keyof T & (string | number)]: T[K] extends string ? `${Prefix}${K}` : Leaves<T[K], `${Prefix}${K}.`>;
}[keyof T & (string | number)];

export type MessageKey = Leaves<Messages>;
export type MessageParams = Record<string, string | number>;

function lookup(catalog: Messages, key: string): string | undefined {
    let node: unknown = catalog;
    for (const part of key.split('.')) {
        if (typeof node !== 'object' || node === null) {
            return undefined;
        }
        node = (node as Record<string, unknown>)[part];
    }
    return typeof node === 'string' ? node : undefined;
}

/** Translates `key`, falling back to English then to the key itself so a gap never breaks the UI. */
export function translate(locale: Locale, key: MessageKey, params: MessageParams = {}): string {
    const template = lookup(CATALOGS[locale], key) ?? lookup(en, key) ?? key;
    return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

export type Translator = (key: MessageKey, params?: MessageParams) => string;

export function createTranslator(locale: Locale): Translator {
    return (key, params) => translate(locale, key, params);
}
