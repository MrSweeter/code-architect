import { describe, expect, it } from 'vitest';
import { detectCurrency, detectLocale, formatDuration, formatMoney, formatNumber, translate } from '../../src/i18n';
import { en } from '../../src/i18n/messages/en';
import { fr } from '../../src/i18n/messages/fr';

/** Intl uses a narrow no-break space in French; tests compare with plain spaces. */
const spaces = (text: string) => text.replace(/[\u202f\u00a0]/g, ' ');

function keysOf(node: object, prefix = ''): string[] {
    return Object.entries(node).flatMap(([key, value]) =>
        typeof value === 'string' ? [`${prefix}${key}`] : keysOf(value as object, `${prefix}${key}.`),
    );
}

describe('formatNumber', () => {
    it.each([
        [0, '0', '0'],
        [1.5, '1.5', '1,5'],
        [1500, '1,500', '1 500'],
        [12_500_000, '12.5M', '12,5 M'],
        [2e9, '2B', '2 Md'],
        [1e12, '1T', '1 Bn'],
        [3.456e21, '3.46e21', '3,46e21'],
    ])('%d -> %s / %s', (value, english, french) => {
        expect(formatNumber(value, 'en')).toBe(english);
        expect(spaces(formatNumber(value, 'fr'))).toBe(french);
    });
});

describe('formatMoney', () => {
    it('follows each language convention', () => {
        expect(formatMoney(1500, 'en')).toBe('$1,500');
        expect(spaces(formatMoney(1500, 'fr'))).toBe('1 500 $');
        expect(formatMoney(12_500_000, 'en')).toBe('$12.5M');
        expect(spaces(formatMoney(12_500_000, 'fr'))).toBe('12,5 M$');
    });

    it('swaps the symbol only, where the language puts it', () => {
        expect(formatMoney(1500, 'en', 'EUR')).toBe('€1,500');
        expect(formatMoney(-1500, 'en', 'GBP')).toBe('-£1,500');
        expect(spaces(formatMoney(1500, 'fr', 'JPY'))).toBe('1 500 ¥');
        expect(spaces(formatMoney(12_500_000, 'fr', 'BTC'))).toBe('12,5 M₿');
    });
});

describe('formatDuration', () => {
    it.each([
        [45, '45 s'],
        [125, '2 min 05 s'],
        [3900, '1 h 05 min'],
        [8 * 3600, '8 h'],
        [7200 + 59, '2 h'],
    ])('%i s -> %s', (seconds, text) => {
        expect(formatDuration(seconds)).toBe(text);
    });
});

describe('translate', () => {
    it('interpolates parameters and leaves unknown ones visible', () => {
        expect(translate('en', 'shop.levelMax', { level: 3, max: 10 })).toBe('lvl 3/10');
        expect(translate('fr', 'shop.levelMax', { level: 3, max: 10 })).toBe('niv 3/10');
        expect(translate('en', 'shop.levelMax', { level: 3 })).toBe('lvl 3/{max}');
    });

    it('has the same keys and placeholders in every language', () => {
        expect(keysOf(fr)).toEqual(keysOf(en));
        for (const key of keysOf(en)) {
            const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
            // biome-ignore lint/suspicious/noExplicitAny: test walks both catalogs by dotted path
            const pick = (catalog: any) => key.split('.').reduce((node, part) => node[part], catalog) as string;
            expect(placeholders(pick(fr)), key).toEqual(placeholders(pick(en)));
        }
    });

    it('never uses the typographic apostrophe or multiplication sign', () => {
        for (const text of [...keysOf(en), JSON.stringify(en), JSON.stringify(fr)]) {
            expect(text).not.toMatch(/[’×]/);
        }
    });
});

describe('detectLocale', () => {
    it('picks the first supported browser language', () => {
        expect(detectLocale(['de-DE', 'fr-BE', 'en'])).toBe('fr');
        expect(detectLocale(['de'])).toBe('en');
    });
});

describe('detectCurrency', () => {
    it.each([
        { languages: ['fr-BE', 'en-GB'], currency: 'EUR' },
        { languages: ['fr'], currency: 'EUR' },
        { languages: ['fr-CA'], currency: 'USD' },
        { languages: ['en-GB'], currency: 'GBP' },
        { languages: ['ja-JP'], currency: 'JPY' },
        { languages: ['en'], currency: 'USD' },
        { languages: ['en-US@posix'], currency: 'USD' },
        { languages: [], currency: 'USD' },
    ])('$languages -> $currency', ({ languages, currency }) => {
        expect(detectCurrency(languages)).toBe(currency);
    });
});
