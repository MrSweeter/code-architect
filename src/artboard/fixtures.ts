import { ANOMALIES } from '../core/data/anomalies';
import { criticalOfEra } from '../core/data/criticals';
import { LAST_ERA } from '../core/data/eras';
import { eraOpening } from '../core/data/lore';
import { UPGRADES } from '../core/data/upgrades';
import { dueLore } from '../core/engine/lore';
import { currentVersion, formatVersion, releaseVersion } from '../core/engine/release';
import { currentEra, incomePerSecond } from '../core/formulas';
import { createSeededRng } from '../core/rng';
import { createInitialState } from '../core/state';
import type {
    ActiveAnomaly,
    ActiveCritical,
    AnomalyKind,
    CodeLanguageId,
    EraId,
    GameEvent,
    GameState,
    SkillId,
    UpgradeId,
} from '../core/types';
import type { Locale } from '../i18n';
import { GameController } from '../ui/game.svelte';
import { CODE_LANGUAGES } from '../ui/lib/code/languages';
import { signatureLine } from '../ui/lib/code/render';
import { upgradeDescriptionParams } from '../ui/lib/descriptions';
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

/** Instruction levels of a mid-era snapshot: each era keeps raising the instructions of the previous ones. */
const ERA1 = { var_x: 14, while_loop: 1, sleep_time: 9, printf_x: 3, define_k: 2, fork_proc: 1 };
const ERA2 = {
    ...ERA1,
    var_x: 30,
    sleep_time: 25,
    printf_x: 6,
    define_k: 5,
    goto_loop: 6,
    gosub: 4,
    peek_poke: 3,
    data_read: 10,
};
const ERA3 = { ...ERA2, var_x: 48, sleep_time: 38, html_page: 20, marquee: 5, hit_counter: 3, cgi_form: 2 };
const ERA4 = { ...ERA3, var_x: 70, sleep_time: 52, var_mult: 22, if_crit: 8, func_compress: 2, try_catch: 3 };
const ERA5 = { ...ERA4, var_x: 95, import_lib: 6, publish_pkg: 12, pull_request: 9, ci_pipeline: 5 };
const ERA6 = { ...ERA5, var_x: 120, multi_thread: 3, cloud_workers: 12, cache_layer: 4, load_balancer: 6 };
const ERA7 = { ...ERA6, var_x: 150, gpu_cluster: 12, neural_net: 20, ai_optimizer: 1, fine_tune: 4 };
const ERA8 = { ...ERA7, var_x: 180, quantum_sup: 3, entangle: 8, qubit_gate: 2, grover: 1 };
const ERA9 = { ...ERA8, var_x: 210, dna_store: 3, replicate: 5, natural_select: 2, neural_link: 10 };
const ERA10 = { ...ERA9, var_x: 250, dyson_sphere: 6, simulate: 4, rewrite_const: 3 };

