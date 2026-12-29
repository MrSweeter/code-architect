import { createSeededRng } from '../../core/rng';
import { ERA_IDS, type EraId } from '../../core/types';
import { alpha, type Palette } from '../end-card/palettes';
import { type Canvas2D, noGlow, withStops, write } from '../end-card/scene';
import { drawGlass, drawWorld } from '../end-card/worlds';
import type { PassageClock } from './passage-motion';
import type { StoryPicture } from './scene';

type Point = readonly [x: number, y: number];
type Edge = readonly [from: Point, to: Point];

const DECADES: Record<EraId, string> = {
    1: '1970',
    2: '1980',
    3: '1990',
    4: '2000',
    5: '2010',
    6: '2018',
    7: '2026',
    8: '2040',
    9: '2070',
    10: '∞',
};

function trace(c: Canvas2D, points: readonly Point[]): void {
    c.beginPath();
    for (const point of points) {
        c.lineTo(...point);
    }
}

/** An era over the whole picture: its world, its date and its script, faint and too big for the screen. */
function world(picture: StoryPicture, era: EraId, date: Point, size: number): void {
    const { c, width, height, palettes, code } = picture;
    const palette = palettes[era];
    const ink = palette.light ? palette.ringOnLight : palette.ring;
    c.save();
    drawWorld({ c, width, height }, era, palettes, createSeededRng(era));
    c.globalAlpha = 0.16;
    const step = size * 0.24;
    const letters = Math.ceil(width / (step * 0.38));
    const text = code[era].repeat(Math.ceil((letters * 4) / code[era].length) + 1);
    for (let row = 0; row * step < height + step; row++) {
        const from = (row * 37) % (letters * 3);
        write(c, text.slice(from, from + letters), 6, (row + 1) * step, {
            size: step * 0.68,
            color: ink,
            font: palette.font,
            weight: 700,
        });
    }
    c.globalAlpha = 0.85;
    write(c, DECADES[era], date[0], date[1], { size, color: ink, font: palette.font, weight: 800, align: 'center' });
    c.globalAlpha = 1;
    drawGlass({ c, width, height }, era, 8);
    c.restore();
}

/** The edge between two eras, lit by the one that opens. */
function seam(c: Canvas2D, palette: Palette, [from, to]: Edge, strength: number): void {
    // Past the edges of the screen: the square ends of a slanted line would leave a corner empty there.
    const [dx, dy] = [(to[0] - from[0]) * 0.1, (to[1] - from[1]) * 0.1];
    const points: Edge = [
        [from[0] - dx, from[1] - dy],
        [to[0] + dx, to[1] + dy],
    ];
    c.lineCap = 'butt';
    for (const [lineWidth, color, blur] of [
        [26 * strength, alpha(palette.ring, 0.28), 60],
        [9 * strength, palette.ring, 40],
        [3 * strength, '#ffffff', 0],
    ] as const) {
        c.shadowColor = palette.ring;
        c.shadowBlur = blur * strength;
        c.strokeStyle = color;
        c.lineWidth = lineWidth;
        trace(c, points);
        c.stroke();
    }
    noGlow(c);
}

interface Plan {
    /** One picture per era, from left to right (top to bottom on a phone); `null` is a screen that is off. */
    layers: { era: EraId | null; date: Point; size: number }[];
    /** The slashes between them, where they come to rest. */
    seams: { era: EraId; edge: Edge }[];
}

/** The point at `x` or `y` of the line through two points: the slashes run from edge to edge of the screen. */
function through([x1, y1]: Point, [x2, y2]: Point, at: { x: number } | { y: number }): Point {
    return 'x' in at
        ? [at.x, y1 + ((at.x - x1) * (y2 - y1)) / (x2 - x1)]
        : [x1 + ((at.y - y1) * (x2 - x1)) / (y2 - y1), at.y];
}

function plan({ width, height, era, kind, phone, short, stage }: StoryPicture): Plan {
    if (kind === 'ending') {
        // Ten equal shares at the height of the dates; the slant spreads from there.
        const slope = phone ? 30 / 560 : 70 / 540;
        const [dateY, size] = phone ? [stage.y + 36, 12] : short ? [stage.y + 36, 24] : [stage.y + 100, 27];
        const share = width / ERA_IDS.length;
        const at = (index: number, y: number): Point => [index * share + (dateY - y) * slope, y];
        return {
            layers: ERA_IDS.map((id, index) => ({ era: id, date: [(index + 0.5) * share, dateY], size })),
            seams: ERA_IDS.slice(1).map((id, index) => ({
                era: id,
                edge: [at(index + 1, 0), at(index + 1, height)],
            })),
        };
    }
    const size = phone ? 76 : short ? 84 : 116;
    const dateY = short ? 82 : 150;
    const on = (x: number, y: number): Point => [stage.x + x, stage.y + y];
    return {
        layers: [
            { era: era === 1 ? null : ((era - 1) as EraId), date: phone ? on(195, 78) : on(208, dateY), size },
            { era, date: phone ? on(195, 384) : on(632, dateY), size },
        ],
        seams: [
            {
                era,
                edge: phone
                    ? [through(on(0, 312), on(390, 236), { x: 0 }), through(on(0, 312), on(390, 236), { x: width })]
                    : [through(on(470, 0), on(350, 540), { y: 0 }), through(on(470, 0), on(350, 540), { y: height })],
            },
        ],
    };
}

