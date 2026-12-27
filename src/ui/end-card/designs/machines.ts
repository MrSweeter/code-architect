import { ERA_IDS } from '../../../core/types';
import { drawMachine, drawPlate } from '../furniture';
import { pixelTitle } from '../pixel-title';
import { type Scene, withStops } from '../scene';

/** Ten letters for ten eras. */
const LETTERS = 'HELLOWORLD';
const PER_ROW = 5;

/** Each era's machine shows one letter: two shelves of five, or two columns that read down on a portrait card. */
export function drawMachines(scene: Scene): void {
    const { c, width, height, landscape, palettes, content } = scene;
    c.fillStyle = withStops(c.createLinearGradient(0, 0, 0, height), [
        [0, '#241812'],
        [1, '#0d0805'],
    ]);
    c.fillRect(0, 0, width, height);

    const layout = landscape
        ? { left: 40, top: 26, columns: 5, shelves: 2, spacing: 216, width: 186, height: 178, board: 24 }
        : { left: 110, top: 56, columns: 2, shelves: 5, spacing: 292, width: 330, height: 242, board: 32 };
    for (let shelf = 0; shelf < layout.shelves; shelf++) {
        const y = layout.top + shelf * layout.spacing + layout.height - 6;
        c.fillStyle = withStops(c.createLinearGradient(0, y, 0, y + layout.board), [
            [0, '#a36d3f'],
            [0.25, '#6b4527'],
            [1, '#2e1b0d'],
        ]);
        c.fillRect(0, y, width, layout.board);
        c.fillStyle = 'rgb(0 0 0 / 0.35)';
        c.fillRect(0, y + layout.board, width, 14);
    }
    const cell = (width - 2 * layout.left) / layout.columns;
    for (const [index, era] of ERA_IDS.entries()) {
        const [across, down] = [index % PER_ROW, Math.floor(index / PER_ROW)];
        const [column, shelf] = landscape ? [across, down] : [down, across];
        const box = {
            x: layout.left + column * cell + (cell - layout.width) / 2,
            y: layout.top + shelf * layout.spacing,
            width: layout.width,
            height: layout.height,
        };
        drawMachine(scene, era, box, (screen) => {
            const unit = Math.min(screen.width, screen.height) / 9;
            const [x, y] = [(screen.width - 5 * unit) / 2, (screen.height - 7 * unit) / 2];
            pixelTitle(c, palettes[era], [LETTERS.charAt(index)], x, y, unit);
        });
    }

    const engraved = { ...content, byline: `git tag ${content.version}, ${content.byline}` };
    if (landscape) {
        drawPlate(c, engraved, { x: 60, y: 474, width: width - 120, height: 134 }, 'wide');
    } else {
        drawPlate(c, engraved, { x: 76, y: 1530, width: width - 152, height: 330 }, 'block');
    }
}
