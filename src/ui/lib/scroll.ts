/**
 * Scrolls a pane just enough to show what lies between two of its elements; what is in view stays put. Measured by
 * hand: `scrollIntoView` would also scroll the page when the pane is half off-screen. `inset` is the height of what
 * sticks over the top of the pane.
 */
export function revealInPane(pane: Element, first: Element, last: Element = first, inset = 0): void {
    const top = first.getBoundingClientRect().top;
    const bottom = last.getBoundingClientRect().bottom;
    const box = pane.getBoundingClientRect();
    const paneTop = box.top + inset;
    // A block taller than the pane keeps its first line in sight.
    const offset = top < paneTop ? top - paneTop : Math.min(top - paneTop, Math.max(0, bottom - box.bottom));
    if (offset !== 0) {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        pane.scrollBy({ top: offset, behavior: reduced ? 'auto' : 'smooth' });
    }
}
