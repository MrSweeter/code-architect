import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PHONE_QUERY } from '../../src/ui/designs';

const STYLES = resolve(import.meta.dirname, '../../src/ui/styles');
const read = (path: string): string => readFileSync(join(STYLES, path), 'utf8');

/** WCAG relative luminance of a `#rrggbb`. */
function luminance(hex: string): number {
    const [r, g, b] = [1, 3, 5].map((start) => {
        const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
    const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
    return (light + 0.05) / (dark + 0.05);
}

describe('the terminal of Era 1', () => {
    it.each(['classic', 'desk'])('keeps every text readable in %s', (design) => {
        const css = read(`designs/${design}.css`);
        const palette = css.split(`[data-design="${design}"][data-era="1"] {`)[1]?.split('}')[0] ?? '';
        const token = (name: string) => palette.match(new RegExp(`${name}: (#[0-9a-f]{6});`))?.[1] ?? '';
        for (const name of ['--fg', '--muted', '--faint', '--danger']) {
            expect(contrast(token(name), token('--bg')), name).toBeGreaterThanOrEqual(4.5);
        }
    });

    it('draws its frames on the very screens that are not a phone', () => {
        // A media query list takes no `not`: its comma becomes an `or`.
        const [narrow, low] = PHONE_QUERY.split(', ');
        expect(read('terminal.css')).toContain(`@media not (${narrow} or (${low})) {`);
        expect(read('terminal.css')).toContain(`@media ${PHONE_QUERY} {`);
    });
});
