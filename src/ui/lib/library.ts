import { BALANCE } from '../../core/data/balance';
import { UPGRADES } from '../../core/data/upgrades';
import {
    cloudFactor,
    critMultiplier,
    hitCounterFactor,
    momentumFactor,
    pokeFactor,
    quantumMultiplier,
    rewriteValue,
    simulationFactor,
    superpositionFactor,
} from '../../core/formulas';
import { ERA_IDS, type GameState, UPGRADE_IDS, type UpgradeId } from '../../core/types';
import { blank, type Construct, call, comment, plus, result, times, type Value, variable } from './code/constructs';
import type { Formatter } from './formatter';
import { type Slot, type SlotCall, scriptCall, slotCalls, trim } from './script';

const level = variable('level');
const factor = (perLevel: number): Value => plus(1, times(perLevel, level));

/**
 * What an instruction does, written as the function the main script calls: the formula of formulas.ts
 * with its constants from BALANCE, so a retuned constant shows here at once. Gain factors and speed-ups
 * answer a multiplier (`live` is its value now, shown as a comment); jobs change the game's resources.
 */
interface Definition {
    params: string[];
    body: (state: GameState) => Construct[];
    live?: (state: GameState) => number;
}

const answer = (value: Value): Construct[] => [{ kind: 'return', value }];
const speedUp = (value: Value): Construct[] => [{ kind: 'assignment', name: 'speed', op: '*=', value }];
const set = (name: string, op: '=' | '*=' | '+=', value: Value): Construct[] => [
    { kind: 'assignment', name, op, value },
];

const DEFINITIONS: Partial<Record<UpgradeId, Definition>> = {
    fork_proc: { params: [], body: () => set('speed', '+=', BALANCE.forkCyclesPerLevel) },
    goto_loop: {
        params: ['level'],
        body: () =>
            answer(
                plus(
                    1,
                    result('min', [
                        times(BALANCE.momentumPerSecond, variable('idle')),
                        times(BALANCE.momentumCapPerLevel, level),
                    ]),
                ),
            ),
        live: momentumFactor,
    },
    peek_poke: {
        params: ['addr', 'level'],
        body: () => answer(plus(1, times(BALANCE.pokePerFreeSlot, level, variable('free ram')))),
        live: pokeFactor,
    },
    data_read: { params: ['level'], body: () => speedUp(factor(BALANCE.dataReadPerLevel)) },
    html_page: { params: ['level'], body: () => set('visitors', '+=', level) },
    marquee: { params: ['level'], body: () => set('visitors', '*=', factor(BALANCE.marqueePerLevel)) },
    hit_counter: {
        params: ['level'],
        body: () => answer(plus(1, times(BALANCE.hitCounterPerLevel, level, result('log10', [variable('visitors')])))),
        live: hitCounterFactor,
    },
    cgi_form: {
        params: ['level'],
        body: () => set('clicks', '+=', times(BALANCE.cgiClickSharePerLevel, level, variable('visitors'))),
    },
    publish_pkg: { params: ['level'], body: () => set('stars', '+=', level) },
    pull_request: {
        params: ['level'],
        body: () => answer(result('pow', [BALANCE.pullRequestGainFactor, level])),
        live: (state) => BALANCE.pullRequestGainFactor ** state.upgrades.pull_request,
    },
    ci_pipeline: {
        params: ['level'],
        body: () =>
            set(
                'discount',
                '=',
                result('min', [times(BALANCE.ciCostReductionPerLevel, level), BALANCE.ciCostReductionMax]),
            ),
    },
    multi_thread: {
        params: ['threads'],
        body: () => answer(variable('threads')),
        live: (state) => 1 + state.upgrades.multi_thread,
    },
    cloud_workers: { params: ['level'], body: () => answer(factor(BALANCE.cloudWorkerPerLevel)), live: cloudFactor },
    cache_layer: {
        params: ['level'],
        body: (state) => answer(plus(rewriteValue(state, 'crit_base'), times(BALANCE.critMultPerCacheLevel, level))),
        live: critMultiplier,
    },
    load_balancer: {
        params: ['level'],
        body: () => answer(factor(BALANCE.loadBalancerPerLevel)),
        live: (state) => 1 + BALANCE.loadBalancerPerLevel * state.upgrades.load_balancer,
    },
    gpu_cluster: { params: ['level'], body: () => speedUp(factor(BALANCE.gpuSpeedPerLevel)) },
    neural_net: {
        params: ['level'],
        body: () => answer(factor(BALANCE.neuralNetPerLevel)),
        live: (state) => 1 + BALANCE.neuralNetPerLevel * state.upgrades.neural_net,
    },
    ai_optimizer: {
        params: [],
        body: () => [
            ...set('period', '=', BALANCE.aiOptimizerPeriod),
            call('every', [variable('period'), variable('buy cheapest')]),
        ],
    },
    fine_tune: {
        params: ['level'],
        body: () => set('period', '*=', result('pow', [BALANCE.fineTunePeriodFactor, level])),
    },
    entangle: { params: ['level'], body: () => set('qubits', '+=', level) },
    qubit_gate: { params: ['level'], body: () => answer(plus(1, level)), live: superpositionFactor },
    grover: {
        params: ['level'],
        body: () => answer(plus(BALANCE.quantumMult, times(BALANCE.groverMultPerLevel, level))),
        live: quantumMultiplier,
    },
    dna_store: { params: ['strand', 'level'], body: () => set('ram', '+=', times(BALANCE.dnaRamPerLevel, level)) },
    replicate: {
        params: ['level'],
        body: () => set('copy chance', '=', times(BALANCE.replicateChancePerLevel, level)),
    },
    natural_select: {
        params: ['level'],
        body: () =>
            set(
                'good odds',
                '=',
                plus(0.5, times(0.5, result('min', [1, times(BALANCE.naturalSelectPerLevel, level)]))),
            ),
    },
    neural_link: {
        params: ['level'],
        body: () => set('click bonus', '=', times(BALANCE.neuralLinkPerLevel, level, variable('income'))),
    },
    dyson_sphere: { params: ['level'], body: () => speedUp(factor(BALANCE.dysonSpeedPerLevel)) },
    simulate: {
        params: ['universe', 'level'],
        body: () => answer(result('pow', [BALANCE.simulateGainFactor, level])),
        live: simulationFactor,
    },
    rewrite_const: { params: ['data', 'level'], body: () => set('rewrites', '=', level) },
};

