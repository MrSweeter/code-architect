import type { EraId } from '../../core/types';
import { alpha } from '../end-card/palettes';
import { circle, glow, noGlow, withStops } from '../end-card/scene';
import { starfield } from '../end-card/worlds';
import type { StoryPicture } from './scene';

const TURN = Math.PI * 2;

/** The script as one line of code that never breaks, wound around its star: a turn per era. */
export function drawLine(picture: StoryPicture): void {
    const { c, width, height, stage, palettes, code, random, era: current, kind, phone, short, commit } = picture;
    const ending = kind === 'ending';
    c.fillStyle = palettes[10].bg;
    c.fillRect(0, 0, width, height);
    starfield({ c, width, height }, random, 2200);

    // On a phone, the lines of the ending need most of the screen.
    const { star, spacing, size, top } = short
        ? { star: 20, spacing: 12, size: 8.6, top: 165 }
        : !phone
          ? { star: 28, spacing: 17, size: 12, top: 270 }
          : ending
            ? { star: 10, spacing: 6.8, size: 5.4, top: 86 }
            : { star: 15, spacing: 11, size: 8, top: 140 };
    const x = stage.x + (phone ? 195 : short ? 165 : ending ? 232 : 208);
    const y = stage.y + top;
    const glowOf = palettes[current].ring;
    c.fillStyle = withStops(c.createRadialGradient(x, y, 0, x, y, star * 8), [
        [0, alpha(glowOf, 0.5)],
        [0.3, alpha(glowOf, 0.16)],
        [1, alpha(glowOf, 0)],
    ]);
    c.fillRect(0, 0, width, height);

    const radiusAt = (angle: number) => star + spacing * (0.75 + angle / TURN);
    const spot = (angle: number): [number, number] => [
        x + Math.cos(angle - Math.PI / 2) * radiusAt(angle),
        y + Math.sin(angle - Math.PI / 2) * radiusAt(angle),
    ];

    // The turns to come.
    if (!ending) {
        c.strokeStyle = 'rgb(255 255 255 / 0.12)';
        c.lineWidth = 1;
        c.setLineDash([2, 6]);
        c.beginPath();
        for (let angle = current * TURN; angle <= 10 * TURN; angle += 0.05) {
            c.lineTo(...spot(angle));
        }
        c.stroke();
        c.setLineDash([]);
    }

    c.textBaseline = 'middle';
    c.textAlign = 'center';
    for (let era = 1; era <= current; era++) {
        const palette = palettes[era as EraId];
        const latest = era === current;
        // prev's commit is part of the line: it is what the newest turn says.
        const text = latest ? `${commit} ` : `${code[era as EraId]} `;
        c.font = `${latest ? 800 : 500} ${latest ? size * 1.12 : size}px ${palette.font}`;
        if (latest) {
            glow(c, palettes[10], 12, palette.ring);
        }
        let letter = 0;
        for (let angle = (era - 1) * TURN; angle < era * TURN; angle += (size * 0.66) / radiusAt(angle)) {
            c.globalAlpha = latest || ending ? 1 : 0.42 + 0.4 * Math.max(0, Math.cos(angle + 0.6));
            c.fillStyle = palette.ring;
            c.save();
            c.translate(...spot(angle));
            c.rotate(angle);
            c.fillText(text[letter % text.length] ?? '', 0, 0);
            c.restore();
            letter++;
        }
        noGlow(c);
    }
    c.globalAlpha = 1;
    c.textBaseline = 'alphabetic';

    if (!ending) {
        const [tipX, tipY] = spot(current * TURN);
        glow(c, palettes[10], 20, glowOf);
        c.fillStyle = '#ffffff';
        c.fillRect(tipX - 2, tipY - size * 0.8, size * 0.7, size * 1.5);
        noGlow(c);
    }

    glow(c, palettes[10], 50, glowOf);
    c.fillStyle = withStops(c.createRadialGradient(x - star * 0.3, y - star * 0.35, star * 0.1, x, y, star), [
        [0, '#ffffff'],
        [0.7, '#ffe3a0'],
        [1, palettes[10].ring],
    ]);
    circle(c, x, y, star);
    c.fill();
    noGlow(c);
    // The prompt at the heart of it.
    c.strokeStyle = '#1a1204';
    c.fillStyle = '#1a1204';
    c.lineWidth = star * 0.17;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(x - star * 0.45, y - star * 0.35);
    c.lineTo(x - star * 0.1, y);
    c.lineTo(x - star * 0.45, y + star * 0.35);
    c.stroke();
    c.fillRect(x + star * 0.08, y + star * 0.22, star * 0.42, star * 0.17);
}
