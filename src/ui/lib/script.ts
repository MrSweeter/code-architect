import { ERAS } from '../../core/data/eras';
import { UPGRADES } from '../../core/data/upgrades';
import { MAJORS_PER_CYCLE } from '../../core/engine/release';
import {
    callsPerCycle,
    critChance,
    critMultiplier,
    currentEra,
    cyclesPerClick,
    cyclesPerSecond,
    defineGain,
    disabledUpgrade,
    gainMultiplier,
    quantumChance,
    quantumMultiplier,
    ramMax,
    ramUsed,
    sleepMs,
    varXBoost,
} from '../../core/formulas';
import { type CodeLanguageId, type EraId, type GameState, UPGRADE_IDS, type UpgradeId } from '../../core/types';
import {
    blank,
    CALLS,
    type Construct,
    call,
    comment,
    plus,
    result,
    times,
    type Value,
    variable,
} from './code/constructs';
import { CODE_LANGUAGES } from './code/languages';
import { renderConstructs, runLine, trailingComment } from './code/render';
import { type Token, tokenize as tokenizeSource } from './code/tokenize';
import type { Line, TokenProfile } from './code/types';
import type { Formatter } from './formatter';

export type { Token, TokenKind } from './code/tokenize';

export interface ScriptLine {
    tokens: Token[];
    indent: number;
    /** Instruction this line comes from, to highlight it when bought. */
    upgrade?: UpgradeId;
    /** The run line the player clicks. */
    runnable?: boolean;
    /** Instructions of a past era folded into this line. */
    folds?: UpgradeId[];
    /** The instruction is disabled by a 404: the line is greyed out. */
    disabled?: boolean;
}

/** A probability to the tenth of a percent (crits step by 0.5 %), two significant digits when smaller. */
function chance(value: number): number {
    return value > 0 && value < 0.01 ? Number(value.toPrecision(2)) : Number(value.toFixed(3));
}

export function trim(value: number, digits = 2): string {
    return String(Number(value.toFixed(digits)));
}

/** The base gain as the script writes it: `x`, times `boost` past a milestone, plus `K` once defined. */
function baseValue(boosted: boolean, defined: boolean): Value {
    const x = boosted ? times(variable('x'), variable('boost')) : variable('x');
    return defined ? plus(x, variable('K')) : x;
}

/** A product of factors, or the first factor alone. */
function gainProduct([first, ...rest]: [Value, ...Value[]]): Value {
    return rest.length > 0 ? { times: [first, ...rest] } : first;
}

/**
 * Where an instruction acts in the script, after formulas.ts: a factor of `earn()`'s gain, a step of the
 * loop that speeds it up, or a job started before the loop. The other instructions are the script's own
 * structure (`x`, `mult`, the `if` rolls, `earn()`, the loop) and are written where they belong.
 */
export type Slot = 'gain' | 'speed' | 'background';

export const SLOTS: Partial<Record<UpgradeId, Slot>> = {
    goto_loop: 'gain',
    peek_poke: 'gain',
    hit_counter: 'gain',
    pull_request: 'gain',
    multi_thread: 'gain',
    cloud_workers: 'gain',
    load_balancer: 'gain',
    neural_net: 'gain',
    qubit_gate: 'gain',
    simulate: 'gain',
    data_read: 'speed',
    gpu_cluster: 'speed',
    dyson_sphere: 'speed',
    html_page: 'background',
    marquee: 'background',
    fork_proc: 'background',
    cgi_form: 'background',
    publish_pkg: 'background',
    ci_pipeline: 'background',
    ai_optimizer: 'background',
    fine_tune: 'background',
    entangle: 'background',
    dna_store: 'background',
    replicate: 'background',
    natural_select: 'background',
    neural_link: 'background',
    rewrite_const: 'background',
};

/** A factor of the gain reads better named after what it does than after its shop signature (`GOTO 10`). */
const SCRIPT_NAMES: Partial<Record<UpgradeId, string>> = {
    goto_loop: 'momentum',
};

/** Arguments that say more than the level: threads running, the POKE address. */
const SCRIPT_ARGS: Partial<Record<UpgradeId, (state: GameState) => Value[]>> = {
    peek_poke: (state) => ['0x0400', state.upgrades.peek_poke],
    multi_thread: (state) => [1 + state.upgrades.multi_thread],
};

/**
 * The level as the call's argument: in place of the shop's `[niv]`, or after the shop's arguments.
 * A one-shot instruction has no level worth showing.
 */
function scriptArgs(state: GameState, id: UpgradeId, shopArgs: Value[]): Value[] {
    const special = SCRIPT_ARGS[id];
    if (special) {
        return special(state);
    }
    const level = state.upgrades[id];
    if (shopArgs.some((arg) => typeof arg === 'string' && arg.includes('[niv]'))) {
        return shopArgs.map((arg) => (typeof arg === 'string' && arg.includes('[niv]') ? level : arg));
    }
    return UPGRADES[id].maxLevel === 1 ? shopArgs : [...shopArgs, level];
}

