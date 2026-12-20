import type { GameState } from '../../core/types';
import type { Formatter } from './formatter';

/** Favicons next to each other in `public/`: the green prompt, and the red one of a critical anomaly. */
export const FAVICONS = { normal: 'favicon.svg', incident: 'favicon-incident.svg' } as const;

/** What the browser tab shows: the title, flagged while a critical anomaly stops production. */
export function tabInfo(state: GameState, fmt: Formatter): { title: string; favicon: string } {
    const title = fmt.t('app.title');
    return state.critical
        ? {
              title: fmt.t('incident.tabTitle', { down: fmt.t(`incident.down.${state.critical.kind}`), title }),
              favicon: FAVICONS.incident,
          }
        : { title, favicon: FAVICONS.normal };
}
