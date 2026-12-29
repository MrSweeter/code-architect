<script lang="ts">
    import type { Snippet } from 'svelte';
    import { MediaQuery } from 'svelte/reactivity';
    import { BALANCE } from '../core/data/balance';
    import { ERAS, LAST_ERA } from '../core/data/eras';
    import { hasOwnScreen, LORE } from '../core/data/lore';
    import { releaseVersion } from '../core/engine/release';
    import { createInitialState } from '../core/state';
    import { type EndingRecord, ERA_IDS, type EraId, LORE_IDS } from '../core/types';
    import { LOCALE_LABELS, LOCALES, type Locale } from '../i18n';
    import CelebrationScreen from '../ui/components/CelebrationScreen.svelte';
    import ConsolePanel from '../ui/components/ConsolePanel.svelte';
    import FloatingLayer from '../ui/components/FloatingLayer.svelte';
    import GameScreen from '../ui/components/GameScreen.svelte';
    import GitPanel from '../ui/components/GitPanel.svelte';
    import GoalCard from '../ui/components/GoalCard.svelte';
    import Button from '../ui/components/primitives/Button.svelte';
    import Meter from '../ui/components/primitives/Meter.svelte';
    import Tabs from '../ui/components/primitives/Tabs.svelte';
    import RefactorCard from '../ui/components/RefactorCard.svelte';
    import ScriptEditor from '../ui/components/ScriptEditor.svelte';
    import SettingsPanel from '../ui/components/SettingsPanel.svelte';
    import SkillCard from '../ui/components/SkillCard.svelte';
    import StatusBar from '../ui/components/StatusBar.svelte';
    import UpgradeRow from '../ui/components/UpgradeRow.svelte';
    import { DESIGN_IDS, DESIGNS, type DesignId, PHONE_QUERY, shownDesign } from '../ui/designs';
    import { drawEndCard, type EndCardOptions } from '../ui/end-card/draw';
    import { CODE_LANGUAGES } from '../ui/lib/code/languages';
    import { branchLanguage } from '../ui/lib/code/resolve';
    import { END_CARD_DESIGNS, END_CARD_FORMATS, endCardContent, isThemed } from '../ui/lib/end-card';
    import { commitRow } from '../ui/lib/gitlog';
    import { goalCard } from '../ui/lib/goal';
    import { hintText } from '../ui/lib/hints';
    import { upgradeRefusal } from '../ui/lib/refusal';
    import { buildScript } from '../ui/lib/script';
    import { skillRows } from '../ui/lib/shop';
    import { fixtureController, rowStateShowcase } from './fixtures';
    import Swatch from './Swatch.svelte';

    let { design }: { design: DesignId } = $props();

    /** The full screens turn into phones in a narrow window, like the game. */
    const phone = new MediaQuery(PHONE_QUERY);
    const screenDesign = $derived(shownDesign(design, phone.current));

    const ENDING: EndingRecord = {
        ngPlus: 0,
        playSeconds: 36_720,
        refactors: 84,
        commits: 5.2e6,
        money: 3.4e28,
        manualRuns: 3412,
        crits: 48_210,
        quantumHits: 1350,
        patched: 212,
        incidents: 9,
        date: Date.UTC(2026, 11, 27, 12),
    };

    const info = $derived(DESIGNS[design]);
    let locale: Locale = $state('en');
    const query = new URLSearchParams(location.search);
    const requestedEra = Number(query.get('era'));
    /** `?only=<section id>` renders a single section, handy to review or screenshot one element. */
    const only = query.get('only');
    const shows = (id: string) => !only || only === id;
    let eraFilter: EraId | 'all' = $state(isEraId(requestedEra) ? requestedEra : 'all');

    function isEraId(value: number): value is EraId {
        return (ERA_IDS as readonly number[]).includes(value);
    }

    function slug(title: string): string {
        return title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    }

    const games = ERA_IDS.map((era) => fixtureController(era, 'en'));
    const screens = ERA_IDS.map((era) => fixtureController(era, 'en'));
    const incidentScreens = ERA_IDS.map((era) => fixtureController(era, 'en', true));
    const shownEras = $derived(eraFilter === 'all' ? ERA_IDS : ERA_IDS.filter((era) => era === eraFilter));

    const COLOR_TOKENS = [
        '--bg',
        '--surface',
        '--surface-2',
        '--fg',
        '--muted',
        '--accent',
        '--border',
        '--success',
        '--warn',
        '--danger',
        '--crit',
        '--quantum',
    ];
    const SYNTAX_TOKENS = ['keyword', 'function', 'variable', 'number', 'string', 'comment', 'operator'];

    function gameFor(era: EraId) {
        return games[era - 1] as (typeof games)[number];
    }

    function setLocale(next: Locale) {
        locale = next;
        for (const game of [...games, ...screens]) {
            game.setLocale(next);
        }
    }

    const freshState = createInitialState(0);

    /** The goal of each era, locked, saving then ready: the next release, or the ending in the last era. */
    function goalStates(era: EraId) {
        const base = gameFor(era).state;
        const next = era < LAST_ERA ? ERAS[(era + 1) as EraId] : null;
        const cost = next?.releaseCost ?? BALANCE.singularityCost;
        const unlocked = {
            ...base,
            lifetimeCommits: Math.max(base.lifetimeCommits, next?.unlockLifetimeCommits ?? 0),
        };
        const fmt = gameFor(era).fmt;
        const language = gameFor(era).language;
        const locked = next
            ? [goalCard({ ...base, lifetimeCommits: next.unlockLifetimeCommits - 1 }, fmt, language)]
            : [];
        return [
            ...locked,
            goalCard({ ...unlocked, money: cost * 0.35 }, fmt, language),
            goalCard({ ...unlocked, money: cost }, fmt, language),
        ].filter((goal) => goal !== null);
    }

    /** The page of the ending, the first one and a New Game+ one. The other story screens have their own board. */
    function endingState(era: EraId, ngPlus: number) {
        return { ...gameFor(era).state, ngPlus, singularityAt: ENDING.playSeconds, ending: { ...ENDING, ngPlus } };
    }

    /** A commit of the era as it comes in the console: one that no full screen shows. */
    function newCommit(era: EraId) {
        const id = LORE_IDS.find(
            (id) => id.startsWith(`p${era}_`) && LORE[id].voice === 'prev' && !hasOwnScreen(id) && !LORE[id].branch,
        );
        return id ? commitRow(gameFor(era).fmt, id, false) : null;
    }

    function branchCommit(era: EraId) {
        const id = LORE_IDS.find((id) => LORE[id].branch === era);
        return id ? commitRow(gameFor(era).fmt, id, false) : null;
    }

    const noop = () => {};

    /** Themed designs in every era; the fixed ones once, in the last. */
    function endCards(era: EraId) {
        return END_CARD_DESIGNS.filter((id) => isThemed(id) || era === LAST_ERA).flatMap((id) =>
            END_CARD_FORMATS.map((format) => ({ design: id, format })),
        );
    }

    function paintEndCard(canvas: HTMLCanvasElement, options: EndCardOptions) {
        const paint = () =>
            drawEndCard(
                canvas,
                endCardContent(ENDING, query.get('name') ?? 'Ada', gameFor(options.theme).fmt),
                options,
            );
        $effect(paint);
    }

    const demoTabs = [
        { id: 'shop', label: 'instructions' },
        { id: 'git', label: 'git', badge: 'New commit' },
        { id: 'settings', label: 'settings' },
    ];
    const demoFloaters = [
        { id: 1, x: 60, y: 70, text: '+1 500', tone: 'gain' as const },
        { id: 2, x: 170, y: 80, text: '+42 000', tone: 'crit' as const },
        { id: 3, x: 300, y: 90, text: '+4.2M', tone: 'quantum' as const },
    ];
