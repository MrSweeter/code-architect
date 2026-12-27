<script lang="ts">
    import type { Formatter } from '../ui/lib/formatter';
    import { WALL_DATA } from '../ui/lib/wall';
    import type { Player } from './player';

    let {
        player,
        day,
        fmt,
        onclose,
    }: {
        player: Player;
        day: string;
        fmt: Formatter;
        onclose: () => void;
    } = $props();

    const titleId = $props.id();

    function showModal(node: HTMLDialogElement) {
        node.showModal();
    }
</script>

<dialog class="wall-viewer" aria-labelledby={titleId} closedby="any" use:showModal {onclose}>
    <img src="{WALL_DATA}/{player.issue}.png" alt={fmt.t('wall.cardOf', { name: player.shownName })} />
    <footer>
        <h2 id={titleId}><span class="wall-rank">#{player.position} {player.shownName}</span> <time datetime={player.date}>{day}</time></h2>
        <div class="wall-buttons">
            <button type="button" onclick={onclose}>{fmt.t('common.close')}</button>
        </div>
    </footer>
</dialog>
