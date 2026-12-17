<script lang="ts">
    import type { Floater } from '../game.svelte';

    let { floaters }: { floaters: Floater[] } = $props();
</script>

<div class="floaters" aria-hidden="true">
    {#each floaters as floater (floater.id)}
        <span class="floater floater-{floater.tone}" style:left="{floater.x}px" style:top="{floater.y}px"
            >{floater.text}</span
        >
    {/each}
</div>
