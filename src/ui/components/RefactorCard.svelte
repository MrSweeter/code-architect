<script lang="ts">
    import { nextMinorVersion, nextRelease, releaseBlocker, releaseVersion } from '../../core/engine/release';
    import { legacyKeepShare, moneyForCommits, prestigeGain } from '../../core/formulas';
    import type { GameState } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import Button from './primitives/Button.svelte';

    let {
        state,
        fmt,
        confirming = $bindable(false),
        onrefactor,
    }: {
        state: GameState;
        fmt: Formatter;
        confirming?: boolean;
        onrefactor: () => void;
    } = $props();

    const gain = $derived(prestigeGain(state));
    /** Shown while the next release still needs Commits; once unlocked, the shop shows its card. */
    const lockedRelease = $derived(releaseBlocker(state) === 'commits' ? nextRelease(state) : null);
    const nextCommitAt = $derived(moneyForCommits(state, gain + 1));
    const keepShare = $derived(legacyKeepShare(state));

    function confirm() {
        confirming = false;
        onrefactor();
    }
</script>

<section class="card refactor" class:refactor-ready={gain >= 1}>
    <h3 class="card-title">{fmt.t('refactor.title')}</h3>
    <p class="card-text">{fmt.t('refactor.description')}</p>
    <div class="refactor-gain">
        <span class="refactor-gain-label">{fmt.t('refactor.gain')}</span>
        <span class="refactor-gain-value">+{fmt.number(gain)}</span>
    </div>
    {#if gain < 1}
        <p class="card-hint">{fmt.t('refactor.unavailable', { amount: fmt.money(nextCommitAt) })}</p>
    {:else}
        <p class="card-hint">{fmt.t('refactor.next', { amount: fmt.money(nextCommitAt) })}</p>
    {/if}
    {#if lockedRelease}
        {@const params = {
            version: releaseVersion(state.era, state.ngPlus),
            era: fmt.t(`era.${lockedRelease.id}.short`),
        }}
        {#if gain >= 1 && state.lifetimeCommits + gain >= lockedRelease.unlockLifetimeCommits}
            <p class="card-hint refactor-unlocks">{fmt.t('refactor.unlocksRelease', params)}</p>
        {:else}
            <p class="card-hint">
                {fmt.t('refactor.nextEra', {
                    ...params,
                    commits: fmt.number(lockedRelease.unlockLifetimeCommits),
                    current: fmt.number(state.lifetimeCommits),
                })}
            </p>
        {/if}
    {/if}
    {#if state.critical}
        <p class="card-hint incident-held">{fmt.t('incident.held')}</p>
    {/if}
    {#if keepShare > 0}
        <p class="card-hint">{fmt.t('refactor.keep', { share: Math.round(keepShare * 100) })}</p>
    {/if}
    {#if confirming && !state.critical}
        <p class="refactor-confirm">{fmt.t('refactor.confirm', { commits: fmt.number(gain) })}</p>
        <div class="button-row">
            <Button variant="primary" onclick={confirm}>{fmt.t('common.confirm')}</Button>
            <Button variant="ghost" onclick={() => (confirming = false)}>{fmt.t('common.cancel')}</Button>
        </div>
    {:else}
        <Button variant="primary" disabled={gain < 1 || state.critical !== null} onclick={() => (confirming = true)}>
            <code>{fmt.t('refactor.button', { version: nextMinorVersion(state) })}</code>
        </Button>
    {/if}
</section>
