<script lang="ts">
    let {
        value,
        max,
        locked = 0,
        label,
    }: {
        value: number;
        max: number;
        locked?: number;
        label: string;
    } = $props();

    const share = (part: number) => (max > 0 ? Math.min(100, (part / max) * 100) : 0);
</script>

<div class="meter" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
    <div class="meter-fill" class:meter-full={value >= max} style:width="{share(value)}%"></div>
    {#if locked > 0}
        <div class="meter-locked" style:width="{share(locked)}%"></div>
    {/if}
</div>
