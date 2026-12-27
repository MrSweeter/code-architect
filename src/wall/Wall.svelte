<script lang="ts">
    import type { Formatter } from '../ui/lib/formatter';
    import { WALL_DATA, type WallEntry } from '../ui/lib/wall';

    let { entries, fmt }: { entries: readonly WallEntry[] | null; fmt: Formatter } = $props();

    /** The game still runs in the tab that opened this one: a second one, started from here, would autosave over it. */
    const fromGame = window.opener !== null;

    /** Cards opened so far: an image is only downloaded once asked for. */
    let opened: Record<number, boolean> = $state({});

    const day = $derived(new Intl.DateTimeFormat(fmt.locale, { dateStyle: 'medium', timeZone: 'UTC' }));
</script>

<div class="wall" data-design="classic" data-era="10">
    <main class="wall-page">
        <header class="wall-header">
            <img class="wall-mark" src="../favicon.svg" alt="" width="64" height="64" />
            <h1>{fmt.t('wall.title')}</h1>
            <p>{fmt.t('wall.intro')}</p>
            {#if !fromGame}
                <a class="wall-play" href="../">{fmt.t('wall.play')}</a>
            {/if}
        </header>
        {#if entries === null}
            <p class="wall-empty" role="alert">{fmt.t('wall.error')}</p>
        {:else if entries.length === 0}
            <p class="wall-empty">{fmt.t('wall.empty')}</p>
        {:else}
            <ol class="wall-list">
                {#each entries as entry, index (entry.issue)}
                    {@const name = entry.name || fmt.t('endCard.anonymous')}
                    <li class="wall-entry">
                        <h2><span class="wall-rank">#{index + 1}</span> {name}</h2>
                        <p class="wall-tag"><code>git tag {entry.version}</code> <time datetime={entry.date}>{day.format(new Date(entry.date))}</time></p>
                        <dl class="wall-stats">
                            <div><dt>{fmt.t('settings.playTime')}</dt><dd>{fmt.duration(entry.playSeconds)}</dd></div>
                            <div><dt>{fmt.t('settings.refactors')}</dt><dd>{fmt.number(entry.refactors)}</dd></div>
                            <div><dt>{fmt.t('ending.commits')}</dt><dd>{fmt.number(entry.commits)}</dd></div>
                        </dl>
                        <details ontoggle={(event) => (opened[entry.issue] ||= event.currentTarget.open)}>
                            <summary>{fmt.t('wall.showCard')}</summary>
                            {#if opened[entry.issue]}
                                <img class="wall-card" src="{WALL_DATA}/{entry.issue}.png" alt={fmt.t('wall.cardOf', { name })} />
                            {/if}
                        </details>
                    </li>
                {/each}
            </ol>
        {/if}
        <p class="wall-join">{fmt.t('wall.join')}</p>
    </main>
</div>