/** The instruction as a call of the script: its name and arguments with the current level. */
export function scriptCall(state: GameState, id: UpgradeId): { name: string; args: Value[] } {
    const def = CALLS[id];
    return { name: SCRIPT_NAMES[id] ?? def?.name ?? id, args: scriptArgs(state, id, def?.args ?? []) };
}

/** The instructions of a slot that are installed, in the order the eras bring them. */
function installed(state: GameState, slot: Slot): UpgradeId[] {
    return UPGRADE_IDS.filter((id) => SLOTS[id] === slot && state.upgrades[id] > 0);
}

/**
 * Name of a past era once its instructions are folded. Eras 1 and 4 bring mostly the script's structure,
 * which never folds; Era 1's one job, `fork()`, stays on its own line. A name cannot start with a digit, hence `micro` for the 8-bit era.
 */
const ERA_MODULES: Partial<Record<EraId, string>> = {
    2: 'micro',
    3: 'web',
    5: 'oss',
    6: 'cloud',
    7: 'ai',
    8: 'quantum',
    9: 'organic',
    10: 'cosmic',
};

const FOLD_SUFFIX: Record<Slot, string> = { gain: 'boost', speed: 'speed', background: 'jobs' };

export interface SlotCall {
    name: string;
    args: Value[];
    upgrade?: UpgradeId;
    folds?: UpgradeId[];
}

/**
 * The calls of a slot: the current era's instructions one by one, with their level, and each past era
 * folded into one call (`web_jobs()`), so the script stays short in the late eras.
 */
export function slotCalls(state: GameState, slot: Slot): SlotCall[] {
    const era = currentEra(state);
    const out: SlotCall[] = [];
    const folded = new Map<EraId, UpgradeId[]>();
    for (const id of installed(state, slot)) {
        const from = UPGRADES[id].era;
        const module = ERA_MODULES[from];
        if (from < era && module) {
            const group = folded.get(from);
            if (group) {
                group.push(id);
            } else {
                const folds = [id];
                folded.set(from, folds);
                out.push({ name: `${module} ${FOLD_SUFFIX[slot]}`, args: [], folds });
            }
        } else {
            out.push({ ...scriptCall(state, id), upgrade: id });
        }
    }
    return out;
}

/** A call construct of a slot, tagged with its instruction or with the instructions it folds. */
function slotConstruct(item: SlotCall, construct: Construct): Construct {
    return { ...construct, ...(item.upgrade && { upgrade: item.upgrade }), ...(item.folds && { folds: item.folds }) };
}

