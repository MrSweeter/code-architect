<script lang="ts">
    import type { CodeLanguageId, GameState } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import { commitRow } from '../lib/gitlog';
    import { endingCommand } from '../lib/goal';
    import GrandRefactorCard from './GrandRefactorCard.svelte';
    import Button from './primitives/Button.svelte';
    import WallCard from './WallCard.svelte';

    let {
        version,
        state,
        fmt,
        language,
        autofocus = true,
        covered = false,
        onclose,
        ongrand = () => {},
        onendcard = () => {},
    }: {
        version: string;
        state: GameState;
        fmt: Formatter;
        language: CodeLanguageId;
        /** Off in artboards: focusing would scroll the page to the sample. */
        autofocus?: boolean;
        /** Under the story screen, which is on its way out: in sight, not in reach. */
        covered?: boolean;
        onclose: () => void;
        ongrand?: () => void;
        onendcard?: () => void;
    } = $props();

    const titleId = $props.id();

    /** Focuses the button so Space and Enter close the screen instead of running the script behind it. */
    function focusButton(node: HTMLElement) {
        if (autofocus && !covered) {
            // On a phone the button is below the fold: the screen must still open on its first line.
            node.querySelector('button')?.focus({ preventScroll: true });
        }
    }

    /** The first ending has just staged these lines on a screen of their own: only the later ones quote them. */
    const reveal = $derived(state.ngPlus > 0 ? commitRow(fmt, 'p_reveal', true) : null);
    /** The ending's own numbers, as on the end card: the game goes on behind the screen. */
    const totals = $derived(
        state.ending ?? {
            playSeconds: state.singularityAt ?? state.stats.playSeconds,
            refactors: state.refactorCount,
            commits: state.lifetimeCommits,
            money: state.lifetimeMoneyEarned,
            patched: state.stats.anomaliesPatched,
            crits: state.stats.crits,
            quantumHits: state.stats.quantumHits,
        },
    );
    const stats = $derived([
        { label: fmt.t('settings.playTime'), value: fmt.duration(totals.playSeconds) },
        { label: fmt.t('settings.refactors'), value: fmt.number(totals.refactors) },
        { label: fmt.t('ending.commits'), value: fmt.number(totals.commits) },
        { label: fmt.t('settings.lifetimeMoney'), value: fmt.money(totals.money) },
        { label: fmt.t('settings.patched'), value: fmt.number(totals.patched) },
        { label: fmt.t('settings.crits'), value: fmt.number(totals.crits + totals.quantumHits) },
    ]);
</script>

<div
    class="celebration celebration-ending"
    role="dialog"
    aria-modal="true"
    aria-labelledby={titleId}
    inert={covered}
    {@attach focusButton}
>
    <div class="celebration-panel">
        <p class="celebration-kicker"><code>$ {endingCommand(version, language, fmt.locale)}</code></p>
        <h2 class="celebration-title" id={titleId}>{fmt.t('ending.title')}</h2>
        <p class="celebration-text">{fmt.t('ending.text')}</p>
        {#if reveal}
            <figure class="celebration-quote">
                <p class="celebration-quote-script">{fmt.t('lore.s_hello')}</p>
                <p class="git-log-row" class:git-log-own={reveal.own}>
                    <span class="git-log-hash">{reveal.hash}</span>
                    <span class="git-log-author">{reveal.author}</span>
                    <span class="git-log-message">{reveal.message}</span>
                </p>
            </figure>
        {/if}
        <dl class="stats celebration-stats">
            {#each stats as stat (stat.label)}
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
            {/each}
        </dl>
        <p class="card-hint">{fmt.t('ending.after')}</p>
        <Button variant="primary" onclick={onclose}>
            {fmt.t('ending.keepPlaying')}
        </Button>
        {#if state.singularityAt !== null}
            <WallCard {fmt} onmake={state.ending ? onendcard : undefined} />
            <GrandRefactorCard {fmt} {ongrand} held={state.critical !== null} />
        {/if}
    </div>
</div>
