import { ERA_IDS } from '../../../core/types';
import { alpha } from '../palettes';
import { ONE_LINE, ONE_LINE_WIDTH, pixelTitle, TWO_LINES } from '../pixel-title';
import { byline, circle, credits, glow, noGlow, type Scene, withStops, write } from '../scene';
import { drawGlass, drawWorld, vignette } from '../worlds';

/** The Dyson sphere of Era 10: a star ringed by the script of every era. The theme's ring shines. */
export function drawSphere(scene: Scene): void {
    const { c, width, height, landscape, era, palettes, content, random } = scene;
    const palette = palettes[era];
    drawWorld(scene, era, palettes, random);

    // Off centre and cropped by the edges, but the outer ring stays whole on the side of the words.
    const x = landscape ? 850 : 720;
    const y = landscape ? 300 : 450;
    const star = landscape ? 62 : 136;
    const spacing = landscape ? 30 : 56;
    const size = landscape ? 15 : 29;
    c.fillStyle = withStops(c.createRadialGradient(x, y, 0, x, y, star * 5), [
        [0, alpha(palette.accent, 0.55)],
        [0.25, alpha(palette.accent, 0.16)],
        [1, alpha(palette.accent, 0)],
    ]);
    c.fillRect(0, 0, width, height);

    c.textBaseline = 'middle';
    c.textAlign = 'center';
    for (const ring of ERA_IDS) {
        const own = ring === era;
        const radius = star + spacing * (ring + 0.1);
        const step = (size * 0.64) / radius;
        const color = palette.light ? palettes[ring].ringOnLight : palettes[ring].ring;
        const code = `${content.code[ring]} `;
        const [dim, lit] = palette.light ? [0.6, 0.4] : [0.36, 0.5];
        c.font = own ? `800 ${size * 1.1}px ${palette.font}` : `500 ${size}px ${palette.font}`;
        c.fillStyle = color;
        if (own) {
            glow(c, palette, 12, color);
        }
        for (let index = 0; index < Math.floor((Math.PI * 2) / step); index++) {
            const angle = index * step + ring * 0.9;
            // Brighter on one side, so the rings read as a sphere.
            c.globalAlpha = own ? 1 : dim + lit * Math.max(0, Math.cos(angle + 0.8));
            c.save();
            c.translate(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
            c.rotate(angle + Math.PI / 2);
            c.fillText(code[index % code.length] ?? '', 0, 0);
            c.restore();
        }
        noGlow(c);
    }
    c.globalAlpha = 1;

    glow(c, palette, 70);
    c.fillStyle = withStops(c.createRadialGradient(x - star * 0.3, y - star * 0.35, star * 0.1, x, y, star), [
        [0, palette.light ? '#ffffff' : palette.hot],
        [0.6, palette.accent],
        [1, alpha(palette.accent, 0.85)],
    ]);
    circle(c, x, y, star);
    c.fill();
    noGlow(c);
    write(c, content.eraVersions[10], x, y + 2, {
        size: star * 0.7,
        color: palette.light ? '#ffffff' : palette.bg,
        font: palette.font,
        weight: 800,
        align: 'center',
    });
    c.textBaseline = 'alphabetic';

    if (era === 1 || era === 10) {
        vignette(scene);
    }
    // The rings fade out under the words.
    const [solid, clear] = [alpha(palette.bg, 1), alpha(palette.bg, 0)];
    if (landscape) {
        c.fillStyle = withStops(c.createLinearGradient(330, 0, 640, 0), [
            [0, solid],
            [1, clear],
        ]);
        c.fillRect(0, 0, 640, height);
        pixelTitle(c, palette, TWO_LINES, 60, 66, 11.4);
        credits(scene, { x: 60, y: 318, width: 420, scale: 0.8, stacked: true });
        byline(scene, 60, height - 37, 20);
    } else {
        c.fillStyle = withStops(c.createLinearGradient(0, 960, 0, 1180), [
            [0, clear],
            [1, solid],
        ]);
        c.fillRect(0, 960, width, height);
        pixelTitle(c, palette, ONE_LINE, 76, 1130, (width - 152) / ONE_LINE_WIDTH);
        credits(scene, { x: 76, y: 1378, width: width - 152, scale: 1.42, stacked: true });
        byline(scene, 76, height - 47, 28);
    }
    drawGlass(scene, era);
}
