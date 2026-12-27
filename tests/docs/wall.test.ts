import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { WALL_FORM, WALL_FORM_FIELDS } from '../../src/ui/lib/wall';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const form = readFileSync(join(ROOT, '.github/ISSUE_TEMPLATE', WALL_FORM), 'utf8');

describe('wall of fame form', () => {
    it('has the fields the game fills in', () => {
        for (const field of Object.values(WALL_FORM_FIELDS)) {
            expect(form).toMatch(new RegExp(`^ {4}id: ${field}$`, 'm'));
        }
    });
});
