import { UPGRADES } from '../core/data/upgrades';
import { createSeededRng } from '../core/rng';
import { createInitialState } from '../core/state';
import type { ActiveAnomaly, AnomalyKind, EraId, GameEvent, GameState, SkillId, UpgradeId } from '../core/types';
import type { Locale } from '../i18n';
import { GameController } from '../ui/game.svelte';
import type { Formatter } from '../ui/lib/formatter';
import { logForEvent } from '../ui/lib/log';
import type { UpgradeRow } from '../ui/lib/shop';
import { upgradeRows } from '../ui/lib/shop';
import { memoryStore } from '../ui/storage';

interface EraFixture {
    upgrades: Partial<Record<UpgradeId, number>>;
    skills: Partial<Record<SkillId, number>>;
    patch: Partial<GameState>;
    anomalies: AnomalyKind[];
}

/** Plausible mid-era snapshots, so every artboard shows real numbers instead of lorem ipsum. */
const FIXTURES: Record<EraId, EraFixture> = {
    1: {
        upgrades: { var_x: 14, while_loop: 1, sleep_time: 9 },
        skills: {},
        patch: { money: 3420, runMoneyEarned: 8.1e4, time: 200 },
        anomalies: [],
    },
    2: {
        upgrades: { var_x: 60, while_loop: 1, sleep_time: 40, var_mult: 22, if_crit: 8, func_compress: 2 },
        skills: { jit_compiler: 3, ram_expansion: 2 },
        patch: { money: 2.4e6, runMoneyEarned: 3e7, commits: 18, lifetimeCommits: 24, refactorCount: 2, time: 340 },
        anomalies: ['mem_leak'],
    },
    3: {
        upgrades: {
            var_x: 110,
            while_loop: 1,
            sleep_time: 62,
            var_mult: 60,
            if_crit: 20,
            func_compress: 5,
            try_catch: 4,
            multi_thread: 3,
            cloud_workers: 12,
            cache_layer: 4,
        },
        skills: { jit_compiler: 12, auto_patcher: 1, ram_expansion: 4, commit_boost: 3 },
        patch: { money: 8.7e9, runMoneyEarned: 3e10, commits: 140, lifetimeCommits: 260, refactorCount: 6, time: 610 },
        anomalies: ['ddos_attack', 'syntax_err'],
    },
    4: {
        upgrades: {
            var_x: 180,
            while_loop: 1,
            sleep_time: 85,
            var_mult: 120,
            if_crit: 35,
            func_compress: 9,
            try_catch: 10,
            multi_thread: 7,
            cloud_workers: 40,
            cache_layer: 12,
            load_balancer: 10,
            quantum_sup: 3,
            ai_optimizer: 1,
            entangle: 8,
            qubit_gate: 2,
        },
        skills: {
            jit_compiler: 30,
            auto_patcher: 1,
            code_legacy: 2,
            offline_calc: 1,
            ram_expansion: 7,
            commit_boost: 6,
        },
        patch: {
            money: 6.2e13,
            runMoneyEarned: 2e14,
            commits: 2100,
            lifetimeCommits: 4200,
            refactorCount: 14,
            qubits: 340,
            time: 900,
        },
        anomalies: ['mem_leak'],
    },
};

export function fixtureState(era: EraId): GameState {
    const fixture = FIXTURES[era];
    const state = createInitialState(0);
    Object.assign(state.upgrades, fixture.upgrades);
    Object.assign(state.skills, fixture.skills);
    Object.assign(state, fixture.patch);
    state.era = era;
    state.anomalies = fixture.anomalies.map(
        (kind, index): ActiveAnomaly => ({
            uid: index + 1,
            kind,
            spawnedAt: state.time - 4,
            expiresAt: kind === 'syntax_err' ? null : state.time + 12,
            autoPatchAt: null,
            lockedSlots: kind === 'ddos_attack' ? 3 : 0,
        }),
    );
    state.nextAnomalyUid = state.anomalies.length + 1;
    return state;
}

/** One sample of every console tone. */
export function fixtureEvents(era: EraId): GameEvent[] {
    const sample: ActiveAnomaly = {
        uid: 99,
        kind: 'mem_leak',
        spawnedAt: 0,
        expiresAt: 20,
        autoPatchAt: null,
        lockedSlots: 0,
    };
    return [
        { type: 'refactor', commits: 12, version: `v${era - 1}.3.0` },
        ...(era > 1 ? [{ type: 'released' as const, era }] : []),
        ...(era < 4 ? [{ type: 'release-unlocked' as const, era: (era + 1) as EraId }] : []),
        { type: 'purchase', target: 'var_x', level: 15, auto: false },
        { type: 'purchase', target: 'sleep_time', level: 10, auto: true },
        { type: 'anomaly-spawned', anomaly: sample },
        { type: 'anomaly-spawned', anomaly: { ...sample, uid: 98, kind: 'syntax_err' } },
        { type: 'anomaly-patched', anomaly: sample, auto: false, version: `v${era - 1}.3.1` },
        { type: 'anomaly-expired', anomaly: { ...sample, uid: 97, kind: 'ddos_attack' } },
        { type: 'crit', amount: 4200 * 10 ** era },
        { type: 'offline', seconds: 5400, amount: 3.2e6 * 10 ** era },
        ...(era === 4 ? [{ type: 'singularity' as const, playSeconds: 9180 }] : []),
    ];
}

export function fixtureController(era: EraId, locale: Locale): GameController {
    const game = new GameController({
        storage: memoryStore(),
        persist: false,
        state: fixtureState(era),
        locale,
        rng: createSeededRng(era),
    });
    for (const event of fixtureEvents(era)) {
        const draft = logForEvent(event);
        if (draft) {
            game.pushLog(draft);
        }
    }
    return game;
}

/** One shop row per visual state, built from real rows so labels stay true. */
export function rowStateShowcase(state: GameState, fmt: Formatter): UpgradeRow[] {
    const rows = upgradeRows(state, fmt);
    const pick = (id: UpgradeId) => rows.find((row) => row.id === id) ?? (rows[0] as UpgradeRow);
    const install = { ...pick('while_loop'), level: 0, action: 'install' as const, status: 'ready' as const };
    const ready = { ...pick('var_x'), status: 'ready' as const };
    const funds = { ...pick('sleep_time'), status: 'funds' as const };
    const ram = {
        ...pick('while_loop'),
        id: 'try_catch' as const,
        signature: UPGRADES.try_catch.signature,
        description: fmt.t('upgrade.try_catch'),
        level: 0,
        action: 'install' as const,
        status: 'ram' as const,
        statusLabel: fmt.t('shop.needRam', { ram: UPGRADES.try_catch.ramCost }),
    };
    const maxed = {
        ...pick('var_x'),
        id: 'func_compress' as const,
        signature: UPGRADES.func_compress.signature,
        description: fmt.t('upgrade.func_compress'),
        level: 15,
        levelLabel: fmt.t('shop.levelMax', { level: 15, max: 15 }),
        status: 'maxed' as const,
        statusLabel: fmt.t('shop.maxed'),
    };
    const locked = {
        ...pick('var_x'),
        id: 'quantum_sup' as const,
        signature: UPGRADES.quantum_sup.signature,
        description: fmt.t('upgrade.quantum_sup'),
        level: 0,
        action: 'install' as const,
        status: 'locked' as const,
        statusLabel: fmt.t('shop.locked', { era: 4 }),
    };
    return [install, ready, funds, ram, maxed, locked];
}
