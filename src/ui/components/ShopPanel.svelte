<script lang="ts">
    import type { EraId, RewriteId, UpgradeId } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import type { RewriteRow } from '../lib/rewrite';
    import { type ShopGroup, visibleRows } from '../lib/shop';
    import RewriteCard from './RewriteCard.svelte';
    import UpgradeRow from './UpgradeRow.svelte';

    let {
        groups,
        fmt,
        highlight = null,
        rewrites = [],
        pendingRewrites = 0,
        onbuy,
        ontoggle,
        onrewrite = () => {},
    }: {
        groups: ShopGroup[];
        fmt: Formatter;
        highlight?: UpgradeId | null;
        rewrites?: RewriteRow[];
        pendingRewrites?: number;
        onbuy: (id: UpgradeId) => void;
        ontoggle: (era: EraId) => void;
        onrewrite?: (id: RewriteId) => void;
    } = $props();

    /** Number-key hint of each visible row, in screen order. */
    const shortcuts = $derived(new Map(visibleRows(groups).map((row, index) => [row.id, index + 1])));
</script>

<section class="shop" aria-label={fmt.t('shop.title')}>
    {#if pendingRewrites > 0}
        <RewriteCard rows={rewrites} pending={pendingRewrites} {fmt} onpick={onrewrite} />
    {/if}
    {#each groups as group (group.era)}
        {@const listId = `shop-era-${group.era}`}
        <div class="shop-group shop-group-{group.kind}">
            {#if group.kind === 'past'}
                <button
                    type="button"
                    class="shop-era shop-era-toggle"
                    aria-expanded={!group.collapsed}
                    aria-controls={listId}
                    onclick={() => ontoggle(group.era)}
                >
                    <span>{fmt.t('shop.eraTitle', { era: group.era, name: fmt.t(`era.${group.era}.short`) })}</span>
                    <span class="shop-era-action">{group.collapsed ? fmt.t('shop.showEra') : fmt.t('shop.hideEra')}</span>
                </button>
            {:else}
                <h3 class="shop-era">{fmt.t('shop.eraTitle', { era: group.era, name: fmt.t(`era.${group.era}.short`) })}</h3>
            {/if}
            <ul class="upgrades" id={listId} hidden={group.collapsed}>
                {#each group.rows as row (row.id)}
                    {@const key = shortcuts.get(row.id)}
                    <UpgradeRow
                        {row}
                        {fmt}
                        highlight={row.id === highlight}
                        shortcut={key !== undefined && key <= 9 ? key : null}
                        {onbuy}
                    />
                {/each}
            </ul>
        </div>
    {/each}
</section>
