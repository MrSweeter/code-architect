import { LORE } from '../../core/data/lore';
import type { GameState } from '../../core/types';
import { line } from './code/syntax';
import type { Line, TokenProfile } from './code/types';
import type { Formatter } from './formatter';

/** A plain log: `#` comments, no keywords. The same in every language, as a process's output is. */
export const STDOUT_PROFILE: TokenProfile = { id: 'stdout', comment: { open: '#' }, keywords: new Set() };

/**
 * The stdout.log tab: every line the script said to itself so far, oldest first, with the console's
 * `> ` prompt. The console keeps 30 lines; this file keeps the whole story of the script's voice.
 */
export function stdoutLines(state: GameState, fmt: Formatter): Line[] {
    const said = state.lore.filter((id) => LORE[id].voice === 'script');
    return [
        line(`# ${fmt.t('script.stdoutComment')}`),
        ...(said.length > 0
            ? said.map((id) => line(`> ${fmt.t(`lore.${id}`)}`))
            : [line(`# ${fmt.t('script.stdoutNone')}`)]),
    ];
}
