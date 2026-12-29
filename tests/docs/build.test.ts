import type { ConfigEnv, Plugin } from 'vite';
import { describe, expect, it } from 'vitest';
import config from '../../vite.config';

/** What a build gets: the constant behind `DEBUG_ENABLED`, and the module that stands for the debug panel. */
async function debugParts(env: ConfigEnv): Promise<{ constant: unknown; panel: string }> {
    const { define, plugins } = await config(env);
    const plugin = plugins?.find(
        (entry): entry is Plugin => !!entry && 'name' in entry && entry.name === 'debug-panel',
    );
    const load = plugin?.load as unknown as (id: string) => string;
    return { constant: define?.__DEBUG_ENABLED__, panel: load('\0virtual:debug-panel') };
}

describe('debug build', () => {
    it.each(['game', 'production'])('ships no debug code in a %s build', async (mode) => {
        const { constant, panel } = await debugParts({ command: 'build', mode });
        expect(constant).toBe('false');
        expect(panel).not.toContain('.svelte');
    });

    it.each<ConfigEnv>([
        { command: 'build', mode: 'cheats' },
        { command: 'serve', mode: 'development' },
    ])('has the panel and its flag with $command in $mode mode', async (env) => {
        const { constant, panel } = await debugParts(env);
        expect(constant).toBe('true');
        expect(panel).toContain('DebugPanel.svelte');
    });
});
