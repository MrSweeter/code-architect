/**
 * The debug panel exists on the dev server and in `npm run build:cheats` only: `debugEnabled` in vite.config.ts decides.
 * A compile-time constant, so a normal build folds this to `false` and drops every debug branch.
 */
export const DEBUG_ENABLED: boolean = __DEBUG_ENABLED__;

/**
 * `?scripted` lets scripts play a debug build: `scripts/ui-playthrough.ts` clicks for the simulator's bot. Without it a
 * debug build ignores them like the shipped game.
 */
export function scriptsAllowed(): boolean {
    return DEBUG_ENABLED && new URLSearchParams(location.search).has('scripted');
}
