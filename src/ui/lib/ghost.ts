/**
 * A still copy of the game screen: its shell with the design and era it wears now, and what it holds. The story
 * screens leave it behind, since the game has already changed era when they open.
 */
export function ghostOf(screen: HTMLElement): HTMLElement | null {
    const bezel = screen.querySelector(':scope > .bezel');
    if (!bezel) {
        return null;
    }
    const ghost = screen.cloneNode(false) as HTMLElement;
    ghost.append(bezel.cloneNode(true));
    // Two things a clone forgets.
    const copies = ghost.querySelectorAll('*');
    for (const [index, from] of [bezel, ...bezel.querySelectorAll('*')].entries()) {
        const to = copies[index];
        if (from instanceof HTMLSelectElement && to instanceof HTMLSelectElement) {
            to.value = from.value;
        }
        if (to instanceof HTMLElement && (from.scrollTop > 0 || from.scrollLeft > 0)) {
            to.dataset.scroll = `${from.scrollLeft} ${from.scrollTop}`;
        }
    }
    return ghost;
}

/** Puts the copy in the page, where its parts can scroll back to where they were. */
export function haunt(node: HTMLElement, ghost: HTMLElement): void {
    node.append(ghost);
    for (const part of ghost.querySelectorAll<HTMLElement>('[data-scroll]')) {
        const [left = 0, top = 0] = (part.dataset.scroll ?? '').split(' ').map(Number);
        part.scrollTo({ left, top, behavior: 'instant' });
    }
}
