<script lang="ts">
    import type { GameController } from '../game.svelte';

    let { game }: { game: GameController } = $props();

    const open = $derived(game.tab === 'debug');
</script>

<button
    type="button"
    class="debug-toggle"
    class:open
    aria-label="debug"
    aria-pressed={open}
    title="Debug panel (D)"
    onclick={() => game.toggleDebug()}
>
    <svg
        viewBox="0 0 24 24"
        width="1em"
        height="1em"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
    >
        <path d="M9 7.5V6a3 3 0 0 1 6 0v1.5" />
        <rect x="7" y="8" width="10" height="12" rx="5" />
        <path d="M12 12v8M7 13H3M21 13h-4M7 18l-3 2M17 18l3 2M7.5 9.5 4.5 7M16.5 9.5l3-2.5" />
    </svg>
</button>

<style>
    /* Inline in the game title, which every design and era lays out its own way: no box of its own to clash. */
    .debug-toggle {
        display: inline-flex;
        margin-left: 8px;
        padding: 2px;
        vertical-align: middle;
        border: 1px dashed currentColor;
        border-radius: var(--radius);
        background: transparent;
        color: inherit;
        font-size: 0.9em;
        opacity: 0.6;
    }

    .open {
        opacity: 1;
    }

    @media (hover: hover) {
        .debug-toggle:hover {
            opacity: 1;
        }
    }

    .open {
        border-style: solid;
        background: var(--accent);
        color: var(--accent-fg);
    }
</style>
