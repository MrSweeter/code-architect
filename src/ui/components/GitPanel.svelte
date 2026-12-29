<script lang="ts">
    import { BALANCE } from '../../core/data/balance';
    import { commitBonus, hasEnded } from '../../core/formulas';
    import type { GameState, SkillId } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import type { Refusal } from '../lib/refusal';
    import { skillRows } from '../lib/shop';
    import GitLogCard from './GitLogCard.svelte';
    import GrandRefactorCard from './GrandRefactorCard.svelte';
    import RefactorCard from './RefactorCard.svelte';
    import SkillCard from './SkillCard.svelte';
    import WallCard from './WallCard.svelte';

    let {
        state,
        fmt,
        refused = null,
        onrefactor,
        onbuyskill,
        ongrand = () => {},
        onendcard = () => {},
        covered = false,
        onread = () => {},
    }: {
        state: GameState;
        fmt: Formatter;
        refused?: Refusal | null;
        onrefactor: () => void;
        onbuyskill: (id: SkillId) => void;
        ongrand?: () => void;
        onendcard?: () => void;
        /** Something stands over the panel: the git log is not in sight. */
        covered?: boolean;
        onread?: () => void;
    } = $props();

    const rows = $derived(skillRows(state, fmt));
</script>

<div class="git">
    <RefactorCard {state} {fmt} {onrefactor} />
    {#if state.singularityAt !== null}
        <GrandRefactorCard {fmt} {ongrand} held={state.critical !== null} />
    {/if}
    {#if hasEnded(state)}
        <WallCard {fmt} onmake={state.ending ? onendcard : undefined} />
    {/if}
    <GitLogCard {state} {fmt} {covered} {onread} />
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
                <SkillCard {row} {fmt} refused={refused?.source === row.id} onbuy={onbuyskill} />
            {/each}
        </ul>
    </section>
</div>
