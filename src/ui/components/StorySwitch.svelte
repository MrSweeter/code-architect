<script lang="ts">
    import type { Formatter } from '../lib/formatter';
    import { STORY_DRAWINGS, type StoryDrawing } from '../lib/story';
    import StoryMark from './StoryMark.svelte';

    let {
        drawing,
        fmt,
        onswitch,
    }: { drawing: StoryDrawing; fmt: Formatter; onswitch: (drawing: StoryDrawing) => void } = $props();
</script>

<div class="story-switch" role="group" aria-label={fmt.t('story.drawing.label')}>
    {#each STORY_DRAWINGS as id (id)}
        <button
            type="button"
            aria-pressed={drawing === id}
            aria-label={fmt.t(`story.drawing.${id}`)}
            title={fmt.t(`story.drawing.${id}`)}
            onclick={() => onswitch(id)}
        >
            <StoryMark drawing={id} />
        </button>
    {/each}
</div>
