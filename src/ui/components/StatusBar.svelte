<script lang="ts">
    import type { Snippet } from 'svelte';
    import { ERAS } from '../../core/data/eras';
    import { currentVersion, formatVersion } from '../../core/engine/release';
    import {
        commitMultiplier,
        currentEra,
        cyclesPerSecond,
        incomePerSecond,
        momentumFactor,
        qubitsPerSecond,
        ramLocked,
        ramMax,
        ramUsed,
        starsPerSecond,
        visitorsPerSecond,
    } from '../../core/formulas';
    import type { GameState } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import type { Refusal } from '../lib/refusal';
    import { compactStats, type StatId, visitorEffect, visitorTip } from '../lib/status';
    import Meter from './primitives/Meter.svelte';

    let {
        state,
        fmt,
        refused = null,
        titleAction,
        open = false,
        ontoggle,
    }: {
        state: GameState;
        fmt: Formatter;
        /** The figure it lacks blinks. */
        refused?: Refusal | null;
        /** Inline after the game title: the debug toggle of debug builds. */
        titleAction?: Snippet;
        /** Phones only: two rows, or every stat. */
        open?: boolean;
        ontoggle?: () => void;
    } = $props();

    const era = $derived(currentEra(state));
    const used = $derived(ramUsed(state));
    const max = $derived(ramMax(state));
    const locked = $derived(ramLocked(state));
    const unit = $derived(ERAS[era].ramUnit);
    const version = $derived(formatVersion(currentVersion(state)));
    const compact = $derived(compactStats(era));
    const lacking = $derived(refused?.target.type === 'stat' ? refused.target.stat : null);
    const detail = (id: StatId) => !compact.includes(id);
</script>

<div class="status-bar">
    <span class="status-title">{fmt.t('status.title')}</span>
    <div class="brand">
        <span class="brand-title"><span class="brand-name">{fmt.t('app.title')}</span>{@render titleAction?.()}</span>
        <span class="brand-era">{fmt.t('status.era')} {era}<span class="brand-era-name">{` - ${fmt.t(`era.${era}.name`)}`}</span> · <code class="brand-version">{version}</code></span>
    </div>
    {#if state.critical}
        <div class="stat stat-incident" aria-live="assertive">
            <span class="stat-label">{fmt.t(`incident.down.${state.critical.kind}`)}</span>
            <span class="stat-value">{fmt.duration(Math.max(0, state.time - state.critical.spawnedAt))}</span>
        </div>
    {/if}
    <div class="stat stat-money" class:stat-refused={lacking === 'money'}>
        <span class="stat-label">{fmt.t('status.money')}</span>
        <span class="stat-value">{fmt.money(state.money)}</span>
        <span class="stat-sub">{fmt.t('status.perSecond', { value: fmt.money(incomePerSecond(state)) })}</span>
    </div>
    <div class="stat stat-speed" class:stat-detail={detail('speed')}>
        <span class="stat-label">{fmt.t('status.speed')}</span>
        <span class="stat-value">{fmt.t('status.cyclesPerSecond', { value: fmt.number(cyclesPerSecond(state)) })}</span>
    </div>
    <div class="stat stat-ram" class:stat-detail={detail('ram')} class:stat-refused={lacking === 'ram'} class:stat-ram-locked={locked > 0}>
        <span class="stat-label">{fmt.t('status.ram')}</span>
        <span class="stat-value">{used}/{max} {unit}</span>
        <Meter value={used} {max} {locked} label={fmt.t('status.ram')} />
        {#if locked > 0}
            <span class="stat-sub stat-alert">{fmt.t('status.ramLocked', { value: locked })}</span>
        {/if}
    </div>
    <div class="stat stat-commits" class:stat-detail={detail('commits')} class:stat-refused={lacking === 'commits'}>
        <span class="stat-label">{fmt.t('status.commits')}</span>
        <span class="stat-value">{fmt.number(state.commits)}</span>
        <span class="stat-sub"
            >{fmt.t('status.commitBonus', { value: fmt.number((commitMultiplier(state) - 1) * 100) })}</span
        >
    </div>
    {#if era >= 3}
        <div class="stat stat-visitors" class:stat-detail={detail('visitors')} title={visitorTip(fmt)}>
            <span class="stat-label">{fmt.t('status.visitors')}</span>
            <span class="stat-value">{fmt.number(state.visitors)}</span>
            <span class="stat-sub">{fmt.t('status.perSecond', { value: fmt.number(visitorsPerSecond(state)) })}</span>
            <span class="stat-sub">{visitorEffect(state, fmt)}</span>
        </div>
    {/if}
    {#if era >= 5}
        <div class="stat stat-stars" class:stat-detail={detail('stars')} class:stat-refused={lacking === 'stars'}>
            <span class="stat-label">{fmt.t('status.stars')}</span>
            <span class="stat-value">{fmt.number(state.stars)}</span>
            <span class="stat-sub">{fmt.t('status.perSecond', { value: fmt.number(starsPerSecond(state)) })}</span>
        </div>
    {/if}
    {#if era >= 8}
        <div class="stat stat-qubits" class:stat-detail={detail('qubits')} class:stat-refused={lacking === 'qubits'}>
            <span class="stat-label">{fmt.t('status.qubits')}</span>
            <span class="stat-value">{fmt.number(state.qubits)}</span>
            <span class="stat-sub">{fmt.t('status.perSecond', { value: fmt.number(qubitsPerSecond(state)) })}</span>
        </div>
    {/if}
    {#if state.upgrades.goto_loop > 0}
        <div class="stat stat-momentum" class:stat-detail={detail('momentum')}>
            <span class="stat-label">{fmt.t('status.momentum', { value: fmt.number(momentumFactor(state)) })}</span>
        </div>
    {/if}
    {#if ontoggle}
        <button
            type="button"
            class="fold-toggle"
            aria-expanded={open}
            aria-label={fmt.t(open ? 'status.collapse' : 'status.expand')}
            onclick={ontoggle}
        ></button>
    {/if}
</div>
