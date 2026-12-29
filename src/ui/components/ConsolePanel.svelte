<script lang="ts">
    import { anomalyLabel } from '../../core/data/anomalies';
    import type { ActiveAnomaly, ActiveCritical, CodeLanguageId, EraId } from '../../core/types';
    import { anomalyReward } from '../lib/descriptions';
    import type { Formatter } from '../lib/formatter';
    import type { GitLogRow } from '../lib/gitlog';
    import { anomalyPenalty, type LogEntry } from '../lib/log';
    import type { StoryDrawing } from '../lib/story';
    import IncidentCard from './IncidentCard.svelte';
    import StoryMark from './StoryMark.svelte';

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
        pin = null,
        drawing = 'passage',
        checkout = null,
        onunpin = () => {},
        oncheckout = () => {},
        onopenlog = () => {},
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
        /** The new line of the story: a commit, or what the script says. */
        pin?: GitLogRow | string | null;
        drawing?: StoryDrawing;
        /** The branch the pinned commit offers; `main` once the player is on it, in `language`. */
        checkout?: CodeLanguageId | 'main' | null;
        onunpin?: () => void;
        oncheckout?: () => void;
        onopenlog?: () => void;
    } = $props();

    const recent = $derived([...log].reverse().slice(0, 30));
</script>

<section class="console" aria-label={fmt.t('console.title')}>
    <header class="console-title">{fmt.t('console.title')}</header>
    {#if critical}
        <IncidentCard {critical} {time} {fmt} {onfix} />
    {/if}
    {#if pin && !critical}
        <div class="console-pin" role="status">
            <StoryMark {drawing} />
            {#if checkout === 'main'}
                <p class="git-log-row">{fmt.t('story.onBranch', { branch: language })}</p>
            {:else if typeof pin === 'string'}
                <p class="log-lore story-script">{pin}</p>
            {:else}
                <p class="git-log-row" class:git-log-own={pin.own}>
                    <span class="git-log-hash">{pin.hash}</span>
                    <span class="git-log-author">{pin.author}</span>
                    <span class="git-log-message">{pin.message}</span>
                </p>
            {/if}
            <span class="console-pin-actions">
                {#if typeof pin !== 'string' && !checkout}
                    <button type="button" onclick={onopenlog}>{fmt.t('story.openLog')}</button>
                {/if}
                <button type="button" onclick={onunpin}>{fmt.t('hint.dismiss')}</button>
                {#if checkout}
                    <button type="button" class="console-checkout" onclick={oncheckout}
                        ><code>git checkout {checkout}</code></button
                    >
                {/if}
            </span>
        </div>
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
