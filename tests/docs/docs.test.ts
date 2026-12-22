import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ERAS } from '../../src/core/data/eras';
import { UPGRADES } from '../../src/core/data/upgrades';
import { ERA_IDS, UPGRADE_IDS, type UpgradeId } from '../../src/core/types';
import { CODE_LANGUAGES } from '../../src/ui/lib/code/languages';

/**
 * The docs quote the code (eras, instructions, the instruction tree) and link to each other. These tests catch a doc
 * left behind by a code change or a moved file. The code is the reference: when one fails, fix the doc.
 */

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

/** Tracked and new markdown files; ignored ones (local notes, node_modules) are left out. */
const MARKDOWN = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '*.md'], {
    cwd: ROOT,
    encoding: 'utf8',
})
    .split('\n')
    .filter((path) => path !== '' && existsSync(join(ROOT, path)));

const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');

/** The text without fenced code blocks and inline code, where a `[x](y)` is not a link. */
function prose(markdown: string): string {
    return markdown.replace(/^```[\s\S]*?^```/gm, '').replace(/`[^`\n]*`/g, '');
}

/** GitHub's heading anchors, with its `-1`, `-2` suffixes for repeated headings. */
function anchors(markdown: string): Set<string> {
    const seen = new Map<string, number>();
    const result = new Set<string>();
    for (const [, heading] of prose(markdown).matchAll(/^#{1,6}\s+(.+)$/gm)) {
        const text = (heading ?? '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
        const slug = text
            .trim()
            .toLowerCase()
            .replace(/[^\p{L}\p{N}\s_-]/gu, '')
            .replace(/\s/g, '-');
        const count = seen.get(slug) ?? 0;
        seen.set(slug, count + 1);
        result.add(count === 0 ? slug : `${slug}-${count}`);
    }
    return result;
}

/** The rows of the first table after a heading: one array of trimmed cells per row, header and separator left out. */
function tableAfter(markdown: string, heading: RegExp): string[][] {
    const lines = markdown.split('\n');
    const start = lines.findIndex((line) => heading.test(line));
    expect(start, `heading ${heading}`).toBeGreaterThanOrEqual(0);
    const rows: string[][] = [];
    for (const line of lines.slice(start + 1)) {
        if (line.startsWith('|')) {
            rows.push(
                line
                    .slice(1, -1)
                    .split('|')
                    .map((cell) => cell.trim()),
            );
        } else if (rows.length > 0 || line.startsWith('#')) {
            break;
        }
    }
    return rows.slice(2);
}

const code = (cell: string): string => cell.replace(/^`|`$/g, '');

/** A signature's name, without arguments or value: `train([niv])` and `train(n)` are both `train`. */
const signatureName = (signature: string): string => signature.split(/\(| =| \[/)[0]?.trim() ?? signature;

const BY_SIGNATURE_NAME = new Map(UPGRADE_IDS.map((id) => [signatureName(UPGRADES[id].signature), id]));

describe('markdown links', () => {
    it('finds the markdown files', () => {
        expect(MARKDOWN).toContain('README.md');
        expect(MARKDOWN).toContain('docs/eras/README.md');
    });

    it('point to files that exist and to headings that exist', () => {
        const broken: string[] = [];
        for (const file of MARKDOWN) {
            const markdown = read(file);
            for (const [, target] of prose(markdown).matchAll(/\]\(([^)\s]+)\)/g)) {
                if (target === undefined || /^[a-z]+:/i.test(target)) {
                    continue;
                }
                const [path = '', anchor] = target.split('#');
                const resolved = path === '' ? file : relative(ROOT, join(ROOT, dirname(file), decodeURI(path)));
                if (!existsSync(join(ROOT, resolved))) {
                    broken.push(`${file}: ${target} (no such file)`);
                } else if (anchor !== undefined && resolved.endsWith('.md') && !anchors(read(resolved)).has(anchor)) {
                    broken.push(`${file}: ${target} (no such heading)`);
                }
            }
        }
        expect(broken).toEqual([]);
    });
});

describe('docs/eras', () => {
    const eraFiles = MARKDOWN.filter((path) => /^docs\/eras\/\d\d-.+\.md$/.test(path)).sort();

    it('has one file per era', () => {
        expect(eraFiles.map((path) => Number(path.slice('docs/eras/'.length, 'docs/eras/'.length + 2)))).toEqual([
            ...ERA_IDS,
        ]);
    });

    for (const [index, file] of eraFiles.entries()) {
        const era = ERA_IDS[index];
        if (era === undefined) {
            continue;
        }

        it(`${file} lists the instructions of Era ${era}, with "Needs" where they have a parent`, () => {
            const rows = tableAfter(read(file), /^## Instructions/);
            const listed = rows.map((row) => code(row[0] ?? '') as UpgradeId);
            const expected = UPGRADE_IDS.filter((id) => UPGRADES[id].era === era);
            expect([...listed].sort()).toEqual([...expected].sort());

            for (const row of rows) {
                const id = code(row[0] ?? '') as UpgradeId;
                const what = row[2] ?? '';
                const parent = UPGRADES[id]?.requires;
                const needs = /Needs ([^.]+)\./.exec(what)?.[1];
                expect(needs !== undefined, `${id}: "Needs" in the doc vs requires in the code`).toBe(
                    parent !== undefined,
                );
                const named = needs === undefined ? undefined : /`([^`]+)`/.exec(needs)?.[1];
                if (parent !== undefined && named !== undefined) {
                    expect([parent, signatureName(UPGRADES[parent].signature)], `${id} needs`).toContain(
                        signatureName(named),
                    );
                }
            }
        });

        if (era > 1) {
            it(`${file} gives the Commit threshold of Era ${era}`, () => {
                const opened = /\*\*Opened by:\*\*.*? at ([\d,]+) lifetime Commits/.exec(read(file))?.[1];
                expect(Number(opened?.replace(/,/g, ''))).toBe(ERAS[era].unlockLifetimeCommits);
            });
        }
    }
});

