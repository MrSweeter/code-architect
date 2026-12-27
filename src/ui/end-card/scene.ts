import type { EraId, Rng } from '../../core/types';
import type { EndCardContent, Figure } from '../lib/end-card';
import type { Palette, Palettes } from './palettes';

export type Canvas2D = CanvasRenderingContext2D;

/** What a design draws with. */
export interface Scene {
    c: Canvas2D;
    width: number;
    height: number;
    landscape: boolean;
    /** The theme of a themed design, the last era for the others. */
    era: EraId;
    palettes: Palettes;
    content: EndCardContent;
    /** Seeded by the player's numbers. */
    random: Rng;
}

export type Stop = readonly [offset: number, color: string];

export function withStops(gradient: CanvasGradient, stops: readonly Stop[]): CanvasGradient {
    for (const [offset, color] of stops) {
        gradient.addColorStop(offset, color);
    }
    return gradient;
}

/** A soft light over the whole area. */
export function halo(
    scene: Pick<Scene, 'c' | 'width' | 'height'>,
    x: number,
    y: number,
    radius: number,
    color: string,
) {
    const { c, width, height } = scene;
    c.fillStyle = withStops(c.createRadialGradient(x, y, 0, x, y, radius), [
        [0, color],
        [1, 'transparent'],
    ]);
    c.fillRect(0, 0, width, height);
}

export function glow(c: Canvas2D, palette: Palette, blur: number, color = palette.accent): void {
    c.shadowColor = color;
    c.shadowBlur = palette.glows ? blur : 0;
}

export function noGlow(c: Canvas2D): void {
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
}

export function circle(c: Canvas2D, x: number, y: number, radius: number): void {
    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
}

interface TextStyle {
    size: number;
    color: string;
    font: string;
    weight?: number;
    align?: CanvasTextAlign;
    /** Shrinks the text to this width: a name or a translation can be long. */
    max?: number;
}

export function write(c: Canvas2D, text: string, x: number, y: number, style: TextStyle): void {
    const { size, color, font, weight = 400, align = 'left', max } = style;
    const use = (px: number) => {
        c.font = `${weight} ${px}px ${font}`;
    };
    use(size);
    const width = max ? c.measureText(text).width : 0;
    if (max && width > max) {
        use(Math.floor((size * max) / width));
    }
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(text, x, y);
}

/** The three figures that every design but Ten numbers shows. */
export function mainFigures({ figures }: EndCardContent): Figure[] {
    return [figures.playTime, figures.refactors, figures.commits];
}

interface CreditsBox {
    x: number;
    y: number;
    width: number;
    scale: number;
    /** Figures one under the other instead of side by side. */
    stacked?: boolean;
}

/** The player's name and figures. */
export function credits(
    { c, palettes, era, content }: Scene,
    { x, y, width, scale, stacked = false }: CreditsBox,
): void {
    const palette = palettes[era];
    const { font } = palette;
    glow(c, palette, 22 * scale);
    write(c, content.name, x, y, { size: 60 * scale, color: palette.accent, font, weight: 700, max: width });
    noGlow(c);
    const figures = mainFigures(content);
    const column = stacked ? width : width / figures.length;
    for (const [index, { label, value }] of figures.entries()) {
        const left = x + (stacked ? 0 : index * column);
        const top = y + 62 * scale + (stacked ? index * 92 * scale : 0);
        const max = column - 30 * scale;
        write(c, label, left, top, { size: 20 * scale, color: palette.muted, font, max });
        write(c, value, left, top + 38 * scale, { size: 34 * scale, color: palette.fg, font, weight: 700, max });
    }
}

/** Right-aligned at `x`: the release that ended the run, which also tells how many Grand Refactorings came before. */
export function versionTag({ c, palettes, era, content }: Scene, x: number, y: number, size: number): void {
    const { muted, font } = palettes[era];
    write(c, `git tag ${content.version}`, x, y, { size, color: muted, font, weight: 700, align: 'right' });
}

export function byline({ c, palettes, era, content }: Scene, x: number, y: number, size: number): void {
    const { muted, font } = palettes[era];
    write(c, content.byline, x, y, { size, color: muted, font, weight: 700 });
}
