<script lang="ts">
    import { BUY_AMOUNTS, type BuyAmount } from '../../core/types';
    import type { Formatter } from '../lib/formatter';

    let {
        amount,
        fmt,
        onselect,
    }: {
        amount: BuyAmount;
        fmt: Formatter;
        onselect: (amount: BuyAmount) => void;
    } = $props();
</script>

<div class="buy-amount-bar">
<div class="buy-amount" role="radiogroup" aria-label={fmt.t('shop.amountLabel')}>
    {#each BUY_AMOUNTS as option (option)}
        <button
            type="button"
            role="radio"
            class="buy-amount-option"
            class:buy-amount-active={option === amount}
            aria-checked={option === amount}
            onclick={() => onselect(option)}
        >
            {option === 'max' ? fmt.t('shop.amountMax') : fmt.t('shop.count', { count: option })}
        </button>
    {/each}
</div>
</div>