</script>

<div class="artboard">
    <header class="artboard-header">
        <div>
            <p class="artboard-kicker">The Code Architect / L'Architecte du Code - artboard</p>
            <h1>{info.name}</h1>
            <p class="artboard-pitch">{info.pitch}</p>
        </div>
        <nav class="artboard-nav">
            <a href="./index.html">All designs</a>
            {#each DESIGN_IDS as id (id)}
                <a href="./{id}.html" class:current={id === design}>{DESIGNS[id].name}</a>
            {/each}
            <a class="play" href="../index.html?design={design}">Play this design</a>
        </nav>
        <div class="artboard-controls">
            <label
                >Language
                <select value={locale} onchange={(event) => setLocale(event.currentTarget.value as Locale)}>
                    {#each LOCALES as code (code)}
                        <option value={code}>{LOCALE_LABELS[code]}</option>
                    {/each}
                </select>
            </label>
            <label
                >Eras
                <select
                    value={String(eraFilter)}
                    onchange={(event) => {
                        const value = event.currentTarget.value;
                        eraFilter = value === 'all' ? 'all' : (Number(value) as EraId);
                    }}
                >
                    <option value="all">All ten</option>
                    {#each ERA_IDS as era (era)}
                        <option value={String(era)}>Era {era}</option>
                    {/each}
                </select>
            </label>
        </div>
    </header>

    {#snippet eraColumns(title: string, note: string, body: Snippet<[EraId]>)}
        {#if shows(slug(title))}
            <section class="artboard-section" id={slug(title)}>
                <h2><a href="?only={slug(title)}">{title}</a></h2>
                <p class="artboard-note">{note}</p>
                <div class="era-grid" style:--columns={shownEras.length}>
                    {#each shownEras as era (era)}
                        <div class="scope" data-design={design} data-era={era} lang={locale}>
                            <p class="scope-label">Era {era} - {gameFor(era).fmt.t(`era.${era}.name`)}</p>
                            {@render body(era)}
                        </div>
                    {/each}
                </div>
            </section>
        {/if}
    {/snippet}

    {#snippet tokens(era: EraId)}
        <div class="swatches">
            {#each COLOR_TOKENS as token (token)}
                <Swatch {token} />
            {/each}
        </div>
        <p class="syntax-sample">
            {#each SYNTAX_TOKENS as kind (kind)}
                <span class="tok tok-{kind}">{kind}</span>{' '}
            {/each}
        </p>
        <div class="type-sample">
            <span class="brand-title">{gameFor(era).fmt.t('app.title')}</span>
            <span class="stat-value">{gameFor(era).fmt.money(1_234_567)}</span>
            <span>{gameFor(era).fmt.t('app.tagline')}</span>
        </div>
    {/snippet}

    {#snippet controls(era: EraId)}
        <div class="button-row">
            <Button>Default</Button>
            <Button variant="primary">Primary</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="ghost">Ghost</Button>
            <Button disabled>Disabled</Button>
        </div>
        <Tabs tabs={demoTabs} active="git" onselect={noop} label="Tabs" />
        <div class="meters">
            <Meter value={3} max={4} label="RAM" />
            <Meter value={4} max={4} label="RAM full" />
            <Meter value={20} max={26} locked={3} label="RAM with DDoS" />
        </div>
        <label class="field">
            <span class="field-label">{gameFor(era).fmt.t('settings.language')}</span>
            <select><option>English</option></select>
        </label>
    {/snippet}

    {#snippet status(era: EraId)}
        <StatusBar state={gameFor(era).state} fmt={gameFor(era).fmt} />
    {/snippet}

    {#snippet languages(era: EraId)}
        {#each ERAS[era].languages as language (language)}
            <p class="scope-label">{CODE_LANGUAGES[language].name}</p>
            <div class="fixed-height">
                <ScriptEditor
                    lines={buildScript(gameFor(era).state, gameFor(era).fmt, language)}
                    fmt={gameFor(era).fmt}
                    {language}
                    highlight="var_x"
                    file="main"
                    onfile={noop}
                    onrun={noop}
                />
            </div>
        {/each}
    {/snippet}

    {#snippet editor(era: EraId)}
        <div class="fixed-height">
            <ScriptEditor
                lines={buildScript(gameFor(era).state, gameFor(era).fmt, gameFor(era).language)}
                fmt={gameFor(era).fmt}
                language={gameFor(era).language}
                highlight="var_x"
                file="main"
                onfile={noop}
                onrun={() => gameFor(era).run()}
            />
        </div>
    {/snippet}

    {#snippet shopStates(era: EraId)}
        <ul class="upgrades">
            {#each rowStateShowcase(gameFor(era).state, gameFor(era).fmt, gameFor(era).language) as row (row.status + row.id)}
                <UpgradeRow {row} fmt={gameFor(era).fmt} onbuy={noop} />
            {/each}
        </ul>
        <p class="artboard-note">install (ready), upgrade (ready), too expensive, no RAM, parent missing, maxed, next era (none in Era 10)</p>
    {/snippet}

    {#snippet refusals(era: EraId)}
        {@const { state, fmt, language } = gameFor(era)}
        {@const rows = rowStateShowcase(state, fmt, language)}
        {@const goal = goalCard(state, fmt, language)}
        {@const skill = skillRows(state, fmt)[0]}
        <div class="refused-loop">
            <StatusBar {state} {fmt} refused={upgradeRefusal('try_catch', 'ram')} />
            {#if goal}
                <GoalCard {goal} {fmt} refused onship={noop} />
            {/if}
            <ul class="upgrades">
                {#each rows.filter((row) => ['funds', 'ram', 'requires', 'locked'].includes(row.status)) as row (row.status + row.id)}
                    <UpgradeRow {row} {fmt} refused onbuy={noop} />
                {/each}
                {#each rows.slice(0, 1) as row (row.id)}
                    <UpgradeRow {row} {fmt} wanted onbuy={noop} />
                {/each}
            </ul>
            {#if skill}
                <ul class="skill-list">
                    <SkillCard row={{ ...skill, status: 'funds' }} {fmt} refused onbuy={noop} />
                </ul>
            {/if}
        </div>
    {/snippet}

    {#snippet consoleView(era: EraId)}
        <div class="fixed-height">
            <ConsolePanel
                anomalies={gameFor(era).state.anomalies}
                log={gameFor(era).log}
                time={gameFor(era).state.time}
                {era}
                fmt={gameFor(era).fmt}
                language={gameFor(era).language}
                onpatch={noop}
                hint={hintText(gameFor(era).fmt, era === 1 ? 'start' : 'anomaly', gameFor(era).state)}
                ondismiss={noop}
            />
        </div>
        <div class="fixed-height">
            <ConsolePanel
                anomalies={[]}
                log={gameFor(era).log}
                time={gameFor(era).state.time}
                {era}
                fmt={gameFor(era).fmt}
                language={gameFor(era).language}
                onpatch={noop}
                pin={newCommit(era)}
            />
        </div>
        {#each [branchLanguage(era), 'main'] as const as checkout (checkout)}
            <div class="fixed-height">
                <ConsolePanel
                    anomalies={[]}
                    log={gameFor(era).log}
                    time={gameFor(era).state.time}
                    {era}
                    fmt={gameFor(era).fmt}
                    language={checkout === 'main' ? branchLanguage(era) : gameFor(era).language}
                    onpatch={noop}
                    pin={branchCommit(era)}
                    {checkout}
                />
            </div>
        {/each}
    {/snippet}

    {#snippet git(era: EraId)}
        <GitPanel
            state={gameFor(era).state}
            fmt={gameFor(era).fmt}
            onrefactor={noop}
            onbuyskill={noop}
        />
    {/snippet}

    {#snippet refactorStates(era: EraId)}
        <RefactorCard state={freshState} fmt={gameFor(era).fmt} onrefactor={noop} />
        <RefactorCard state={gameFor(era).state} fmt={gameFor(era).fmt} confirming onrefactor={noop} />
    {/snippet}

    {#snippet goals(era: EraId)}
        {#each goalStates(era) as goal (`${goal.kind}-${goal.ready}`)}
            <GoalCard {goal} fmt={gameFor(era).fmt} onship={noop} onopengit={noop} />
        {/each}
        {#each era === LAST_ERA ? [0, 1] : [] as ngPlus (ngPlus)}
            <div class="celebration-box">
                <CelebrationScreen
                    version={releaseVersion(era, ngPlus)}
                    state={endingState(era, ngPlus)}
                    fmt={gameFor(era).fmt}
                    language={gameFor(era).language}
                    autofocus={false}
                    onclose={noop}
                />
            </div>
        {/each}
    {/snippet}

    {#snippet endCardSamples(era: EraId)}
        {#each endCards(era) as sample (sample.design + sample.format)}
            <canvas class="end-card-sample" data-format={sample.format} use:paintEndCard={{ ...sample, theme: era }}
            ></canvas>
        {/each}
    {/snippet}

    {#snippet settings(era: EraId)}
        <SettingsPanel game={gameFor(era)} {design} ondesign={noop} />
    {/snippet}

    {#snippet juice(era: EraId)}
        <div class="juice-box">
            <FloatingLayer floaters={demoFloaters} />
        </div>
        <div class="juice-row">
            <div class="juice-flash juice-flash-crit">crit flash</div>
            <div class="juice-flash juice-flash-quantum">quantum flash</div>
            <div class="code-line code-line-pulse juice-pulse">
                <span class="tok tok-keyword">let</span>&nbsp;<span class="tok tok-variable">x</span>&nbsp;=&nbsp;<span
                    class="tok tok-number">{15 * era}</span
                >; <span class="tok tok-comment">// bought</span>
            </div>
        </div>
    {/snippet}

    {@render eraColumns('Tokens and typography', 'Colour tokens resolved for each era, syntax colours and the three type roles.', tokens)}
    {@render eraColumns('Controls', 'Buttons, tabs, RAM meters (normal, full, DDoS-locked) and form fields.', controls)}
    {@render eraColumns('Status bar', 'Money, income, speed, RAM, Commits; Visitors appear in era 3, stars in era 5, Qubits in era 8.', status)}
    {@render eraColumns('Script editor', 'The generated script; the run() line is clickable, the let x line shows the purchase pulse.', editor)}
    {@render eraColumns('Instruction states', 'Every state a shop row can take.', shopStates)}
    {@render eraColumns('Refused purchases', 'What blinks when the player cannot buy: the reason on the row or the skill, and what lacks (a figure of the status bar, the release to ship, the instruction to install first). Slower than in the game, and in a loop. Click blocked rows in the full screens to play it.', refusals)}
    {@render eraColumns('Console and anomalies', 'The pinned stall hint, active anomalies (click to patch), then one line of each log tone, the script talking to itself included. Then a new commit, and the branch prev left: before and after its checkout.', consoleView)}
    {@render eraColumns('Refactoring', 'Not available yet (fresh run), then the confirmation step.', refactorStates)}
    {@render eraColumns('Releases and Singularity', 'The goal card of each era (saving, then ready): release vN.0 opens the next era, the Singularity ends the game. Below, the screen that opened the era, quoting the script and prev, and, in the last era, the ending.', goals)}
    {@render eraColumns('Git panel', 'Refactor card, the goal card of the era, the six skills in their states and the git log of the story so far (era 10: after the ending, every author is you).', git)}
    {@render eraColumns('Code languages', 'The script of each era in its two languages (the player picks one in Settings).', languages)}
    {@render eraColumns('End cards', 'The image a player makes of the ending, in both formats: the themed designs in each era, the fixed ones in era 10. `?name=` tries another name.', endCardSamples)}
    {@render eraColumns('Settings', 'Language, design switch, save export and import, statistics, hard reset.', settings)}
    {@render eraColumns('Juice', 'Floating gains (normal, critical, quantum), screen flashes and the purchase pulse.', juice)}

    {#if shows('full-screens')}
    <section class="artboard-section" id="full-screens">
        <h2><a href="?only=full-screens">Full screens</a></h2>
        <p class="artboard-note">
            The real game screen at 1280x800 with fixture data, scaled down. It is live: tabs, run(), purchases and
            patches work on the fixture (nothing is saved).
        </p>
        <div class="frames">
            {#each shownEras as era (era)}
                <figure class="frame-figure">
                    <figcaption>Era {era} - {screens[era - 1]?.fmt.t(`era.${era}.name`)}</figcaption>
                    <div class="frame-viewport">
                        <div class="frame">
                            {#if screens[era - 1]}
                                <GameScreen game={screens[era - 1] as (typeof screens)[number]} design={screenDesign} />
                            {/if}
                        </div>
                    </div>
                </figure>
            {/each}
        </div>
    </section>
    {/if}

    {#if shows('critical-incident')}
    <section class="artboard-section" id="critical-incident">
        <h2><a href="?only=critical-incident">Critical incident</a></h2>
        <p class="artboard-note">
            Each era's critical anomaly, down for 42 s with half of the incident fix done: red theme, stopped
            script, paused shop, the incident card pinned in the console and the last incident's report in the log.
            Live: P or the card's button runs the next fix step.
        </p>
        <div class="frames">
            {#each shownEras as era (era)}
                <figure class="frame-figure">
                    <figcaption>Era {era} - {incidentScreens[era - 1]?.state.critical?.kind}</figcaption>
                    <div class="frame-viewport">
                        <div class="frame">
                            {#if incidentScreens[era - 1]}
                                <GameScreen
                                    game={incidentScreens[era - 1] as (typeof incidentScreens)[number]}
                                    design={screenDesign}
                                />
                            {/if}
                        </div>
                    </div>
                </figure>
            {/each}
        </div>
    </section>
    {/if}
</div>
