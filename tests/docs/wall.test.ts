import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { WALL_DATA, WALL_FORM, WALL_FORM_FIELDS } from '../../src/ui/lib/wall';
import { FORM_TITLES } from '../../src/wall/submission';
import { ONLINE_ONLY } from '../../vite.config';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const form = readFileSync(join(ROOT, '.github/ISSUE_TEMPLATE', WALL_FORM), 'utf8');
const workflow = readFileSync(join(ROOT, '.github/workflows/wall.yml'), 'utf8');
const check = readFileSync(join(ROOT, '.github/workflows/wall-check.yml'), 'utf8');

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

    it('is checked for any visitor, by a workflow that can publish nothing', () => {
        const [, label] = form.match(/^labels: \[(.+)\]$/m) ?? [];
        expect(check).toContain(`contains(github.event.issue.labels.*.name, '${label}')`);
        expect(check).not.toContain('contents: write');
        // Not on an edit, which a visitor can repeat without end.
        expect(check).toMatch(/^ {2}issues:\n {4}types: \[opened\]$/m);
        // The text of an issue or a comment never becomes part of a script.
        expect([...check.matchAll(/\{\{ (.*?) \}\}/g)].map(([, value]) => value)).toEqual([
            'github.token',
            'github.event.issue.number',
        ]);
    });

    it('is saved on the branch the page reads', () => {
        const [, branch] = WALL_DATA.match(/\/code-architect\/(.+)$/) ?? [];
        expect(workflow).toContain(`ref: ${branch}\n`);
    });
});

describe('wall of fame page', () => {
    it('is never answered by the offline game, however its address is typed', () => {
        const online = (path: string) => ONLINE_ONLY.some((pattern) => pattern.test(path));
        for (const path of ['/code-architect/wall/', '/code-architect/wall', '/code-architect/wall?a=1']) {
            expect(online(path), path).toBe(true);
        }
        expect(online('/code-architect/')).toBe(false);
        expect(online('/code-architect/?design=desk')).toBe(false);
    });
});
