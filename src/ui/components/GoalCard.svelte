<script lang="ts">
    import type { Formatter } from '../lib/formatter';
    import type { GoalCard } from '../lib/goal';
    import Button from './primitives/Button.svelte';
    import Meter from './primitives/Meter.svelte';

    let {
        goal,
        fmt,
        refused = false,
        onship,
        onopengit,
        open = false,
        ontoggle,
    }: {
        goal: GoalCard;
        fmt: Formatter;
        /** An instruction of a later era was just refused: the release that opens it blinks. */
        refused?: boolean;
        onship: () => void;
        /** Shown on a locked card only: where the Commits it needs are earned. */
        onopengit?: () => void;
        /** Phones only: one line, or the whole card. */
        open?: boolean;
        ontoggle?: () => void;
    } = $props();
</script>

<section class="card goal goal-{goal.kind}" class:goal-ready={goal.ready} class:goal-refused={refused}>
    <h3 class="card-title">{goal.title}</h3>
    <span class="goal-progress" aria-hidden="true">{goal.progressShort}</span>
    <p class="card-text">{goal.description}</p>
    <Meter value={goal.value} max={goal.max} label={goal.title} />
    <p class="card-hint goal-label">{goal.progressLabel}</p>
    {#if goal.held}
        <p class="card-hint incident-held">{fmt.t('incident.held')}</p>
    {/if}
    {#if goal.kind === 'locked'}
        {#if onopengit}
            <!-- Ghost, never primary: the UI playthrough ships through the goal card's primary button. -->
            <Button variant="ghost" onclick={onopengit}>{fmt.t('release.openGit')}</Button>
        {/if}
    {:else}
        <Button variant="primary" disabled={!goal.ready} onclick={onship}>
            <code>{goal.command}</code>
        </Button>
    {/if}
    {#if ontoggle}
        <button
            type="button"
            class="fold-toggle"
            aria-expanded={open}
            aria-label={fmt.t(open ? 'release.collapse' : 'release.expand')}
            onclick={ontoggle}
        ></button>
    {/if}
</section>
