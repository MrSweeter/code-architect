import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { WALL_DATA, WALL_FORM, WALL_FORM_FIELDS } from '../../src/ui/lib/wall';
import { FORM_TITLES } from '../../src/wall/submission';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const form = readFileSync(join(ROOT, '.github/ISSUE_TEMPLATE', WALL_FORM), 'utf8');
const workflow = readFileSync(join(ROOT, '.github/workflows/wall.yml'), 'utf8');

/** What the game, the issue form and the workflow must agree on. */
describe('wall of fame form', () => {
    it('has the fields the game fills in', () => {
        for (const field of Object.values(WALL_FORM_FIELDS)) {
            expect(form).toMatch(new RegExp(`^ {4}id: ${field}$`, 'm'));
        }
    });

    it('has the titles the workflow reads', () => {
        for (const title of Object.values(FORM_TITLES)) {
            expect(form).toMatch(new RegExp(`^ {6}label: ${title}$`, 'm'));
        }
    });

    it('never approves itself: only the owner puts the label that publishes', () => {
        expect(form).not.toContain('on-the-wall');
        expect(workflow).toContain(
            "if: github.event.label.name == 'on-the-wall' && github.event.sender.login == github.repository_owner",
        );
    });

    it('is saved on the branch the page reads', () => {
        const [, branch] = WALL_DATA.match(/\/code-architect\/(.+)$/) ?? [];
        expect(workflow).toContain(`ref: ${branch}\n`);
    });
});
