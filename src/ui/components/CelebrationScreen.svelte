<script lang="ts">
    import type { CodeLanguageId, EraId, GameState } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import { storyQuote } from '../lib/gitlog';
    import { type Celebration, celebrationCommand } from '../lib/goal';
    import GrandRefactorCard from './GrandRefactorCard.svelte';
    import Button from './primitives/Button.svelte';
    import WallCard from './WallCard.svelte';

    let {
        celebration,
        state,
        fmt,
        language,
        autofocus = true,
        onclose,
        ongrand = () => {},
        onendcard = () => {},
    }: {
        celebration: Celebration;
        state: GameState;
        fmt: Formatter;
        language: CodeLanguageId;
        /** Off in artboards: focusing would scroll the page to the sample. */
        autofocus?: boolean;
        onclose: () => void;
        ongrand?: () => void;
        onendcard?: () => void;
    } = $props();

    const titleId = $props.id();

    /** Focuses the button so Space and Enter close the screen instead of running the script behind it. */
    function focusButton(node: HTMLElement, enabled: boolean) {
        if (enabled) {
            // On a phone the button is below the fold: the screen must still open on its first line.
            node.querySelector('button')?.focus({ preventScroll: true });
        }
    }

    const ending = $derived(celebration.kind === 'singularity');
    const title = $derived(
        celebration.kind === 'release'
            ? fmt.t('celebrate.title', { version: celebration.version })
            : fmt.t('ending.title'),
    );
    const text = $derived(
        celebration.kind === 'release'
            ? fmt.t(`celebrate.era.${celebration.era as Exclude<EraId, 1>}`)
            : fmt.t('ending.text'),
    );
    const quote = $derived(storyQuote(celebration, state, fmt));
    /** The ending's own numbers, as on the end card: the game goes on behind the screen. */
    const totals = $derived(
        ending && state.ending
            ? state.ending
            : {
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
        ...(ending
            ? [
                  { label: fmt.t('settings.lifetimeMoney'), value: fmt.money(totals.money) },
                  { label: fmt.t('settings.patched'), value: fmt.number(totals.patched) },
                  { label: fmt.t('settings.crits'), value: fmt.number(totals.crits + totals.quantumHits) },
              ]
            : []),
    ]);
</script>

<div
    class="celebration"
    class:celebration-ending={ending}
    role="dialog"
    aria-modal="true"
    aria-labelledby={titleId}
    use:focusButton={autofocus}
>
    <div class="celebration-panel">
        <p class="celebration-kicker"><code>$ {celebrationCommand(celebration, language, fmt.locale)}</code></p>
        <h2 class="celebration-title" id={titleId}>{title}</h2>
        <p class="celebration-text">{text}</p>
        {#if quote}
            <figure class="celebration-quote">
                <p class="celebration-quote-script">{quote.script}</p>
                <p class="git-log-row" class:git-log-own={quote.commit.own}>
                    <span class="git-log-hash">{quote.commit.hash}</span>
                    <span class="git-log-author">{quote.commit.author}</span>
                    <span class="git-log-message">{quote.commit.message}</span>
                </p>
            </figure>
        {/if}
        <dl class="stats celebration-stats">
            {#each stats as stat (stat.label)}
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
            {/each}
        </dl>
        <p class="card-hint">{ending ? fmt.t('ending.after') : fmt.t('celebrate.next')}</p>
        <Button variant="primary" onclick={onclose}>
            {ending ? fmt.t('ending.keepPlaying') : fmt.t('celebrate.continue')}
        </Button>
        {#if ending && state.singularityAt !== null}
            <WallCard {fmt} onmake={state.ending ? onendcard : undefined} />
            <GrandRefactorCard {fmt} {ongrand} held={state.critical !== null} />
        {/if}
    </div>
</div>
