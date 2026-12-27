<script lang="ts">
    import { PANELS, panelPath, RINGS, SPHERE_SIZE } from './sphere';

    /** The sphere as an emblem beside the title, on a phone: the big one would push the players off the screen. */
    let { count }: { count: number } = $props();

    const uid = $props.id();
    const MIDDLE = SPHERE_SIZE / 2;
</script>

<svg class="wall-mark" viewBox="0 0 {SPHERE_SIZE} {SPHERE_SIZE}" aria-hidden="true">
    <defs>
        <radialGradient id="{uid}-star">
            <stop offset="0" stop-color="#fffbe8" />
            <stop offset="0.6" stop-color="#ffe9b0" />
            <stop offset="1" stop-color="#ffd36b" />
        </radialGradient>
        <radialGradient id="{uid}-halo">
            <stop offset="0" stop-color="#ffd36b" stop-opacity="0.55" />
            <stop offset="1" stop-color="#ffd36b" stop-opacity="0" />
        </radialGradient>
    </defs>
    <circle cx={MIDDLE} cy={MIDDLE} r="330" fill="url(#{uid}-halo)" />
    {#each RINGS.slice(0, count) as { color }, index (color)}
        <circle cx={MIDDLE} cy={MIDDLE} r={175 + index * 26} fill="none" stroke={color} stroke-width="9" />
    {/each}
    {#each { length: PANELS }, index (index)}
        <path data-lit={index < count} d={panelPath(index, 340, 392, 0.025)} />
    {/each}
    <circle cx={MIDDLE} cy={MIDDLE} r="140" fill="url(#{uid}-star)" />
    <text x={MIDDLE} y={MIDDLE + 46}>{count}</text>
</svg>
