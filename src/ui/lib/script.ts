import { ERAS } from '../../core/data/eras';
import {
    callsPerCycle,
    critChance,
    critMultiplier,
    currentEra,
    cyclesPerSecond,
    gainMultiplier,
    quantumChance,
    ramMax,
    ramUsed,
    sleepMs,
    threadFactor,
} from '../../core/formulas';
import type { GameState, UpgradeId } from '../../core/types';
import type { Formatter } from './formatter';

export type TokenKind = 'keyword' | 'function' | 'variable' | 'number' | 'string' | 'comment' | 'operator' | 'plain';

export interface Token {
    kind: TokenKind;
    text: string;
}

export interface ScriptLine {
    tokens: Token[];
    indent: number;
    /** Instruction this line comes from, to highlight it when bought. */
    upgrade?: UpgradeId;
    /** The `run();` line the player clicks. */
    runnable?: boolean;
}

const KEYWORDS = new Set([
    'let',
    'const',
    'function',
    'while',
    'for',
    'if',
    'try',
    'catch',
    'import',
    'from',
    'true',
    'return',
]);

const TOKEN_PATTERN = /(\/\/.*$)|('[^']*')|(\d+(?:\.\d+)?)|([A-Za-z_]\w*)(\s*\()?|(\s+)|(.)/g;

/** Small JavaScript-ish tokenizer: enough to colour the generated script, not a parser. */
export function tokenize(source: string): Token[] {
    const tokens: Token[] = [];
    for (const match of source.matchAll(TOKEN_PATTERN)) {
        const [, comment, string, number, word, call, space, other] = match;
        if (comment) {
            tokens.push({ kind: 'comment', text: comment });
        } else if (string) {
            tokens.push({ kind: 'string', text: string });
        } else if (number) {
            tokens.push({ kind: 'number', text: number });
        } else if (word) {
            const kind = KEYWORDS.has(word) ? 'keyword' : call ? 'function' : 'variable';
            tokens.push({ kind, text: word });
            if (call) {
                tokens.push({ kind: 'plain', text: call });
            }
        } else if (space) {
            tokens.push({ kind: 'plain', text: space });
        } else if (other) {
            tokens.push({ kind: 'operator', text: other });
        }
    }
    return tokens;
}

function trim(value: number, digits = 2): string {
    return String(Number(value.toFixed(digits)));
}

/** Builds the player's script from the instructions installed, as the code view of the game. */
export function buildScript(state: GameState, fmt: Formatter): ScriptLine[] {
    const lines: ScriptLine[] = [];
    const has = (id: UpgradeId) => state.upgrades[id] > 0;
    const add = (source: string, indent = 0, upgrade?: UpgradeId, runnable = false) => {
        const line: ScriptLine = { tokens: tokenize(source), indent };
        if (upgrade) {
            line.upgrade = upgrade;
        }
        if (runnable) {
            line.runnable = true;
        }
        lines.push(line);
    };

    const ram = `${ramUsed(state)}/${ramMax(state)} ${ERAS[currentEra(state)].ramUnit}`;
    add(`// ${fmt.t('script.speedComment', { speed: trim(cyclesPerSecond(state), 1), ram })}`);
    if (state.skills.auto_patcher > 0) {
        add("import { AutoPatcher } from 'core-utils';");
    }
    add(`let x = ${state.upgrades.var_x};`, 0, 'var_x');
    if (has('var_mult')) {
        add(`let mult = ${trim(gainMultiplier(state))};`, 0, 'var_mult');
    }
    if (has('if_crit')) {
        add(`let critChance = ${trim(critChance(state))};`, 0, 'if_crit');
    }
    if (has('cache_layer')) {
        add(`cache(${critMultiplier(state)});`, 0, 'cache_layer');
    }
    if (has('multi_thread')) {
        add(`multiThread(${1 + state.upgrades.multi_thread});`, 0, 'multi_thread');
    }
    if (has('load_balancer')) {
        add(`loadBalancer(${trim(threadFactor(state), 1)});`, 0, 'load_balancer');
    }
    if (has('cloud_workers')) {
        add(`spawnWorkers(${state.upgrades.cloud_workers});`, 0, 'cloud_workers');
    }
    if (has('entangle')) {
        add(`entangle(${state.upgrades.entangle}); // +${state.upgrades.entangle} qubits/s`, 0, 'entangle');
    }
    if (has('qubit_gate')) {
        add(`qubitGate(${state.upgrades.qubit_gate});`, 0, 'qubit_gate');
    }
    if (has('ai_optimizer')) {
        add('aiOptimizer();', 0, 'ai_optimizer');
    }

    add('');
    add('function earn() {', 0, 'func_compress');
    add(has('var_mult') ? 'let gain = x * mult;' : 'let gain = x;', 1);
    if (has('if_crit')) {
        add(`if (rand() < critChance) gain *= ${critMultiplier(state)};`, 1, 'if_crit');
    }
    if (has('quantum_sup')) {
        add(`if (superposition(${trim(quantumChance(state))})) gain *= 1000;`, 1, 'quantum_sup');
    }
    add('money += gain;', 1);
    add('}');

    if (has('while_loop')) {
        add('');
        const indent = has('try_catch') ? 1 : 0;
        if (indent) {
            add('try {', 0, 'try_catch');
        }
        add('while (true) {', indent, 'while_loop');
        const calls = callsPerCycle(state);
        add(calls > 1 ? `for (let i = 0; i < ${calls}; i++) earn();` : 'earn();', indent + 1, 'func_compress');
        add(`sleep(${trim(sleepMs(state), sleepMs(state) < 10 ? 2 : 0)});`, indent + 1, 'sleep_time');
        add('}', indent);
        if (indent) {
            add('} catch (e) { patch(e); }', 0, 'try_catch');
        }
    }
    add('');
    add(`run(); // ${fmt.t('script.runHint')}`, 0, 'manual_run', true);
    return lines;
}
