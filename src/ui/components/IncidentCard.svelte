<script lang="ts">
    import { CRITICALS } from '../../core/data/criticals';
    import type { ActiveCritical } from '../../core/types';
    import type { Formatter } from '../lib/formatter';

    let {
        critical,
        time,
        fmt,
        onfix,
    }: {
        critical: ActiveCritical;
        time: number;
        fmt: Formatter;
        onfix: () => void;
    } = $props();

    const def = $derived(CRITICALS[critical.kind]);
    const downtime = $derived(Math.max(0, time - critical.spawnedAt));
</script>

<section class="incident-card" role="alert" aria-labelledby="incident-title">
    <header class="incident-head">
        <span class="incident-badge">{fmt.t('incident.title')}</span>
        <span class="incident-label" id="incident-title">{def.consoleLabel}</span>
        <span class="incident-downtime">{fmt.t('incident.downtime', { duration: fmt.duration(downtime) })}</span>
    </header>
    <div class="incident-body">
        <ul class="incident-info">
            <li>{fmt.t('incident.blocked')}</li>
            <li>{fmt.t('incident.held')}</li>
            <li>{fmt.t('incident.loss', { amount: fmt.money(critical.incomeBefore * downtime) })}</li>
        </ul>
        <ol class="incident-steps">
            {#each def.steps as command, index (index)}
                <li
                    class="incident-step"
                    class:incident-step-done={index < critical.step}
                    class:incident-step-current={index === critical.step}
                >
                    <span class="incident-step-mark" aria-hidden="true"
                        >{index < critical.step ? '✓' : index === critical.step ? '▶' : '·'}</span
                    >
                    <code>{command}</code>
                </li>
            {/each}
        </ol>
        <p class="incident-hint">{fmt.t('incident.fixHint')}</p>
    </div>
    <button type="button" class="incident-fix" aria-keyshortcuts="P" onclick={onfix}>
        <kbd class="key-cap" aria-hidden="true">P</kbd>
        {fmt.t('incident.fix', { step: critical.step + 1, steps: def.steps.length })}
    </button>
</section>
