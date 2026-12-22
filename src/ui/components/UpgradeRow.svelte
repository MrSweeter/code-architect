<script lang="ts">
    import type { UpgradeId } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import type { RowStatus, UpgradeRow } from '../lib/shop';

    let {
        row,
        fmt,
        highlight = false,
        shortcut = null,
        onbuy,
    }: {
        row: UpgradeRow;
        fmt: Formatter;
        highlight?: boolean;
        /** Key that buys this row, shown where the design wants keyboard hints. */
        shortcut?: string | null;
        onbuy: (id: UpgradeId) => void;
    } = $props();

    const disabled = $derived(row.status !== 'ready');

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

<li data-upgrade={row.id} class="upgrade upgrade-{row.status}" class:upgrade-new={row.action === 'install'} class:upgrade-pulse={highlight}
    class:upgrade-notfound={row.notFound} class:upgrade-reveal={revealed}
    onanimationend={(event) => {
        if (event.animationName === 'reveal') {
            revealed = false;
        }
    }}
>
    <button
        type="button"
        class="upgrade-button"
        {disabled}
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
