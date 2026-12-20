<script lang="ts">
    import type { Formatter } from '../lib/formatter';
    import type { GoalCard } from '../lib/goal';
    import Button from './primitives/Button.svelte';
    import Meter from './primitives/Meter.svelte';

    let { goal, fmt, onship }: { goal: GoalCard; fmt: Formatter; onship: () => void } = $props();
</script>

<section class="card goal goal-{goal.kind}" class:goal-ready={goal.ready}>
    <h3 class="card-title">{goal.title}</h3>
    <p class="card-text">{goal.description}</p>
    <Meter value={goal.money} max={goal.cost} label={goal.title} />
    <p class="card-hint">{goal.progressLabel}</p>
    {#if goal.held}
        <p class="card-hint incident-held">{fmt.t('incident.held')}</p>
    {/if}
    <Button variant="primary" disabled={!goal.ready} onclick={onship}>
        <code>{goal.command}</code>
    </Button>
</section>
