import type { EraId } from '../../core/types';
import { CURRENCY_CODES, type CurrencyCode } from '../../i18n';

/** The era each currency appears in: euro coins in 2002, bitcoin in 2009, too late for the 2000s to use it. */
export const FIRST_ERA: Record<CurrencyCode, EraId> = { USD: 1, EUR: 4, GBP: 1, JPY: 1, BTC: 5 };

/** The ones the settings offer: those of the era, and the player's own while it waits for its era. */
export function currencyChoices(own: CurrencyCode, era: EraId): CurrencyCode[] {
    return CURRENCY_CODES.filter((code) => FIRST_ERA[code] <= era || code === own);
}

/** The currency money is shown in: dollars as long as the player's own does not exist. */
export function resolveCurrency(own: CurrencyCode, era: EraId): CurrencyCode {
    return FIRST_ERA[own] <= era ? own : 'USD';
}
