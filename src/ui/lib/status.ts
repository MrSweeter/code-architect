import { UPGRADES } from '../../core/data/upgrades';
import { autoClicksPerSecond, hitCounterFactor, level } from '../../core/formulas';
import type { EraId, GameState } from '../../core/types';
import type { Formatter } from './formatter';

export type StatId = 'speed' | 'ram' | 'commits' | 'visitors' | 'stars' | 'qubits' | 'momentum';

/**
 * The stats a phone keeps on its folded status bar, beside the money. Late eras have seven, too many for one row: what
 * a purchase takes stays (RAM, Commits, Stars, Qubits), the others wait in the open bar. The speed stays while there is
 * room.
 */
export function compactStats(era: EraId): readonly StatId[] {
    if (era >= 8) {
        return ['ram', 'commits', 'stars', 'qubits'];
    }
    return era >= 5 ? ['ram', 'commits', 'stars'] : ['speed', 'ram', 'commits'];
}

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
