import type { Player } from './player';

/** The drawing is a square of this side, the star in its middle. */
export const SPHERE_SIZE = 800;
export const PANELS = 40;

/** From the star out. A ring per player, as many as stay readable. */
export const RINGS = [
    { radius: 118, color: '#ffd36b' },
    { radius: 156, color: '#e879f9' },
    { radius: 194, color: '#5fd37d' },
    { radius: 232, color: '#8fa2ff' },
    { radius: 270, color: '#22d3ee' },
    { radius: 308, color: '#f0a07c' },
] as const;

/** Width of a letter of the rings: 15 units, bold, monospace. */
const LETTER = 9.1;

/** The first players of the ranking. The one being looked at takes the outer ring when it has none. */
export function ringed(players: readonly Player[], seen: number | null): Player[] {
    const shown = players.slice(0, RINGS.length);
    const look = players.find(({ issue }) => issue === seen);
    if (look && !shown.includes(look)) {
        shown[RINGS.length - 1] = look;
    }
    return shown;
}

/** `text` as many times as fits around the ring, in spaces that don't collapse. */
export function ringText(text: string, radius: number): string {
    const times = Math.max(1, Math.round((2 * Math.PI * radius) / (LETTER * text.length)));
    return text.repeat(times).replaceAll(' ', '\u00a0');
}

function polar(radius: number, angle: number): string {
    const middle = SPHERE_SIZE / 2;
    return `${(middle + radius * Math.cos(angle)).toFixed(1)} ${(middle + radius * Math.sin(angle)).toFixed(1)}`;
}

/** Panel `index` of the shell, clockwise from the top. */
export function panelPath(index: number, inner: number, outer: number, gap: number): string {
    const step = (2 * Math.PI) / PANELS;
    const from = index * step - Math.PI / 2 + gap;
    const to = from + step - 2 * gap;
    return `M${polar(inner, from)}A${inner} ${inner} 0 0 1 ${polar(inner, to)}L${polar(outer, to)}A${outer} ${outer} 0 0 0 ${polar(outer, from)}Z`;
}

/** Where the number of a panel goes. */
export function panelCentre(index: number, radius: number): { x: number; y: number } {
    const angle = ((index + 0.5) / PANELS) * 2 * Math.PI - Math.PI / 2;
    return { x: SPHERE_SIZE / 2 + radius * Math.cos(angle), y: SPHERE_SIZE / 2 + radius * Math.sin(angle) };
}
