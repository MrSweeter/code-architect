import type { Locale } from '../../../i18n';
import { commentOpen } from './render';
import type { CodeLanguage } from './types';

export type TokenKind = 'keyword' | 'function' | 'variable' | 'number' | 'string' | 'comment' | 'operator' | 'plain';

export interface Token {
    kind: TokenKind;
    text: string;
}

const escapePattern = (text: string): string => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

const patterns = new Map<string, RegExp>();

/** One regex per language and locale: comment marker first, then strings, numbers, words, the rest. */
function patternFor(language: CodeLanguage, locale: Locale): RegExp {
    const key = `${language.id}/${locale}`;
    const cached = patterns.get(key);
    if (cached) {
        return cached;
    }
    const { close } = language.comment;
    const open = commentOpen(language, locale);
    // A letter marker (REM) must not start a longer word.
    const boundary = /\w$/.test(open) ? '\\b' : '';
    const comment = close ? `${escapePattern(open)}.*?${escapePattern(close)}` : `${escapePattern(open)}${boundary}.*$`;
    const word = `${language.sigil ? `${escapePattern(language.sigil)}?` : ''}[\\p{L}_][\\p{L}\\p{N}_${language.dashed ? '-' : ''}]*`;
    const pattern = new RegExp(
        `(${comment})|("[^"]*"|'[^']*'|«[^»]*»)|(\\d+(?:[.,]\\d+)?)|(${word})(\\s*\\()?|(\\s+)|(.)`,
        'gu',
    );
    patterns.set(key, pattern);
    return pattern;
}

/** Small tokenizer: enough to colour the generated script in a given language, not a parser. */
export function tokenize(source: string, language: CodeLanguage, locale: Locale): Token[] {
    const tokens: Token[] = [];
    let previous = '';
    for (const match of source.matchAll(patternFor(language, locale))) {
        const [, comment, string, number, word, call, space, other] = match;
        if (comment) {
            tokens.push({ kind: 'comment', text: comment });
        } else if (string) {
            tokens.push({ kind: 'string', text: string });
        } else if (number) {
            tokens.push({ kind: 'number', text: number });
        } else if (word) {
            const calls = language.callStyle === 'prefix' ? previous === '(' : Boolean(call);
            const kind = language.keywords.has(word) ? 'keyword' : calls ? 'function' : 'variable';
            tokens.push({ kind, text: word });
            if (call) {
                tokens.push({ kind: 'plain', text: call });
            }
        } else if (space) {
            tokens.push({ kind: 'plain', text: space });
        } else if (other) {
            tokens.push({ kind: 'operator', text: other });
        }
        previous = other ?? '';
    }
    return tokens;
}
