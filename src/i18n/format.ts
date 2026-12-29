import { CURRENCY_SYMBOLS, type CurrencyCode } from './currencies';
import type { Locale } from './locales';

interface Scale {
    value: number;
    suffix: string;
}

/** English uses the short scale (M/B/T); French uses the long one (million, milliard, billion...). */
const SCALES: Record<Locale, Scale[]> = {
    en: [
        { value: 1e18, suffix: 'Qi' },
        { value: 1e15, suffix: 'Qa' },
        { value: 1e12, suffix: 'T' },
        { value: 1e9, suffix: 'B' },
        { value: 1e6, suffix: 'M' },
    ],
    fr: [
        { value: 1e18, suffix: 'Tn' },
        { value: 1e15, suffix: 'Bd' },
        { value: 1e12, suffix: 'Bn' },
        { value: 1e9, suffix: 'Md' },
        { value: 1e6, suffix: 'M' },
    ],
};

const INTL_LOCALE: Record<Locale, string> = { en: 'en-US', fr: 'fr-FR' };
const SCIENTIFIC_FROM = 1e21;

function fractionDigits(value: number): number {
    const abs = Math.abs(value);
    if (abs < 10) {
        return 2;
    }
    return abs < 100 ? 1 : 0;
}

function plain(value: number, locale: Locale, maxDigits: number): string {
    return new Intl.NumberFormat(INTL_LOCALE[locale], { maximumFractionDigits: maxDigits }).format(value);
}

/** `12.5M` / `12,5 M`; numbers below a million keep their digit grouping. */
export function formatNumber(value: number, locale: Locale): string {
    if (!Number.isFinite(value)) {
        return value > 0 ? '∞' : '-∞';
    }
    const abs = Math.abs(value);
    if (abs >= SCIENTIFIC_FROM) {
        const [mantissa = '0', exponent = '0'] = value.toExponential(2).split('e');
        const localized = locale === 'fr' ? mantissa.replace('.', ',') : mantissa;
        return `${localized}e${Number(exponent)}`;
    }
    for (const scale of SCALES[locale]) {
        if (abs >= scale.value) {
            const scaled = value / scale.value;
            const number = plain(scaled, locale, fractionDigits(scaled));
            return locale === 'fr' ? `${number} ${scale.suffix}` : `${number}${scale.suffix}`;
        }
    }
    return plain(value, locale, fractionDigits(value));
}

/** The language places the symbol, whatever the currency. */
export function formatMoney(value: number, locale: Locale, currency: CurrencyCode = 'USD'): string {
    const symbol = CURRENCY_SYMBOLS[currency];
    const number = formatNumber(value, locale);
    if (locale === 'fr') {
        // French puts the currency after the amount; a scale suffix sticks to it: `12,5 M$`.
        return /[A-Za-z]$/.test(number) ? `${number}${symbol}` : `${number} ${symbol}`;
    }
    return value < 0 ? `-${symbol}${number.slice(1)}` : `${symbol}${number}`;
}

export function formatPercent(ratio: number, locale: Locale): string {
    const percent = ratio * 100;
    return plain(percent, locale, percent < 10 ? 1 : 0);
}

/** `45 s`, `2 min 05 s`, `1 h 05 min`: compact and identical in both languages. */
export function formatDuration(totalSeconds: number): string {
    const seconds = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const rest = seconds % 60;
    const pad = (value: number) => String(value).padStart(2, '0');
    if (hours > 0) {
        // "8 h", not "8 h 00 min": round durations read better in the skill texts and the log.
        return minutes > 0 ? `${hours} h ${pad(minutes)} min` : `${hours} h`;
    }
    if (minutes > 0) {
        return `${minutes} min ${pad(rest)} s`;
    }
    return `${rest} s`;
}
