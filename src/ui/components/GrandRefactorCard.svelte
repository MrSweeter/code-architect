<script lang="ts">
    import type { Formatter } from '../lib/formatter';
    import Button from './primitives/Button.svelte';

    let {
        fmt,
        ongrand,
        held = false,
    }: {
        fmt: Formatter;
        ongrand: () => void;
        /** A critical anomaly holds New Game+ until its incident fix. */
        held?: boolean;
    } = $props();

    let confirming = $state(false);

    function confirm() {
        confirming = false;
        ongrand();
    }
</script>

<section class="card grand-refactor">
    <h3 class="card-title">{fmt.t('ending.grandTitle')}</h3>
    <p class="card-text">{fmt.t('ending.grandText')}</p>
    {#if held}
        <p class="card-hint incident-held">{fmt.t('incident.held')}</p>
    {/if}
    {#if confirming && !held}
        <p class="refactor-confirm">{fmt.t('ending.grandConfirm')}</p>
        <div class="button-row">
            <Button variant="danger" onclick={confirm}>{fmt.t('common.confirm')}</Button>
            <Button variant="ghost" onclick={() => (confirming = false)}>{fmt.t('common.cancel')}</Button>
        </div>
    {:else}
        <Button variant="primary" disabled={held} onclick={() => (confirming = true)}
            >{fmt.t('ending.grandButton')}</Button
        >
    {/if}
</section>
