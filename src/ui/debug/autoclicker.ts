/**
 * The autoclicker a player can paste in the browser's console: a fake Space on the page every millisecond. The presses
 * go through the game's own key handler, so this shows what such a script really gets.
 */
export function startAutoclicker(onpress: (runs: number) => void, manualRuns: () => number): () => void {
    const loop = setInterval(() => {
        const before = manualRuns();
        document.dispatchEvent(
            new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }),
        );
        // The handler runs during the dispatch: the difference is this press alone, whatever the player does.
        onpress(manualRuns() - before);
    }, 1);
    return () => clearInterval(loop);
}
