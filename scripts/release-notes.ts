/**
 * Prints the section of a version in CHANGELOG.md, without its heading: the text of its GitHub Release.
 * Fails when there is none, so that `release.yml` stops before it deploys.
 *
 *     npx tsx scripts/release-notes.ts v0.1.3
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHANGELOG = fileURLToPath(new URL('../CHANGELOG.md', import.meta.url));

function releaseNotes(tag: string): string | undefined {
    const sections = readFileSync(CHANGELOG, 'utf8').split(/^## /m).slice(1);
    const section = sections.find((text) => text.split(/\s/, 1)[0] === tag);
    return (
        section
            ?.replace(/^.*\n/, '')
            .trim()
            // GitHub shows each line break of a release as one, so the wrapped lines are joined.
            .replace(/(?<=\S)\n(?!\n|- |#) */g, ' ')
    );
}

const [tag] = process.argv.slice(2);
if (!tag) {
    console.error('Usage: release-notes.ts <tag>');
    process.exit(2);
}
const notes = releaseNotes(tag);
if (!notes) {
    console.error(`CHANGELOG.md has no notes for ${tag}: add a "## ${tag} - YYYY-MM-DD" section.`);
    process.exit(1);
}
console.log(notes);
