import type { StoryMoment } from '../lib/story';

/** Where the slashes of the passage are. A slide goes from 0 (not in yet) to 1 (at rest), then 2 (gone). */
export interface PassageClock {
    /** The game giving way to the world that ends. */
    fade: number;
    slides: number[];
    /** The world that opens, giving way to the game. */
    leave: number;
}

interface Timing {
    seams: number;
    /** One slash, in or out: the way in is the way out in a mirror. */
    slide: number;
    /** Between one slash and the next. */
    gap: number;
}

function timing(kind: StoryMoment['kind']): Timing {
    return kind === 'ending' ? { seams: 9, slide: 480, gap: 45 } : { seams: 1, slide: 620, gap: 0 };
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function passageAtRest(kind: StoryMoment['kind']): PassageClock {
    return { fade: 1, slides: Array.from({ length: timing(kind).seams }, () => 1), leave: 0 };
}

/** In milliseconds, the same for the way in and the way out. */
export function passageDuration(kind: StoryMoment['kind']): number {
    const { seams, slide, gap } = timing(kind);
    return slide + (seams - 1) * gap;
}

/** The slashes come in slower and slower, while the game before them turns into the world that ends. */
export function passageEntering(kind: StoryMoment['kind'], ms: number): PassageClock {
    const { seams, slide, gap } = timing(kind);
    return {
        // Before the terminal there is only a screen that is off: no game to turn.
        fade: kind === 'opening' ? 1 : clamp(ms / passageDuration(kind)),
        slides: Array.from({ length: seams }, (_, index) => 1 - (1 - clamp((ms - index * gap) / slide)) ** 2),
        leave: 0,
    };
}

/** They go on the same way, faster and faster, from wherever they were: closing never waits for the entrance. */
export function passageLeaving(kind: StoryMoment['kind'], ms: number, from: PassageClock): PassageClock {
    const { slide: duration, gap } = timing(kind);
    return {
        fade: from.fade,
        slides: from.slides.map((slide, index) => slide + (2 - slide) * clamp((ms - index * gap) / duration) ** 2),
        leave: clamp(ms / passageDuration(kind)),
    };
}
