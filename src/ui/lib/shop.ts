import { SKILLS } from '../../core/data/skills';
import { UPGRADES } from '../../core/data/upgrades';
import { skillBlocker, upgradeBlocker, upgradeCount } from '../../core/engine/purchase';
import { currentEra, disabledUpgrade, incomePerSecond, skillCost, upgradeBatchCost } from '../../core/formulas';
import {
    type BuyAmount,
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
import { upgradeKey } from './shortcuts';

export type RowStatus = 'ready' | PurchaseFailure;

export interface UpgradeRow {
    id: UpgradeId;
    era: EraId;
    signature: string;
    description: string;
    action: 'install' | 'upgrade';
    level: number;
    levelLabel: string;
    /** Levels one click buys at the chosen buy amount, capped by the levels left. */
    count: number;
    /** `x5` next to the action when a click buys more than one level, empty otherwise and on locked rows. */
    countLabel: string;
    /** Price of all `count` levels. */
    costLabel: string;
    ramLabel: string;
    status: RowStatus;
    statusLabel: string;
    /** Disabled by a 404 until the anomaly is patched: still bought, not working. */
    notFound: boolean;
}

/** The instructions of one era in the shop, or those pinned above every era: unlimited, or lettered and not bought. */
export interface ShopGroup {
    /** `null` for the pinned group, which belongs to no era. */
    era: EraId | null;
    rows: UpgradeRow[];
    /** The pinned instructions on top, the era being played, the locked teaser of the next one, or an earlier era. */
    kind: 'always' | 'current' | 'next' | 'past';
    /** Every instruction of the era is maxed; never true for the pinned group, which has no cap. */
    completed: boolean;
    /** Completed earlier eras fold away so the new instructions stay on top; the player can flip any of them. */
    collapsed: boolean;
}

/** The player's fold choice per era (`true` = open); eras without one follow `completed`. */
export type EraFolds = Partial<Record<EraId, boolean>>;

export interface SkillRow {
    id: SkillId;
    name: string;
    description: string;
    level: number;
    levelLabel: string;
    costLabel: string;
    /** Income change right after buying, in percent: the skill's gain minus the Commit bonus it spends. */
    incomeEffect: number | null;
    incomeLabel: string | null;
    status: RowStatus;
}

/**
 * Income per second change of buying one skill level, in percent. Spent Commits lower the income bonus,
 * so most skills cost income at once; the card shows it so the trade-off is not a trap. `null` when the
 * skill cannot be bought or nothing is earned yet.
 */
export function skillIncomeEffect(state: GameState, id: SkillId): number | null {
    const now = incomePerSecond(state);
    if (now <= 0 || skillBlocker(state, id) !== null) {
        return null;
    }
    const after: GameState = {
        ...state,
        commits: state.commits - skillCost(state, id),
        skills: { ...state.skills, [id]: state.skills[id] + 1 },
    };
    return (incomePerSecond(after) / now - 1) * 100;
}

function incomeLabel(fmt: Formatter, effect: number | null): string | null {
    if (effect === null) {
        return null;
    }
    const rounded = Math.round(effect * 10) / 10;
    if (rounded === 0) {
        return fmt.t('git.incomeSame');
    }
    const value = fmt.number(Math.abs(rounded));
    return fmt.t(rounded > 0 ? 'git.incomeUp' : 'git.incomeDown', { value });
}

function levelLabel(fmt: Formatter, level: number, max: number | null): string {
    return max === null ? fmt.t('shop.level', { level }) : fmt.t('shop.levelMax', { level, max });
}

function statusLabel(fmt: Formatter, status: RowStatus, id: UpgradeId, language: CodeLanguageId): string {
    const parent = UPGRADES[id].requires;
    switch (status) {
        case 'maxed':
            return fmt.t('shop.maxed');
        case 'locked':
            return fmt.t('shop.locked', { era: UPGRADES[id].era });
        case 'requires':
            return parent
                ? fmt.t('shop.requires', { name: signatureLine(parent, CODE_LANGUAGES[language], fmt.locale) })
                : '';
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

/**
 * Shop rows: every instruction of the reached eras, plus the next era as a locked teaser. Each row
 * prices the levels one click buys at `amount`; a batch it cannot pay in full is `funds`.
 */
export function upgradeRows(
    state: GameState,
    fmt: Formatter,
    language: CodeLanguageId,
    amount: BuyAmount = 1,
): UpgradeRow[] {
    const era = currentEra(state);
    const rows: UpgradeRow[] = [];
    for (const id of UPGRADE_IDS) {
        const def = UPGRADES[id];
        if (id === 'manual_run' || def.era > era + 1) {
            continue;
        }
        const level = state.upgrades[id];
        const count = upgradeCount(state, id, amount);
        const cost = upgradeBatchCost(state, id, count);
        const status = upgradeBlocker(state, id, count) ?? 'ready';
        rows.push({
            id,
            era: def.era,
            signature: signatureLine(id, CODE_LANGUAGES[language], fmt.locale),
            description: fmt.t(`upgrade.${id}`, upgradeDescriptionParams(fmt, id)),
            action: level === 0 ? 'install' : 'upgrade',
            level,
            levelLabel: levelLabel(fmt, level, def.maxLevel),
            count,
            countLabel: count > 1 && status !== 'locked' ? fmt.t('shop.count', { count }) : '',
            costLabel: costLabel(fmt, def.currency, cost),
            ramLabel: fmt.t('shop.ramCost', { ram: def.ramCost }),
            status,
            statusLabel: statusLabel(fmt, status, id, language),
            notFound: disabledUpgrade(state) === id,
        });
    }
    return rows;
}

export function skillRows(state: GameState, fmt: Formatter): SkillRow[] {
    return SKILL_IDS.map((id) => {
        const def = SKILLS[id];
        const level = state.skills[id];
        const incomeEffect = skillIncomeEffect(state, id);
        return {
            id,
            name: fmt.t(`skill.${id}.name`),
            description: fmt.t(`skill.${id}.description`, skillDescriptionParams(fmt, id)),
            level,
            levelLabel: fmt.t('git.level', { level, max: def.maxLevel }),
            costLabel: fmt.t('git.cost', { cost: fmt.number(skillCost(state, id)) }),
            incomeEffect,
            incomeLabel: incomeLabel(fmt, incomeEffect),
            status: skillBlocker(state, id) ?? 'ready',
        };
    });
}

/**
 * The shop by era: the unlimited instructions (`let x`) pinned on top, as they matter in every era and
 * would keep their era from ever completing. A one-shot with a letter key (`while (true)`, see
 * `UPGRADE_KEYS`) is pinned only until bought, then goes back to its era: on top it would be dead space
 * for the rest of the run, but a Refactoring resets it and locks its children, so it comes back then.
 * Then the era being played, the next era's teaser, and earlier eras from the newest. An earlier era stays open until completed, so unfinished instructions
 * are not forgotten; the player's own choice wins. With 42 instructions a flat list buried the new ones.
 */
export function shopGroups(
    state: GameState,
    fmt: Formatter,
    language: CodeLanguageId,
    folds: EraFolds = {},
    amount: BuyAmount = 1,
): ShopGroup[] {
    const era = currentEra(state);
    const always: UpgradeRow[] = [];
    const byEra = new Map<EraId, UpgradeRow[]>();
    for (const row of upgradeRows(state, fmt, language, amount)) {
        if (UPGRADES[row.id].maxLevel === null || (upgradeKey(row.id) !== null && row.status !== 'maxed')) {
            always.push(row);
        } else {
            byEra.set(row.era, [...(byEra.get(row.era) ?? []), row]);
        }
    }
    const rank = { current: 0, next: 1, past: 2 } as const;
    const eras = [...byEra]
        .map(([groupEra, rows]) => {
            const kind = groupEra === era ? 'current' : groupEra > era ? 'next' : 'past';
            const completed = rows.every((row) => row.status === 'maxed');
            const collapsed = kind === 'past' && !(folds[groupEra] ?? !completed);
            return { era: groupEra, rows, kind, completed, collapsed } as const;
        })
        .sort((a, b) => rank[a.kind] - rank[b.kind] || b.era - a.era);
    const pinned: ShopGroup[] =
        always.length > 0 ? [{ era: null, rows: always, kind: 'always', completed: false, collapsed: false }] : [];
    return [...pinned, ...eras];
}

/**
 * Rows the number keys 1-4 buy: the current era's instructions, in their order. A key never moves
 * within an era: maxed rows keep theirs, and earlier eras get none, as folding or maxing them would
 * shift the numbers. Instructions with a letter of their own (`UPGRADE_KEYS`) take no number.
 */
export function shortcutRows(groups: readonly ShopGroup[]): UpgradeRow[] {
    const current = groups.find((group) => group.kind === 'current');
    return (current?.rows ?? []).filter((row) => upgradeKey(row.id) === null);
}
