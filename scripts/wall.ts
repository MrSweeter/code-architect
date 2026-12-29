/**
 * Puts the player of a GitHub issue on the wall of fame, or takes them off (`.github/workflows/wall.yml`), or only
 * checks the issue (`wall-check.yml`). `<data>` is a checkout of the `wall` branch, which the page reads:
 * `entries.json`, and `<issue>.png` for each player.
 *
 *   npx tsx scripts/wall.ts code            the entry pasted in the terminal, with its check code
 *   npx tsx scripts/wall.ts check <data>    the issue of the event: the answer to its player in `answer.md`
 *   npx tsx scripts/wall.ts add <data>      the issue of the event, or the reasons not to in `problems.md`
 *   npx tsx scripts/wall.ts remove <data>   the issue of the event
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { WallEntry } from '../src/ui/lib/wall';
import { inOrder } from '../src/wall/ranking';
import { copyProblem, imageProblem, parseSubmission, playerOf, withCheck } from '../src/wall/submission';

const [command, data = ''] = process.argv.slice(2);
const list = join(data, 'entries.json');

/** The players on the wall, without the entry of this issue. */
function otherEntries(issue: number): WallEntry[] {
    const entries: WallEntry[] = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : [];
    return entries.filter((other) => other.issue !== issue);
}

/** Writes the list without the entry of this issue, then with the new one if there is one. */
function updateList(issue: number, entry?: WallEntry): void {
    const others = otherEntries(issue);
    writeFileSync(list, `${JSON.stringify(inOrder(entry ? [...others, entry] : others), null, 4)}\n`);
}

/** The issue comes from the event's file: its text never goes through a shell. */
function eventIssue(): { number: number; body: string; author: string } {
    const { issue } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH ?? '', 'utf8'));
    return { number: Number(issue.number), body: issue.body ?? '', author: issue.user?.login ?? '' };
}

/**
 * The issues of this GitHub account that are on the wall. Without an answer, the player isn't added: they could end up
 * on it twice.
 */
async function publishedBy(author: string): Promise<number[]> {
    const { GITHUB_API_URL, GITHUB_REPOSITORY, GH_TOKEN } = process.env;
    const query = new URLSearchParams({ creator: author, labels: 'on-the-wall', state: 'all', per_page: '100' });
    const response = await fetch(`${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/issues?${query}`, {
        headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${GH_TOKEN}` },
        signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok) {
        throw new Error(`GitHub answered ${response.status} for the other issues of the player.`);
    }
    const issues: { number: number }[] = await response.json();
    return issues.map(({ number }) => number);
}

/** What to publish for this issue, or everything the player has to fix. */
async function readIssue(issue: number, body: string): Promise<{ entry: WallEntry; image: Uint8Array } | string[]> {
    const submission = parseSubmission(issue, body, Date.now());
    if ('problems' in submission) {
        return submission.problems;
    }
    const copy = copyProblem(otherEntries(issue), submission.entry);
    if (copy) {
        return [copy];
    }
    const response = await fetch(submission.image, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) {
        throw new Error(`GitHub answered ${response.status} for the image.`);
    }
    const image = new Uint8Array(await response.arrayBuffer());
    const problem = imageProblem(image);
    return problem ? [problem] : { entry: submission.entry, image };
}

function refusal(problems: string[]): string {
    return [
        "This can't go on the wall of fame yet:",
        '',
        ...problems.map((problem) => `- ${problem}`),
        '',
        'If there is something to change, edit the issue, then leave a comment.',
        '',
    ].join('\n');
}

async function check(): Promise<void> {
    const { number, body } = eventIssue();
    const result = await readIssue(number, body);
    const accepted = 'Everything is there. The author of the game now looks at it, then puts it on the wall of fame.\n';
    writeFileSync('answer.md', Array.isArray(result) ? refusal(result) : accepted);
}

async function add(): Promise<void> {
    const issue = eventIssue();
    const result = await readIssue(issue.number, issue.body);
    if (Array.isArray(result)) {
        writeFileSync('problems.md', refusal(result));
        console.error(result.join('\n'));
        process.exit(1);
    }
    const { entry, image } = result;
    // A deleted account has no name left to look for: its issue stands alone.
    const player = issue.author && playerOf(otherEntries(issue.number), await publishedBy(issue.author));
    updateList(issue.number, player ? { ...entry, player } : entry);
    writeFileSync(join(data, `${issue.number}.png`), image);
}

/** For an entry without a code, once its numbers look right: paste it, and put the result back in the issue. */
function code(): void {
    const entry = withCheck(readFileSync(0, 'utf8'), Date.now());
    if (!entry) {
        console.error('This is not the entry of a "Wall of fame" issue.');
        process.exit(1);
    }
    console.log(entry);
}

function remove(): void {
    const { number } = eventIssue();
    updateList(number);
    rmSync(join(data, `${number}.png`), { force: true });
}

if (command === 'code') {
    code();
} else if (command === 'check' && data) {
    await check();
} else if (command === 'add' && data) {
    await add();
} else if (command === 'remove' && data) {
    remove();
} else {
    console.error('Usage: wall.ts code | check <data> | add <data> | remove <data>');
    process.exit(2);
}
