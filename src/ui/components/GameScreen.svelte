<script lang="ts">
    import DebugPanel, { DebugToggle } from 'virtual:debug-panel';
    import { pendingRewrites } from '../../core/engine/rewrite';
    import { currentEra } from '../../core/formulas';
    import { DEBUG_ENABLED } from '../debug/flag';
    import type { DesignId } from '../designs';
    import type { GameController, PanelTab } from '../game.svelte';
    import type { FileRole } from '../lib/code/types';
    import { buildFile } from '../lib/files';
    import { goalCard, goalNeedsAttention } from '../lib/goal';
    import { hintText } from '../lib/hints';
    import { rewriteRows } from '../lib/rewrite';
    import { shopGroups } from '../lib/shop';
    import CelebrationScreen from './CelebrationScreen.svelte';
    import ConsolePanel from './ConsolePanel.svelte';
    import FloatingLayer from './FloatingLayer.svelte';
    import GitPanel from './GitPanel.svelte';
    import GoalCard from './GoalCard.svelte';
    import Tabs from './primitives/Tabs.svelte';
    import ScriptEditor from './ScriptEditor.svelte';
    import SettingsPanel from './SettingsPanel.svelte';
    import ShopPanel from './ShopPanel.svelte';
    import StatusBar from './StatusBar.svelte';

    let {
        game,
        design,
        ondesign = () => {},
        debug = false,
    }: {
        game: GameController;
        design: DesignId;
        ondesign?: (id: DesignId) => void;
        /** The debug panel and its toggle; artboards leave them out. */
        debug?: boolean;
    } = $props();

    const showDebug = $derived(DEBUG_ENABLED && debug);

    let screen: HTMLDivElement | undefined = $state();

    /** Floating numbers live inside the screen; artboards scale it, so undo the scale too. */
    function run(clientX: number, clientY: number) {
        if (!screen) {
            game.run();
            return;
        }
        const box = screen.getBoundingClientRect();
        const scale = box.width / screen.offsetWidth || 1;
        game.run((clientX - box.left) / scale, (clientY - box.top) / scale);
    }

    const fmt = $derived(game.fmt);
    const era = $derived(currentEra(game.state));
    /** The editor file open: UI state only, not saved. The terminal of Era 1 shows the script alone. */
    let file: FileRole = $state('main');
    const shown = $derived<FileRole>(era === 1 ? 'main' : file);
    const lines = $derived(buildFile(game.state, fmt, game.language, shown));
    const groups = $derived(shopGroups(game.state, fmt, game.language, game.eraFolds, game.buyAmount));
    const pending = $derived(pendingRewrites(game.state));
    const paradox = $derived(game.state.anomalies.some((anomaly) => anomaly.kind === 'paradox'));
    const goal = $derived(goalCard(game.state, fmt, game.language));
    const tabs = $derived<{ id: PanelTab; label: string; badge?: string; key?: string }[]>([
        {
            id: 'shop',
            label: fmt.t('tab.shop'),
            key: 'I',
            badge: game.tab !== 'shop' && goalNeedsAttention(goal) ? fmt.t('release.badge') : undefined,
        },
        { id: 'git', label: fmt.t('tab.git'), key: 'G' },
        { id: 'settings', label: fmt.t('tab.settings'), key: 'S' },
    ]);
</script>

{#snippet debugToggle()}
    {#if DebugToggle}
        <DebugToggle {game} />
    {/if}
{/snippet}

<div
    bind:this={screen}
    class="screen"
    class:screen-shake={game.shaking}
    class:glitch={paradox}
    class:incident={game.state.critical !== null}
    data-incident={game.state.critical?.kind}
    class:screen-flash-quantum={game.flash === 'quantum'}
    data-design={design}
    data-era={era}
    data-key-hints={game.keyHintsOn ? 'on' : 'off'}
    lang={game.locale}
>
    <div class="bezel">
        <header class="area-status">
            <StatusBar state={game.state} {fmt} titleAction={DebugToggle && showDebug ? debugToggle : undefined} />
        </header>
        <main class="area-editor">
            <ScriptEditor
                {lines}
                {fmt}
                language={game.language}
                highlight={game.highlight}
                file={shown}
                onfile={(role) => (file = role)}
                onrun={run}
            />
        </main>
        <section class="area-console">
            <ConsolePanel
                anomalies={game.state.anomalies}
                critical={game.state.critical}
                log={game.log}
                time={game.state.time}
                {era}
                {fmt}
                language={game.language}
                onpatch={(uid) => game.patch(uid)}
                onfix={() => game.fixIncident()}
                hint={game.hint ? hintText(fmt, game.hint, game.state) : null}
                ondismiss={() => game.dismissHint()}
            />
        </section>
        <aside class="area-panel">
            <Tabs {tabs} active={game.tab} onselect={(tab) => game.setTab(tab)} label={fmt.t('app.title')} />
            <div class="panel-body">
                {#if game.tab === 'shop'}
                    {#if game.state.critical}
                        <p class="incident-notice">{fmt.t('incident.shopNotice')}</p>
                    {/if}
                    {#if goal}
                        <GoalCard {goal} {fmt} onship={() => game.ship()} />
                    {/if}
                    <ShopPanel
                        {groups}
                        {fmt}
                        highlight={game.highlight}
                        rewrites={pending > 0 ? rewriteRows(game.state, fmt) : []}
                        pendingRewrites={pending}
                        amount={game.buyAmount}
                        onamount={(amount) => game.setBuyAmount(amount)}
                        onbuy={(id) => game.buy(id)}
                        ontoggle={(era) => game.toggleEra(era)}
                        onrewrite={(id) => game.pickRewrite(id)}
                    />
                {:else if game.tab === 'git'}
                    <GitPanel
                        state={game.state}
                        {fmt}
                        {goal}
                        onship={() => game.ship()}
                        ongrand={() => game.grandRefactor()}
                        onrefactor={() => game.refactor()}
                        onbuyskill={(id) => game.buySkill(id)}
                    />
                {:else if DebugPanel && showDebug && game.tab === 'debug'}
                    <DebugPanel {game} />
                {:else}
                    <SettingsPanel {game} {design} {ondesign} />
                {/if}
            </div>
        </aside>
    </div>
    <FloatingLayer floaters={game.floaters} />
    {#if game.celebration}
        <CelebrationScreen
            celebration={game.celebration}
            state={game.state}
            {fmt}
            language={game.language}
            onclose={() => game.closeCelebration()}
            ongrand={() => game.grandRefactor()}
        />
    {/if}
</div>
