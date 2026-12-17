<script lang="ts">
    import { onMount } from 'svelte';

    let { token }: { token: string } = $props();

    let chip: HTMLSpanElement | undefined = $state();
    let value = $state('');

    onMount(() => {
        if (chip) {
            value = getComputedStyle(chip).backgroundColor;
        }
    });
</script>

<div class="swatch">
    <span class="swatch-chip" bind:this={chip} style:background="var({token})"></span>
    <code class="swatch-name">{token}</code>
    <code class="swatch-value">{value}</code>
</div>
