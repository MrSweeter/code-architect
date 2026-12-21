import type { CodeLanguageId, GameState } from '../../core/types';
import { FORMATS } from './code/formats';
import { CODE_LANGUAGES } from './code/languages';
import { renderConstructs } from './code/render';
import type { FileRole } from './code/types';
import { dataDoc } from './data';
import type { Formatter } from './formatter';
import { libraryConstructs } from './library';
import { manifestDoc } from './manifest';
import { buildScript, type ScriptLine, toScriptLines } from './script';
import { STDOUT_PROFILE, stdoutLines } from './stdout';

/** The lines of one editor file in the chosen language. Only the open file is built, on every tick. */
export function buildFile(state: GameState, fmt: Formatter, language: CodeLanguageId, role: FileRole): ScriptLine[] {
    const def = CODE_LANGUAGES[language];
    switch (role) {
        case 'library': {
            const lines = renderConstructs(libraryConstructs(state, fmt), def, fmt.locale);
            return toScriptLines(state, fmt, def, def.finalize ? def.finalize(lines, role) : lines);
        }
        case 'manifest':
        case 'data': {
            const format = FORMATS[def.files[role]];
            const doc = role === 'manifest' ? manifestDoc(state, fmt) : dataDoc(state, fmt);
            return format ? toScriptLines(state, fmt, format.profile, format.write(doc)) : [];
        }
        case 'stdout':
            return toScriptLines(state, fmt, STDOUT_PROFILE, stdoutLines(state, fmt));
        default:
            return buildScript(state, fmt, language);
    }
}
