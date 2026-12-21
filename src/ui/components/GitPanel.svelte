<script lang="ts">
    import { BALANCE } from '../../core/data/balance';
    import { commitBonus } from '../../core/formulas';
    import type { GameState, SkillId } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import type { GoalCard as Goal } from '../lib/goal';
    import { skillRows } from '../lib/shop';
    import GitLogCard from './GitLogCard.svelte';
    import GoalCard from './GoalCard.svelte';
    import GrandRefactorCard from './GrandRefactorCard.svelte';
    import RefactorCard from './RefactorCard.svelte';
    import SkillCard from './SkillCard.svelte';

    let {
        state,
        fmt,
        goal = null,
        onrefactor,
        onbuyskill,
        onship = () => {},
        ongrand = () => {},
    }: {
        state: GameState;
        fmt: Formatter;
        /** Repeated from the shop: a Refactoring is often what unlocks it, and the player is here then. */
        goal?: Goal | null;
        onrefactor: () => void;
        onbuyskill: (id: SkillId) => void;
        onship?: () => void;
        ongrand?: () => void;
    } = $props();

    const rows = $derived(skillRows(state, fmt));
</script>

<div class="git">
    <RefactorCard {state} {fmt} {onrefactor} />
    {#if goal}
        <GoalCard {goal} {fmt} {onship} />
    {/if}
    {#if state.singularityAt !== null}
        <GrandRefactorCard {fmt} {ongrand} held={state.critical !== null} />
    {/if}
    <section class="card skills">
        <h3 class="card-title">{fmt.t('git.title')}</h3>
        <p class="card-text">{fmt.t('git.available', { commits: fmt.number(state.commits) })}</p>
        <p class="card-hint">
            {fmt.t('git.spendWarning', {
                ten: fmt.number(Math.round(commitBonus(10) * 100)),
                hundred: fmt.number(Math.round(commitBonus(100) * 100)),
                spent: fmt.number(Math.round(BALANCE.commitBonusSpentShare * 100)),
            })}
        </p>
        <ul class="skill-list">
            {#each rows as row (row.id)}
                <SkillCard {row} {fmt} onbuy={onbuyskill} />
            {/each}
        </ul>
    </section>
    <GitLogCard {state} {fmt} />
</div>
