<script lang="ts">
    import type { NavItemId } from '../lib/nav';
    import NavIcon from './NavIcon.svelte';

    let {
        items,
        active,
        onselect,
        label,
    }: {
        /** `badge` is the accessible text of a dot drawing attention to the item. */
        items: { id: NavItemId; label: string; badge?: string | undefined }[];
        /** The item shown; `null` when the view open has no item (the debug panel). */
        active: NavItemId | null;
        onselect: (id: NavItemId) => void;
        label: string;
    } = $props();
</script>

<!-- Phones only: it replaces the panel tabs and switches between the script and the panels. -->
<nav class="bottom-nav" aria-label={label}>
    <div class="bottom-nav-items" role="tablist" aria-label={label}>
        {#each items as item (item.id)}
            <button
                type="button"
                role="tab"
                class="bottom-nav-item"
                class:bottom-nav-item-active={item.id === active}
                aria-selected={item.id === active}
                onclick={() => onselect(item.id)}
                ><NavIcon id={item.id} /><span class="nav-label">{item.label}</span>{#if item.badge}<span class="tab-badge" role="img" aria-label={item.badge}></span>{/if}</button
            >
        {/each}
    </div>
</nav>
