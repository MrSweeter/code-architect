import { LAST_ERA } from '../../core/data/eras';
import { createSeededRng } from '../../core/rng';
import type { EraId } from '../../core/types';
import { type EndCardContent, type EndCardDesign, type EndCardFormat, isThemed } from '../lib/end-card';
import { drawDesk } from './designs/desk';
import { drawFoil } from './designs/foil';
import { drawMachines } from './designs/machines';
import { drawNumbers } from './designs/numbers';
import { drawSphere } from './designs/sphere';
import { drawTower } from './designs/tower';
import { readPalettes } from './palettes';
import type { Scene } from './scene';

/** Pixels of the saved image. Designs place things in these units. */
export const END_CARD_SIZES: Record<EndCardFormat, { width: number; height: number }> = {
    landscape: { width: 1200, height: 630 },
    portrait: { width: 1080, height: 1920 },
};

const DESIGNS: Record<EndCardDesign, (scene: Scene) => void> = {
    sphere: drawSphere,
    desk: drawDesk,
    machines: drawMachines,
    numbers: drawNumbers,
    foil: drawFoil,
    tower: drawTower,
};

export interface EndCardOptions {
    design: EndCardDesign;
    /** Ignored by the designs that are not themed. */
    theme: EraId;
    format: EndCardFormat;
}

export function drawEndCard(
    canvas: HTMLCanvasElement,
    content: EndCardContent,
    { design, theme, format }: EndCardOptions,
): void {
    const { width, height } = END_CARD_SIZES[format];
    canvas.width = width;
    canvas.height = height;
    const c = canvas.getContext('2d');
    if (!c) {
        return;
    }
    DESIGNS[design]({
        c,
        width,
        height,
        landscape: format === 'landscape',
        era: isThemed(design) ? theme : LAST_ERA,
        palettes: readPalettes(),
        content,
        random: createSeededRng(content.seed),
    });
}
