<script lang="ts">
    import { ANOMALIES } from '../../core/data/anomalies';
    import type { ActiveAnomaly } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import type { LogEntry } from '../lib/log';

    let {
        anomalies,
        log,
        time,
        fmt,
        onpatch,
    }: {
        anomalies: ActiveAnomaly[];
        log: LogEntry[];
        time: number;
        fmt: Formatter;
        onpatch: (uid: number) => void;
    } = $props();

    const recent = $derived([...log].reverse().slice(0, 30));
</script>

<section class="console" aria-label={fmt.t('console.title')}>
    <header class="console-title">{fmt.t('console.title')}</header>
    {#if anomalies.length > 0}
        <ul class="anomalies">
            {#each anomalies as anomaly (anomaly.uid)}
                {@const def = ANOMALIES[anomaly.kind]}
                <li>
                    <button
                        type="button"
                        class="anomaly anomaly-{anomaly.kind}"
                        title={fmt.t(`anomaly.${anomaly.kind}.reward`)}
                        onclick={() => onpatch(anomaly.uid)}
                    >
                        <span class="anomaly-label">{def.consoleLabel}</span>
                        <span class="anomaly-penalty">{fmt.t(`anomaly.${anomaly.kind}.penalty`)}</span>
                        <span class="anomaly-action">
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
            <li class="log-line log-{entry.tone}">{entry.render(fmt)}</li>
        {:else}
            <li class="log-line log-empty">{fmt.t('console.empty')}</li>
        {/each}
    </ol>
</section>
