import { ERA_IDS, type EraId } from '../../core/types';

/** An era's colours on a card. The first group comes from the design tokens, the second only makes sense on a card. */
export interface Palette {
    bg: string;
    fg: string;
    muted: string;
    accent: string;
    font: string;
    /** The era's colour when all ten show together: some accents are too close, or white. */
    ring: string;
    /** The same on a light card. */
    ringOnLight: string;
    /** Second accent, for gradients and the cursor. */
    hot: string;
    light: boolean;
    /** Text and lines glow: screens that shine, not paper ones. */
    glows: boolean;
}

export type Palettes = Record<EraId, Palette>;

type CardColors = Pick<Palette, 'ring' | 'ringOnLight' | 'hot'> & Partial<Palette>;

const CARD_COLORS: Record<EraId, CardColors> = {
    // Its own font: a canvas would not wait for the bundled one of the screen. A brighter `muted` than the token.
    1: {
        ring: '#33ff33',
        ringOnLight: '#0a8f0a',
        hot: '#c8ff33',
        glows: true,
        muted: '#2bd02b',
        font: '"Courier New", "DejaVu Sans Mono", monospace',
    },
    2: { ring: '#8c8cff', ringOnLight: '#5a5ae0', hot: '#ffe27a' },
    3: { ring: '#5c7cff', ringOnLight: '#0000ee', hot: '#8a0000', light: true },
    4: { ring: '#ce9178', ringOnLight: '#a65a2e', hot: '#ce9178' },
    5: { ring: '#2da44e', ringOnLight: '#167230', hot: '#8250df', light: true },
    6: { ring: '#22d3ee', ringOnLight: '#0a7f95', hot: '#fbbf24', glows: true },
    7: { ring: '#fbbf24', ringOnLight: '#9a6a00', hot: '#fbbf24', glows: true },
    8: { ring: '#e879f9', ringOnLight: '#a32cb8', hot: '#5eead4', glows: true },
    9: { ring: '#3dffb0', ringOnLight: '#008a5a', hot: '#00c2ff', glows: true },
    10: { ring: '#ffd36b', ringOnLight: '#8a6a10', hot: '#fff3c4', glows: true },
};

let cached: Palettes | undefined;

/** A canvas takes no CSS variable: the tokens are read once, off an element dressed as each era of Classic. */
export function readPalettes(): Palettes {
    if (cached) {
        return cached;
    }
    const probe = document.createElement('div');
    probe.hidden = true;
    probe.dataset.design = 'classic';
    document.body.append(probe);
    const palettes = {} as Palettes;
    for (const era of ERA_IDS) {
        probe.dataset.era = String(era);
        const style = getComputedStyle(probe);
        const token = (name: string) => style.getPropertyValue(name).trim();
        palettes[era] = {
            bg: token('--bg'),
            fg: token('--fg'),
            muted: token('--muted'),
            accent: token('--accent'),
            font: token('--font-code'),
            light: false,
            glows: false,
            ...CARD_COLORS[era],
        };
    }
    probe.remove();
    cached = palettes;
    return palettes;
}

/** `#rgb` or `#rrggbb` with an opacity. */
export function alpha(hex: string, opacity: number): string {
    const digits = hex.length === 4 ? [...hex.slice(1)].map((digit) => digit + digit).join('') : hex.slice(1);
    const value = Number.parseInt(digits, 16);
    return `rgb(${value >> 16} ${(value >> 8) & 255} ${value & 255} / ${opacity})`;
}