/** The script as constructs, independent of the language that will show it. */
export function scriptConstructs(state: GameState, fmt: Formatter): Construct[] {
    const has = (id: UpgradeId) => state.upgrades[id] > 0;
    const out: Construct[] = [];
    const ram = `${ramUsed(state)}/${ramMax(state)} ${ERAS[currentEra(state)].ramUnit}`;
    if (state.ngPlus > 0) {
        const version = `v${MAJORS_PER_CYCLE * state.ngPlus}.0.0`;
        out.push(comment(`${version} — Hello, World`));
    }
    out.push(comment(fmt.t('script.speedComment', { speed: trim(cyclesPerSecond(state), 1), ram })));
    if (state.skills.auto_patcher > 0) {
        out.push({ kind: 'import', pkg: 'auto_patcher' });
    }
    if (has('import_lib')) {
        out.push({
            kind: 'import',
            pkg: 'open_lib',
            upgrade: 'import_lib',
            note: fmt.t('script.packagesComment', { count: state.upgrades.import_lib }),
        });
    }
    out.push({ kind: 'declaration', name: 'x', value: state.upgrades.var_x, upgrade: 'var_x' });
    const boost = varXBoost(state);
    if (boost > 1) {
        out.push({ kind: 'declaration', name: 'boost', value: Number(trim(boost)), upgrade: 'var_x' });
    }
    if (has('define_k')) {
        out.push({ kind: 'declaration', name: 'K', value: defineGain(state), upgrade: 'define_k' });
    }
    if (has('var_mult')) {
        out.push({
            kind: 'declaration',
            name: 'mult',
            value: Number(trim(gainMultiplier(state))),
            upgrade: 'var_mult',
        });
    }
    if (has('if_crit')) {
        out.push({ kind: 'declaration', name: 'luck', value: chance(critChance(state)), upgrade: 'if_crit' });
    }
    if (has('if_crit') && has('cache_layer')) {
        out.push({
            kind: 'declaration',
            name: 'crit',
            value: result('cache', [state.upgrades.cache_layer]),
            upgrade: 'cache_layer',
        });
    }
    if (has('quantum_sup') && has('grover')) {
        out.push({
            kind: 'declaration',
            name: 'jackpot',
            value: result('grover', [state.upgrades.grover]),
            upgrade: 'grover',
        });
    }

    const body: Construct[] = [
        {
            kind: 'declaration',
            name: 'gain',
            value: gainProduct([baseValue(boost > 1, has('define_k')), ...(has('var_mult') ? [variable('mult')] : [])]),
        },
    ];
    for (const item of slotCalls(state, 'gain')) {
        body.push(
            slotConstruct(item, { kind: 'assignment', name: 'gain', op: '*=', value: result(item.name, item.args) }),
        );
    }
    if (has('if_crit')) {
        body.push({
            kind: 'if',
            condition: { chance: variable('luck') },
            effect: {
                kind: 'assignment',
                name: 'gain',
                op: '*=',
                value: has('cache_layer') ? variable('crit') : critMultiplier(state),
            },
            upgrade: 'if_crit',
        });
    }
    if (has('quantum_sup')) {
        body.push({
            kind: 'if',
            condition: { test: 'superposition', args: [chance(quantumChance(state))] },
            effect: {
                kind: 'assignment',
                name: 'gain',
                op: '*=',
                value: has('grover') ? variable('jackpot') : quantumMultiplier(state),
            },
            upgrade: 'quantum_sup',
        });
    }
    body.push({ kind: 'assignment', name: 'money', op: '+=', value: variable('gain') });
    out.push(blank(), { kind: 'function', name: 'earn', body, upgrade: 'func_compress' });

    if (has('gosub')) {
        out.push(blank(), {
            kind: 'function',
            name: 'run',
            body: [{ kind: 'counted', times: cyclesPerClick(state), body: [call('earn')] }],
            upgrade: 'gosub',
        });
    }

    const jobs = slotCalls(state, 'background');
    if (jobs.length > 0) {
        out.push(blank());
        for (const item of jobs) {
            const note =
                item.upgrade === 'entangle'
                    ? fmt.t('script.qubitsComment', { count: state.upgrades.entangle })
                    : undefined;
            out.push(slotConstruct(item, call(item.name, item.args, undefined, note)));
        }
    }

    if (has('while_loop')) {
        const calls = callsPerCycle(state);
        const earn: Construct =
            calls > 1
                ? { kind: 'counted', times: calls, body: [call('earn')], upgrade: 'func_compress' }
                : call('earn', [], 'func_compress');
        const speed = slotCalls(state, 'speed').map((item) => slotConstruct(item, call(item.name, item.args)));
        const loop: Construct = {
            kind: 'loop',
            body: [
                earn,
                ...speed,
                { kind: 'sleep', ms: Number(trim(sleepMs(state), sleepMs(state) < 10 ? 2 : 0)), upgrade: 'sleep_time' },
            ],
            upgrade: 'while_loop',
        };
        out.push(
            blank(),
            has('try_catch')
                ? { kind: 'trycatch', body: [loop], handler: call('patch', [variable('e')]), upgrade: 'try_catch' }
                : loop,
        );
    }
    return out;
}

/**
 * Builds the player's script from the instructions installed, written in the chosen code language.
 * The language only changes how it reads: the numbers come from the game state.
 */
export function buildScript(state: GameState, fmt: Formatter, language: CodeLanguageId): ScriptLine[] {
    const def = CODE_LANGUAGES[language];
    const lines = renderConstructs(scriptConstructs(state, fmt), def, fmt.locale);
    lines.push({ text: '', indent: 0 });
    if (state.upgrades.printf_x > 0) {
        // printf(x) prints what each click earns: it sits right above the run line it pays.
        lines.push(...renderConstructs([call('printf', [variable('x')], 'printf_x')], def, fmt.locale));
    }
    const runHint = fmt.t(state.critical ? 'incident.heldButton' : 'script.runHint');
    lines.push({
        text: `${runLine(def, fmt.locale)} ${trailingComment(def, fmt.locale, runHint)}`,
        indent: 0,
        upgrade: 'manual_run',
        runnable: true,
    });
    return toScriptLines(state, fmt, def, def.finalize ? def.finalize(lines, 'main') : lines);
}

/** Rendered lines of a file, coloured as code or as a file format, and greyed where a 404 strikes. */
export function toScriptLines(state: GameState, fmt: Formatter, profile: TokenProfile, lines: Line[]): ScriptLine[] {
    const disabled = disabledUpgrade(state);
    return lines.map((item) => {
        const out: ScriptLine = { tokens: tokenizeSource(item.text, profile, fmt.locale), indent: item.indent };
        if (item.upgrade) {
            out.upgrade = item.upgrade;
        }
        if (item.folds) {
            out.folds = item.folds;
        }
        if (disabled && (item.upgrade === disabled || item.folds?.includes(disabled))) {
            out.disabled = true;
        }
        if (item.runnable) {
            out.runnable = true;
        }
        return out;
    });
}