/** Plausible mid-era snapshots, so every artboard shows real numbers instead of lorem ipsum. */
const FIXTURES: Record<EraId, EraFixture> = {
    1: {
        upgrades: ERA1,
        skills: {},
        patch: { money: 3420, runMoneyEarned: 8.1e3, time: 200 },
        anomalies: [],
    },
    2: {
        upgrades: ERA2,
        skills: { ram_expansion: 1 },
        patch: { money: 2600, runMoneyEarned: 2.4e4, commits: 4, lifetimeCommits: 6, refactorCount: 2, time: 260 },
        anomalies: ['syntax_err'],
    },
    3: {
        upgrades: ERA3,
        skills: { jit_compiler: 1, ram_expansion: 2 },
        patch: {
            money: 1.8e5,
            runMoneyEarned: 9e5,
            commits: 14,
            lifetimeCommits: 22,
            refactorCount: 4,
            visitors: 4200,
            time: 340,
        },
        anomalies: ['not_found'],
    },
    4: {
        upgrades: ERA4,
        skills: { jit_compiler: 3, ram_expansion: 3 },
        patch: { money: 2.4e7, runMoneyEarned: 9e7, commits: 40, lifetimeCommits: 70, refactorCount: 6, time: 420 },
        anomalies: ['mem_leak'],
    },
    5: {
        upgrades: ERA5,
        skills: { jit_compiler: 6, auto_patcher: 1, ram_expansion: 4, commit_boost: 1 },
        patch: {
            money: 3.1e9,
            runMoneyEarned: 1e10,
            commits: 200,
            lifetimeCommits: 320,
            refactorCount: 9,
            visitors: 6.4e4,
            stars: 140,
            time: 520,
        },
        anomalies: ['dep_break'],
    },
    6: {
        upgrades: ERA6,
        skills: { jit_compiler: 12, auto_patcher: 1, ram_expansion: 5, commit_boost: 3 },
        patch: {
            money: 8.7e11,
            runMoneyEarned: 3e12,
            commits: 900,
            lifetimeCommits: 2100,
            refactorCount: 12,
            visitors: 2.1e5,
            stars: 860,
            time: 610,
        },
        anomalies: ['ddos_attack', 'syntax_err'],
    },
    7: {
        upgrades: ERA7,
        skills: { jit_compiler: 20, auto_patcher: 1, code_legacy: 1, ram_expansion: 7, commit_boost: 5 },
        patch: {
            money: 3.3e14,
            runMoneyEarned: 9e14,
            commits: 6000,
            lifetimeCommits: 14_000,
            refactorCount: 16,
            visitors: 7.5e5,
            stars: 2400,
            time: 700,
        },
        anomalies: ['hallucination'],
    },
    8: {
        upgrades: ERA8,
        skills: {
            jit_compiler: 30,
            auto_patcher: 1,
            code_legacy: 2,
            offline_calc: 1,
            ram_expansion: 9,
            commit_boost: 6,
        },
        patch: {
            money: 6.2e16,
            runMoneyEarned: 2e17,
            commits: 40_000,
            lifetimeCommits: 90_000,
            refactorCount: 20,
            visitors: 1.9e6,
            stars: 5100,
            qubits: 340,
            time: 900,
        },
        anomalies: ['mem_leak'],
    },
    9: {
        upgrades: ERA9,
        skills: {
            jit_compiler: 45,
            auto_patcher: 1,
            code_legacy: 3,
            offline_calc: 1,
            ram_expansion: 10,
            commit_boost: 8,
        },
        patch: {
            money: 4.4e19,
            runMoneyEarned: 1e20,
            commits: 300_000,
            lifetimeCommits: 700_000,
            refactorCount: 24,
            visitors: 6.3e6,
            stars: 9800,
            qubits: 2600,
            time: 1100,
        },
        anomalies: ['mutation'],
    },
    10: {
        upgrades: ERA10,
        skills: {
            jit_compiler: 60,
            auto_patcher: 1,
            code_legacy: 4,
            offline_calc: 1,
            ram_expansion: 13,
            commit_boost: 10,
        },
        patch: {
            money: 7.7e23,
            runMoneyEarned: 2e24,
            commits: 2.4e6,
            lifetimeCommits: 6e6,
            refactorCount: 30,
            visitors: 2e7,
            stars: 15_000,
            qubits: 9100,
            rewrites: { base_delay: 1, milestone_every: 1, commit_bonus: 1, crit_base: 0, anomaly_cap: 0 },
            time: 1300,
        },
        anomalies: ['paradox'],
    },
};

/** What the 404 and the mutation of the fixtures point at. */
const ANOMALY_TARGETS: Partial<Record<AnomalyKind, Pick<ActiveAnomaly, 'target' | 'levelDelta'>>> = {
    not_found: { target: 'peek_poke' },
    mutation: { target: 'var_mult', levelDelta: 4 },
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
            expiresAt: ANOMALIES[kind].duration === null ? null : state.time + 6,
            autoPatchAt: null,
            lockedSlots: kind === 'ddos_attack' ? 3 : 0,
            ...ANOMALY_TARGETS[kind],
        }),
    );
    state.nextAnomalyUid = state.anomalies.length + 1;
    // The story so far; the last era shows the log after the ending, every author fixed to `you`.
    state.lore = [...state.lore, ...dueLore(state)];
    if (era === LAST_ERA) {
        state.lore.push(...(['s_hello', 'p_reveal'] as const).filter((id) => !state.lore.includes(id)));
    }
    return state;
}

/** One sample of every console tone. */
export function fixtureEvents(era: EraId): GameEvent[] {
    const { script, commit } = eraOpening(era);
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
        ...(era > 1 ? [{ type: 'released' as const, era, version: releaseVersion((era - 1) as EraId) }] : []),
        ...(era < LAST_ERA
            ? [{ type: 'release-unlocked' as const, era: (era + 1) as EraId, version: releaseVersion(era) }]
            : []),
        { type: 'lore', id: script ?? 's1_ok' },
        { type: 'lore', id: commit ?? 'p1_faster' },
        { type: 'purchase', target: 'var_x', level: 15, auto: false },
        { type: 'purchase', target: 'sleep_time', level: 10, auto: true },
        { type: 'anomaly-spawned', anomaly: sample },
        { type: 'anomaly-spawned', anomaly: { ...sample, uid: 98, kind: 'syntax_err' } },
        { type: 'anomaly-patched', anomaly: sample, auto: false, version: `v${era - 1}.3.1` },
        { type: 'anomaly-expired', anomaly: { ...sample, uid: 97, kind: 'ddos_attack' } },
        { type: 'crit', amount: 4200 * 10 ** era, manual: true },
        { type: 'offline', seconds: 5400, amount: 3.2e6 * 10 ** era },
        ...(era === LAST_ERA ? [{ type: 'singularity' as const, playSeconds: 39_600 }] : []),
    ];
}

