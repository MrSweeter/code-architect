import { createSeededRng } from '../core/rng';
import type { WallEntry } from '../ui/lib/wall';
import { grandRefactorings } from './ranking';

/** Units of the drawing. The saved image is twice as large. */
export const FOIL_SIZE = { width: 500, height: 700 };

export type EditionId = 'gold' | 'emerald' | 'amethyst' | 'copper' | 'sapphire' | 'prism';

export interface Edition {
    id: EditionId;
    /** The name, the number and the edge of the card. */
    ink: string;
    /** The foil of the drawing, from one corner to the other. */
    foil: readonly string[];
}

/** One more Grand Refactoring, one more gem. The last one is for everyone after it. */
export const EDITIONS: readonly Edition[] = [
    { id: 'gold', ink: '#ffd36b', foil: ['#fff3c4', '#ffd36b', '#ffd36b', '#d9a545', '#b98a35'] },
    { id: 'emerald', ink: '#3dffb0', foil: ['#d8fff0', '#3dffb0', '#3dffb0', '#1fd6d0', '#00c2ff'] },
    { id: 'amethyst', ink: '#e879f9', foil: ['#ffd9ff', '#e879f9', '#e879f9', '#b57bfb', '#8c8cff'] },
    { id: 'copper', ink: '#ff8a5c', foil: ['#ffe3d3', '#ff8a5c', '#ff8a5c', '#ff7272', '#ff5c8a'] },
    { id: 'sapphire', ink: '#6cb2ff', foil: ['#e0f0ff', '#6cb2ff', '#6cb2ff', '#5c8dff', '#5c6cff'] },
    { id: 'prism', ink: '#f3efe0', foil: ['#33ff33', '#22d3ee', '#8c8cff', '#e879f9', '#ffd36b'] },
];

export function editionOf(entry: Pick<WallEntry, 'version'>): Edition {
    return EDITIONS[Math.min(grandRefactorings(entry), EDITIONS.length - 1)] as Edition;
}

const TURNS = 16;
const STEPS = 180;
const RADIUS = 160;

/**
 * The banknote rosette of a card, around 0,0: the lines in full, and the fainter ones between them. The player's entry
 * draws it: the same one on every visit, and no two alike.
 */
export function rosette({
    issue,
    playSeconds,
}: Pick<WallEntry, 'issue' | 'playSeconds'>): [bright: string, faint: string] {
    const random = createSeededRng(issue * 7919 + playSeconds * 7);
    const petals = 7 + Math.floor(random() * 7);
    const ripples = 11 + Math.floor(random() * 12);
    const depth = 0.1 + random() * 0.09;
    const lines: [string, string] = ['', ''];
    for (let turn = 0; turn < TURNS; turn++) {
        const base = RADIUS * (0.42 + (turn / TURNS) * 0.5);
        const phase = turn * 0.09;
        const points: string[] = [];
        for (let step = 0; step < STEPS; step++) {
            const angle = (step / STEPS) * Math.PI * 2;
            const wave = Math.sin(petals * (angle + phase)) + 0.5 * Math.cos(ripples * angle - phase * 9);
            const distance = base * (1 + depth * wave);
            points.push(`${(Math.cos(angle) * distance).toFixed(1)} ${(Math.sin(angle) * distance).toFixed(1)}`);
        }
        lines[turn % 3 === 0 ? 0 : 1] += `M${points.join('L')}Z`;
    }
    return lines;
}

/** Largest size, in units of the drawing, that keeps a name on one line of the card. */
export function nameSize(name: string): number {
    return Math.min(46, 420 / (0.61 * Math.max(1, [...name].length)));
}

/** The side of a card on screen, as a PNG. `null` when the browser can't make it. */
export async function foilImage(side: SVGSVGElement): Promise<Blob | null> {
    const width = FOIL_SIZE.width * 2;
    const height = FOIL_SIZE.height * 2;
    const copy = side.cloneNode(true) as SVGSVGElement;
    // Without a size of its own, Firefox draws nothing.
    copy.setAttribute('width', String(width));
    copy.setAttribute('height', String(height));
    const image = new Image(width, height);
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    try {
        await image.decode();
        canvas.getContext('2d')?.drawImage(image, 0, 0, width, height);
        return await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    } catch {
        return null;
    }
}
