import type { Palette } from './palettes';
import { type Canvas2D, glow, noGlow } from './scene';

/** Drawn, not typeset: every device shows the same title, whatever fonts it has. Only the letters it needs. */
const GLYPHS: Record<string, readonly string[]> = {
    H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    ',': ['00', '00', '00', '00', '11', '01', '10'],
    ' ': ['00', '00', '00', '00', '00', '00', '00'],
};

const LINE_HEIGHT = 9;

export const TWO_LINES = ['HELLO,', 'WORLD'];
export const ONE_LINE = ['HELLO, WORLD'];
/** Width of the titles above, in pixels of the title. */
export const TWO_LINES_WIDTH = 32;
export const ONE_LINE_WIDTH = 64;

/** The lit pixels, in units from the top left corner. */
export function litPixels(lines: readonly string[]): [x: number, y: number][] {
    const lit: [number, number][] = [];
    for (const [row, line] of lines.entries()) {
        let left = 0;
        for (const letter of line) {
            const glyph = GLYPHS[letter] ?? [];
            for (const [y, bits] of glyph.entries()) {
                for (const [x, bit] of [...bits].entries()) {
                    if (bit === '1') {
                        lit.push([left + x, row * LINE_HEIGHT + y]);
                    }
                }
            }
            left += (glyph[0]?.length ?? 0) + 1;
        }
    }
    return lit;
}

/** `gap` is the dark share around each pixel. */
export function drawPixels(c: Canvas2D, lines: readonly string[], x: number, y: number, unit: number, gap = 0): void {
    const side = unit * (1 - 2 * gap);
    for (const [column, row] of litPixels(lines)) {
        c.fillRect(x + (column + gap) * unit, y + (row + gap) * unit, side, side);
    }
}

export function pixelTitle(
    c: Canvas2D,
    palette: Palette,
    lines: readonly string[],
    x: number,
    y: number,
    unit: number,
) {
    glow(c, palette, unit * 0.9);
    c.fillStyle = palette.accent;
    drawPixels(c, lines, x, y, unit, 0.08);
    noGlow(c);
}
