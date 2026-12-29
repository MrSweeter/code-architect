export type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;

/** The number is centred on its point: this keeps it over the start of the line. */
const INSET_LEFT = 40;
/**
 * The number is drawn above its point, give or take the jitter of `addFloater`: room for the largest one, a quantum
 * hit, to start inside the pane.
 */
const INSET_TOP = 56;
const INSET_BOTTOM = 12;

/**
 * Where a keyboard run() throws its number: on its control, or just inside the nearest edge of the pane when the
 * control is at that edge or scrolled out of it.
 */
export function runPoint(control: Box, pane?: Box): { x: number; y: number } {
    const x = control.left + INSET_LEFT;
    if (!pane) {
        return { x, y: control.top };
    }
    return {
        x: Math.min(Math.max(x, pane.left), pane.right),
        y: Math.min(Math.max(control.top, pane.top + INSET_TOP), pane.bottom - INSET_BOTTOM),
    };
}

/** The same for a run control of the page, in window coordinates. Only the code scrolls. */
export function runPointOf(control: Element): { x: number; y: number } {
    return runPoint(control.getBoundingClientRect(), control.closest('.code')?.getBoundingClientRect());
}
