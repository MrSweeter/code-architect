import { exportSave } from '../../core/save/save';
import type { GameState } from '../../core/types';

export interface SaveDownload {
    name: string;
    mime: string;
    text: string;
}

/** The file Settings downloads: a `.json` GitHub takes as an issue attachment. */
export function saveDownload(state: GameState, release: string, date: Date): SaveDownload {
    const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
        .map((part) => String(part).padStart(2, '0'))
        .join('-');
    return {
        name: `code-architect-era${state.era}-${day}.json`,
        mime: 'application/json',
        text: exportSave(state, release, date),
    };
}
