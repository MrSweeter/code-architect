<script lang="ts">
    import type { GameState } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import { gitLogRows } from '../lib/gitlog';

    let { state, fmt }: { state: GameState; fmt: Formatter } = $props();

    const rows = $derived(gitLogRows(state, fmt));
</script>

<section class="card git-log">
    <h3 class="card-title">$ {fmt.t('git.log.title')}</h3>
    <ol class="git-log-list">
        {#each rows as row (row.id)}
            <li class="git-log-row" class:git-log-own={row.own}>
                <span class="git-log-hash">{row.hash}</span>
                <span class="git-log-author">{row.author}</span>
                <span class="git-log-message">{row.message}</span>
            </li>
        {/each}
    </ol>
</section>
