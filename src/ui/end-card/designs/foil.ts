import { ERA_IDS } from '../../../core/types';
import { alpha } from '../palettes';
import { drawPixels, ONE_LINE, ONE_LINE_WIDTH, TWO_LINES, TWO_LINES_WIDTH } from '../pixel-title';
import { byline, credits, noGlow, type Scene, type Stop, versionTag, withStops } from '../scene';

const INK = '#07060d';
const GOLD: readonly Stop[] = [
    [0, '#fff3c4'],
    [0.42, '#ffd36b'],
    [0.5, '#fffbe8'],
    [0.58, '#ffd36b'],
    [1, '#b98a35'],
];

/** A collector's card: the favicon's prompt struck in gold, in a banknote rosette the player's numbers draw. */
export function drawFoil(scene: Scene): void {
    const { c, width, height, landscape, palettes, random } = scene;
    const x = landscape ? 850 : width / 2;
    const y = landscape ? 315 : 690;
    const radius = landscape ? 268 : 440;
    const spectrum = (opacity: number): Stop[] =>
        ERA_IDS.map((era, index) => [index / (ERA_IDS.length - 1), alpha(palettes[era].ring, opacity)]);
    c.lineJoin = 'round';
    c.lineCap = 'round';

    // Cut like a real card: the corners stay transparent, and the gold frame runs along the edge.
    const corner = landscape ? 32 : 48;
    const frame = (inset: number, thickness: number) => {
        c.lineWidth = thickness;
        c.beginPath();
        c.roundRect(inset, inset, width - 2 * inset, height - 2 * inset, corner - inset);
        c.stroke();
    };
    c.beginPath();
    c.roundRect(0, 0, width, height, corner);
    c.clip();

    c.fillStyle = INK;
    c.fillRect(0, 0, width, height);
    const sheen = withStops(c.createLinearGradient(0, 0, width, height), spectrum(0.2));
    c.fillStyle = sheen;
    c.fillRect(0, 0, width, height);
    c.strokeStyle = sheen;
    c.lineWidth = landscape ? 0.9 : 1.4;
    for (let line = 0; line < height / 9; line++) {
        c.beginPath();
        for (let at = 0; at <= width; at += 10) {
            c.lineTo(at, line * 9 + Math.sin(at / 47 + line * 0.35) * 9 + Math.sin(at / 110) * 14);
        }
        c.stroke();
    }
    c.fillStyle = withStops(c.createRadialGradient(x, y, radius * 0.2, x, y, radius * 1.25), [
        [0, INK],
        [0.75, alpha(INK, 0.8)],
        [1, alpha(INK, 0)],
    ]);
    c.fillRect(0, 0, width, height);

    const petals = 7 + Math.floor(random() * 7);
    const ripples = 11 + Math.floor(random() * 12);
    const depth = 0.1 + random() * 0.09;
    const turns = 46;
    c.strokeStyle = withStops(c.createLinearGradient(x - radius, y - radius, x + radius, y + radius), spectrum(1));
    for (let turn = 0; turn < turns; turn++) {
        const base = radius * (0.44 + (turn / turns) * 0.5);
        const phase = turn * 0.068;
        c.globalAlpha = turn % 3 === 0 ? 0.95 : 0.45;
        c.beginPath();
        for (let step = 0; step <= 720; step++) {
            const angle = (step / 720) * Math.PI * 2;
            const wave = Math.sin(petals * (angle + phase)) + 0.5 * Math.cos(ripples * angle - phase * 9);
            const distance = base * (1 + depth * wave);
            c.lineTo(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance);
        }
        c.stroke();
    }
    c.globalAlpha = 1;

    // `public/favicon.svg`, centred: its 64 units span about three quarters of the rosette's radius.
    const unit = radius / 82;
    const gold = withStops(c.createLinearGradient(x - 32 * unit, y - 32 * unit, x + 32 * unit, y + 32 * unit), GOLD);
    c.fillStyle = INK;
    c.strokeStyle = gold;
    c.lineWidth = 3 * unit;
    c.shadowColor = palettes[10].accent;
    c.shadowBlur = 40;
    c.beginPath();
    c.roundRect(x - 30 * unit, y - 30 * unit, 60 * unit, 60 * unit, 12 * unit);
    c.fill();
    c.stroke();
    c.lineWidth = 7 * unit;
    c.beginPath();
    c.moveTo(x - 17 * unit, y - 13 * unit);
    c.lineTo(x - 3 * unit, y);
    c.lineTo(x - 17 * unit, y + 13 * unit);
    c.stroke();
    c.fillStyle = gold;
    c.beginPath();
    c.roundRect(x + unit, y + 7 * unit, 18 * unit, 7 * unit, 2 * unit);
    c.fill();
    noGlow(c);

    // Darker under the words.
    c.fillStyle = landscape
        ? withStops(c.createLinearGradient(420, 0, 620, 0), [
              [0, alpha(INK, 0.72)],
              [1, alpha(INK, 0)],
          ])
        : withStops(c.createLinearGradient(0, 1130, 0, 1290), [
              [0, alpha(INK, 0)],
              [1, alpha(INK, 0.75)],
          ]);
    c.fillRect(0, landscape ? 0 : 1130, landscape ? 620 : width, height);
    c.strokeStyle = withStops(c.createLinearGradient(0, 0, width, height), GOLD);
    frame(landscape ? 2.5 : 4, landscape ? 5 : 8);
    frame(landscape ? 13 : 18, landscape ? 1.5 : 2.5);

    const left = landscape ? 70 : 96;
    const top = landscape ? 72 : 1230;
    const pixel = landscape ? 11.4 : (width - 2 * left) / ONE_LINE_WIDTH;
    const units = landscape ? TWO_LINES_WIDTH : ONE_LINE_WIDTH;
    c.fillStyle = withStops(c.createLinearGradient(left, top, left + units * pixel, top + 16 * pixel), GOLD);
    drawPixels(c, landscape ? TWO_LINES : ONE_LINE, left, top, pixel, -0.01);
    credits(scene, {
        x: left,
        y: landscape ? 322 : 1440,
        width: landscape ? 420 : width - 2 * left,
        scale: landscape ? 0.8 : 1.15,
        stacked: true,
    });
    const [bottom, small] = landscape ? [height - 40, 18] : [height - 76, 24];
    byline(scene, left, bottom, small);
    versionTag(scene, width - left, bottom, small);
}
