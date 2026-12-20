import { ERAS } from '../../core/data/eras';
import { MAJORS_PER_CYCLE } from '../../core/engine/release';
import {
    callsPerCycle,
    critChance,
    critMultiplier,
    currentEra,
    cyclesPerSecond,
    disabledUpgrade,
    gainMultiplier,
    quantumChance,
    ramMax,
    ramUsed,
    sleepMs,
    threadFactor,
    varXBoost,
} from '../../core/formulas';
import { type CodeLanguageId, type GameState, UPGRADE_IDS, type UpgradeId } from '../../core/types';
import { blank, CALLS, type Construct, call, comment, type Value, variable } from './code/constructs';
import { CODE_LANGUAGES } from './code/languages';
import { renderConstructs, runLine, trailingComment } from './code/render';
import { type Token, tokenize as tokenizeSource } from './code/tokenize';
import type { Formatter } from './formatter';

export type { Token, TokenKind } from './code/tokenize';

export interface ScriptLine {
    tokens: Token[];
    indent: number;
    /** Instruction this line comes from, to highlight it when bought. */
    upgrade?: UpgradeId;
    /** The run line the player clicks. */
    runnable?: boolean;
    /** The instruction is disabled by a 404: the line is greyed out. */
    disabled?: boolean;
}

/** A probability to the tenth of a percent (crits step by 0.5 %), two significant digits when smaller. */
function chance(value: number): number {
    return value > 0 && value < 0.01 ? Number(value.toPrecision(2)) : Number(value.toFixed(3));
}

function trim(value: number, digits = 2): string {
    return String(Number(value.toFixed(digits)));
}

/** A product of factors, or the first factor alone. */
function gainProduct([first, ...rest]: [Value, ...Value[]]): Value {
    return rest.length > 0 ? { times: [first, ...rest] } : first;
}

/** Arguments a call takes in the script, from the instruction's level and effect. */
const SCRIPT_ARGS: Partial<Record<UpgradeId, (state: GameState) => Value[]>> = {
    cache_layer: (state) => [critMultiplier(state)],
    multi_thread: (state) => [1 + state.upgrades.multi_thread],
    load_balancer: (state) => [Number(trim(threadFactor(state), 1))],
    ai_optimizer: () => [],
    entangle: (state) => [state.upgrades.entangle],
};

/** Placeholders of the shop signature take the instruction's level; the other arguments stay as written. */
function scriptArgs(id: UpgradeId, shopArgs: Value[], level: number): Value[] {
    if (id === 'peek_poke') {
        return ['0x0400', level];
    }
    return shopArgs.map((arg) => (typeof arg === 'string' && arg.includes('[niv]') ? level : arg));
}

/** The calls of the script, in the order the eras bring them. */
const CALL_IDS = UPGRADE_IDS.filter((id) => id in CALLS);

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
        out.push({ kind: 'import', pkg: 'open_lib', upgrade: 'import_lib' });
    }
    out.push({ kind: 'declaration', name: 'x', value: state.upgrades.var_x, upgrade: 'var_x' });
    const boost = varXBoost(state);
    if (boost > 1) {
        out.push({ kind: 'declaration', name: 'boost', value: Number(trim(boost)), upgrade: 'var_x' });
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
        out.push({
            kind: 'declaration',
            name: 'luck',
            value: chance(critChance(state)),
            upgrade: 'if_crit',
        });
    }
    for (const id of CALL_IDS) {
        const def = CALLS[id];
        if (def && has(id)) {
            const args = SCRIPT_ARGS[id]?.(state) ?? scriptArgs(id, def.args, state.upgrades[id]);
            const note =
                id === 'entangle' ? fmt.t('script.qubitsComment', { count: state.upgrades.entangle }) : undefined;
            out.push(call(def.name, args, id, note));
        }
    }

    const body: Construct[] = [
        {
            kind: 'declaration',
            name: 'gain',
            value: gainProduct([
                variable('x'),
                ...(boost > 1 ? [variable('boost')] : []),
                ...(has('var_mult') ? [variable('mult')] : []),
            ]),
        },
    ];
    if (has('if_crit')) {
        body.push({
            kind: 'if',
            condition: { chance: variable('luck') },
            effect: { kind: 'assignment', name: 'gain', op: '*=', value: critMultiplier(state) },
            upgrade: 'if_crit',
        });
    }
    if (has('quantum_sup')) {
        body.push({
            kind: 'if',
            condition: { test: 'superposition', args: [chance(quantumChance(state))] },
            effect: { kind: 'assignment', name: 'gain', op: '*=', value: 1000 },
            upgrade: 'quantum_sup',
        });
    }
    body.push({ kind: 'assignment', name: 'money', op: '+=', value: variable('gain') });
    out.push(blank(), { kind: 'function', name: 'earn', body, upgrade: 'func_compress' });

    if (has('while_loop')) {
        const calls = callsPerCycle(state);
        const earn: Construct =
            calls > 1
                ? { kind: 'counted', times: calls, body: [call('earn')], upgrade: 'func_compress' }
                : call('earn', [], 'func_compress');
        const loop: Construct = {
            kind: 'loop',
            body: [
                earn,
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
    const disabled = disabledUpgrade(state);
    const lines = renderConstructs(scriptConstructs(state, fmt), def, fmt.locale);
    lines.push(
        { text: '', indent: 0 },
        {
            text: `${runLine(def, fmt.locale)} ${trailingComment(def, fmt.locale, fmt.t('script.runHint'))}`,
            indent: 0,
            upgrade: 'manual_run',
            runnable: true,
        },
    );
    return (def.finalize ? def.finalize(lines) : lines).map((item) => {
        const result: ScriptLine = { tokens: tokenizeSource(item.text, def, fmt.locale), indent: item.indent };
        if (item.upgrade) {
            result.upgrade = item.upgrade;
            if (item.upgrade === disabled) {
                result.disabled = true;
            }
        }
        if (item.runnable) {
            result.runnable = true;
        }
        return result;
    });
}
