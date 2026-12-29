<script lang="ts" generics="T extends string">
    let {
        tabs,
        active,
        onselect,
        label,
    }: {
        /** `badge` is the accessible text of a dot drawing attention to the tab; `key` its keyboard shortcut. */
        tabs: { id: T; label: string; badge?: string | undefined; key?: string }[];
        active: T;
        onselect: (id: T) => void;
        label: string;
    } = $props();
</script>

<div class="tabs" role="tablist" aria-label={label}>
    {#each tabs as tab (tab.id)}
        <button
            type="button"
            role="tab"
            class="tab"
            class:tab-active={tab.id === active}
            aria-selected={tab.id === active}
            aria-keyshortcuts={tab.key}
            onclick={() => onselect(tab.id)}
            >{#if tab.key}<kbd class="key-cap" aria-hidden="true">{tab.key}</kbd>{/if}{tab.label}{#if tab.badge}<span class="tab-badge" role="img" aria-label={tab.badge}></span>{/if}</button
        >
    {/each}
</div>
