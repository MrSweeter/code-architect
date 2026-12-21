<script lang="ts">
    import type { RewriteId } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import type { RewriteRow } from '../lib/rewrite';
    import Button from './primitives/Button.svelte';

    let {
        rows,
        pending,
        fmt,
        onpick,
    }: {
        rows: RewriteRow[];
        pending: number;
        fmt: Formatter;
        onpick: (id: RewriteId) => void;
    } = $props();
</script>

<section class="card rewrite-card">
    <h3 class="card-title"><code>{fmt.t('rewrite.title')}</code></h3>
    <p class="card-text">{fmt.t('rewrite.pending', { count: pending })}</p>
    <ul class="rewrite-list">
        {#each rows as row (row.id)}
            <li data-rewrite={row.id} class="rewrite-row">
                <span class="rewrite-name">{row.name}</span>
                <span class="rewrite-value">
                    {row.current}{#if row.next} → {row.next}{/if}
                </span>
                <Button variant="primary" disabled={!row.enabled} onclick={() => onpick(row.id)}>
                    {row.next ? fmt.t('rewrite.pick') : fmt.t('rewrite.maxed')}
                </Button>
            </li>
        {/each}
    </ul>
</section>
