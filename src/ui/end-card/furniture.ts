import { createSeededRng } from '../../core/rng';
import type { EraId } from '../../core/types';
import type { EndCardContent } from '../lib/end-card';
import { alpha } from './palettes';
import { type Canvas2D, circle, mainFigures, noGlow, type Scene, withStops, write } from './scene';
import { type Area, drawGlass, drawWorld } from './worlds';

export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface Hardware {
    kind: 'crt' | 'flat' | 'laptop' | 'round';
    light: string;
    dark: string;
    /** Corner, as a share of the width. */
    corner: number;
}

/** The machine of each era in the Retro Desk design (`designs/desk.css`). */
const HARDWARE: Record<EraId, Hardware> = {
    1: { kind: 'crt', light: '#d8ccb0', dark: '#a89870', corner: 0.08 },
    2: { kind: 'crt', light: '#6e6552', dark: '#4a4234', corner: 0.06 },
    3: { kind: 'crt', light: '#d6d0c0', dark: '#a49c86', corner: 0.045 },
    4: { kind: 'flat', light: '#24262a', dark: '#0e0f11', corner: 0.02 },
    5: { kind: 'laptop', light: '#c9ccd1', dark: '#8d9299', corner: 0.03 },
    6: { kind: 'flat', light: '#2c323c', dark: '#12151b', corner: 0.02 },
    7: { kind: 'flat', light: '#1a1f27', dark: '#080a0d', corner: 0.03 },
    8: { kind: 'flat', light: '#3b1a78', dark: '#1a0838', corner: 0.05 },
    9: { kind: 'round', light: '#bfe9dc', dark: '#5fa08c', corner: 0.5 },
    10: { kind: 'round', light: '#8a7434', dark: '#3a2f10', corner: 0.5 },
};

