import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { WALL_FORM, WALL_FORM_FIELDS } from '../../src/ui/lib/wall';
import { WALL_ENTRIES } from '../../src/wall/entries';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

/** Entries are pasted by hand from GitHub issues: these catch a slip before a release publishes it. */
describe('wall of fame entries', () => {
    it('each have their own id and their image', () => {
        expect(new Set(WALL_ENTRIES.map((entry) => entry.id)).size).toBe(WALL_ENTRIES.length);
        for (const { id } of WALL_ENTRIES) {
            expect(existsSync(join(ROOT, 'public/wall/cards', `${id}.png`)), id).toBe(true);
        }
    });

    it('are in order of arrival, which gives their rank', () => {
        const dates = WALL_ENTRIES.map((entry) => entry.date);
        expect(dates).toEqual([...dates].sort());
    });

    it('come from a form that has the fields the game fills in', () => {
        const form = readFileSync(join(ROOT, '.github/ISSUE_TEMPLATE', WALL_FORM), 'utf8');
        for (const field of Object.values(WALL_FORM_FIELDS)) {
            expect(form).toMatch(new RegExp(`^ {4}id: ${field}$`, 'm'));
        }
    });
});
