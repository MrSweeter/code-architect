export const CURRENCY_CODES = ['USD', 'EUR', 'GBP', 'JPY', 'BTC'] as const;
/** The symbol money is shown with, nothing more: amounts are never converted. */
export type CurrencyCode = (typeof CURRENCY_CODES)[number];

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = { USD: '$', EUR: '€', GBP: '£', JPY: '¥', BTC: '₿' };

const EURO_REGIONS = 'AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'.split(' ');
const REGION_CURRENCIES = new Map<string, CurrencyCode>([
    ...EURO_REGIONS.map((region): [string, CurrencyCode] => [region, 'EUR']),
    ['GB', 'GBP'],
    ['JP', 'JPY'],
]);

export function isCurrencyCode(value: unknown): value is CurrencyCode {
    return typeof value === 'string' && (CURRENCY_CODES as readonly string[]).includes(value);
}

/** The currency of the first browser language's region (`fr` alone counts as France), dollars otherwise. */
export function detectCurrency(languages: readonly string[]): CurrencyCode {
    const [language] = languages;
    if (!language) {
        return 'USD';
    }
    try {
        return REGION_CURRENCIES.get(new Intl.Locale(language).maximize().region ?? '') ?? 'USD';
    } catch {
        // Some Linux browsers report a malformed tag like `en-US@posix`: a guess must not stop the game.
        return 'USD';
    }
}
