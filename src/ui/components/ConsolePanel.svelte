<script lang="ts">
    import { anomalyLabel } from '../../core/data/anomalies';
    import type { ActiveAnomaly, ActiveCritical, CodeLanguageId, EraId } from '../../core/types';
    import { anomalyReward } from '../lib/descriptions';
    import type { Formatter } from '../lib/formatter';
    import { anomalyPenalty, type LogEntry } from '../lib/log';
    import IncidentCard from './IncidentCard.svelte';

    let {
        anomalies,
        critical = null,
        log,
        time,
        era,
        fmt,
        language,
        onpatch,
        onfix = () => {},
        hint = null,
        ondismiss = () => {},
    }: {
        anomalies: ActiveAnomaly[];
        critical?: ActiveCritical | null;
        log: LogEntry[];
        time: number;
        era: EraId;
        fmt: Formatter;
        language: CodeLanguageId;
        onpatch: (uid: number) => void;
        onfix?: () => void;
        /** The stall hint line, prompt included, pinned above everything but the incident. */
        hint?: string | null;
        ondismiss?: () => void;
    } = $props();

    const recent = $derived([...log].reverse().slice(0, 30));
</script>

<section class="console" aria-label={fmt.t('console.title')}>
    <header class="console-title">{fmt.t('console.title')}</header>
    {#if critical}
        <IncidentCard {critical} {time} {fmt} {onfix} />
    {/if}
    {#if hint}
        <p class="console-hint" role="status">
            <span class="console-hint-text">{hint}</span>
            <button type="button" class="console-hint-dismiss" onclick={ondismiss}>{fmt.t('hint.dismiss')}</button>
        </p>
    {/if}
    {#if anomalies.length > 0}
        <ul class="anomalies">
            {#each anomalies as anomaly, index (anomaly.uid)}
                <li>
                    <button
                        type="button"
                        class="anomaly anomaly-{anomaly.kind}"
                        title={anomalyReward(fmt, anomaly.kind)}
                        aria-keyshortcuts={index === 0 && !critical ? 'P' : undefined}
                        onclick={() => onpatch(anomaly.uid)}
                    >
                        <span class="anomaly-label">{anomalyLabel(anomaly.kind, era)}</span>
                        <span class="anomaly-penalty">{anomalyPenalty(fmt, anomaly, language)}</span>
                        <span class="anomaly-action">
                            {#if index === 0 && !critical}<kbd class="key-cap" aria-hidden="true">P</kbd>{/if}
                            {fmt.t('console.patch')}
                            {#if anomaly.expiresAt !== null}
                                ({fmt.duration(anomaly.expiresAt - time)})
                            {/if}
                        </span>
                    </button>
                </li>
            {/each}
        </ul>
    {/if}
    <ol class="log" aria-live="polite">
        {#each recent as entry (entry.id)}
            <li class="log-line log-{entry.tone}">{entry.render(fmt, language)}</li>
        {:else}
            <li class="log-line log-empty">{fmt.t('console.empty')}</li>
        {/each}
    </ol>
</section>
