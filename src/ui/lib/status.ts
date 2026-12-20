import { UPGRADES } from '../../core/data/upgrades';
import { autoClicksPerSecond, hitCounterFactor, level } from '../../core/formulas';
import type { GameState } from '../../core/types';
import type { Formatter } from './formatter';

/** What Visitors do right now, or which instruction would make them count. */
export function visitorEffect(state: GameState, fmt: Formatter): string {
    const parts: string[] = [];
    if (level(state, 'hit_counter') > 0) {
        parts.push(fmt.t('status.visitorGain', { value: fmt.number(hitCounterFactor(state)) }));
    }
    if (level(state, 'cgi_form') > 0) {
        parts.push(fmt.t('status.visitorClicks', { value: fmt.number(autoClicksPerSecond(state)) }));
    }
    return parts.length > 0 ? parts.join(' · ') : fmt.t('status.visitorHint', { name: UPGRADES.hit_counter.signature });
}

/** Tooltip of the Visitors stat: the full role of the meter. */
export function visitorTip(fmt: Formatter): string {
    return fmt.t('status.visitorTip', { counter: UPGRADES.hit_counter.signature, form: UPGRADES.cgi_form.signature });
}
