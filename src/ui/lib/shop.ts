import { SKILLS } from '../../core/data/skills';
import { UPGRADES } from '../../core/data/upgrades';
import { skillBlocker, upgradeBlocker } from '../../core/engine/purchase';
import { currentEra, disabledUpgrade, skillCost, upgradeCost } from '../../core/formulas';
import {
    type CodeLanguageId,
    type Currency,
    type EraId,
    type GameState,
    type PurchaseFailure,
    SKILL_IDS,
    type SkillId,
    UPGRADE_IDS,
    type UpgradeId,
} from '../../core/types';
import { CODE_LANGUAGES } from './code/languages';
import { signatureLine } from './code/render';
import { skillDescriptionParams, upgradeDescriptionParams } from './descriptions';
import type { Formatter } from './formatter';

export type RowStatus = 'ready' | PurchaseFailure;

export interface UpgradeRow {
    id: UpgradeId;
    era: EraId;
    signature: string;
    description: string;
    action: 'install' | 'upgrade';
    level: number;
    levelLabel: string;
    costLabel: string;
    ramLabel: string;
    status: RowStatus;
    statusLabel: string;
    /** Disabled by a 404 until the anomaly is patched: still bought, not working. */
    notFound: boolean;
}

/** The instructions of one era in the shop. */
export interface ShopGroup {
    era: EraId;
    rows: UpgradeRow[];
    /** The era being played, the locked teaser of the next one, or an earlier era. */
    kind: 'current' | 'next' | 'past';
    /** Earlier eras fold away so the new instructions stay on top; the player can open them. */
    collapsed: boolean;
}

export interface SkillRow {
    id: SkillId;
    name: string;
    description: string;
    level: number;
    levelLabel: string;
    costLabel: string;
    status: RowStatus;
}

function levelLabel(fmt: Formatter, level: number, max: number | null): string {
    return max === null ? fmt.t('shop.level', { level }) : fmt.t('shop.levelMax', { level, max });
}

function statusLabel(fmt: Formatter, status: RowStatus, id: UpgradeId): string {
    switch (status) {
        case 'maxed':
            return fmt.t('shop.maxed');
        case 'locked':
            return fmt.t('shop.locked', { era: UPGRADES[id].era });
        case 'ram':
            return fmt.t('shop.needRam', { ram: UPGRADES[id].ramCost });
        default:
            return '';
    }
}

function costLabel(fmt: Formatter, currency: Currency, cost: number): string {
    switch (currency) {
        case 'qubits':
            return fmt.t('shop.qubits', { value: fmt.number(cost) });
        case 'stars':
            return fmt.t('shop.stars', { value: fmt.number(cost) });
        default:
            return fmt.money(cost);
    }
}

/** Shop rows: every instruction of the reached eras, plus the next era as a locked teaser. */
export function upgradeRows(state: GameState, fmt: Formatter, language: CodeLanguageId): UpgradeRow[] {
    const era = currentEra(state);
    const rows: UpgradeRow[] = [];
    for (const id of UPGRADE_IDS) {
        const def = UPGRADES[id];
        if (id === 'manual_run' || def.era > era + 1) {
            continue;
        }
        const level = state.upgrades[id];
        const cost = upgradeCost(state, id);
        const status = upgradeBlocker(state, id) ?? 'ready';
        rows.push({
            id,
            era: def.era,
            signature: signatureLine(id, CODE_LANGUAGES[language], fmt.locale),
            description: fmt.t(`upgrade.${id}`, upgradeDescriptionParams(fmt, id)),
            action: level === 0 ? 'install' : 'upgrade',
            level,
            levelLabel: levelLabel(fmt, level, def.maxLevel),
            costLabel: costLabel(fmt, def.currency, cost),
            ramLabel: fmt.t('shop.ramCost', { ram: def.ramCost }),
            status,
            statusLabel: statusLabel(fmt, status, id),
            notFound: disabledUpgrade(state) === id,
        });
    }
    return rows;
}

export function skillRows(state: GameState, fmt: Formatter): SkillRow[] {
    return SKILL_IDS.map((id) => {
        const def = SKILLS[id];
        const level = state.skills[id];
        return {
            id,
            name: fmt.t(`skill.${id}.name`),
            description: fmt.t(`skill.${id}.description`, skillDescriptionParams(fmt, id)),
            level,
            levelLabel: fmt.t('git.level', { level, max: def.maxLevel }),
            costLabel: fmt.t('git.cost', { cost: fmt.number(skillCost(state, id)) }),
            status: skillBlocker(state, id) ?? 'ready',
        };
    });
}

/**
 * The shop by era: the era being played first, then the next era's teaser, then earlier eras from the
 * newest, folded unless the player opened them. With 39 instructions a flat list buried the new ones.
 */
export function shopGroups(
    state: GameState,
    fmt: Formatter,
    language: CodeLanguageId,
    openEras: readonly EraId[] = [],
): ShopGroup[] {
    const era = currentEra(state);
    const byEra = new Map<EraId, UpgradeRow[]>();
    for (const row of upgradeRows(state, fmt, language)) {
        byEra.set(row.era, [...(byEra.get(row.era) ?? []), row]);
    }
    const groups: ShopGroup[] = [];
    for (const [groupEra, rows] of byEra) {
        const kind = groupEra === era ? 'current' : groupEra > era ? 'next' : 'past';
        groups.push({ era: groupEra, rows, kind, collapsed: kind === 'past' && !openEras.includes(groupEra) });
    }
    const rank = { current: 0, next: 1, past: 2 } as const;
    return groups.sort((a, b) => rank[a.kind] - rank[b.kind] || b.era - a.era);
}

/** Rows the player can see, in screen order: number keys 1-9 buy these. */
export function visibleRows(groups: readonly ShopGroup[]): UpgradeRow[] {
    return groups.flatMap((group) => (group.collapsed ? [] : group.rows));
}