/** Multipliers of the speed-ups, for their comment: the same factors cyclesPerSecond applies. */
const SPEED_LIVE: Partial<Record<UpgradeId, number>> = {
    data_read: BALANCE.dataReadPerLevel,
    gpu_cluster: BALANCE.gpuSpeedPerLevel,
    dyson_sphere: BALANCE.dysonSpeedPerLevel,
};

function liveValue(state: GameState, id: UpgradeId): number | undefined {
    const perLevel = SPEED_LIVE[id];
    return perLevel === undefined ? DEFINITIONS[id]?.live?.(state) : 1 + perLevel * state.upgrades[id];
}

const multiplier = (value: number): string => `x${trim(value)}`;

/** Adds the live multiplier as a comment closing the line that answers it. */
function withNote(body: Construct[], value: number | undefined): Construct[] {
    if (value === undefined) {
        return body;
    }
    const last = body.at(-1);
    return last ? [...body.slice(0, -1), { ...last, note: multiplier(value) }] : body;
}

function definition(state: GameState, id: UpgradeId): Construct {
    const def = DEFINITIONS[id];
    const { name } = scriptCall(state, id);
    return {
        kind: 'function',
        name,
        params: def?.params ?? [],
        returns: def?.body(state).at(-1)?.kind === 'return',
        body: withNote(def?.body(state) ?? [], liveValue(state, id)),
        upgrade: id,
    };
}

/** The function a folded call of the main script stands for: the calls of its instructions, with levels. */
function foldedDefinition(state: GameState, slot: Slot, item: SlotCall): Construct {
    const folds = item.folds ?? [];
    const calls = folds.map((id) => scriptCall(state, id));
    if (slot === 'gain') {
        const [first, ...rest] = calls.map(({ name, args }) => result(name, args));
        const product = rest.length > 0 && first ? times(first, ...rest) : (first ?? 1);
        const value = folds.reduce((total, id) => total * (liveValue(state, id) ?? 1), 1);
        return {
            kind: 'function',
            name: item.name,
            returns: true,
            body: [{ kind: 'return', value: product, note: multiplier(value) }],
            folds,
        };
    }
    return { kind: 'function', name: item.name, body: calls.map(({ name, args }) => call(name, args)), folds };
}

/** Instructions that have a definition: the slot calls, and `cache()` and `grover()` of the `if` rolls. */
const DEFINED = UPGRADE_IDS.filter((id) => id in DEFINITIONS);

/**
 * The library file: one section per era, with the function of each folded call first, then the
 * definition of every instruction installed. The main script calls them with their level.
 */
export function libraryConstructs(state: GameState, fmt: Formatter): Construct[] {
    const out: Construct[] = [comment(fmt.t('script.libraryComment'))];
    const folded = (['gain', 'speed', 'background'] as const).flatMap((slot) =>
        slotCalls(state, slot)
            .filter((item) => item.folds)
            .map((item) => ({ slot, item })),
    );
    for (const era of ERA_IDS) {
        const wrappers = folded.filter(({ item }) => item.folds && UPGRADES[item.folds[0] as UpgradeId].era === era);
        const defined = DEFINED.filter((id) => UPGRADES[id].era === era && state.upgrades[id] > 0);
        if (wrappers.length === 0 && defined.length === 0) {
            continue;
        }
        out.push(blank(), comment(fmt.t('shop.eraTitle', { era, name: fmt.t(`era.${era}.short`) })));
        const functions = [
            ...wrappers.map(({ slot, item }) => foldedDefinition(state, slot, item)),
            ...defined.map((id) => definition(state, id)),
        ];
        for (const [index, item] of functions.entries()) {
            out.push(...(index > 0 ? [blank()] : []), item);
        }
    }
    if (out.length === 1) {
        out.push(comment(fmt.t('script.libraryEmpty')));
    }
    return out;
}