function drawStand(c: Canvas2D, { kind, dark }: Hardware, box: Box, foot: number): void {
    const { x, y, width, height } = box;
    const bottom = y + height;
    c.fillStyle = 'rgb(0 0 0 / 0.45)';
    c.beginPath();
    c.ellipse(x + width / 2, bottom + foot, width * 0.48, foot * 0.4, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = dark;
    c.beginPath();
    if (kind === 'laptop') {
        c.roundRect(x - width * 0.05, bottom, width * 1.1, foot * 0.75, [0, 0, 10, 10]);
    } else {
        c.rect(x + width * 0.38, bottom - foot * 0.3, width * 0.24, foot);
        c.roundRect(x + width * 0.27, bottom + foot * 0.55, width * 0.46, foot * 0.45, 5);
    }
    c.fill();
}

/** The era's machine, switched on; `picture` draws on its screen, whose top left corner is the origin. */
export function drawMachine(
    { c, palettes, width: cardWidth, height: cardHeight }: Scene,
    era: EraId,
    box: Box,
    picture: (screen: Area) => void,
): void {
    const hardware = HARDWARE[era];
    const { kind, light, dark, corner } = hardware;
    const foot = box.height * 0.12;
    const height = box.height - foot;
    const width = kind === 'round' ? Math.min(box.width, height) : box.width;
    const x = box.x + (box.width - width) / 2;
    const { y } = box;
    const middle = { x: x + width / 2, y: y + height / 2 };

    c.fillStyle = withStops(c.createRadialGradient(middle.x, middle.y, 0, middle.x, middle.y, box.width), [
        [0, alpha(palettes[era].ring, 0.45)],
        [1, alpha(palettes[era].ring, 0)],
    ]);
    c.fillRect(0, 0, cardWidth, cardHeight);
    drawStand(c, hardware, { x, y, width, height }, foot);
    c.fillStyle = withStops(c.createLinearGradient(0, y, 0, y + height), [
        [0, light],
        [1, dark],
    ]);
    c.beginPath();
    c.roundRect(x, y, width, height, width * corner);
    c.fill();

    const edge = width * (kind === 'crt' ? 0.07 : 0.036);
    const chin = kind === 'crt' ? edge * 0.7 : 0;
    const screen: Area = { c, width: width - 2 * edge, height: height - 2 * edge - chin };
    c.save();
    c.beginPath();
    c.roundRect(
        x + edge,
        y + edge,
        screen.width,
        screen.height,
        kind === 'round' ? screen.width / 2 : width * (kind === 'crt' ? 0.045 : 0.008),
    );
    c.clip();
    c.translate(x + edge, y + edge);
    drawWorld(screen, era, palettes, createSeededRng(era));
    picture(screen);
    drawGlass(screen, era, width * 0.03);
    c.fillStyle = withStops(c.createLinearGradient(0, 0, screen.width, screen.height), [
        [0, 'rgb(255 255 255 / 0.17)'],
        [0.42, 'rgb(255 255 255 / 0)'],
    ]);
    c.fillRect(0, 0, screen.width, screen.height);
    c.restore();

    if (kind === 'crt') {
        c.fillStyle = '#41ff6a';
        circle(c, x + width - edge * 1.25, y + height - edge * 0.75, width * 0.009);
        c.fill();
    }
}

const PLATE_FONT = 'Georgia, "Times New Roman", serif';
const PLATE_INK = '#2a1802';
const PLATE_SOFT = '#4a3008';

/** The brass plate of a museum piece: a tall one, a strip with the name on the left, or a block for portrait cards. */
export function drawPlate(c: Canvas2D, content: EndCardContent, box: Box, layout: 'upright' | 'wide' | 'block'): void {
    const { x, y, width, height } = box;
    c.shadowColor = 'rgb(0 0 0 / 0.6)';
    c.shadowBlur = 26;
    c.shadowOffsetY = 10;
    c.fillStyle = withStops(c.createLinearGradient(x, y, x + width, y + height), [
        [0, '#f3dc9a'],
        [0.35, '#d2a850'],
        [0.5, '#f6e4ac'],
        [0.65, '#c79a45'],
        [1, '#8c6522'],
    ]);
    c.beginPath();
    c.roundRect(x, y, width, height, 10);
    c.fill();
    noGlow(c);
    c.strokeStyle = 'rgb(60 35 5 / 0.5)';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(x + 10, y + 10, width - 20, height - 20, 5);
    c.stroke();
    c.fillStyle = '#5a3c0c';
    for (const screwX of [x + 24, x + width - 24]) {
        for (const screwY of [y + 24, y + height - 24]) {
            circle(c, screwX, screwY, 4);
            c.fill();
        }
    }

    const ink = { color: PLATE_INK, font: PLATE_FONT, weight: 700 };
    const soft = { color: PLATE_SOFT, font: PLATE_FONT };
    const centered = { align: 'center' as const };
    const figures = mainFigures(content);
    const middle = x + width / 2;
    if (layout === 'wide') {
        const nameWidth = width * 0.44;
        write(c, content.name, x + 44, y + 72, { ...ink, size: 50, max: nameWidth });
        write(c, content.byline, x + 44, y + 106, { ...soft, size: 18, max: nameWidth });
        const column = (width * 0.52) / figures.length;
        for (const [index, { label, value }] of figures.entries()) {
            const at = x + width * 0.47 + column * (index + 0.5);
            write(c, label, at, y + 48, { ...soft, ...centered, size: 18, max: column - 10 });
            write(c, value, at, y + 88, { ...ink, ...centered, size: 31, max: column - 10 });
        }
        return;
    }
    if (layout === 'upright') {
        write(c, content.name, middle, y + 82, { ...ink, ...centered, size: 48, max: width - 60 });
        for (const [index, { label, value }] of figures.entries()) {
            const top = y + 142 + index * 82;
            write(c, label, middle, top, { ...soft, ...centered, size: 19, max: width - 60 });
            write(c, value, middle, top + 36, { ...ink, ...centered, size: 32, max: width - 60 });
        }
        write(c, content.byline, middle, y + height - 30, { ...soft, ...centered, size: 16, max: width - 60 });
        return;
    }
    write(c, content.name, middle, y + 104, { ...ink, ...centered, size: 84, max: width - 110 });
    const column = (width - 40) / figures.length;
    for (const [index, { label, value }] of figures.entries()) {
        const at = x + 20 + column * (index + 0.5);
        write(c, label, at, y + 178, { ...soft, ...centered, size: 28, max: column - 20 });
        write(c, value, at, y + 230, { ...ink, ...centered, size: 46, max: column - 20 });
    }
    write(c, content.byline, middle, y + height - 38, { ...soft, ...centered, size: 26, max: width - 110 });
}
