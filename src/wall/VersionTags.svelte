<script lang="ts">
    import type { Formatter } from '../ui/lib/formatter';
    import { editionOf } from './foil';
    import type { Run } from './player';

    let {
        runs,
        shown,
        tabs = false,
        day,
        fmt,
        onpick,
    }: {
        runs: readonly Run[];
        /** The one on show. */
        shown: Run;
        /** On the edges of a stack of cards (`FoilCard.svelte`). */
        tabs?: boolean;
        day: (run: Run) => string;
        fmt: Formatter;
        onpick: (run: Run) => void;
    } = $props();

    const major = (run: Run) => run.version.replace(/\..*/, '');
    /** Another game can end on the same version: the day tells them apart. */
    const isTwin = (run: Run) => runs.some((other) => other !== run && other.version === run.version);
    const fullName = (run: Run) => [run.version, fmt.t(`wall.editions.${editionOf(run).id}`), day(run)].join(', ');
    /** How far under the card on top each one is: the newest first. */
    const under = $derived(runs.filter(({ issue }) => issue !== shown.issue).reverse());
</script>

<div class={tabs ? 'foil-tabs' : 'wall-tags'} role="group" aria-label={fmt.t('wall.runsOf', { name: shown.shownName })}>
    {#each runs as run (run.issue)}
        <button
            type="button"
            aria-pressed={run.issue === shown.issue}
            aria-label={fullName(run)}
            title={fullName(run)}
            style:--ink={editionOf(run).ink}
            style:--depth={under.indexOf(run) + 1}
            onclick={() => onpick(run)}
        >
            <span>{major(run)}{!tabs && isTwin(run) ? `, ${day(run)}` : ''}</span>
        </button>
    {/each}
</div>
