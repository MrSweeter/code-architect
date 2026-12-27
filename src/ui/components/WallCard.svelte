<script lang="ts">
    import type { Formatter } from '../lib/formatter';
    import { WALL_URL } from '../lib/wall';
    import Button from './primitives/Button.svelte';

    let {
        fmt,
        onmake,
    }: {
        fmt: Formatter;
        /** Opens the end card dialog; absent when the save has no numbers for its ending (a New Game+ begun before they were kept). */
        onmake?: (() => void) | undefined;
    } = $props();
</script>

<section class="card wall-card">
    <h3 class="card-title">{fmt.t('endCard.title')}</h3>
    <p class="card-text">{fmt.t('endCard.text')}</p>
    <div class="button-row">
        {#if onmake}
            <Button variant="primary" onclick={onmake}>{fmt.t('endCard.make')}</Button>
        {/if}
        <!-- With its opener, the wall knows the game is open and doesn't offer to play: a second game would autosave over it. -->
        <a class="btn" href={WALL_URL} target="_blank" rel="opener">{fmt.t('endCard.wall')}</a>
    </div>
</section>