/**
 * The era's snapshot during a critical anomaly: down for 42 s, the incident fix part done. The
 * anomalies are cleared so the incident card shows on its own.
 */
export function fixtureIncidentState(era: EraId): GameState {
    const state = fixtureState(era);
    const def = criticalOfEra(era);
    state.anomalies = [];
    state.critical = {
        kind: def.kind,
        number: era + 2,
        spawnedAt: state.time - 42,
        step: Math.floor(def.steps.length / 2),
        incomeBefore: incomePerSecond(state),
    };
    state.criticalEra = era;
    state.stats.incidents = era + 2;
    return state;
}

/** The console of an incident: the last one's report, then the current one opening and its steps so far. */
export function fixtureIncidentEvents(state: GameState): GameEvent[] {
    const critical = state.critical as ActiveCritical;
    const previous: ActiveCritical = {
        ...critical,
        number: critical.number - 1,
        step: criticalOfEra(state.era).steps.length,
    };
    const steps = Array.from({ length: critical.step }, (_, index) => ({
        type: 'incident-fix-step' as const,
        critical: { ...critical, step: index + 1 },
    }));
    return [
        { type: 'critical-spawned', critical: { ...previous, step: 0 } },
        {
            type: 'critical-fixed',
            critical: previous,
            downtime: 74,
            lost: critical.incomeBefore * 74,
            version: formatVersion(currentVersion(state)),
        },
        { type: 'purchase', target: 'var_x', level: 15, auto: false },
        { type: 'critical-spawned', critical: { ...critical, step: 0 } },
        ...steps,
    ];
}

export function fixtureController(era: EraId, locale: Locale, incident = false): GameController {
    const state = incident ? fixtureIncidentState(era) : fixtureState(era);
    const game = new GameController({
        storage: memoryStore(),
        persist: false,
        state,
        locale,
        rng: createSeededRng(era),
    });
    for (const event of incident ? fixtureIncidentEvents(state) : fixtureEvents(era)) {
        const draft = logForEvent(event, era);
        if (draft) {
            game.pushLog(draft);
        }
    }
    return game;
}

/** One shop row per visual state, built from real rows so labels stay true. */
export function rowStateShowcase(state: GameState, fmt: Formatter, language: CodeLanguageId): UpgradeRow[] {
    const rows = upgradeRows(state, fmt, language);
    const signature = (id: UpgradeId) => signatureLine(id, CODE_LANGUAGES[language], fmt.locale);
    const description = (id: UpgradeId) => fmt.t(`upgrade.${id}`, upgradeDescriptionParams(fmt, id));
    const pick = (id: UpgradeId) => rows.find((row) => row.id === id) ?? (rows[0] as UpgradeRow);
    const install = { ...pick('while_loop'), level: 0, action: 'install' as const, status: 'ready' as const };
    const ready = { ...pick('var_x'), status: 'ready' as const };
    const funds = { ...pick('sleep_time'), status: 'funds' as const };
    const ram = {
        ...pick('while_loop'),
        id: 'try_catch' as const,
        signature: signature('try_catch'),
        description: description('try_catch'),
        level: 0,
        action: 'install' as const,
        status: 'ram' as const,
        statusLabel: fmt.t('shop.needRam', { ram: UPGRADES.try_catch.ramCost }),
    };
    const maxed = {
        ...pick('var_x'),
        id: 'func_compress' as const,
        signature: signature('func_compress'),
        description: description('func_compress'),
        level: 15,
        levelLabel: fmt.t('shop.levelMax', { level: 15, max: 15 }),
        status: 'maxed' as const,
        statusLabel: fmt.t('shop.maxed'),
    };
    const requires = {
        ...pick('while_loop'),
        id: 'cgi_form' as const,
        signature: signature('cgi_form'),
        description: description('cgi_form'),
        level: 0,
        action: 'install' as const,
        status: 'requires' as const,
        statusLabel: fmt.t('shop.requires', { name: signature('html_page') }),
    };
    const later = Object.values(UPGRADES).find(({ era }) => era > currentEra(state));
    const locked = later && {
        ...pick('var_x'),
        id: later.id,
        signature: signature(later.id),
        description: description(later.id),
        level: 0,
        action: 'install' as const,
        status: 'locked' as const,
        statusLabel: fmt.t('shop.locked', { era: later.era }),
    };
    return [install, ready, funds, ram, requires, maxed, ...(locked ? [locked] : [])];
}
