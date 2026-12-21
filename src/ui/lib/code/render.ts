import { UPGRADES } from '../../../core/data/upgrades';
import type { UpgradeId } from '../../../core/types';
import type { Locale } from '../../../i18n';
import { type Construct, signatureOf, type Value } from './constructs';
import { applyCase } from './naming';
import type { CodeLanguage, Line, RenderContext, TokenProfile } from './types';

export function localized<T>(value: T | Record<Locale, T>, locale: Locale): T {
    return typeof value === 'object' && value !== null && 'en' in value && 'fr' in value
        ? (value as Record<Locale, T>)[locale]
        : (value as T);
}

export function commentOpen(language: TokenProfile, locale: Locale): string {
    return localized(language.comment.open, locale);
}

export function runLine(language: CodeLanguage, locale: Locale): string {
    return localized(language.run, locale);
}

/** `// text`, `/* text *\/`, `REM TEXT`: a whole-line comment. */
export function commentText(language: CodeLanguage, locale: Locale, text: string): string {
    const { close } = language.comment;
    return `${commentOpen(language, locale)} ${text}${close ? ` ${close}` : ''}`;
}

/** The comment that follows code on its line. */
export function trailingComment(language: CodeLanguage, locale: Locale, text: string): string {
    const { inline, close } = language.comment;
    const open = inline ?? commentOpen(language, locale);
    return `${open} ${text}${close ? ` ${close}` : ''}`;
}

function context(language: CodeLanguage, locale: Locale): RenderContext {
    const name = (words: string) => applyCase(words, language.naming);
    const variable = (words: string) =>
        `${language.sigil ?? ''}${applyCase(words, language.variableNaming ?? language.naming)}`;
    const x: RenderContext = {
        locale,
        name,
        variable,
        value: (value: Value): string => {
            if (typeof value === 'number') {
                return language.number ? language.number(String(value), locale) : String(value);
            }
            if (typeof value === 'string') {
                return language.number ? language.number(value, locale) : value;
            }
            if ('call' in value) {
                const args = value.args.map((arg) => x.value(arg));
                return language.callValue
                    ? language.callValue(name(value.call), args)
                    : `${name(value.call)}(${args.join(', ')})`;
            }
            if ('name' in value) {
                return variable(value.name);
            }
            if ('plus' in value) {
                const parts = value.plus.map((part) => x.value(part));
                return language.sumOf ? language.sumOf(parts, locale) : parts.join(' + ');
            }
            // A sum inside a product takes parentheses, unless the language writes sums as prefix calls.
            const parts = value.times.map((part) => x.operand(part));
            return language.productOf ? language.productOf(parts, locale) : parts.join(' * ');
        },
        operand: (value: Value): string =>
            typeof value === 'object' && 'plus' in value && !language.sumOf ? `(${x.value(value)})` : x.value(value),
        render: (constructs) => constructs.flatMap((construct) => renderOne(construct, language, x)),
        inline: (construct) =>
            renderOne(construct, language, x)
                .map((line) => line.text.trim())
                .join(' '),
        comment: (text) => commentText(language, locale, text),
    };
    return x;
}

function renderOne(construct: Construct, language: CodeLanguage, x: RenderContext): Line[] {
    const render = language.render[construct.kind] as (c: Construct, x: RenderContext) => Line[];
    const lines = render(construct, x);
    for (const line of lines) {
        if (!line.sealed) {
            if (construct.upgrade && !line.upgrade) {
                line.upgrade = construct.upgrade;
            }
            if (construct.folds && !line.folds) {
                line.folds = construct.folds;
            }
            line.sealed = true;
        }
    }
    const first = lines[0];
    if (construct.note && first) {
        const note = language.number ? language.number(construct.note, x.locale) : construct.note;
        first.text += ` ${trailingComment(language, x.locale, note)}`;
    }
    return lines;
}

/** Renders constructs in a language. Lines come out untouched by `finalize`. */
export function renderConstructs(constructs: Construct[], language: CodeLanguage, locale: Locale): Line[] {
    return context(language, locale).render(constructs);
}

const BRACE_TAIL = /\s*\{$/;

/**
 * The instruction as the shop and the console name it: the first code line of its construct, without
 * the opening brace. A construct the language has no syntax for already came out as a call.
 */
export function signatureLine(id: UpgradeId, language: CodeLanguage, locale: Locale): string {
    const lines = renderConstructs([signatureOf(id)], language, locale);
    const open = commentOpen(language, locale);
    // A function is named by its head, even when the language writes that head as a comment (BASIC).
    const wanted = signatureOf(id).kind === 'function' ? lines[0] : lines.find((line) => !line.text.startsWith(open));
    const head = (wanted ?? lines[0])?.text ?? UPGRADES[id].signature;
    const text = head
        .replace(/@(\w+)/g, (_, label: string) => (label === 'earn' ? '100' : '10'))
        .replace(BRACE_TAIL, '')
        .trim();
    const depth = [...text].reduce((sum, char) => sum + (char === '(' ? 1 : char === ')' ? -1 : 0), 0);
    return depth > 0 && language.callStyle === 'prefix' ? `${text} …${')'.repeat(depth)}` : text;
}

/** `print("Hello, World")` in the language, for the ending command. */
export function helloWorld(language: CodeLanguage, locale: Locale): string {
    return renderConstructs([{ kind: 'print', text: 'Hello, World' }], language, locale)
        .map((line) => line.text)
        .join(' ');
}
