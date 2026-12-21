/**
 * The debug panel exists on the dev server and in `npm run build:cheats` only. Both are compile-time
 * constants, so a normal build folds this to `false` and drops every debug branch and chunk.
 */
export const DEBUG_ENABLED: boolean = import.meta.env.DEV || import.meta.env.MODE === 'cheats';
