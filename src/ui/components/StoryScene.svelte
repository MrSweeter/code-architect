<script lang="ts">
    import { onDestroy, untrack } from 'svelte';
    import { prefersReducedMotion } from 'svelte/motion';
    import { createSeededRng } from '../../core/rng';
    import type { EraId, GameState, LoreId } from '../../core/types';
    import { readPalettes } from '../end-card/palettes';
    import { scriptPerEra } from '../lib/end-card';
    import type { Formatter } from '../lib/formatter';
    import { authorRevealed, commitRow } from '../lib/gitlog';
    import { type StoryDrawing, type StoryMoment, sceneLayout, storyBeats, storyClues } from '../lib/story';
    import { drawLine } from '../story/line';
    import { preparePassage } from '../story/passage';
    import {
        type PassageClock,
        passageAtRest,
        passageDuration,
        passageEntering,
        passageLeaving,
    } from '../story/passage-motion';
    import type { StoryPicture } from '../story/scene';
    import Button from './primitives/Button.svelte';
    import StorySwitch from './StorySwitch.svelte';

    let {
        moment,
        state: game,
        drawing,
        fmt,
        leaving = false,
        still = false,
        onswitch,
        onclose,
        oncovered = () => {},
        onleft = () => {},
    }: {
        moment: StoryMoment;
        state: GameState;
        drawing: StoryDrawing;
        fmt: Formatter;
        /** Plays the way out, then calls `onleft`. */
        leaving?: boolean;
        /** Artboards: the picture at rest, which doesn't take the focus. */
        still?: boolean;
        onswitch: (drawing: StoryDrawing) => void;
        onclose: () => void;
        /** The game behind is out of sight. */
        oncovered?: () => void;
        onleft?: () => void;
    } = $props();

    const titleId = $props.id();
    /** Above it, a sharper picture shows nothing more and costs memory. */
    const MAX_PIXELS = 2600;
    /** The most a frame moves the slashes, in ms: after a page that hung, they go on instead of being there already. */
    const MAX_STEP = 34;

    const kind = $derived(moment.kind);
    const ending = $derived(kind === 'ending');
    const beats = $derived(storyBeats(moment));
    const revealed = $derived(ending || authorRevealed(game));
    const stats = $derived([
        { label: fmt.t('settings.playTime'), value: fmt.duration(game.stats.playSeconds) },
        { label: fmt.t('settings.refactors'), value: fmt.number(game.refactorCount) },
        { label: fmt.t('ending.commits'), value: fmt.number(game.lifetimeCommits) },
    ]);

    let width = $state(0);
    let height = $state(0);
    let footer = $state(0);
    const layout = $derived(width > 0 && height > 0 ? sceneLayout(width, height, footer) : null);

    const motionless = untrack(() => still || prefersReducedMotion.current);
    let phase: 'waiting' | 'enter' | 'still' | 'leave' = $state('waiting');
    let clock: PassageClock = $state.raw(
        untrack(() => (motionless ? passageAtRest(moment.kind) : passageEntering(moment.kind, 0))),
    );
    /** How much of the screen stands over the game, for what is not drawn. The opening has no game before it. */
    const stay = $derived((kind === 'opening' ? Math.min(1, clock.slides[0] ?? 1) : clock.fade) * (1 - clock.leave));

    let canvas: HTMLCanvasElement | undefined = $state();
    let paint: ((clock: PassageClock) => void) | null = $state.raw(null);
    let frame = 0;

    $effect(() => {
        const c = canvas?.getContext('2d');
        if (!canvas || !c || !layout) {
            return;
        }
        const density = Math.min(layout.scale * (window.devicePixelRatio || 1), MAX_PIXELS / layout.width);
        canvas.width = Math.ceil(layout.width * density);
        canvas.height = Math.ceil(layout.height * density);
        c.scale(density, density);
        const picture: StoryPicture = {
            ...layout,
            c,
            kind,
            era: beats.era,
            palettes: readPalettes(),
            code: scriptPerEra(fmt),
            commit: beats.commit ? signed(beats.commit) : '',
            random: createSeededRng(beats.era),
            density,
        };
        if (drawing === 'passage') {
            paint = preparePassage(picture);
        } else {
            drawLine(picture);
            paint = null;
        }
        untrack(enter);
    });
    $effect(() => paint?.(clock));
    $effect(() => {
        if (leaving) {
            untrack(leave);
        }
    });
    onDestroy(() => cancelAnimationFrame(frame));

    function signed(id: LoreId): string {
        const { author, message } = commitRow(fmt, id, revealed);
        return `${author}: ${message}`;
    }

    function animate(at: (ms: number) => PassageClock, done: () => void) {
        cancelAnimationFrame(frame);
        const duration = passageDuration(kind);
        let elapsed = 0;
        let last: number | null = null;
        const next = (now: number) => {
            elapsed += Math.min(now - (last ?? now), MAX_STEP);
            last = now;
            clock = at(elapsed);
            if (elapsed < duration) {
                frame = requestAnimationFrame(next);
            } else {
                done();
            }
        };
        frame = requestAnimationFrame(next);
    }

    /** Once, when the first picture is ready: a new size or drawing only repaints. */
    function enter() {
        if (phase !== 'waiting') {
            return;
        }
        if (motionless) {
            phase = 'still';
            oncovered();
            return;
        }
        phase = 'enter';
        animate(
            (ms) => passageEntering(kind, ms),
            () => oncovered(),
        );
    }

    /** The words are already read: they must not come in again with the other drawing. */
    function flip(id: StoryDrawing) {
        if (phase === 'enter') {
            phase = 'still';
        }
        onswitch(id);
    }

    function leave() {
        if (motionless) {
            onleft();
            return;
        }
        const from = clock;
        phase = 'leave';
        animate((ms) => passageLeaving(kind, ms, from), onleft);
    }

    /** Focuses the button so Space and Enter close the screen instead of running the script behind it. */
    function focusButton(node: HTMLElement) {
        if (!still) {
            node.querySelector<HTMLElement>('.btn-primary')?.focus({ preventScroll: true });
        }
    }