describe('GAME.md', () => {
    const game = read('GAME.md');

    it('Eras table matches ERAS', () => {
        const rows = tableAfter(game, /^## Eras/);
        expect(rows.map((row) => Number(row[0]))).toEqual([...ERA_IDS]);
        for (const row of rows) {
            const def = ERAS[Number(row[0]) as (typeof ERA_IDS)[number]];
            expect(Number(row[2]?.replace(/,/g, '')), `era ${def.id} threshold`).toBe(def.unlockLifetimeCommits);
            expect(row[3], `era ${def.id} RAM`).toBe(`${def.baseRam} ${def.ramUnit}`);
            expect(row[4]?.toLowerCase(), `era ${def.id} languages`).toBe(
                def.languages.map((id) => CODE_LANGUAGES[id].name.toLowerCase()).join(', '),
            );
        }
    });

    it('Instruction tree matches requires', () => {
        const section = game.slice(game.indexOf('## Instruction tree'));
        const block = /```text\n([\s\S]*?)```/.exec(section)?.[1] ?? '';
        const stack: UpgradeId[] = [];
        const drawn = new Map<UpgradeId, UpgradeId | undefined>();
        for (const line of block.split('\n').filter(Boolean)) {
            const match = /^([\s│├└─]*)(.+?)\s{2,}E\d+/.exec(line);
            expect(match, line).not.toBeNull();
            const depth = (match?.[1]?.length ?? 0) / 4;
            const id = BY_SIGNATURE_NAME.get(signatureName(match?.[2] ?? ''));
            expect(id, `no instruction for "${match?.[2]}"`).toBeDefined();
            if (id === undefined) {
                continue;
            }
            stack.length = depth;
            drawn.set(id, stack[depth - 1]);
            stack.push(id);
        }
        const withParent = UPGRADE_IDS.filter((id) => UPGRADES[id].requires !== undefined);
        for (const id of withParent) {
            expect(drawn.has(id), `${id} is missing from the tree`).toBe(true);
        }
        for (const [id, parent] of drawn) {
            expect(parent, `${id}'s parent in the tree`).toBe(UPGRADES[id].requires);
        }
    });
});
