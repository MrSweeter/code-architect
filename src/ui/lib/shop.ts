import { SKILLS } from '../../core/data/skills';
import { UPGRADES } from '../../core/data/upgrades';
import { skillBlocker, upgradeBlocker } from '../../core/engine/purchase';
import { currentEra, skillCost, upgradeCost } from '../../core/formulas';
import {
    type EraId,
    type GameState,
    type PurchaseFailure,
    SKILL_IDS,
    type SkillId,
    UPGRADE_IDS,
    type UpgradeId,
} from '../../core/types';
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

/** Shop rows: every instruction of the reached eras, plus the next era as a locked teaser. */
export function upgradeRows(state: GameState, fmt: Formatter): UpgradeRow[] {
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
            signature: def.signature,
            description: fmt.t(`upgrade.${id}`),
            action: level === 0 ? 'install' : 'upgrade',
            level,
            levelLabel: levelLabel(fmt, level, def.maxLevel),
            costLabel: def.currency === 'qubits' ? `${fmt.number(cost)} Qubits` : fmt.money(cost),
            ramLabel: fmt.t('shop.ramCost', { ram: def.ramCost }),
            status,
            statusLabel: statusLabel(fmt, status, id),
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
            description: fmt.t(`skill.${id}.description`),
            level,
            levelLabel: fmt.t('git.level', { level, max: def.maxLevel }),
            costLabel: fmt.t('git.cost', { cost: fmt.number(skillCost(state, id)) }),
            status: skillBlocker(state, id) ?? 'ready',
        };
    });
}
