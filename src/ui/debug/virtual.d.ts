/** Resolved by the `debug-panel` plugin of vite.config.ts: `null` in a normal build. */
declare module 'virtual:debug-panel' {
    import type { Component } from 'svelte';

    type DebugComponent = Component<{ game: import('../game.svelte').GameController }> | null;

    const DebugPanel: DebugComponent;
    export default DebugPanel;
    export const DebugToggle: DebugComponent;
}
