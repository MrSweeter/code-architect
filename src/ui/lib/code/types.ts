import type { CodeLanguageId, UpgradeId } from '../../../core/types';
import type { Locale } from '../../../i18n';
import type { Construct, ConstructKind, ConstructOf, Value } from './constructs';
import type { NamingCase } from './naming';

/** One rendered line of source, before it is coloured. */
export interface Line {
    text: string;
    indent: number;
    upgrade?: UpgradeId;
    /** Instructions of a past era folded into this line. */
    folds?: UpgradeId[];
    runnable?: boolean;
    /** BASIC: the line number other lines can jump to with `@label`. */
    label?: string;
    /** Set once the engine has tagged the line, so a parent block does not retag its children. */
    sealed?: true;
}

export const FILE_ROLES = ['main', 'library', 'manifest', 'data', 'stdout'] as const;
export type FileRole = (typeof FILE_ROLES)[number];

export interface RenderContext {
    locale: Locale;
    /** A name in the language's naming case. */
    name: (words: string) => string;
    /** A variable as the language writes it (Perl adds a sigil). */
    variable: (words: string) => string;
    value: (value: Value) => string;
    /** A value on the right of an operator: a sum takes parentheses (`gain * (1 + x)`). */
    operand: (value: Value) => string;
    /** Renders child constructs, tagged with their own instruction. */
    render: (constructs: Construct[]) => Line[];
    /** Source of one construct on a single line, for `if` bodies. */
    inline: (construct: Construct) => string;
    comment: (text: string) => string;
}

export type Renderer = { [K in ConstructKind]: (construct: ConstructOf<K>, x: RenderContext) => Line[] };

export interface CommentStyle {
    open: string | Record<Locale, string>;
    close?: string;
    /** What follows code on the same line, when it differs from `open` (BASIC: `: REM`). */
    inline?: string;
}

/** What the tokenizer needs to colour a file: a code language, or a file format such as TOML. */
export interface TokenProfile {
    id: string;
    comment: CommentStyle;
    keywords: ReadonlySet<string>;
    callStyle?: 'prefix';
    sigil?: string;
    dashed?: boolean;
}

export interface CodeLanguage extends TokenProfile {
    id: CodeLanguageId;
    name: string;
    /**
     * The editor's tabs: the script, the definitions it calls, what survives a Refactor, the live data, and
     * what the script said to itself (docs/lore.md).
     */
    files: Record<FileRole, string>;
    comment: CommentStyle;
    naming: NamingCase;
    lineNumbers: boolean;
    /** The line the player clicks, and the run button label. */
    run: string | Record<Locale, string>;
    keywords: ReadonlySet<string>;
    /** Lisp calls open with the parenthesis; every other language closes the name with it. */
    callStyle?: 'prefix';
    sigil?: string;
    /** Case of variables when it differs from calls (C# writes `Earn()` and `critChance`). */
    variableNaming?: NamingCase;
    /** Names may contain a dash (Lisp). */
    dashed?: boolean;
    render: Renderer;
    /** Language-wide pass over the whole script: BASIC numbering, JavaScript inside HTML. */
    finalize?: (lines: Line[], role: FileRole) => Line[];
    /** Rewrites the numbers of a value (Prompt in French writes `0,05`). */
    number?: (value: string, locale: Locale) => string;
    /** A call inside an expression, when it is not `name(args)` (`(cache 4)`, `FN CACHE(4)`). */
    callValue?: (name: string, args: string[]) => string;
    /** A sum of values, when it is not `a + b` (`(+ 1 x)`, `1 plus x`). */
    sumOf?: (parts: string[], locale: Locale) => string;
    /** A product of values (`x * mult`, `(* x mult)`). */
    productOf?: (parts: string[], locale: Locale) => string;
}
