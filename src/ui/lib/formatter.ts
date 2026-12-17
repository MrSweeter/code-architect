import {
    createTranslator,
    formatDuration,
    formatMoney,
    formatNumber,
    formatPercent,
    type Locale,
    type Translator,
} from '../../i18n';

/** Everything a component needs to turn numbers and keys into text for one language. */
export interface Formatter {
    locale: Locale;
    t: Translator;
    money: (value: number) => string;
    number: (value: number) => string;
    percent: (ratio: number) => string;
    duration: (seconds: number) => string;
}

export function createFormatter(locale: Locale): Formatter {
    return {
        locale,
        t: createTranslator(locale),
        money: (value) => formatMoney(value, locale),
        number: (value) => formatNumber(value, locale),
        percent: (ratio) => formatPercent(ratio, locale),
        duration: formatDuration,
    };
}
