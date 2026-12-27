<script lang="ts">
    import type { Formatter } from '../ui/lib/formatter';
    import type { Player } from './player';
    import { PANELS, panelCentre, panelPath, RINGS, ringed, ringText, SPHERE_SIZE } from './sphere';

    let {
        players,
        hot,
        open,
        fmt,
        onhot,
        onpick,
    }: {
        players: readonly Player[];
        /** The issue of the player under the mouse. */
        hot: number | null;
        /** The issue of the player whose end card is open. */
        open: number | null;
        fmt: Formatter;
        onhot: (issue: number | null) => void;
        onpick: (issue: number) => void;
    } = $props();

    const uid = $props.id();
    const MIDDLE = SPHERE_SIZE / 2;

    const seen = $derived(hot ?? open);
    const look = $derived(players.find(({ issue }) => issue === seen));
    const rings = $derived(ringed(players, seen));

    const legend = (player: Player) =>
        `#${player.position} ${player.shownName} git tag ${player.version} // ${fmt.duration(player.playSeconds)} // `;
</script>

<!-- The list beside it does the same with the keyboard and a screen reader. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<svg class="wall-sphere" data-hot={hot !== null} viewBox="0 0 {SPHERE_SIZE} {SPHERE_SIZE}" role="img" aria-label={fmt.t('wall.sphere')}>
    <defs>
        <radialGradient id="{uid}-star">
            <stop offset="0" stop-color="#fffbe8" />
            <stop offset="0.6" stop-color="#ffe9b0" />
            <stop offset="1" stop-color="#ffd36b" />
        </radialGradient>
        <radialGradient id="{uid}-halo">
            <stop offset="0" stop-color="#ffd36b" stop-opacity="0.5" />
            <stop offset="1" stop-color="#ffd36b" stop-opacity="0" />
        </radialGradient>
        {#each RINGS as { radius }, index (radius)}
            <path
                id="{uid}-ring-{index}"
                d="M{MIDDLE - radius} {MIDDLE}A{radius} {radius} 0 1 1 {MIDDLE + radius} {MIDDLE}A{radius} {radius} 0 1 1 {MIDDLE - radius} {MIDDLE}"
            />
        {/each}
    </defs>
    <circle cx={MIDDLE} cy={MIDDLE} r="300" fill="url(#{uid}-halo)" />
    {#each RINGS as { radius, color }, index (radius)}
        {@const player = rings[index]}
        {#if player}
            <g
                class="wall-ring"
                style:--turn="{150 + index * 30}s"
                opacity={!look || look === player ? 1 : hot === null ? 0.62 : 0.28}
                onclick={() => onpick(player.issue)}
                onpointerenter={() => onhot(player.issue)}
                onpointerleave={() => onhot(null)}
            >
                <text fill={color}>
                    <textPath href="#{uid}-ring-{index}" textLength={Math.round(2 * Math.PI * radius)}>{ringText(legend(player), radius)}</textPath>
                </text>
            </g>
        {:else}
            <circle class="wall-orbit" cx={MIDDLE} cy={MIDDLE} r={radius + 5} />
        {/if}
    {/each}
    {#each { length: PANELS }, index (index)}
        {@const player = players[index]}
        {@const d = panelPath(index, 352, 386, 0.018)}
        {#if player}
            {@const centre = panelCentre(index, 369)}
            <g
                class="wall-panel"
                data-seen={player === look}
                onclick={() => onpick(player.issue)}
                onpointerenter={() => onhot(player.issue)}
                onpointerleave={() => onhot(null)}
            >
                <path {d} />
                <text x={centre.x} y={centre.y + 6}>{player.position}</text>
            </g>
        {:else}
            <path class="wall-panel-dark" {d} />
        {/if}
    {/each}
    <circle cx={MIDDLE} cy={MIDDLE} r="82" fill="url(#{uid}-star)" />
    <text class="wall-star" x={MIDDLE} y={MIDDLE + 4}>{look ? look.version.replace(/\..*/, '') : players.length}</text>
    <text class="wall-star-note" x={MIDDLE} y={MIDDLE + 28}
        >{look ? fmt.duration(look.playSeconds) : fmt.t(players.length === 1 ? 'wall.player' : 'wall.players')}</text
    >
</svg>
