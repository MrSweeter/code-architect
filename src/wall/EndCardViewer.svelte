<script lang="ts">
    import type { Formatter } from '../ui/lib/formatter';
    import { WALL_DATA } from '../ui/lib/wall';
    import type { Run } from './player';

    let {
        player,
        runs,
        day,
        fmt,
        onpick,
        onclose,
    }: {
        /** The ending whose card is open. */
        player: Run;
        /** All the endings of the same player, oldest first: the buttons never go to someone else. */
        runs: readonly Run[];
        day: (run: Run) => string;
        fmt: Formatter;
        onpick: (run: Run) => void;
        onclose: () => void;
    } = $props();

    const titleId = $props.id();

    const at = $derived(runs.findIndex(({ issue }) => issue === player.issue));

    function showModal(node: HTMLDialogElement) {
        node.showModal();
    }
</script>

{#snippet step(label: 'wall.previous' | 'wall.next', run: Run | undefined)}
    <button type="button" disabled={!run} onclick={() => run && onpick(run)}>{fmt.t(label)}</button>
{/snippet}

<dialog class="wall-viewer" aria-labelledby={titleId} closedby="any" use:showModal {onclose}>
    <!-- A new element for each: the last image would stay until the next one is there. -->
    {#key player.issue}
        <img
            src="{WALL_DATA}/{player.issue}.png"
            alt={fmt.t('wall.cardOf', { name: `${player.shownName}, ${player.version}` })}
        />
    {/key}
    <footer>
        <h2 id={titleId}><span class="wall-rank">#{player.position} {player.shownName}</span> <span class="wall-version">{player.version}</span> <time datetime={player.date}>{day(player)}</time></h2>
        <div class="wall-buttons">
            {#if runs.length > 1}
                {@render step('wall.previous', runs[at - 1])}
                {@render step('wall.next', runs[at + 1])}
            {/if}
            <button type="button" onclick={onclose}>{fmt.t('common.close')}</button>
        </div>
    </footer>
</dialog>
