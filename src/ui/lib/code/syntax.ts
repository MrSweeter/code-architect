import type { Construct, ConstructOf, Value } from './constructs';
import type { Line, RenderContext, Renderer } from './types';

export const line = (text: string, indent = 0): Line => ({ text, indent });

/** Indents lines in place; they are fresh objects owned by the render that made them. */
export function nest(lines: Line[], by = 1): Line[] {
    for (const item of lines) {
        item.indent += by;
    }
    return lines;
}

export const block = (head: string, body: Line[], foot: string): Line[] => [line(head), ...nest(body), line(foot)];

export const msText = (ms: number | string): string => String(ms);

export function seconds(ms: number | string): string {
    return typeof ms === 'number' ? String(Number((ms / 1000).toFixed(6))) : `${ms} / 1000`;
}

export const isNumber = (value: Value): value is number => typeof value === 'number';

/** A chance as a percentage: `5` for 0.05, the value itself when it is a placeholder or a variable. */
export function percent(value: Value, x: RenderContext): string {
    return typeof value === 'number' ? String(Number((value * 100).toFixed(2))) : x.value(value);
}

/** A chance as it reads in a block head: `5%`, or the placeholder or variable as it is. */
export const percentText = (value: Value, x: RenderContext): string =>
    typeof value === 'number' ? `${percent(value, x)}%` : x.value(value);

export const stripSemi = (text: string): string => text.replace(/;$/, '');

export const isFloatDeclaration = (construct: ConstructOf<'declaration'>): boolean => construct.name !== 'x';

export function conditionOf(construct: ConstructOf<'if'>, x: RenderContext, chance: (p: string, raw: Value) => string) {
    const { condition } = construct;
    if ('chance' in condition) {
        return chance(x.value(condition.chance), condition.chance);
    }
    return `${x.name(condition.test)}(${condition.args.map((arg) => x.value(arg)).join(', ')})`;
}

export interface BraceOptions {
    semi: string;
    decl: (name: string, value: string, construct: ConstructOf<'declaration'>) => string;
    assign?: (name: string, op: string, value: string) => string;
    /** Head of a function; `params` are already written as variables, `returns` when it answers a number. */
    func: (name: string, params: string[], returns: boolean) => string;
    loop: string;
    gotoLoop?: string;
    counted: (times: number) => string;
    sleep: (ms: number | string) => string;
    import: (pkg: string) => string;
    print: (text: string) => string;
    chance: (p: string, raw: Value) => string;
    /** `if cond { stmt }` (Go, Rust, Q#) instead of `if (cond) stmt`. */
    bareIf?: boolean;
    /** Loop bodies always take braces (Perl). */
    braceBody?: boolean;
    /** `stmt if cond;` (Perl). */
    postfixIf?: boolean;
    tryHead?: string;
    tryFoot?: (handler: string) => string;
    loopFoot?: string;
    /** Folds the sleep of a loop into the loop itself, as `setInterval` does. */
    hoistSleep?: { head: string; foot: (ms: number | string) => string };
}

/** Renderer shared by the languages that write blocks with braces. */
export function braceRenderer(o: BraceOptions): Renderer {
    const call = (c: ConstructOf<'call'>, x: RenderContext) =>
        `${x.name(c.name)}(${c.args.map((arg) => x.value(arg)).join(', ')})${o.semi}`;
    const inlineOrBlock = (head: string, body: Line[]): Line[] => {
        const only = body[0];
        if (body.length === 1 && only && only.indent === 0) {
            return [line(o.bareIf || o.braceBody ? `${head} { ${only.text} }` : `${head} ${only.text}`)];
        }
        return block(`${head} {`, body, '}');
    };
    return {
        comment: (c, x) => [line(x.comment(c.text))],
        blank: () => [line('')],
        declaration: (c, x) => [line(`${o.decl(x.variable(c.name), x.value(c.value), c)}${o.semi}`)],
        assignment: (c, x) => {
            const name = x.variable(c.name);
            const value = x.value(c.value);
            return [line(`${o.assign ? o.assign(name, c.op, value) : `${name} ${c.op} ${value}`}${o.semi}`)];
        },
        call: (c, x) => [line(call(c, x))],
        function: (c, x) =>
            block(
                `${o.func(
                    x.name(c.name),
                    (c.params ?? []).map((param) => x.variable(param)),
                    Boolean(c.returns),
                )} {`,
                x.render(c.body),
                '}',
            ),
        return: (c, x) => [line(`return ${x.value(c.value)}${o.semi}`)],
        loop: (c, x) => {
            const sleep = c.body.find((item) => item.kind === 'sleep');
            if (o.hoistSleep && sleep?.kind === 'sleep') {
                const foot = line(o.hoistSleep.foot(sleep.ms));
                if (sleep.upgrade) {
                    foot.upgrade = sleep.upgrade;
                }
                return [line(o.hoistSleep.head), ...nest(x.render(c.body.filter((item) => item !== sleep))), foot];
            }
            const head = c.variant === 'goto' && o.gotoLoop ? o.gotoLoop : o.loop;
            return block(`${head} {`, x.render(c.body), o.loopFoot ?? '}');
        },
        counted: (c, x) => inlineOrBlock(o.counted(c.times), x.render(c.body)),
        sleep: (c) => [line(`${o.sleep(c.ms)}${o.semi}`)],
        if: (c, x) => {
            const cond = conditionOf(c, x, o.chance);
            const then = c.effect ? x.inline(c.effect) : undefined;
            if (!then) {
                return [line(o.bareIf ? `if ${cond}` : `if (${cond})`)];
            }
            if (o.postfixIf) {
                return [line(`${stripSemi(then)} if ${cond}${o.semi}`)];
            }
            return [line(o.bareIf ? `if ${cond} { ${then} }` : `if (${cond}) ${then}`)];
        },
        trycatch: (c, x) =>
            block(
                o.tryHead ?? 'try {',
                x.render(c.body),
                o.tryFoot ? o.tryFoot(x.inline(c.handler)) : `} catch (e) { ${x.inline(c.handler)} }`,
            ),
        import: (c) => [line(o.import(c.pkg))],
        print: (c) => [line(`${o.print(c.text)}${o.semi}`)],
    };
}

/** A construct the language has no syntax for: a call named after it, then the content unindented. */
export function asCall(construct: Construct, name: string, x: RenderContext, render: (name: string) => string): Line[] {
    return [line(render(x.name(name))), ...('body' in construct ? x.render(construct.body) : [])];
}
