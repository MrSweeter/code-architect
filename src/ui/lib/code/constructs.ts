import type { UpgradeId } from '../../../core/types';

/**
 * The script described once, without a language: about a dozen constructs that each code language
 * renders in its own syntax (see plan/CODE_LANGUAGES.md, "Rendering model").
 */

/** A value: a number, a literal kept as written (`[niv]`), a variable, a product or a sum, or a call's result. */
export type Value =
    number | string | { name: string } | { times: Value[] } | { plus: Value[] } | { call: string; args: Value[] };

/** A test an `if` makes: a random roll against a probability, or a call that answers yes or no. */
export type Condition = { chance: Value } | { test: string; args: Value[] };

interface Common {
    /** Instruction this construct comes from, to highlight it when bought and grey it on a 404. */
    upgrade?: UpgradeId;
    /** Instructions of a past era that this one call stands for, to highlight and grey it with them. */
    folds?: UpgradeId[];
    /** Comment closing the first line, in the language's comment style. */
    note?: string;
}

export type Construct = Common &
    (
        | { kind: 'comment'; text: string }
        | { kind: 'blank' }
        | { kind: 'declaration'; name: string; value: Value }
        | { kind: 'assignment'; name: string; op: '=' | '*=' | '+='; value: Value }
        | { kind: 'call'; name: string; args: Value[] }
        | { kind: 'function'; name: string; body: Construct[]; params?: string[]; returns?: boolean }
        | { kind: 'return'; value: Value }
        | { kind: 'loop'; body: Construct[]; variant?: 'goto' }
        | { kind: 'counted'; times: number; body: Construct[] }
        | { kind: 'sleep'; ms: number | string }
        | { kind: 'if'; condition: Condition; effect?: Construct }
        | { kind: 'trycatch'; body: Construct[]; handler: Construct }
        | { kind: 'import'; pkg: string }
        | { kind: 'print'; text: string }
    );

export type ConstructKind = Construct['kind'];
export type ConstructOf<K extends ConstructKind> = Extract<Construct, { kind: K }>;

export const variable = (name: string): Value => ({ name });
export const result = (call: string, args: Value[] = []): Value => ({ call, args });
export const times = (...parts: Value[]): Value => ({ times: parts });
export const plus = (...parts: Value[]): Value => ({ plus: parts });

export const comment = (text: string): Construct => ({ kind: 'comment', text });
export const blank = (): Construct => ({ kind: 'blank' });
export const call = (name: string, args: Value[] = [], upgrade?: UpgradeId, note?: string): Construct => ({
    kind: 'call',
    name,
    args,
    ...(upgrade && { upgrade }),
    ...(note && { note }),
});

/** Instructions that become a plain call in the script and in the shop: name and shop arguments. */
export const CALLS: Partial<Record<UpgradeId, { name: string; args: Value[] }>> = {
    printf_x: { name: 'printf', args: ['x'] },
    fork_proc: { name: 'fork', args: [] },
    goto_loop: { name: 'goto loop', args: [] },
    gosub: { name: 'earn', args: [] },
    peek_poke: { name: 'poke', args: ['[addr]', '[val]'] },
    data_read: { name: 'read data', args: [] },
    html_page: { name: 'html page', args: [] },
    marquee: { name: 'marquee', args: [] },
    hit_counter: { name: 'hit counter', args: [] },
    cgi_form: { name: 'cgi form', args: [] },
    publish_pkg: { name: 'publish', args: [] },
    pull_request: { name: 'merge', args: ['PR #[niv]'] },
    ci_pipeline: { name: 'pipeline', args: [] },
    multi_thread: { name: 'multi thread', args: ['[niv]'] },
    cloud_workers: { name: 'spawn workers', args: ['[niv]'] },
    cache_layer: { name: 'cache', args: [] },
    load_balancer: { name: 'load balancer', args: [] },
    gpu_cluster: { name: 'gpu cluster', args: ['[niv]'] },
    neural_net: { name: 'train', args: ['[niv]'] },
    ai_optimizer: { name: 'ai optimizer', args: [] },
    fine_tune: { name: 'fine tune', args: ['[niv]'] },
    entangle: { name: 'entangle', args: [] },
    qubit_gate: { name: 'qubit gate', args: ['[niv]'] },
    grover: { name: 'grover', args: ['[niv]'] },
    dna_store: { name: 'encode', args: ['ATCG'] },
    replicate: { name: 'replicate', args: [] },
    natural_select: { name: 'select', args: [] },
    neural_link: { name: 'neural link', args: [] },
    dyson_sphere: { name: 'dyson sphere', args: [] },
    simulate: { name: 'simulate', args: ['universe'] },
    rewrite_const: { name: 'edit', args: ['gameData'] },
};

/**
 * The instruction as the shop and the console name it, with `[niv]`-style placeholders: the reference
 * pseudo-code of the design document, as constructs. A language without that construct renders a call.
 */
export function signatureOf(id: UpgradeId): Construct {
    switch (id) {
        case 'manual_run':
            return call('run');
        case 'var_x':
            return { kind: 'declaration', name: 'x', value: '[niv]' };
        case 'define_k':
            return { kind: 'declaration', name: 'K', value: '[niv]' };
        case 'var_mult':
            return { kind: 'declaration', name: 'mult', value: '[niv]' };
        case 'while_loop':
            return { kind: 'loop', body: [] };
        case 'goto_loop':
            return { kind: 'loop', body: [], variant: 'goto' };
        case 'sleep_time':
            return { kind: 'sleep', ms: '[ms]' };
        case 'if_crit':
            return { kind: 'if', condition: { chance: '[%]' } };
        case 'quantum_sup':
            return { kind: 'if', condition: { test: 'superposition', args: [] } };
        case 'func_compress':
            return { kind: 'function', name: 'earn', body: [] };
        case 'try_catch':
            return { kind: 'trycatch', body: [], handler: call('patch', [variable('e')]) };
        case 'import_lib':
            return { kind: 'import', pkg: '[pkg]' };
        default: {
            const def = CALLS[id];
            return call(def?.name ?? id, def?.args ?? []);
        }
    }
}
