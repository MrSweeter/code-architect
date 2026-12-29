<script lang="ts">
    import DebugPanel, { DebugToggle } from 'virtual:debug-panel';
    import { tick, untrack } from 'svelte';
    import { prefersReducedMotion } from 'svelte/motion';
    import { MediaQuery } from 'svelte/reactivity';
    import { LORE } from '../../core/data/lore';
    import { pendingRewrites } from '../../core/engine/rewrite';
    import { currentEra } from '../../core/formulas';
    import { DEBUG_ENABLED } from '../debug/flag';
    import { type DesignId, PHONE_QUERY } from '../designs';
    import type { GameController, PanelTab } from '../game.svelte';
    import { CODE_LANGUAGES } from '../lib/code/languages';
    import { runLine } from '../lib/code/render';
    import type { FileRole } from '../lib/code/types';
    import { buildFile } from '../lib/files';
    import { ghostOf, haunt } from '../lib/ghost';
    import { authorRevealed, commitRow } from '../lib/gitlog';
    import { goalCard, goalNeedsAttention } from '../lib/goal';
    import { hintText } from '../lib/hints';
    import { fromPlayer } from '../lib/input';
    import { type NavItemId, navActive, type PhoneView } from '../lib/nav';
    import { rewriteRows } from '../lib/rewrite';
    import { shopGroups } from '../lib/shop';
    import { shownDrawing } from '../lib/story';
    import BottomNav from './BottomNav.svelte';
    import CelebrationScreen from './CelebrationScreen.svelte';
    import ConsolePanel from './ConsolePanel.svelte';
    import EndCardDialog from './EndCardDialog.svelte';
    import FloatingLayer from './FloatingLayer.svelte';
    import GitPanel from './GitPanel.svelte';
    import GoalCard from './GoalCard.svelte';
    import Tabs from './primitives/Tabs.svelte';
    import ScriptEditor from './ScriptEditor.svelte';
    import SettingsPanel from './SettingsPanel.svelte';
    import ShopPanel from './ShopPanel.svelte';
    import StatusBar from './StatusBar.svelte';
    import StoryScene from './StoryScene.svelte';

    let {
        game,
        design,
        ondesign = () => {},
        debug = false,
        onupdate,
    }: {
        game: GameController;
        design: DesignId;
        ondesign?: (id: DesignId) => void;
        /** The debug panel and its toggle; artboards leave them out. */
        debug?: boolean;
        /** Reloads into a new version of the installed game, once one waits. */
        onupdate?: (() => void) | undefined;
    } = $props();

    const showDebug = $derived(DEBUG_ENABLED && debug);

    let screen: HTMLDivElement | undefined = $state();

    /** Floating numbers live inside the screen; artboards scale it, so undo the scale too. */
    function run(clientX: number, clientY: number, event: MouseEvent) {
        if (!fromPlayer(event)) {
            game.refuseScript();
            return;
        }
        if (!screen) {
            game.run();
            return;
        }
        const box = screen.getBoundingClientRect();
        const scale = box.width / screen.offsetWidth || 1;
        game.run((clientX - box.left) / scale, (clientY - box.top) / scale);
    }

    /** The run bar of phones. Keyboard activation reports (0, 0): aim the floating number at the bar instead. */
    function runFromBar(event: MouseEvent) {
        const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
        const fromPointer = event.clientX !== 0 || event.clientY !== 0;
        run(fromPointer ? event.clientX : box.left + box.width / 2, fromPointer ? event.clientY : box.top, event);
    }

    /**
     * Phones show the script or the panel, never both. UI state only, not saved. Above 860 px
     * the CSS ignores it and shows both.
     */
    let view: PhoneView = $state('script');
    /**
     * A tab changed from outside the nav (the debug toggle, a keyboard shortcut) brings the panel into view. The
     * first run only records the tab: opening the game shows the script.
     */
    let seenTab: PanelTab | undefined;
    /** The phone console: a two-line ticker, or a sheet over the view. An incident holds it open until fixed. */
    let consoleOpen = $state(false);
    const sheet = $derived(consoleOpen || game.state.critical !== null);
    const phone = new MediaQuery(PHONE_QUERY);
    $effect(() => {
        // The ticker has two lines: an anomaly to patch comes first, it may not last as long as the story line.
        game.pinWaits = phone.current && !sheet && game.state.anomalies.length > 0;
    });

    /** Phones fold the status bar to two rows and the goal card to one line. UI state only, not saved. */
    let statusOpen = $state(false);
    let goalOpen = $state(false);

    /** A tap on the ticker opens it, except on its own buttons (patch, dismiss the hint). */
    function tapConsole(event: MouseEvent) {
        if (!sheet && !(event.target instanceof Element && event.target.closest('button'))) {
            consoleOpen = true;
        }
    }
    $effect(() => {
        const tab = game.tab;
        if (seenTab !== undefined && tab !== seenTab) {
            view = 'panel';
        }
        seenTab = tab;
    });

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
    const unread = $derived(game.state.loreUnread.length > 0 ? fmt.t('story.unread') : undefined);
    const tabs = $derived<{ id: PanelTab; label: string; key?: string; badge?: string | undefined }[]>([
        { id: 'shop', label: fmt.t('tab.shop'), key: 'I' },
        { id: 'git', label: fmt.t('tab.git'), key: 'G', badge: unread },
        { id: 'settings', label: fmt.t('tab.settings'), key: 'S' },
    ]);
    const def = $derived(CODE_LANGUAGES[game.language]);
    const navItems = $derived<{ id: NavItemId; label: string; badge?: string | undefined }[]>([
        { id: 'script', label: fmt.t('nav.script') },
        {
            id: 'shop',
            label: fmt.t('nav.shop'),
            // The goal card sits above the panel tabs: only the script view hides it.
            badge: view === 'script' && goalNeedsAttention(goal) ? fmt.t('release.badge') : undefined,
        },
        { id: 'git', label: fmt.t('tab.git'), badge: unread },
        { id: 'settings', label: fmt.t('tab.settings') },
    ]);

    const drawing = $derived(shownDrawing(game.drawing, prefersReducedMotion.current));
    const pin = $derived.by(() => {
        const id = game.pins[0];
        if (!id || game.pinWaits) {
            return null;
        }
        return LORE[id].voice === 'script' ? fmt.t(`lore.${id}`) : commitRow(fmt, id, authorRevealed(game.state));
    });

    /** The game as it was before a release, which stays in sight until the story screen covers it. */
    let ghost: HTMLElement | null = $state.raw(null);
    $effect.pre(() => {
        const kind = game.story?.kind;
        // Before the page is updated: it still shows the era that ends.
        ghost = kind === 'release' && screen && !untrack(() => prefersReducedMotion.current) ? ghostOf(screen) : null;
    });

    $effect(() => {
        if (game.story?.kind === 'opening') {
            // A reset comes from the settings: the new game starts on its script.
            view = 'script';
            consoleOpen = false;
        }
    });

    async function openGitLog() {
        game.unpin();
        game.setTab('git');
        view = 'panel';
        consoleOpen = false;
        await tick();
        screen?.querySelector('.git-log')?.scrollIntoView({ block: 'nearest' });
    }

    function navigate(id: NavItemId) {
        if (id === 'script') {
            // Close the debug panel on the way out, or the next tap on its toggle would close it instead.
            if (game.tab === 'debug') {
                game.toggleDebug();
                seenTab = game.tab;
            }
            view = 'script';
            return;
        }
        view = 'panel';
        game.setTab(id);
    }
