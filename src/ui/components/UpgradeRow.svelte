<script lang="ts">
    import type { UpgradeId } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import type { RowStatus, UpgradeRow } from '../lib/shop';

    let {
        row,
        fmt,
        highlight = false,
        refused = false,
        wanted = false,
        shortcut = null,
        onbuy,
    }: {
        row: UpgradeRow;
        fmt: Formatter;
        highlight?: boolean;
        /** The player just tried to buy it and could not: its reason blinks. */
        refused?: boolean;
        /** An instruction just refused needs this one first: its signature blinks. */
        wanted?: boolean;
        /** Key that buys this row, shown where the design wants keyboard hints. */
        shortcut?: string | null;
        onbuy: (id: UpgradeId) => void;
    } = $props();

    const maxed = $derived(row.status === 'maxed');

    /** Set for one animation when the row's parent gets installed: the instruction reveals itself. */
    let revealed = $state(false);
    let previous: RowStatus | null = null;
    $effect(() => {
        if (previous === 'requires' && row.status !== 'requires') {
            revealed = true;
        }
        previous = row.status;
    });
</script>

<!-- A blocked row still takes the click, to answer with what it lacks: only a maxed one is really disabled. -->
<li data-upgrade={row.id} class="upgrade upgrade-{row.status}" class:upgrade-new={row.action === 'install'} class:upgrade-pulse={highlight}
    class:upgrade-notfound={row.notFound} class:upgrade-reveal={revealed} class:upgrade-refused={refused} class:upgrade-wanted={wanted}
    onanimationend={(event) => {
        if (event.animationName === 'reveal') {
            revealed = false;
        }
    }}
>
    <button
        type="button"
        class="upgrade-button"
        disabled={maxed}
        aria-disabled={!maxed && row.status !== 'ready' ? true : undefined}
        aria-keyshortcuts={shortcut ?? undefined}
        onclick={() => onbuy(row.id)}
    >
        <span class="upgrade-head">
            <span class="upgrade-title">
                {#if shortcut !== null}<kbd class="key-cap" aria-hidden="true">{shortcut}</kbd>{/if}
                <code class="upgrade-signature">{row.signature}</code>
            </span>
            <span class="upgrade-level">{row.level > 0 ? row.levelLabel : row.ramLabel}</span>
        </span>
        <span class="upgrade-description">{row.description}</span>
        {#if row.notFound}<span class="upgrade-status upgrade-404">{fmt.t('shop.notFound')}</span>{/if}
        <span class="upgrade-foot">
            <span class="upgrade-action">
                {fmt.t(row.action === 'install' ? 'shop.install' : 'shop.upgrade')}
                {#if row.countLabel}{' '}<span class="upgrade-count">{row.countLabel}</span>{/if}
            </span>
            {#if row.status === 'ready' || row.status === 'funds'}
                <span class="upgrade-cost">{row.costLabel}</span>
            {:else}
                <span class="upgrade-status">{row.statusLabel}</span>
            {/if}
        </span>
    </button>
</li>
