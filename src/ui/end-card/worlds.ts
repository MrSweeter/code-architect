import type { EraId, Rng } from '../../core/types';
import type { Palettes } from './palettes';
import { type Canvas2D, circle, halo, withStops } from './scene';

/** A rectangle at the origin to fill with an era's world: the card, a screen, a tile. */
export interface Area {
    c: Canvas2D;
    width: number;
    height: number;
}

export function starfield({ c, width, height }: Area, random: Rng, spacing = 2600): void {
    const colors = ['#ffffff', '#ffe9b0', '#bcd7ff'];
    for (let index = 0; index < (width * height) / spacing; index++) {
        c.fillStyle = colors[index % colors.length] ?? '#ffffff';
        c.globalAlpha = 0.2 + random() * 0.7;
        const size = random() < 0.06 ? 2.7 : 1.4;
        c.fillRect(random() * width, random() * height, size, size);
    }
    c.globalAlpha = 1;
}

/** Era 5: the squares of a contribution graph. */
function contributions({ c, width, height }: Area, random: Rng): void {
    const size = 26;
    for (let x = 0; x < width; x += size) {
        for (let y = 0; y < height; y += size) {
            const activity = random();
            if (activity > 0.55) {
                c.fillStyle = `rgb(45 164 78 / ${activity > 0.9 ? 0.2 : activity > 0.75 ? 0.11 : 0.05})`;
                c.fillRect(x + 3, y + 3, size - 6, size - 6);
            }
        }
    }
}

/** Era 6: the grid of a cloud console. */
function cloudGrid(area: Area): void {
    const { c, width, height } = area;
    c.strokeStyle = 'rgb(34 211 238 / 0.09)';
    c.lineWidth = 1;
    c.beginPath();
    for (let offset = 0; offset < Math.max(width, height); offset += 48) {
        c.moveTo(offset, 0);
        c.lineTo(offset, height);
        c.moveTo(0, offset);
        c.lineTo(width, offset);
    }
    c.stroke();
    halo(area, width * 0.8, 0, width * 0.8, 'rgb(34 211 238 / 0.2)');
}

/** Era 7: neurons, linked to their neighbours. */
function neurons(area: Area, random: Rng): void {
    const { c, width, height } = area;
    const reach = 150;
    const nodes = Array.from({ length: Math.round((width * height) / 14_000) }, () => ({
        x: random() * width,
        y: random() * height,
    }));
    c.lineWidth = 1;
    for (const [index, from] of nodes.entries()) {
        for (const to of nodes.slice(index + 1)) {
            const distance = Math.hypot(from.x - to.x, from.y - to.y);
            if (distance < reach) {
                c.strokeStyle = `rgb(52 211 153 / ${0.2 * (1 - distance / reach)})`;
                c.beginPath();
                c.moveTo(from.x, from.y);
                c.lineTo(to.x, to.y);
                c.stroke();
            }
        }
        c.fillStyle = 'rgb(251 191 36 / 0.35)';
        circle(c, from.x, from.y, 2.4);
        c.fill();
    }
    halo(area, width, 0, width * 0.8, 'rgb(251 191 36 / 0.16)');
}

/** Era 8: interfering waves. */
function waves(area: Area): void {
    const { c, width, height } = area;
    halo(area, width * 0.15, height * 0.2, width * 0.7, 'rgb(232 121 249 / 0.28)');
    halo(area, width * 0.9, height * 0.85, width * 0.7, 'rgb(94 234 212 / 0.2)');
    const count = 25;
    c.lineWidth = 1.5;
    for (let index = 0; index <= count; index++) {
        c.strokeStyle = index % 2 ? 'rgb(232 121 249 / 0.13)' : 'rgb(94 234 212 / 0.12)';
        c.beginPath();
        for (let x = 0; x <= width; x += 12) {
            const swell = Math.sin(x / 90 + index * 0.7) * 26 * Math.sin((x / width) * Math.PI);
            c.lineTo(x, (height * index) / count + swell);
        }
        c.stroke();
    }
}

/** Era 9: cells and their nuclei. */
function cells({ c, width, height }: Area, random: Rng): void {
    for (let index = 0; index < 26; index++) {
        const x = random() * width;
        const y = random() * height;
        const radius = 24 + random() * 120;
        const color = index % 2 ? '0 194 255' : '61 255 176';
        c.fillStyle = `rgb(${color} / 0.07)`;
        c.strokeStyle = `rgb(${color} / 0.22)`;
        c.lineWidth = 2;
        circle(c, x, y, radius);
        c.fill();
        c.stroke();
        c.fillStyle = `rgb(${color} / 0.2)`;
        circle(c, x + radius * 0.2, y - radius * 0.1, radius * 0.2);
        c.fill();
    }
}

/** What lies behind an era: the backdrops of `effects.css`, still, and one of its own for the eras without any. */
export function drawWorld(area: Area, era: EraId, palettes: Palettes, random: Rng): void {
    const { c, width, height } = area;
    c.fillStyle = palettes[era].bg;
    c.fillRect(0, 0, width, height);
    switch (era) {
        case 1:
            halo(area, width / 2, height / 2, Math.max(width, height) * 0.7, 'rgb(51 255 51 / 0.1)');
            break;
        case 5:
            contributions(area, random);
            break;
        case 6:
            cloudGrid(area);
            break;
        case 7:
            neurons(area, random);
            break;
        case 8:
            waves(area);
            break;
        case 9:
            cells(area, random);
            break;
        case 10:
            starfield(area, random);
            halo(area, width * 0.9, height * 0.1, width * 0.7, 'rgb(255 211 107 / 0.12)');
            break;
        default:
    }
}

export function scanlines({ c, width, height }: Area): void {
    c.fillStyle = 'rgb(0 0 0 / 0.2)';
    for (let y = 0; y < height; y += 4) {
        c.fillRect(0, y, width, 1.6);
    }
}

export function vignette({ c, width, height }: Area): void {
    const inner = Math.min(width, height) * 0.45;
    const outer = Math.hypot(width, height) * 0.56;
    c.fillStyle = withStops(c.createRadialGradient(width / 2, height / 2, inner, width / 2, height / 2, outer), [
        [0, 'transparent'],
        [1, 'rgb(0 0 0 / 0.6)'],
    ]);
    c.fillRect(0, 0, width, height);
}

/** What the era's screen adds over the picture: scanlines, the 8-bit border, the bevel of a 1990s window. */
export function drawGlass(area: Area, era: EraId, border = 22): void {
    const { c, width, height } = area;
    if (era === 1) {
        scanlines(area);
    } else if (era === 2) {
        c.strokeStyle = '#8c8cff';
        // Half of the line falls outside.
        c.lineWidth = border * 2;
        c.strokeRect(0, 0, width, height);
    } else if (era === 3) {
        c.lineWidth = 6;
        c.strokeStyle = '#ffffff';
        c.beginPath();
        c.moveTo(3, height);
        c.lineTo(3, 3);
        c.lineTo(width, 3);
        c.stroke();
        c.strokeStyle = '#404040';
        c.beginPath();
        c.moveTo(width - 3, 0);
        c.lineTo(width - 3, height - 3);
        c.lineTo(0, height - 3);
        c.stroke();
    }
}
