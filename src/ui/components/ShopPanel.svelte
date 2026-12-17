<script lang="ts">
    import type { UpgradeId } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import type { UpgradeRow as Row } from '../lib/shop';
    import UpgradeRow from './UpgradeRow.svelte';

    let {
        rows,
        fmt,
        highlight = null,
        onbuy,
    }: {
        rows: Row[];
        fmt: Formatter;
        highlight?: UpgradeId | null;
        onbuy: (id: UpgradeId) => void;
    } = $props();
</script>

<section class="shop" aria-label={fmt.t('shop.title')}>
    <ul class="upgrades">
        {#each rows as row, index (row.id)}
            <UpgradeRow {row} {fmt} highlight={row.id === highlight} shortcut={index < 9 ? index + 1 : null} {onbuy} />
        {/each}
    </ul>
</section>