</script>

{#snippet debugToggle()}
    {#if DebugToggle}
        <DebugToggle {game} />
    {/if}
{/snippet}

<!-- The story stands beside the screen, not in it: the styles of the era behind must not reach it. -->
<div class="stage" lang={game.locale}>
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
        data-view={view}
        data-console={sheet ? 'open' : 'ticker'}
        data-status={statusOpen ? 'open' : 'folded'}
        data-goal={goalOpen ? 'open' : 'folded'}
    >
        <!-- Behind a modal screen, neither Tab nor a screen reader reaches the game. -->
        <div class="bezel" inert={game.story !== null || game.celebration !== null}>
            <header class="area-status">
                <StatusBar
                    state={game.state}
                    {fmt}
                    refused={game.refused}
                    titleAction={DebugToggle && showDebug ? debugToggle : undefined}
                    open={statusOpen}
                    ontoggle={() => (statusOpen = !statusOpen)}
                />
            </header>
            <main class="area-editor">
                <ScriptEditor
                    {lines}
                    {fmt}
                    language={game.language}
                    highlight={game.highlight}
                    file={shown}
                    held={game.state.critical !== null}
                    fresh={game.state.stats.manualRuns === 0}
                    onfile={(role) => (file = role)}
                    onrun={run}
                />
            </main>
            <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions: the toggle button is the keyboard way in -->
            <section class="area-console" onclick={tapConsole}>
                {#if !game.state.critical}
                    <button
                        type="button"
                        class="console-toggle"
                        aria-expanded={sheet}
                        aria-label={fmt.t(sheet ? 'console.collapse' : 'console.expand')}
                        onclick={() => (consoleOpen = !consoleOpen)}
                    ></button>
                {/if}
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
                    {pin}
                    {drawing}
                    checkout={game.checkout}
                    onunpin={() => game.unpin()}
                    oncheckout={() => game.switchBranch()}
                    onopenlog={openGitLog}
                />
            </section>
            <aside class="area-panel">
                <!-- Above the tabs: the next goal stays in sight from every panel, so no tab repeats it. -->
                {#if goal}
                    <GoalCard
                        {goal}
                        {fmt}
                        refused={game.refused?.target.type === 'goal'}
                        onship={() => game.ship()}
                        onopengit={game.tab === 'git' ? undefined : () => game.setTab('git')}
                        open={goalOpen}
                        ontoggle={() => (goalOpen = !goalOpen)}
                    />
                {/if}
                <Tabs {tabs} active={game.tab} onselect={(tab) => game.setTab(tab)} label={fmt.t('app.title')} />
                <div class="panel-body">
                    {#if game.tab === 'shop'}
                        {#if game.state.critical}
                            <p class="incident-notice">{fmt.t('incident.shopNotice')}</p>
                        {/if}
                        <ShopPanel
                            {groups}
                            {fmt}
                            highlight={game.highlight}
                            refused={game.refused}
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
                            refused={game.refused}
                            ongrand={() => game.grandRefactor()}
                            onendcard={() => (game.endCardOpen = true)}
                            covered={(phone.current && sheet) || game.story !== null || game.celebration !== null}
                            onread={() => game.readGitLog()}
                            onrefactor={() => game.refactor()}
                            onbuyskill={(id) => game.buySkill(id)}
                        />
                    {:else if DebugPanel && showDebug && game.tab === 'debug'}
                        <DebugPanel {game} />
                    {:else}
                        <SettingsPanel {game} {design} {ondesign} {onupdate} />
                    {/if}
                </div>
            </aside>
            <div class="area-run">
                <button type="button" class="run-bar" disabled={game.state.critical !== null} onclick={runFromBar}
                    >{runLine(def, fmt.locale)}</button
                >
            </div>
            <div class="area-nav">
                <BottomNav items={navItems} active={navActive(view, game.tab)} onselect={navigate} label={fmt.t('app.title')} />
            </div>
        </div>
        <FloatingLayer floaters={game.floaters} />
        {#if game.celebration && (!game.story || game.storyLeaving)}
            <CelebrationScreen
                version={game.celebration.version}
                state={game.state}
                {fmt}
                language={game.language}
                covered={game.story !== null}
                onclose={() => game.closeCelebration()}
                ongrand={() => game.grandRefactor()}
                onendcard={() => (game.endCardOpen = true)}
            />
        {/if}
        {#if game.endCardOpen && game.state.ending}
            <EndCardDialog
                ending={game.state.ending}
                {fmt}
                name={game.playerName}
                onname={(name) => game.setPlayerName(name)}
                onclose={() => (game.endCardOpen = false)}
            />
        {/if}
    </div>
    <!-- The way out shows the new game, however early it starts. -->
    {#if ghost && !game.storyLeaving}
        <div class="story-ghost" inert aria-hidden="true" use:haunt={ghost}></div>
    {/if}
    {#if game.story}
        {#key game.story}
            <StoryScene
                moment={game.story}
                state={game.state}
                {drawing}
                {fmt}
                leaving={game.storyLeaving}
                onswitch={(id) => game.setDrawing(id)}
                onclose={() => game.closeStory()}
                oncovered={() => (ghost = null)}
                onleft={() => game.endStory()}
            />
        {/key}
    {/if}
</div>