</script>

{#snippet commit(id: LoreId, corrected: boolean)}
    {@const row = commitRow(fmt, id, revealed)}
    <span class="story-hash">{row.hash}</span>
    {#if corrected}<s>{fmt.t('git.log.prev')}</s>&nbsp;{/if}<b>{row.author}</b>
    <span class="story-message">{row.message}</span>
{/snippet}

<!-- The colours of Classic in the three designs, like the drawings. -->
<div
    class="story story-{drawing} story-at-{kind}"
    class:story-phone={layout?.phone}
    class:story-short={layout?.short}
    data-design="classic"
    data-era={beats.era}
    data-phase={phase}
    role="dialog"
    aria-modal="true"
    aria-labelledby={titleId}
    style:--stay={stay}
    bind:clientWidth={width}
    bind:clientHeight={height}
    use:focusButton
>
    <div class="story-scroll">
        {#if layout}
            <div class="story-size" style:height="{layout.height * layout.scale}px">
                <div class="story-layer" style:width="{layout.width}px" style:height="{layout.height}px" style:transform="scale({layout.scale})">
                    <canvas bind:this={canvas}></canvas>
                    <div
                        class="story-words"
                        style:left="{layout.stage.x}px"
                        style:top="{layout.stage.y}px"
                        style:width="{layout.stage.width}px"
                        style:height="{layout.stage.height}px"
                    >
                        <div class="story-voice">
                            {#if beats.script}
                                <p class="story-script">{fmt.t(`lore.${beats.script}`)}</p>
                            {:else}
                                <p>$ git clone the-script</p>
                                <p>{fmt.t('story.opening.project')}</p>
                                <p>{fmt.t('story.opening.handover')}</p>
                            {/if}
                        </div>
                        {#if ending}
                            <ol class="story-clues">
                                {#each storyClues(game) as id, index (id)}
                                    <li style:--index={index}>{@render commit(id, true)}</li>
                                {/each}
                            </ol>
                        {/if}
                        {#if beats.commit}
                            <p class="story-latest">{@render commit(beats.commit, false)}</p>
                        {/if}
                    </div>
                </div>
            </div>
        {/if}
    </div>
    <footer class="story-footer" bind:clientHeight={footer}>
        <div class="story-about">
            {#if moment.kind === 'release'}
                <h2 id={titleId}>{fmt.t('celebrate.title', { version: moment.version })}</h2>
                <p>{fmt.t(`celebrate.era.${moment.era as Exclude<EraId, 1>}`)}</p>
                <dl class="story-stats">
                    {#each stats as { label, value } (label)}
                        <div><dt>{label}</dt> <dd>{value}</dd></div>
                    {/each}
                </dl>
            {:else}
                <h2 id={titleId}>{fmt.t(ending ? 'ending.title' : 'app.title')}</h2>
            {/if}
        </div>
        <div class="story-actions">
            <StorySwitch {drawing} {fmt} onswitch={flip} />
            <Button variant="primary" onclick={onclose}
                >{fmt.t(kind === 'opening' ? 'story.opening.start' : 'celebrate.continue')}</Button
            >
        </div>
    </footer>
</div>
