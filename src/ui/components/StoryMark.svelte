<script lang="ts">
    import type { StoryDrawing } from '../lib/story';

    /** The two drawings of the story in small: on their switch and on the pinned lines. */
    let { drawing }: { drawing: StoryDrawing } = $props();
</script>

<svg class="story-mark" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    {#if drawing === 'passage'}
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9z" fill="currentColor" />
    {:else}
        <path d="M12 12a1.5 1.5 0 0 1 3 0 3.5 3.5 0 0 1-7 0 5.5 5.5 0 0 1 11 0 7.5 7.5 0 0 1-15 0 8 8 0 0 1 4-7" />
    {/if}
</svg>
