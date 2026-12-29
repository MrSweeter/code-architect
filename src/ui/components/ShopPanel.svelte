<script lang="ts">
    import { tick } from 'svelte';
    import type { BuyAmount as Amount, EraId, RewriteId, UpgradeId } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import type { Refusal } from '../lib/refusal';
    import type { RewriteRow } from '../lib/rewrite';
    import { revealInPane } from '../lib/scroll';
    import { type ShopGroup, shortcutRows } from '../lib/shop';
    import { upgradeKey } from '../lib/shortcuts';
    import BuyAmount from './BuyAmount.svelte';
    import RewriteCard from './RewriteCard.svelte';
    import UpgradeRow from './UpgradeRow.svelte';

    let {
        groups,
        fmt,
        highlight = null,
        refused = null,
        rewrites = [],
        pendingRewrites = 0,
        amount = 1,
        onamount = () => {},
        onbuy,
        ontoggle,
        onrewrite = () => {},
    }: {
        groups: ShopGroup[];
        fmt: Formatter;
        highlight?: UpgradeId | null;
        refused?: Refusal | null;
        rewrites?: RewriteRow[];
        pendingRewrites?: number;
        /** Levels one click buys; every row prices that many, capped by its levels left. */
        amount?: Amount;
        onamount?: (amount: Amount) => void;
        onbuy: (id: UpgradeId) => void;
        ontoggle: (era: EraId) => void;
        onrewrite?: (id: RewriteId) => void;
    } = $props();

    /** Number-key hint of the current era's rows. */
    const shortcuts = $derived(new Map(shortcutRows(groups).map((row, index) => [row.id, String(index + 1)])));

    const wanted = $derived(refused?.target.type === 'upgrade' ? refused.target.id : null);

    /** The instruction to install first can be far from the one refused. */
    let shop: HTMLElement | undefined = $state();
    $effect(() => {
        if (!wanted || !shop) {
            return;
        }
        const panel = shop;
        tick().then(() => {
            const pane = panel.closest('.panel-body');
            const row = panel.querySelector('.upgrade-wanted');
            if (pane && row) {
                // The buy amount sticks to the top of the list, over the rows.
                revealInPane(pane, row, row, panel.querySelector<HTMLElement>('.buy-amount-bar')?.offsetHeight);
            }
        });
    });
</script>

{#snippet title(group: ShopGroup)}
    {#if group.era === null}
        {fmt.t('shop.alwaysTitle')}
    {:else}
        {fmt.t('shop.eraTitle', { era: group.era, name: fmt.t(`era.${group.era}.short`) })}
    {/if}
    {#if group.completed}<span class="shop-era-done">{fmt.t('shop.eraDone')}</span>{/if}
{/snippet}

<section class="shop" bind:this={shop} aria-label={fmt.t('shop.title')}>
    {#if pendingRewrites > 0}
        <RewriteCard rows={rewrites} pending={pendingRewrites} {fmt} onpick={onrewrite} />
    {/if}
    <BuyAmount {amount} {fmt} onselect={onamount} />
    {#each groups as group (group.era ?? group.kind)}
        {@const listId = `shop-era-${group.era ?? group.kind}`}
        <div class="shop-group shop-group-{group.kind}">
            {#if group.kind === 'past'}
                <button
                    type="button"
                    class="shop-era shop-era-toggle"
                    aria-expanded={!group.collapsed}
                    aria-controls={listId}
                    onclick={() => group.era !== null && ontoggle(group.era)}
                >
                    <span>{@render title(group)}</span>
                    <span class="shop-era-action">{group.collapsed ? fmt.t('shop.showEra') : fmt.t('shop.hideEra')}</span>
                </button>
            {:else}
                <h3 class="shop-era"><span>{@render title(group)}</span></h3>
            {/if}
            <ul class="upgrades" id={listId} hidden={group.collapsed}>
                {#each group.rows as row (row.id)}
                    {@const key = upgradeKey(row.id) ?? shortcuts.get(row.id) ?? null}
                    <UpgradeRow
                        {row}
                        {fmt}
                        highlight={row.id === highlight}
                        refused={row.id === refused?.source}
                        wanted={row.id === wanted}
                        shortcut={key}
                        {onbuy}
                    />
                {/each}
            </ul>
        </div>
    {/each}
</section>
