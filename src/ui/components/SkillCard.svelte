<script lang="ts">
    import type { SkillId } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import type { SkillRow } from '../lib/shop';

    let { row, fmt, onbuy }: { row: SkillRow; fmt: Formatter; onbuy: (id: SkillId) => void } = $props();
</script>

<li data-skill={row.id} class="skill skill-{row.status}" class:skill-owned={row.level > 0}>
    <button type="button" class="skill-button" disabled={row.status !== 'ready'} onclick={() => onbuy(row.id)}>
        <span class="skill-head">
            <span class="skill-name">{row.name}</span>
            <span class="skill-level">{row.levelLabel}</span>
        </span>
        <span class="skill-description">{row.description}</span>
        <span class="skill-cost">{row.status === 'maxed' ? fmt.t('git.maxed') : row.costLabel}</span>
        {#if row.incomeLabel !== null}
            <span
                class="skill-income"
                class:skill-income-up={(row.incomeEffect ?? 0) > 0}
                class:skill-income-down={(row.incomeEffect ?? 0) < 0}>{row.incomeLabel}</span
            >
        {/if}
    </button>
</li>
