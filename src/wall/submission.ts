import { createTranslator, LOCALES } from '../i18n';
import { END_CARD_SIZES } from '../ui/lib/end-card';
import { entryCheck, isoDay, NAME_LENGTH, type WallEntry } from '../ui/lib/wall';

/** Titles of the issue form's fields (`.github/ISSUE_TEMPLATE/wall-of-fame.yml`): GitHub writes them in the issue. */
export const FORM_TITLES = {
    name: 'Name on the wall',
    card: 'End card',
    entry: 'Entry',
    consent: 'Publication',
} as const;

/** What GitHub makes of a file dropped in an issue. Nothing else is ever downloaded. */
const ATTACHMENT = /https:\/\/github\.com\/user-attachments\/assets\/[0-9a-f-]{36}(?![\w-])/;
const IMAGE_BYTES = 10 * 1024 * 1024;
const DAY = 86_400_000;
/** Two endings never share all of these by chance: the play time is in seconds, the Commits are in millions. */
const ENDING_FIELDS = ['date', 'version', 'playSeconds', 'refactors', 'commits'] as const;

export type Submission = { entry: WallEntry; image: string } | { problems: string[] };

/** The answers of an issue, by field title. */
function sections(body: string): Map<string, string> {
    const answers = new Map<string, string>();
    for (const part of body.replace(/\r\n/g, '\n').split(/^### /m).slice(1)) {
        const [title = '', ...lines] = part.split('\n');
        if (!answers.has(title.trim())) {
            answers.set(title.trim(), lines.join('\n').trim());
        }
    }
    return answers;
}

/** Without line breaks nor the marks that turn text around, which would spill over the rest of the page. */
function cleanName(raw: string): string {
    const name = raw.replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, ' ').trim();
    const anonymous = LOCALES.some((locale) => createTranslator(locale)('endCard.anonymous') === name);
    return anonymous ? '' : [...name].slice(0, NAME_LENGTH).join('').trim();
}

const isCount = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 0;

/** A day that exists, and that has come somewhere on Earth. */
function isPastDay(value: unknown, now: number): value is string {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }
    const time = Date.parse(value);
    return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value) && value <= isoDay(now + DAY);
}

type EntryNumbers = Parameters<typeof entryCheck>[0];

/** The entry of the form and its check code, which is still to compare, or `null` when the format is wrong. */
function readEntry(answer: string, now: number): { raw: object; entry: EntryNumbers; check: unknown } | null {
    let raw: unknown;
    try {
        raw = JSON.parse(answer.trim().replace(/^```\w*\n|\n```$/g, ''));
    } catch {
        return null;
    }
    if (typeof raw !== 'object' || raw === null) {
        return null;
    }
    const { date, version, playSeconds, refactors, commits, check } = raw as Record<string, unknown>;
    const valid =
        isPastDay(date, now) &&
        typeof version === 'string' &&
        /^v\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(version) &&
        isCount(playSeconds) &&
        isCount(refactors) &&
        isCount(commits);
    return valid ? { raw, entry: { date, version, playSeconds, refactors, commits }, check } : null;
}

/** The entry with the check code of its numbers, for the owner to put in an issue, or `null` if it is not an entry. */
export function withCheck(answer: string, now: number): string | null {
    const read = readEntry(answer, now);
    return read && JSON.stringify({ ...read.raw, check: entryCheck(read.entry) });
}

/**
 * Reads a "Wall of fame" issue. Anyone can write one, so every part is checked, and the problems, which are posted on
 * the issue, never quote it.
 */
export function parseSubmission(issue: number, body: string, now: number): Submission {
    const answers = sections(body);
    const answer = (field: keyof typeof FORM_TITLES) => answers.get(FORM_TITLES[field]) ?? '';
    const name = answer('name');
    const image = answer('card').match(ATTACHMENT)?.[0];
    const read = readEntry(answer('entry'), now);
    const problems: string[] = [];
    if (!name) {
        problems.push(`"${FORM_TITLES.name}" is missing.`);
    }
    if (!image) {
        problems.push(`"${FORM_TITLES.card}" has no image: drop the one saved from the game there.`);
    }
    if (read && read.check === undefined) {
        problems.push(
            `"${FORM_TITLES.entry}" has no check code, which older versions of the game don't add. Leave it as it is: the author of the game adds the code after a look.`,
        );
    } else if (!read || read.check !== entryCheck(read.entry)) {
        problems.push(`"${FORM_TITLES.entry}" is not what the game filled in: open the form from the game again.`);
    }
    if (!/^- \[x\] /im.test(answer('consent'))) {
        problems.push(`The box under "${FORM_TITLES.consent}" is not ticked.`);
    }
    return problems.length > 0 || !read || !image
        ? { problems }
        : { entry: { issue, name: cleanName(name), ...read.entry }, image };
}

/** What is wrong with a downloaded image, or `null` for an end card as the game saves it. */
export function imageProblem(bytes: Uint8Array): string | null {
    const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    // The signature of a PNG, then its first chunk: size and name (IHDR), width, height.
    if (bytes.length < 24 || header.getBigUint64(0) !== 0x89504e470d0a1a0an || header.getUint32(12) !== 0x49484452) {
        return 'The end card is not a PNG image: drop the file saved from the game, not a screenshot or a photo.';
    }
    if (bytes.length > IMAGE_BYTES) {
        return 'The end card is over 10 MB.';
    }
    const [width, height] = [header.getUint32(16), header.getUint32(20)];
    const sizes = Object.values(END_CARD_SIZES);
    return sizes.some((size) => size.width === width && size.height === height)
        ? null
        : `The end card is not ${sizes.map((size) => `${size.width}x${size.height}`).join(' or ')}: drop the file saved from the game, as it is.`;
}

/**
 * What is wrong with an ending that is already on the wall, or `null`: issues are public, so anyone can copy an entry
 * with its check code. The numbers are compared, which the code only sums up.
 */
export function copyProblem(others: readonly WallEntry[], entry: WallEntry): string | null {
    const original = others.find((other) => ENDING_FIELDS.every((field) => other[field] === entry[field]));
    return original ? `This ending is already on the wall, sent in #${original.issue}.` : null;
}

/**
 * The player who already sent one of the issues in `sameAuthor`, or `undefined` for a new one. Their first entry may
 * have been taken off the wall since: the others still name it.
 */
export function playerOf(entries: readonly WallEntry[], sameAuthor: readonly number[]): number | undefined {
    const known = entries.find(({ issue }) => sameAuthor.includes(issue));
    return known && (known.player ?? known.issue);
}
