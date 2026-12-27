/**
 * Puts the player of a GitHub issue on the wall of fame, or takes them off (`.github/workflows/wall.yml`). `<data>` is
 * a checkout of the `wall` branch, which the page reads: `entries.json`, and `<issue>.png` for each player.
 *
 *   npx tsx scripts/wall.ts add <data>      the issue of the event, or the reasons not to in `problems.md`
 *   npx tsx scripts/wall.ts remove <data>   the issue of the event
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { WallEntry } from '../src/ui/lib/wall';
import { imageProblem, inOrder, parseSubmission } from '../src/wall/submission';

const [command, data = ''] = process.argv.slice(2);
const list = join(data, 'entries.json');

/** Writes the list without the player of this issue, then with their new entry if there is one. */
function updateList(issue: number, entry?: WallEntry): void {
    const entries: WallEntry[] = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : [];
    const others = entries.filter((other) => other.issue !== issue);
    writeFileSync(list, `${JSON.stringify(inOrder(entry ? [...others, entry] : others), null, 4)}\n`);
}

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
    updateList(issue.number, submission.entry);
    writeFileSync(join(data, `${issue.number}.png`), image);
}

function remove(): void {
    const { number } = eventIssue();
    updateList(number);
    rmSync(join(data, `${number}.png`), { force: true });
}

if (command === 'add' && data) {
    await add();
} else if (command === 'remove' && data) {
    remove();
} else {
    console.error('Usage: wall.ts add <data> | remove <data>');
    process.exit(2);
}