/** The slashes go up a phone, and across a desktop. */
function slideEdge([from, to]: Edge, slide: number, size: number, vertical: boolean): Edge {
    const axis = vertical ? 1 : 0;
    const out = 40;
    const shift =
        slide < 1
            ? (1 - slide) * (size + out - Math.min(from[axis], to[axis]))
            : (1 - slide) * (Math.max(from[axis], to[axis]) + out);
    const move = ([x, y]: Point): Point => (vertical ? [x, y + shift] : [x + shift, y]);
    return [move(from), move(to)];
}

/** Keeps what is before the slash, or after it. */
function clipAt(
    { c, width, height }: StoryPicture,
    [from, to]: Edge,
    side: 'before' | 'after',
    vertical: boolean,
): void {
    const far = side === 'before' ? -2 * (width + height) : 2 * (width + height);
    trace(c, vertical ? [from, to, [to[0], far], [from[0], far]] : [from, to, [far, to[1]], [far, from[1]]]);
    c.closePath();
    c.clip();
}

function drawLayer(picture: StoryPicture, { era, date, size }: Plan['layers'][number]): void {
    if (era !== null) {
        world(picture, era, date, size);
        return;
    }
    picture.c.fillStyle = '#050505';
    picture.c.fillRect(0, 0, picture.width, picture.height);
}

/** Draws every era once, then paints the moment of the clock from these pictures: cheap enough for each frame. */
export function preparePassage(picture: StoryPicture): (clock: PassageClock) => void {
    const { c, width, height, palettes, kind, phone, short, stage } = picture;
    const ending = kind === 'ending';
    const vertical = phone && !ending;
    const { layers, seams } = plan(picture);
    // Ten pictures, each seen through a tenth of the screen: a sharp one would cost too much memory.
    const density = ending ? Math.min(1.25, picture.density) : picture.density;
    const pictures = layers.map((layer) => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(width * density);
        canvas.height = Math.ceil(height * density);
        const own = canvas.getContext('2d');
        if (own) {
            own.scale(density, density);
            drawLayer({ ...picture, c: own }, layer);
        }
        return canvas;
    });
    return ({ fade, slides, leave }) => {
        const edges = seams.map(({ edge }, index) =>
            slideEdge(edge, slides[index] ?? 1, vertical ? height : width, vertical),
        );
        c.clearRect(0, 0, width, height);
        for (const [index, layer] of pictures.entries()) {
            const [left, right] = [edges[index - 1], edges[index]];
            c.save();
            if (left) {
                clipAt(picture, left, 'after', vertical);
            }
            if (right) {
                clipAt(picture, right, 'before', vertical);
            }
            // The world that ends takes over from the game, and the one that opens gives way to it.
            c.globalAlpha = index === 0 ? fade : index === pictures.length - 1 ? 1 - leave : 1;
            c.drawImage(layer, 0, 0, width, height);
            if (index === 0 && !ending) {
                // The world that ends goes out as the slash comes in.
                c.fillStyle = `rgb(0 0 0 / ${0.45 * Math.min(1, slides[0] ?? 1)})`;
                c.fillRect(0, 0, width, height);
            }
            c.restore();
        }
        for (const [index, edge] of edges.entries()) {
            const era = seams[index]?.era;
            if (era) {
                seam(c, palettes[era], edge, ending ? 0.4 : 1);
            }
        }
        if (ending) {
            const top = stage.y + (phone || short ? 40 : 112);
            c.globalAlpha = Math.min(1, slides.at(-1) ?? 1) * (1 - leave);
            c.fillStyle = withStops(c.createLinearGradient(0, top, 0, top + (phone || short ? 20 : 53)), [
                [0, 'rgb(4 4 10 / 0)'],
                [1, 'rgb(4 4 10 / 0.9)'],
            ]);
            c.fillRect(0, top, width, height);
            c.globalAlpha = 1;
        }
    };
}
