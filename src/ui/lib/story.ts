import { LAST_ERA } from '../../core/data/eras';
import { eraOpening } from '../../core/data/lore';
import type { EraId, GameState, LoreId } from '../../core/types';

/** The big steps of the story, each with a full screen: a new game, a release, and the first ending. */
export type StoryMoment =
    { kind: 'opening' } | { kind: 'release'; era: EraId; version: string } | { kind: 'ending'; version: string };

/** The two drawings of these screens (`src/ui/story/`). The player flips between them. */
export const STORY_DRAWINGS = ['passage', 'line'] as const;
export type StoryDrawing = (typeof STORY_DRAWINGS)[number];

export function isStoryDrawing(value: unknown): value is StoryDrawing {
    return typeof value === 'string' && (STORY_DRAWINGS as readonly string[]).includes(value);
}

/** The passage lives by its movement: without it, the still drawing is the better one. A choice wins over both. */
export function shownDrawing(picked: StoryDrawing | null, reducedMotion: boolean): StoryDrawing {
    return picked ?? (reducedMotion ? 'line' : 'passage');
}

/** The era a screen opens, and its two lines. The opening has text of its own instead of a line of the script. */
export function storyBeats(moment: StoryMoment): { era: EraId; script: LoreId | null; commit: LoreId | null } {
    switch (moment.kind) {
        case 'opening':
            return { era: 1, script: null, commit: 'p1_init' };
        case 'release':
            return { era: moment.era, ...eraOpening(moment.era) };
        case 'ending':
            return { era: LAST_ERA, script: 's_hello', commit: 'p_reveal' };
    }
}

/** The commits that gave prev away, replayed under the player's name on the ending. */
const CLUES: readonly LoreId[] = ['p1_init', 'p5_pr', 'p6_cache', 'p7_next', 'p8_hi', 'p9_author'];

export function storyClues(state: GameState): LoreId[] {
    return CLUES.filter((id) => state.lore.includes(id));
}

/** A game nobody has played yet: the opening shows, again after a reload if it was not read. */
export function openingDue(state: GameState): boolean {
    return state.stats.manualRuns === 0 && state.ngPlus === 0 && state.era === 1;
}

/** A line with a `git checkout` stays longer: there is a choice to make, then the code to look at. */
const CHECKOUT_SECONDS = 30;

/** How long a line stays pinned in the console: the time to notice it, then to read it. */
export function pinSeconds(text: string, checkout = false): number {
    return Math.max(4 + text.length * 0.1, checkout ? CHECKOUT_SECONDS : 0);
}

export interface SceneLayout {
    phone: boolean;
    /** A phone on its side: as wide as a desktop, without the height. */
    short: boolean;
    /** Screen pixels per unit of the drawing. */
    scale: number;
    /** The whole picture, in units: it fills the screen, whatever its shape. */
    width: number;
    height: number;
    /** Where the text and the drawing's figures sit, in units. */
    stage: { x: number; y: number; width: number; height: number };
}

const DESKTOP = { width: 860, height: 540 };
const SHORT = { width: 860, height: 330 };
const PHONE = { width: 390, height: 560 };
/** Below, the text would be too small to read: the screen scrolls instead. */
const MIN_SCALE = 0.8;
const MAX_SCALE = 1.8;

/** Fits the drawing in a screen of `width` x `height` pixels, above a footer. */
export function sceneLayout(width: number, height: number, footer: number): SceneLayout {
    const phone = width < 700 && height > width;
    const room = height - footer;
    const short = !phone && room < DESKTOP.height * MIN_SCALE;
    const stage = phone ? PHONE : short ? SHORT : DESKTOP;
    const scale = Math.min(width / stage.width, Math.max(room / stage.height, MIN_SCALE), MAX_SCALE);
    return {
        phone,
        short,
        scale,
        width: width / scale,
        height: Math.max(height / scale, stage.height + footer / scale),
        stage: {
            ...stage,
            x: (width / scale - stage.width) / 2,
            y: Math.max(0, (room / scale - stage.height) / 2),
        },
    };
}
