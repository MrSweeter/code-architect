<script lang="ts">
    import { litPixels, TWO_LINES, TWO_LINES_WIDTH } from '../ui/end-card/pixel-title';
    import { downloadBlob } from '../ui/lib/download';
    import type { Formatter } from '../ui/lib/formatter';
    import { editionOf, FOIL_SIZE, foilImage, nameSize, rosette } from './foil';
    import type { Run } from './player';
    import VersionTags from './VersionTags.svelte';

    let {
        player,
        runs,
        day,
        fmt,
        onpick,
        onshowcard,
    }: {
        /** The ending of the card on top. */
        player: Run;
        /** All the endings of the player: a card each, in a stack. */
        runs: readonly Run[];
        day: (run: Run) => string;
        fmt: Formatter;
        onpick: (run: Run) => void;
        onshowcard: () => void;
    } = $props();

    /** Edges on show behind a card: more would reach the next one. */
    const EDGES = 3;

    /** Prefixes the ids of the gradients: a page has many cards, and each side is saved on its own. */
    const uid = $props.id();

    /** The issue of the card that shows its back: another one that comes on top shows its front. */
    let turnedIssue: number | null = $state(null);
    let failed = $state(false);
    /** Where the mouse is on the card, from 0 to 1. `null` when it isn't. */
    let light: { x: number; y: number } | null = $state(null);
    let front: SVGSVGElement | undefined = $state();
    let back: SVGSVGElement | undefined = $state();

    const turned = $derived(turnedIssue === player.issue);
    /** The cards behind, the farthest first: each one covers those before it. */
    const behind = $derived(runs.filter(({ issue }) => issue !== player.issue).slice(-EDGES));
    const edition = $derived(editionOf(player));
    const drawing = $derived(rosette(player));
    const numbers = $derived([
        { x: 40, y: 556, label: fmt.t('settings.playTime'), value: fmt.duration(player.playSeconds) },
        { x: 270, y: 556, label: fmt.t('wall.version'), value: player.version },
        { x: 40, y: 620, label: fmt.t('settings.refactors'), value: fmt.number(player.refactors) },
        { x: 270, y: 620, label: fmt.t('status.commits'), value: fmt.number(player.commits) },
    ]);

    const FONT = "ui-monospace, 'SFMono-Regular', Menlo, Consolas, 'DejaVu Sans Mono', monospace";
    const PIXEL = 400 / TWO_LINES_WIDTH;
    const HELLO = litPixels(TWO_LINES)
        // A hair wider than a pixel: no line shows between two of them.
        .map(([x, y]) => `M${x * PIXEL} ${y * PIXEL}h${PIXEL + 0.3}v${PIXEL + 0.3}h-${PIXEL + 0.3}z`)
        .join('');

    /** The light follows a mouse. A finger scrolls the page. */
    function follow(event: PointerEvent & { currentTarget: HTMLElement }) {
        if (event.pointerType === 'touch') {
            return;
        }
        const box = event.currentTarget.getBoundingClientRect();
        light = { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
    }

    async function download() {
        const side = turned ? back : front;
        const image = side ? await foilImage(side) : null;
        failed = image === null;
        if (image) {
            downloadBlob(image, `code-architect-card-${player.number}-${player.version}${turned ? '-back' : ''}.png`);
        }
    }
</script>

{#snippet foil(id: string)}
    <defs>
        <linearGradient id="{uid}-{id}-paper" gradientUnits="userSpaceOnUse" x1="-50" y1="50" x2="550" y2="650">
            <stop offset="0" stop-color="#1b1420" />
            <stop offset="0.45" stop-color="#07060d" />
            <stop offset="1" stop-color="#0e1420" />
        </linearGradient>
        <linearGradient id="{uid}-{id}-foil" x1="0" y1="0" x2="1" y2="1">
            {#each edition.foil as color, index (index)}
                <stop offset={index / (edition.foil.length - 1)} stop-color={color} />
            {/each}
        </linearGradient>
    </defs>
    <rect
        x="1.5"
        y="1.5"
        width="497"
        height="697"
        rx="20.5"
        fill="url(#{uid}-{id}-paper)"
        stroke={edition.ink}
        stroke-width="3"
    />
{/snippet}

<article class="foil-card">
    <div class="foil-stack">
        {#each behind as run, index (run.issue)}
            <span class="foil-edge" style:--ink={editionOf(run).ink} style:--depth={behind.length - index}></span>
        {/each}
        {#if runs.length > 1}
            <VersionTags {runs} shown={player} tabs {day} {fmt} {onpick} />
        {/if}
        <div class="foil-stage" role="presentation" onpointermove={follow} onpointerleave={() => (light = null)}>
            <button
                type="button"
                class="foil-turn"
                aria-label={fmt.t('wall.turn', { name: player.shownName })}
                aria-describedby="{uid}-numbers"
                aria-pressed={turned}
                data-lit={light !== null}
                style:--x={light?.x ?? 0.5}
                style:--y={light?.y ?? 0.5}
                style:--ink={edition.ink}
                onclick={() => (turnedIssue = turned ? null : player.issue)}
            >
                <!-- Attributes and no classes in the drawings: the saved image has no style sheet. -->
                <span class="foil-side">
                    <svg
                        bind:this={front}
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 {FOIL_SIZE.width} {FOIL_SIZE.height}"
                        font-family={FONT}
                        aria-hidden="true"
                    >
                        {@render foil('front')}
                        <text x="34" y="52" font-size="20" font-weight="700" fill={edition.ink}>{fmt.t('wall.number', { number: player.number })}</text>
                        <text x="466" y="52" font-size="17" text-anchor="end" fill="#b9b3a0">{fmt.t(`wall.editions.${edition.id}`)}</text>
                        <g transform="translate(250 250)" fill="none" stroke="url(#{uid}-front-foil)" stroke-width="1.25">
                            <path d={drawing[0]} opacity="0.95" />
                            <path d={drawing[1]} opacity="0.5" />
                        </g>
                        <g
                            transform="translate(209 209) scale(1.02)"
                            fill="none"
                            stroke="url(#{uid}-front-foil)"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        >
                            <rect width="80" height="80" rx="16" fill="#07060d" stroke-width="4" />
                            <path d="M17 22 36 40 17 58" stroke-width="8.5" />
                            <rect x="42" y="51" width="24" height="8.5" rx="3" fill="url(#{uid}-front-foil)" stroke="none" />
                        </g>
                        <text x="40" y="508" font-size={nameSize(player.shownName)} font-weight="700" fill={edition.ink}>{player.shownName}</text>
                        {#each numbers as { x, y, label, value } (label)}
                            <text {x} {y} font-size="17" fill="#b9b3a0">{label}</text>
                            <text {x} y={y + 27} font-size="24" font-weight="700" fill="#f3efe0">{value}</text>
                        {/each}
                    </svg>
                    <span class="foil-light"></span>
                </span>
                <span class="foil-side foil-back">
                    <svg
                        bind:this={back}
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 {FOIL_SIZE.width} {FOIL_SIZE.height}"
                        font-family={FONT}
                        aria-hidden="true"
                    >
                        {@render foil('back')}
                        <path transform="translate(50 250)" d={HELLO} fill="url(#{uid}-back-foil)" />
                        <text x="36" y="662" font-size="19" fill="#b9b3a0">{day(player)}</text>
                        <text
                            x="464"
                            y="662"
                            font-size={Math.min(22, nameSize(player.shownName) * 0.6)}
                            font-weight="700"
                            text-anchor="end"
                            fill={edition.ink}>{player.shownName}</text
                        >
                    </svg>
                    <span class="foil-light"></span>
                </span>
            </button>
        </div>
    </div>
    <p class="wall-hidden" id="{uid}-numbers">
        {fmt.t(`wall.editions.${edition.id}`)}. {numbers.map(({ label, value }) => `${label}: ${value}`).join(', ')}
    </p>
    <footer class="foil-foot">
        <h2 id="{uid}-name"><span class="wall-rank">#{player.position}</span> {player.shownName}</h2>
        <div class="foil-actions">
            <button type="button" class="wall-link" aria-describedby="{uid}-name" onclick={download}>{fmt.t('wall.download')}</button>
            <button type="button" class="wall-link" aria-describedby="{uid}-name" onclick={onshowcard}>{fmt.t('wall.showCard')}</button>
        </div>
    </footer>
    {#if failed}
        <p role="alert">{fmt.t('wall.downloadError')}</p>
    {/if}
</article>
