import { UPGRADES } from '../../core/data/upgrades';
import type { Currency, PurchaseFailure, SkillId, UpgradeId } from '../../core/types';

/** What lacks for a purchase: a figure of the status bar, the instruction to install first, or the next release. */
export type RefusalTarget =
    { type: 'stat'; stat: Currency | 'ram' | 'commits' } | { type: 'upgrade'; id: UpgradeId } | { type: 'goal' };

/** A purchase the player tried and could not make: the row or card they pressed, and what it lacks. */
export interface Refusal {
    source: UpgradeId | SkillId;
    target: RefusalTarget;
}

/** `null` when there is nothing to point at: a maxed instruction lacks nothing. */
export function upgradeRefusal(id: UpgradeId, reason: PurchaseFailure): Refusal | null {
    const { currency, requires } = UPGRADES[id];
    switch (reason) {
        case 'funds':
            return { source: id, target: { type: 'stat', stat: currency } };
        case 'ram':
            return { source: id, target: { type: 'stat', stat: 'ram' } };
        case 'requires':
            return requires ? { source: id, target: { type: 'upgrade', id: requires } } : null;
        case 'locked':
            return { source: id, target: { type: 'goal' } };
        case 'maxed':
            return null;
    }
}

/** Skills are paid with Commits, their only condition. */
export function skillRefusal(id: SkillId, reason: PurchaseFailure): Refusal | null {
    return reason === 'funds' ? { source: id, target: { type: 'stat', stat: 'commits' } } : null;
}
