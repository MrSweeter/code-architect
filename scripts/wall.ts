/**
 * The wall of fame, from GitHub issues to the site (`.github/workflows/wall.yml` and `release.yml`). `<data>` is a
 * checkout of the `wall` branch, which holds `<issue>.json` and `<issue>.png` for each player.
 *
 *   npx tsx scripts/wall.ts add <data>            the issue of the event, or the reasons not to in `problems.md`
 *   npx tsx scripts/wall.ts remove <data>         the issue of the event
 *   npx tsx scripts/wall.ts build <data> <site>   writes the players into a built site
 */
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { WallEntry } from '../src/ui/lib/wall';
import { imageProblem, inOrder, parseSubmission } from '../src/wall/submission';

const [command, data = '', site = ''] = process.argv.slice(2);

/** The issue comes from the event's file: its text never goes through a shell. */
function eventIssue(): { number: number; body: string } {
    const { issue } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH ?? '', 'utf8'));
    return { number: Number(issue.number), body: issue.body ?? '' };
}

function refuse(problems: string[]): never {
    writeFileSync(
        'problems.md',
        [
            "This can't go on the wall of fame yet:",
            '',
            ...problems.map((problem) => `- ${problem}`),
            '',
            'Please edit the issue, then leave a comment.',
            '',
        ].join('\n'),
    );
    console.error(problems.join('\n'));
    process.exit(1);
}

async function add(): Promise<void> {
    const issue = eventIssue();
    const submission = parseSubmission(issue.number, issue.body, Date.now());
    if ('problems' in submission) {
        refuse(submission.problems);
    }
    const response = await fetch(submission.image, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) {
        throw new Error(`GitHub answered ${response.status} for the image.`);
    }
    const image = new Uint8Array(await response.arrayBuffer());
    const problem = imageProblem(image);
    if (problem) {
        refuse([problem]);
    }
    writeFileSync(join(data, `${issue.number}.json`), `${JSON.stringify(submission.entry, null, 4)}\n`);
    writeFileSync(join(data, `${issue.number}.png`), image);
}

function remove(): void {
    const { number } = eventIssue();
    for (const extension of ['json', 'png']) {
        rmSync(join(data, `${number}.${extension}`), { force: true });
    }
}

function build(): void {
    const files = readdirSync(data).filter((file) => /^\d+\.json$/.test(file));
    const entries = inOrder(files.map((file): WallEntry => JSON.parse(readFileSync(join(data, file), 'utf8'))));
    const cards = join(site, 'wall/cards');
    mkdirSync(cards, { recursive: true });
    for (const { issue } of entries) {
        copyFileSync(join(data, `${issue}.png`), join(cards, `${issue}.png`));
    }
    writeFileSync(join(site, 'wall/entries.json'), JSON.stringify(entries));
    console.log(`${entries.length} on the wall.`);
}

if (command === 'add' && data) {
    await add();
} else if (command === 'remove' && data) {
    remove();
} else if (command === 'build' && data && site) {
    build();
} else {
    console.error('Usage: wall.ts add <data> | remove <data> | build <data> <site>');
    process.exit(2);
}
