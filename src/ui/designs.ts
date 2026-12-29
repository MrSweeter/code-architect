export const DESIGN_IDS = ['classic', 'dashboard', 'desk'] as const;
export type DesignId = (typeof DESIGN_IDS)[number];

export interface DesignInfo {
    id: DesignId;
    name: string;
    pitch: string;
}

/** Design proposals: same components and DOM, each one is a CSS layer selected by `data-design`. */
export const DESIGNS: Record<DesignId, DesignInfo> = {
    classic: {
        id: 'classic',
        name: 'A - Classic IDE (v1)',
        pitch: 'Faithful to the design document: CRT terminal, dark IDE, cloud console, quantum neon. Editor left, tabs right, console below.',
    },
    dashboard: {
        id: 'dashboard',
        name: 'B - Ops Dashboard',
        pitch: 'Numbers first: big KPI tiles, the shop as a card grid, the script as a narrow live view. Reads like a monitoring screen.',
    },
    desk: {
        id: 'desk',
        name: 'D - Retro Desk',
        pitch: 'The game sits inside the hardware of its era: beige CRT, black LCD, triple screen, hologram. Strong nostalgia, more decoration.',
    },
};

/** Where `mobile.css` turns the game into a phone app shell: the same media query, kept in step by a test. */
export const PHONE_QUERY = '(max-width: 860px), (max-height: 500px) and (pointer: coarse)';

/** A phone has no room for what sets the other designs apart, so it always shows Classic. The choice is kept. */
export function shownDesign(chosen: DesignId, phone: boolean): DesignId {
    return phone ? 'classic' : chosen;
}

export function isDesignId(value: unknown): value is DesignId {
    return typeof value === 'string' && (DESIGN_IDS as readonly string[]).includes(value);
}
