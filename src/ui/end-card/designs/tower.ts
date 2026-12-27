import { ERA_IDS } from '../../../core/types';
import { alpha } from '../palettes';
import { ONE_LINE, ONE_LINE_WIDTH, pixelTitle, TWO_LINES } from '../pixel-title';
import { byline, circle, credits, glow, halo, noGlow, type Scene, versionTag, withStops, write } from '../scene';
import { starfield } from '../worlds';

/** Height gained per unit of width on the slanted edges. */
const SLOPE = 0.5;

/** What the architect built: a floor for each era, walls made of its script, from the terminal up to the star. */
export function drawTower(scene: Scene): void {
    const { c, width, height, landscape, palettes, content, random } = scene;
    c.fillStyle = withStops(c.createLinearGradient(0, height, 0, 0), [
        [0, '#0b2a1c'],
        [0.22, '#10204a'],
        [0.55, '#1a0c3e'],
        [1, palettes[10].bg],
    ]);
    c.fillRect(0, 0, width, height);
    starfield({ c, width, height: height * 0.72 }, random, 3400);
    // Blueprint paper.
    c.strokeStyle = 'rgb(150 190 255 / 0.07)';
    c.lineWidth = 1;
    c.beginPath();
    for (let offset = 0; offset < Math.max(width, height); offset += 30) {
        c.moveTo(offset, 0);
        c.lineTo(offset, height);
        c.moveTo(0, offset);
        c.lineTo(width, offset);
    }
    c.stroke();

    const x = landscape ? 826 : width / 2 - 30;
    const base = landscape ? 526 : 1225;
    const floor = landscape ? 40 : 84;
    const widest = landscape ? 178 : 330;
    const taper = landscape ? 11.5 : 21;
    const roof = base - ERA_IDS.length * floor;
    const starY = roof - (landscape ? 62 : 118);
    const star = landscape ? 30 : 58;
    halo(scene, x, starY, star * 9, alpha(palettes[10].accent, 0.5));
    halo(scene, x, base, widest * 2, alpha(palettes[1].accent, 0.22));

    for (const [index, era] of ERA_IDS.entries()) {
        const { bg, ring, font } = palettes[era];
        const side = widest - index * taper;
        const y = base - index * floor;
        const size = landscape ? 9.5 : 18;
        const code = content.code[era].repeat(3);
        for (const direction of [-1, 1]) {
            const left = direction < 0 ? -side : 0;
            c.save();
            // Slanted, so that upright text lies on the wall.
            c.transform(1, -direction * SLOPE, 0, 1, x, y + side * SLOPE);
            c.beginPath();
            c.rect(left, -floor, side, floor);
            c.fillStyle = bg;
            c.fill();
            c.save();
            c.clip();
            c.font = `700 ${size}px ${font}`;
            c.textAlign = 'left';
            c.fillStyle = ring;
            for (let line = 0; line < 4; line++) {
                c.globalAlpha = 0.55 + 0.45 * random();
                const from = line * 41 + (direction > 0 ? 90 : 0);
                c.fillText(code.slice(from, from + 60), left + 6, -floor + (line + 1) * size * 1.12);
            }
            c.globalAlpha = 1;
            c.fillStyle = direction < 0 ? 'rgb(0 0 0 / 0.06)' : 'rgb(0 0 0 / 0.42)';
            c.fillRect(left, -floor, side, floor);
            c.restore();
            c.strokeStyle = ring;
            c.lineWidth = landscape ? 2 : 3.4;
            c.strokeRect(left, -floor, side, floor);
            c.restore();
        }
        c.beginPath();
        c.moveTo(x, y - floor + side * SLOPE);
        c.lineTo(x + side, y - floor);
        c.lineTo(x, y - floor - side * SLOPE);
        c.lineTo(x - side, y - floor);
        c.closePath();
        c.fillStyle = bg;
        c.fill();
        c.shadowColor = ring;
        c.shadowBlur = 16;
        c.strokeStyle = ring;
        c.stroke();
        noGlow(c);

        const label = x + widest + 34;
        c.strokeStyle = 'rgb(200 220 255 / 0.35)';
        c.lineWidth = 1.2;
        c.setLineDash([4, 5]);
        c.beginPath();
        c.moveTo(x + side + 4, y - floor / 2);
        c.lineTo(label - 6, y - floor / 2);
        c.stroke();
        c.setLineDash([]);
        write(
            c,
            landscape ? `${content.eraVersions[era]} ${content.eraNames[era]}` : content.eraVersions[era],
            label,
            y - floor / 2 + (landscape ? 5 : 10),
            {
                size: landscape ? 15 : 28,
                color: ring,
                font: palettes[10].font,
                weight: 700,
                max: width - label - 12,
            },
        );
    }

    c.strokeStyle = alpha(palettes[10].accent, 0.8);
    c.lineWidth = landscape ? 2 : 3;
    c.beginPath();
    c.moveTo(x, roof);
    c.lineTo(x, starY + star);
    c.stroke();
    for (const [era, tilt] of [
        [10, 0.5],
        [8, -0.5],
        [6, 0],
    ] as const) {
        c.strokeStyle = palettes[era].ring;
        c.beginPath();
        c.ellipse(x, starY, star * 1.9, star * 0.6, tilt, 0, Math.PI * 2);
        c.stroke();
    }
    glow(c, palettes[10], 60);
    c.fillStyle = '#ffe9b0';
    circle(c, x, starY, star);
    c.fill();
    noGlow(c);

    if (landscape) {
        pixelTitle(c, palettes[10], TWO_LINES, 60, 66, 11.4);
        credits(scene, { x: 60, y: 318, width: 420, scale: 0.8, stacked: true });
        byline(scene, 60, height - 37, 20);
        versionTag(scene, width - 60, height - 37, 20);
    } else {
        pixelTitle(c, palettes[10], ONE_LINE, 76, 1452, (width - 152) / ONE_LINE_WIDTH);
        credits(scene, { x: 76, y: 1660, width: width - 152, scale: 1.3 });
        byline(scene, 76, height - 47, 24);
        versionTag(scene, width - 76, height - 47, 24);
    }
}
