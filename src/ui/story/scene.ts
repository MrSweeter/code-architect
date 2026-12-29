import type { EraId, Rng } from '../../core/types';
import type { Palettes } from '../end-card/palettes';
import type { Canvas2D } from '../end-card/scene';
import type { SceneLayout, StoryMoment } from '../lib/story';

/** What the drawings of the story draw with. Lengths are in the units of the layout. */
export interface StoryPicture extends SceneLayout {
    c: Canvas2D;
    kind: StoryMoment['kind'];
    /** The era the screen opens. */
    era: EraId;
    palettes: Palettes;
    /** The script of each era on one line. */
    code: Record<EraId, string>;
    /** The commit of the screen, signed. */
    commit: string;
    random: Rng;
    /** Canvas pixels per unit. */
    density: number;
}
