<script lang="ts">
    import type { GameState } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import { gitLogRows } from '../lib/gitlog';

    let {
        state: game,
        fmt,
        covered = false,
        onread = () => {},
    }: {
        state: GameState;
        fmt: Formatter;
        /** The observer below only knows where the log is, not what stands over it. */
        covered?: boolean;
        onread?: () => void;
    } = $props();

    const rows = $derived(gitLogRows(game, fmt));

    /** Reads the log once its newest commit is on screen, not just its tab. */
    let newest: HTMLLIElement | undefined = $state();
    const unread = $derived(game.loreUnread.length);
    $effect(() => {
        if (!newest || unread === 0 || covered) {
            return;
        }
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                onread();
            }
        });
        observer.observe(newest);
        return () => observer.disconnect();
    });
</script>

<section class="card git-log">
    <h3 class="card-title">$ {fmt.t('git.log.title')}</h3>
    <ol class="git-log-list">
        {#each rows as row, index (row.id)}
            {#if index === 0}
                <li bind:this={newest} class="git-log-row" class:git-log-own={row.own}>{@render commit(row)}</li>
            {:else}
                <li class="git-log-row" class:git-log-own={row.own}>{@render commit(row)}</li>
            {/if}
        {/each}
    </ol>
</section>

{#snippet commit(row: (typeof rows)[number])}
    <span class="git-log-hash">{row.hash}</span>
    <span class="git-log-author">{row.author}</span>
    <span class="git-log-message">{row.message}</span>
{/snippet}
