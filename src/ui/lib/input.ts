import { scriptsAllowed } from '../debug/flag';

/**
 * False for an event made by a script, such as an autoclicker pasted in the browser's console. An autoclicker outside
 * the page sends real events: nothing here can tell it from a player.
 */
export function fromPlayer(event: Pick<Event, 'isTrusted'>, allowed = scriptsAllowed()): boolean {
    return event.isTrusted || allowed;
}
