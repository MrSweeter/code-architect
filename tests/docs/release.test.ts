import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { version: string };

const releaseNotes = (tag: string) =>
    spawnSync(process.execPath, ['--import', 'tsx', 'scripts/release-notes.ts', tag], { cwd: ROOT, encoding: 'utf8' });

/** The text `release.yml` publishes. */
describe('release notes', () => {
    it('has a section for the current version, and prints only that one', () => {
        const { status, stdout, stderr } = releaseNotes(`v${version}`);
        expect(stderr).toBe('');
        expect(status).toBe(0);
        expect(stdout).not.toMatch(/^## /m);
        expect(stdout.match(/^\[All changes\]/gm)).toHaveLength(1);
        expect(stdout).toContain(`v${version})`);
    });

    it('fails on a version without notes, even when another one starts the same', () => {
        const { status, stdout } = releaseNotes('v0.1.2');
        expect(status).toBe(1);
        expect(stdout).toBe('');
    });
});
