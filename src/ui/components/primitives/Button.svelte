<script lang="ts">
    import type { Snippet } from 'svelte';

    type Variant = 'default' | 'primary' | 'danger' | 'ghost';

    let {
        variant = 'default',
        disabled = false,
        title,
        onclick,
        children,
    }: {
        variant?: Variant;
        disabled?: boolean;
        title?: string;
        onclick?: (event: MouseEvent) => void;
        children: Snippet;
    } = $props();
</script>

<button type="button" class="btn btn-{variant}" {disabled} {title} {onclick}>{@render children()}</button>
