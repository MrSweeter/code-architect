import { describe, expect, it } from 'vitest';
import { LORE_IDS } from '../../src/core/types';
import { sceneLayout, shownDrawing, storyBeats, storyClues } from '../../src/ui/lib/story';
import { passageAtRest, passageDuration, passageEntering, passageLeaving } from '../../src/ui/story/passage-motion';
import { makeState } from '../helpers';

const KINDS = ['opening', 'release', 'ending'] as const;

describe('story screens', () => {
    it('draws the passage, or the still line with reduced motion, unless the player picked', () => {
        expect(shownDrawing(null, false)).toBe('passage');
        expect(shownDrawing(null, true)).toBe('line');
        expect(shownDrawing('passage', true)).toBe('passage');
        expect(shownDrawing('line', false)).toBe('line');
    });

    it('quotes the two lines of the moment', () => {
        expect(storyBeats({ kind: 'opening' })).toEqual({ era: 1, script: null, commit: 'p1_init' });
        expect(storyBeats({ kind: 'release', era: 2, version: 'v1.0.0' })).toEqual({
            era: 2,
            script: 's2_ready',
            commit: 'p2_port',
        });
        expect(storyBeats({ kind: 'ending', version: 'v10.0.0' })).toEqual({
            era: 10,
            script: 's_hello',
            commit: 'p_reveal',
        });
    });

    it('replays on the ending only the clues the player was given', () => {
        expect(storyClues(makeState({ patch: { lore: [...LORE_IDS] } }))).toHaveLength(6);
        expect(storyClues(makeState({ patch: { lore: ['p1_init', 'p8_hi'] } }))).toEqual(['p1_init', 'p8_hi']);
    });

    it('fills any screen and keeps its text above the footer', () => {
        for (const [width, height] of [
            [1920, 1080],
            [1280, 720],
            [900, 1200],
            [390, 844],
            [360, 640],
            [844, 390],
        ] as const) {
            const layout = sceneLayout(width, height, 64);
            const { stage, scale } = layout;
            expect(layout.phone).toBe(width < 700);
            expect(layout.short).toBe(height < 400);
            expect(layout.width * scale).toBeCloseTo(width);
            expect(layout.height * scale).toBeGreaterThanOrEqual(height - 0.01);
            expect(stage.x).toBeGreaterThanOrEqual(-0.01);
            expect((stage.y + stage.height) * scale).toBeLessThanOrEqual(layout.height * scale - 64 + 0.01);
        }
    });

    it('comes in from the game to its rest, and goes back from there', () => {
        for (const kind of KINDS) {
            const end = passageDuration(kind);
            const rest = passageAtRest(kind);
            expect(passageEntering(kind, end)).toEqual(rest);
            expect(passageEntering(kind, 0)).not.toEqual(rest);
            expect(passageLeaving(kind, 0, rest)).toEqual(rest);
            expect(passageLeaving(kind, end, rest).leave).toBe(1);
        }
    });
});
