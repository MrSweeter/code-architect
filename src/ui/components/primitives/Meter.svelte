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

    const share = (part: number) => (max > 0 ? Math.min(1, part / max) : 0);
</script>

<div class="meter" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
    <div class="meter-fill" class:meter-full={value >= max} style:--share={share(value)}></div>
    {#if locked > 0}
        <div class="meter-locked" style:--share={share(locked)}></div>
    {/if}
</div>
