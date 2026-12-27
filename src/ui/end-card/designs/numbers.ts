import { createSeededRng } from '../../../core/rng';
import type { EraId } from '../../../core/types';
import type { FigureId } from '../../lib/end-card';
import { alpha } from '../palettes';
import { ONE_LINE, pixelTitle } from '../pixel-title';
import { circle, glow, halo, noGlow, type Scene, write } from '../scene';
import { type Area, drawGlass, drawWorld } from '../worlds';

interface Tile {
    era: EraId;
    figure: FigureId;
    /** Column, row, columns and rows, in cells of the grid. */
    landscape: readonly [number, number, number, number];
    portrait: readonly [number, number, number, number];
}

const GRID = { landscape: { columns: 12, rows: 6 }, portrait: { columns: 6, rows: 12 } };

/** Each figure lives in the era it comes from. */
const TILES: readonly Tile[] = [
    { era: 10, figure: 'playTime', landscape: [0, 0, 6, 4], portrait: [0, 0, 6, 4] },
    { era: 5, figure: 'commits', landscape: [6, 0, 3, 2], portrait: [0, 4, 3, 2] },
    { era: 6, figure: 'money', landscape: [9, 0, 3, 2], portrait: [3, 4, 3, 2] },
    { era: 7, figure: 'refactors', landscape: [6, 2, 2, 2], portrait: [4, 6, 2, 2] },
    { era: 1, figure: 'manualRuns', landscape: [8, 2, 4, 2], portrait: [0, 6, 4, 2] },
    { era: 4, figure: 'patched', landscape: [0, 4, 3, 2], portrait: [0, 8, 3, 2] },
    { era: 2, figure: 'crits', landscape: [3, 4, 3, 2], portrait: [3, 8, 3, 2] },
    { era: 8, figure: 'quantumHits', landscape: [6, 4, 2, 2], portrait: [0, 10, 2, 2] },
    { era: 9, figure: 'incidents', landscape: [8, 4, 2, 2], portrait: [2, 10, 2, 2] },
    { era: 3, figure: 'date', landscape: [10, 4, 2, 2], portrait: [4, 10, 2, 2] },
];

/** The large tile: the player and the play time, by a star with a ring for each era before it. */
function drawHero({ c, landscape, palettes, content }: Scene, tile: Area, scale: number): void {
    const { width, height } = tile;
    const palette = palettes[10];
    const { font } = palette;
    halo(tile, width, 0, width * 0.75, alpha(palette.accent, 0.5));
    c.lineWidth = landscape ? 2 : 3;
    for (let ring = 1; ring <= 9; ring++) {
        c.strokeStyle = alpha(palettes[ring as EraId].ring, 0.5);
        circle(c, width, 0, landscape ? 43 + ring * 17 : 80 + ring * 30);
        c.stroke();
    }
    glow(c, palette, 50);
    c.fillStyle = palette.accent;
    circle(c, width, 0, landscape ? 46 : 84);
    c.fill();
    noGlow(c);

    const left = landscape ? 30 : 48;
    const max = width - 2 * left;
    const { playTime } = content.figures;
    pixelTitle(c, palette, ONE_LINE, left, landscape ? 32 : 52, landscape ? 5 : 9.4);
    glow(c, palette, 20 * scale);
    write(c, content.name, left, height * 0.43, { size: 46 * scale, color: palette.fg, font, weight: 700, max });
    noGlow(c);
    const label = `${playTime.label}, ${content.version}`;
    write(c, label, left, height * 0.57, { size: 20 * scale, color: palette.muted, font, max });
    glow(c, palette, 34 * scale);
    write(c, playTime.value, left, height * 0.84, { size: 98 * scale, color: palette.accent, font, weight: 800, max });
    noGlow(c);
    write(c, content.byline, left, height - 18 * scale, { size: 15 * scale, color: palette.muted, font, max });
}

/** The numbers are the picture: ten figures, each in the world of an era. */
export function drawNumbers(scene: Scene): void {
    const { c, width, height, landscape, palettes, content } = scene;
    const { columns, rows } = landscape ? GRID.landscape : GRID.portrait;
    const gap = landscape ? 10 : 16;
    const scale = landscape ? 1 : 1.75;
    const cell = { width: (width - gap) / columns, height: (height - gap) / rows };
    c.fillStyle = palettes[10].bg;
    c.fillRect(0, 0, width, height);
    for (const { era, figure, ...spans } of TILES) {
        const [column, row, across, down] = landscape ? spans.landscape : spans.portrait;
        const tile: Area = { c, width: across * cell.width - gap, height: down * cell.height - gap };
        const [x, y] = [gap + column * cell.width, gap + row * cell.height];
        c.save();
        c.beginPath();
        c.roundRect(x, y, tile.width, tile.height, landscape ? 8 : 14);
        c.clip();
        c.translate(x, y);
        drawWorld(tile, era, palettes, createSeededRng(era));
        if (era === 10) {
            drawHero(scene, tile, scale);
        } else {
            const { accent, muted, font } = palettes[era];
            const { label, value } = content.figures[figure];
            const padding = landscape ? 18 : 28;
            const max = tile.width - 2 * padding;
            write(c, label, padding, padding + 17 * scale, { size: 18 * scale, color: muted, font, max });
            // As large as the tile takes.
            const size = Math.min(tile.height * 0.52, 96 * scale);
            glow(c, palettes[era], 22 * scale);
            write(c, value, padding, tile.height - padding - 4, { size, color: accent, font, weight: 800, max });
            noGlow(c);
        }
        drawGlass(tile, era, 7 * scale);
        c.restore();
    }
}
