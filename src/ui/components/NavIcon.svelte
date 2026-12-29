<script lang="ts">
    import type { NavItemId } from '../lib/nav';

    let { id }: { id: NavItemId } = $props();

    /** A prompt, a block of code, a branch, sliders: strokes on a 24 px grid, in the colour of the text. */
    const PATHS: Record<NavItemId, string> = {
        script: 'M4 6l6 6-6 6M13 18h7',
        shop: 'M9 4H6v6l-2 2 2 2v6h3M15 4h3v6l2 2-2 2v6h-3',
        git: 'M5 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M5 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15 8a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 8v8M17 11c0 3-5 3-9 4',
        settings: 'M4 7h9M19 7h1M14 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M4 17h1M11 17h9M6 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    };
</script>

<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[id]} /></svg>
