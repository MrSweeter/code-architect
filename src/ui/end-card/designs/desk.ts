import { type Box, drawMachine, drawPlate } from '../furniture';
import { pixelTitle, TWO_LINES, TWO_LINES_WIDTH } from '../pixel-title';
import { type Scene, withStops, write } from '../scene';

const PLANKS = ['#5a3b22', '#643f24', '#57381f'];

/** The Retro Desk design: the theme's own machine runs the last program, next to a brass plate. */
export function drawDesk(scene: Scene): void {
    const { c, width, height, landscape, era, palettes, content } = scene;
    const palette = palettes[era];
    c.fillStyle = withStops(c.createLinearGradient(0, 0, 0, height), [
        [0, '#2a1c12'],
        [1, '#120b06'],
    ]);
    c.fillRect(0, 0, width, height);
    const top = landscape ? 470 : 1230;
    for (let y = top, plank = 0; y < height; plank++) {
        const thickness = 5 + ((plank * 7) % 11);
        c.fillStyle = PLANKS[plank % PLANKS.length] ?? '#5a3b22';
        c.fillRect(0, y, width, thickness);
        y += thickness;
    }
    c.fillStyle = 'rgb(255 220 160 / 0.18)';
    c.fillRect(0, top, width, 3);

    const machine: Box = landscape
        ? { x: 50, y: 34, width: 690, height: 505 }
        : { x: 70, y: 250, width: 940, height: 1040 };
    drawMachine(scene, era, machine, (screen) => {
        const round = screen.width === screen.height;
        const unit = Math.min((screen.width * (round ? 0.72 : 0.84)) / TWO_LINES_WIDTH, (screen.height * 0.72) / 16);
        const x = (screen.width - TWO_LINES_WIDTH * unit) / 2;
        const y = (screen.height - 16 * unit) / 2 + unit;
        write(c, `$ git tag ${content.version}`, screen.width / 2, y - unit * 1.5, {
            size: landscape ? 17 : 27,
            color: palette.fg,
            font: palette.font,
            align: 'center',
        });
        pixelTitle(c, palette, TWO_LINES, x, y, unit);
        c.fillStyle = palette.hot;
        c.fillRect(x + 30 * unit, y + 9 * unit, 1.9 * unit, 7 * unit);
    });

    if (landscape) {
        drawPlate(c, content, { x: 800, y: 70, width: 350, height: 440 }, 'upright');
    } else {
        drawPlate(c, content, { x: 76, y: 1420, width: width - 152, height: 330 }, 'block');
    }
}
