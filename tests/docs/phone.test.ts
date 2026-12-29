import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PHONE_QUERY, shownDesign } from '../../src/ui/designs';

const ROOT = resolve(import.meta.dirname, '../..');

describe('design on a phone', () => {
    it('is Classic whatever the choice, on the very screens mobile.css lays out as a phone', () => {
        expect(shownDesign('desk', true)).toBe('classic');
        expect(shownDesign('desk', false)).toBe('desk');
        const css = readFileSync(join(ROOT, 'src/ui/styles/mobile.css'), 'utf8');
        expect(css).toContain(`@media ${PHONE_QUERY} {`);
    });
});
