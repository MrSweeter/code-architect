import {
    type CurrencyCode,
    createTranslator,
    formatDuration,
    formatMoney,
    formatNumber,
    formatPercent,
    type Locale,
    type MessageKey,
    type Translator,
} from '../../i18n';

/** Everything a component needs to turn numbers and keys into text for one language. */
export interface Formatter {
    locale: Locale;
    /** A touch screen (`pointer: coarse`): `t` words for taps, not clicks and keys. */
    touch: boolean;
    t: Translator;
    money: (value: number) => string;
    number: (value: number) => string;
    percent: (ratio: number) => string;
    duration: (seconds: number) => string;
}

/** Text that names a mouse or a key, and its wording on a touch screen. */
const TOUCH_WORDING: Partial<Record<MessageKey, MessageKey>> = {
    'script.runHint': 'script.runHintTouch',
    'console.patch': 'console.patchTouch',
    'release.openGit': 'release.openGitTouch',
    'hint.start': 'hint.touch.start',
    'hint.anomaly': 'hint.touch.anomaly',
};

export function createFormatter(locale: Locale, touch = false, currency: CurrencyCode = 'USD'): Formatter {
    const t = createTranslator(locale);
    return {
        locale,
        touch,
        t: touch ? (key, params) => t(TOUCH_WORDING[key] ?? key, params) : t,
        money: (value) => formatMoney(value, locale, currency),
        number: (value) => formatNumber(value, locale),
        percent: (ratio) => formatPercent(ratio, locale),
        duration: formatDuration,
    };
}
