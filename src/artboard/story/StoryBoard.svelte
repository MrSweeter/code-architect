<script lang="ts">
    import { LAST_ERA } from '../../core/data/eras';
    import { releaseVersion } from '../../core/engine/release';
    import { createInitialState } from '../../core/state';
    import { ERA_IDS, type EraId, type GameState, LORE_IDS } from '../../core/types';
    import { LOCALE_LABELS, LOCALES, type Locale } from '../../i18n';
    import StoryScene from '../../ui/components/StoryScene.svelte';
    import { createFormatter } from '../../ui/lib/formatter';
    import { isStoryDrawing, STORY_DRAWINGS, type StoryDrawing, type StoryMoment } from '../../ui/lib/story';
    import './story.css';

    const base = createInitialState(0);
    const STATE: GameState = {
        ...base,
        // The ending reveals the author by itself; before it, prev signs.
        lore: LORE_IDS.filter((id) => id !== 'p_reveal'),
        refactorCount: 42,
        lifetimeCommits: 9.67e8,
        stats: { ...base.stats, playSeconds: 35_520 },
    };
    const MOMENTS: { name: string; moment: StoryMoment }[] = [
        { name: 'opening', moment: { kind: 'opening' } },
        ...ERA_IDS.filter((era) => era > 1).map((era) => {
            const version = releaseVersion((era - 1) as EraId);
            return { name: version, moment: { kind: 'release' as const, era, version } };
        }),
        { name: 'ending', moment: { kind: 'ending', version: releaseVersion(LAST_ERA) } },
    ];

    /** A desktop, a phone, and a phone on its side. */
    const FRAMES = [{ suffix: '' }, { suffix: '-phone' }, { suffix: '-short' }];

    const query = new URLSearchParams(location.search);
    const requested = query.get('all');
    /** `?all=passage`: that drawing alone. scripts/make-story-images.ts takes its images there. */
    const drawings: readonly StoryDrawing[] = isStoryDrawing(requested) ? [requested] : STORY_DRAWINGS;
    let locale: Locale = $state(LOCALES.find((id) => id === query.get('lang')) ?? 'en');
    const fmt = $derived(createFormatter(locale));
    const noop = () => {};
</script>

<div class="artboard story-board">
    <header class="artboard-header">
        <div>
            <p class="artboard-kicker">The Code Architect</p>
            <h1>The story screens</h1>
            <p class="artboard-pitch">
                A new game, the nine releases and the first ending, in the two drawings the player switches between, at rest. To
                see them move, play them from the debug panel of the game, in its story card.
            </p>
        </div>
        <nav class="artboard-nav">
            {#each LOCALES as id (id)}
                <button type="button" class="story-lang" aria-pressed={locale === id} onclick={() => (locale = id)}
                    >{LOCALE_LABELS[id]}</button
                >
            {/each}
        </nav>
    </header>

    {#each drawings as drawing (drawing)}
        <section class="artboard-section" id={drawing}>
            <h2>{fmt.t(`story.drawing.${drawing}`)}</h2>
            {#each FRAMES as { suffix } (suffix)}
                <div class="story-frames">
                    {#each MOMENTS as { name, moment } (name)}
                        <div class="story-frame story-frame{suffix}" data-image="{name}{suffix}">
                            <StoryScene {moment} state={STATE} {drawing} {fmt} still onswitch={noop} onclose={noop} />
                        </div>
                    {/each}
                </div>
            {/each}
        </section>
    {/each}
</div>
