<script lang="ts">
    import type { Formatter } from '../ui/lib/formatter';
    import { WALL_DATA, type WallEntry } from '../ui/lib/wall';
    import EndCardViewer from './EndCardViewer.svelte';
    import FoilCard from './FoilCard.svelte';
    import type { Player } from './player';
    import { RANKINGS, type Ranking, rank } from './ranking';
    import Sphere from './Sphere.svelte';
    import SphereMark from './SphereMark.svelte';
    import { PANELS } from './sphere';

    let { entries, fmt }: { entries: readonly WallEntry[] | null; fmt: Formatter } = $props();

    /** The game still runs in the tab that opened this one: a second one, started from here, would autosave over it. */
    const fromGame = window.opener !== null;

    const VIEWS = ['sphere', 'cards'] as const;

    let view: (typeof VIEWS)[number] = $state('sphere');
    let ranking: Ranking = $state('arrival');
    /** The issue of the player whose end card is open: an image is only downloaded once asked for. */
    let open: number | null = $state(null);
    /** The issue of the player under the mouse, in the list or on the sphere. */
    let hot: number | null = $state(null);

    const players: Player[] = $derived(
        rank(
            (entries ?? []).map((entry, index) => ({ ...entry, number: index + 1 })),
            ranking,
        ).map((entry, index) => ({
            ...entry,
            position: index + 1,
            shownName: entry.name || fmt.t('endCard.anonymous'),
        })),
    );
    const viewed = $derived(players.find(({ issue }) => issue === open));
    const dark = $derived(PANELS - players.length);

    /** Broken after the first word where the title is narrow. */
    const [firstWord, ...otherWords] = $derived(fmt.t('wall.title').split(' '));
    const dayFormat = $derived(new Intl.DateTimeFormat(fmt.locale, { dateStyle: 'medium', timeZone: 'UTC' }));
    const day = (player: Player) => dayFormat.format(new Date(player.date));

    function show(next: typeof view) {
        view = next;
        open = null;
        hot = null;
    }

    const toggle = (issue: number) => (open = open === issue ? null : issue);
</script>

{#snippet header()}
    <header class="wall-header">
        <h1 style:--chars={Math.max(firstWord?.length ?? 0, otherWords.join(' ').length)}>
            <span>{firstWord}</span> <span>{otherWords.join(' ')}</span>
        </h1>
        <SphereMark count={players.length} />
        <p>{fmt.t('wall.intro')}</p>
    </header>
{/snippet}

{#snippet order()}
    {#if players.length > 1}
        <div class="wall-order">
            <div class="wall-buttons" role="group" aria-label={fmt.t('wall.ranking')}>
                {#each RANKINGS as id (id)}
                    <button type="button" aria-pressed={ranking === id} onclick={() => (ranking = id)}>{fmt.t(`wall.rankings.${id}`)}</button>
                {/each}
            </div>
            <p>{fmt.t(view === 'sphere' && ranking === 'arrival' ? 'wall.sphereHint' : `wall.rankingHints.${ranking}`)}</p>
        </div>
    {/if}
{/snippet}

<div class="wall" data-design="classic" data-era="10">
    <div class="wall-sky" aria-hidden="true"><span></span><span></span><span></span></div>
    <main class="wall-page">
        <div class="wall-bar">
            {#if players.length > 0}
                <div class="wall-views" role="group" aria-label={fmt.t('wall.view')}>
                    {#each VIEWS as id (id)}
                        <button type="button" aria-pressed={view === id} onclick={() => show(id)}><span>{fmt.t(`wall.views.${id}`)}</span></button>
                    {/each}
                </div>
            {/if}
            {#if !fromGame}
                <a class="wall-play" href="../">{fmt.t('wall.play')}</a>
            {/if}
        </div>
        {#if players.length === 0}
            <div class="wall-body">
                {@render header()}
                {#if entries === null}
                    <p class="wall-empty" role="alert">{fmt.t('wall.error')}</p>
                {:else}
                    <p class="wall-empty">{fmt.t('wall.empty')}</p>
                {/if}
                <p class="wall-join">{fmt.t('wall.join')}</p>
            </div>
        {:else if view === 'sphere'}
            <div class="wall-body" data-view="sphere">
                <div class="wall-side">
                    {@render header()}
                    {@render order()}
                    <ol class="wall-list">
                        {#each players as player (player.issue)}
                            {@const isOpen = player.issue === open}
                            <li>
                                <button
                                    type="button"
                                    class="wall-row"
                                    aria-expanded={isOpen}
                                    data-seen={isOpen || player.issue === hot}
                                    onclick={() => toggle(player.issue)}
                                    onpointerenter={() => (hot = player.issue)}
                                    onpointerleave={() => (hot = null)}
                                    onfocus={() => (hot = player.issue)}
                                    onblur={() => (hot = null)}
                                >
                                    <span class="wall-rank">#{player.position}</span>
                                    <span class="wall-name">{player.shownName}</span>
                                    <span class="wall-version">{player.version}</span>
                                    <span class="wall-time">{fmt.duration(player.playSeconds)}</span>
                                    <span class="wall-act">{fmt.t(isOpen ? 'common.close' : 'wall.open')}</span>
                                </button>
                                {#if isOpen}
                                    <div class="wall-opened">
                                        <img
                                            class="wall-card"
                                            src="{WALL_DATA}/{player.issue}.png"
                                            alt={fmt.t('wall.cardOf', { name: player.shownName })}
                                        />
                                        <p>
                                            {fmt.t('wall.numbers', {
                                                refactors: fmt.number(player.refactors),
                                                commits: fmt.number(player.commits),
                                                date: day(player),
                                            })}
                                        </p>
                                    </div>
                                {/if}
                            </li>
                        {/each}
                    </ol>
                    {#if dark > 0}
                        <p>{dark === 1 ? fmt.t('wall.lastPanel') : fmt.t('wall.darkPanels', { count: dark })}</p>
                    {/if}
                    <p class="wall-join">{fmt.t('wall.join')}</p>
                </div>
                <Sphere {players} {hot} {open} {fmt} onhot={(issue) => (hot = issue)} onpick={toggle} />
            </div>
        {:else}
            <div class="wall-body" data-view="cards">
                <div class="wall-top">
                    {@render header()}
                    {@render order()}
                </div>
                <ul class="wall-cards">
                    {#each players as player (player.issue)}
                        <li><FoilCard {player} day={day(player)} {fmt} onshowcard={() => (open = player.issue)} /></li>
                    {/each}
                    <li class="wall-sleeve">
                        <span>{fmt.t('wall.number', { number: players.length + 1 })}</span>
                        <span>{fmt.t('wall.sleeve')}</span>
                    </li>
                </ul>
                <p class="wall-join">{fmt.t('wall.join')}</p>
            </div>
            {#if viewed}
                <EndCardViewer player={viewed} day={day(viewed)} {fmt} onclose={() => (open = null)} />
            {/if}
        {/if}
    </main>
</div>
