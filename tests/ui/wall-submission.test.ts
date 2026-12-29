import { describe, expect, it } from 'vitest';
import type { EndingRecord } from '../../src/core/types';
import { createFormatter } from '../../src/ui/lib/formatter';
import { entryCheck, WALL_FORM_FIELDS, type WallEntry, wallFormUrl } from '../../src/ui/lib/wall';
import { inOrder, rank } from '../../src/wall/ranking';
import { copyProblem, imageProblem, parseSubmission, playerOf, withCheck } from '../../src/wall/submission';

const ENDING: EndingRecord = {
    ngPlus: 0,
    playSeconds: 36_720.4,
    refactors: 84,
    commits: 5_200_000.7,
    money: 3.4e28,
    manualRuns: 3412,
    crits: 48_210,
    quantumHits: 1350,
    patched: 212,
    incidents: 9,
    date: new Date(2026, 11, 27, 12).getTime(),
};
const NOW = ENDING.date + 3_600_000;
const IMAGE = 'https://github.com/user-attachments/assets/0f8fad5b-d9cb-469f-a165-70867728950e';

interface Answers {
    name: string;
    card: string;
    entry: string;
    consent: string;
}

/** The issue GitHub writes when a player submits the form the game opened. */
function issueBody(change: Partial<Answers> = {}, player = 'Zoé'): string {
    const params = new URL(wallFormUrl(ENDING, player, createFormatter('fr'))).searchParams;
    const answers: Answers = {
        name: params.get(WALL_FORM_FIELDS.name) ?? '',
        card: `<img width="1200" height="630" alt="card" src="${IMAGE}" />`,
        entry: params.get(WALL_FORM_FIELDS.entry) ?? '',
        consent: '- [x] I agree',
        ...change,
    };
    return [
        `### Name on the wall\n\n${answers.name}`,
        `### End card\n\n${answers.card}`,
        `### Entry\n\n\`\`\`json\n${answers.entry}\n\`\`\``,
        '### Save\n\n_No response_',
        `### Publication\n\n${answers.consent}`,
    ].join('\n\n');
}

function read(body: string): { problems: string[]; entry?: WallEntry; image?: string } {
    const submission = parseSubmission(12, body, NOW);
    return 'problems' in submission ? { problems: submission.problems } : { problems: [], ...submission };
}

describe('a wall of fame issue', () => {
    it('gives back what the game filled in', () => {
        const expected = {
            problems: [],
            image: IMAGE,
            entry: {
                issue: 12,
                name: 'Zoé',
                date: '2026-12-27',
                version: 'v10.0.0',
                playSeconds: 36_720,
                refactors: 84,
                commits: 5_200_000,
            },
        };
        expect(read(issueBody())).toEqual(expected);
        // Once edited on GitHub, an issue has Windows line endings.
        expect(read(issueBody().replace(/\n/g, '\r\n'))).toEqual(expected);
    });

    it('takes the name of the form, tidied, and leaves an anonymous player nameless', () => {
        expect(read(issueBody({ name: ' Ada\u202e Lovelace, first of the programmers ' })).entry?.name).toBe(
            'Ada  Lovelace, first of',
        );
        expect(read(issueBody({}, '')).entry?.name).toBe('');
        expect(read(issueBody({ name: 'Anonymous' })).entry?.name).toBe('');
    });

    it('is refused with an entry the game did not write', () => {
        const entry = { date: '2026-12-27', version: 'v10.0.0', playSeconds: 1, refactors: 1, commits: 1 };
        // With the right check code: only the format is wrong.
        const refused = (change: object) => {
            const changed = { ...entry, ...change };
            return read(
                issueBody({
                    entry: JSON.stringify({ ...changed, check: entryCheck(changed) }),
                }),
            ).problems;
        };
        expect(refused({})).toEqual([]);
        for (const change of [
            { commits: -1 },
            { commits: '1' },
            { playSeconds: 1.5 },
            { refactors: null },
            { version: '<b>v10</b>' },
            { date: '2026-02-30' },
            { date: '2027-12-27' },
        ]) {
            expect(refused(change), JSON.stringify(change)).toHaveLength(1);
        }
        expect(read(issueBody({ entry: 'not json' })).problems).toHaveLength(1);
        expect(read(issueBody({ entry: 'null' })).problems).toHaveLength(1);
    });

    it('is refused once a number of the entry is changed by hand', () => {
        const filled = JSON.parse(
            new URL(wallFormUrl(ENDING, 'Zoé', createFormatter('fr'))).searchParams.get(WALL_FORM_FIELDS.entry) ?? '',
        );
        const problems = (change: object) =>
            read(issueBody({ entry: JSON.stringify({ ...filled, ...change }) })).problems;
        expect(problems({})).toEqual([]);
        for (const change of [
            { date: '2026-12-26' },
            { version: 'v21.0.0' },
            { playSeconds: 60 },
            { refactors: 1 },
            { commits: 5_200_001 },
            { check: undefined },
        ]) {
            expect(problems(change), JSON.stringify(change)).toHaveLength(1);
        }
    });

    it('is refused without a check code until the owner adds it', () => {
        // The entry of issue #4, as the first releases filled it in.
        const entry = {
            id: 'rainmaker-2026-12-27',
            name: 'RainMaker',
            date: '2026-12-27',
            version: 'v10.0.0',
            playSeconds: 88_695,
            refactors: 39,
            commits: 377_728_231,
        };
        const filled = JSON.stringify(entry);
        const { problems } = read(issueBody({ entry: filled }));
        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain('has no check code');
        const signed = withCheck(`${filled}\n`, NOW) ?? '';
        expect(JSON.parse(signed)).toEqual({ ...entry, check: entryCheck(entry) });
        expect(read(issueBody({ entry: signed })).problems).toEqual([]);
        expect(withCheck(`\`\`\`json\n${filled}\n\`\`\``, NOW)).toBe(signed);
        expect(withCheck(JSON.stringify({ ...entry, commits: -1 }), NOW)).toBeNull();
        expect(withCheck('nope', NOW)).toBeNull();
    });

    it('is refused with an image from another site, or none', () => {
        for (const card of [
            'https://example.com/card.png',
            `${IMAGE}.example.com/x`.replace('github.com', 'evil.com'),
            '',
        ]) {
            expect(read(issueBody({ card })).problems, card).toHaveLength(1);
        }
    });

    it('is refused without consent, and lists every problem at once without quoting the issue', () => {
        expect(read(issueBody({ consent: '- [ ] I agree' })).problems).toHaveLength(1);
        const { problems } = read(issueBody({ card: '@someone', entry: '@someone', consent: '@someone' }));
        expect(problems).toHaveLength(3);
        expect(problems.join()).not.toContain('@');
        expect(read('').problems).toHaveLength(4);
    });
});

describe('an end card image', () => {
    const png = (width: number, height: number, size = 100) => {
        const bytes = new Uint8Array(size);
        const view = new DataView(bytes.buffer);
        view.setBigUint64(0, 0x89504e470d0a1a0an);
        view.setUint32(12, 0x49484452);
        view.setUint32(16, width);
        view.setUint32(20, height);
        return bytes;
    };

    it('has the format and one of the sizes the game saves', () => {
        expect(imageProblem(png(1200, 630))).toBeNull();
        expect(imageProblem(png(1080, 1920))).toBeNull();
        expect(imageProblem(png(1179, 2556))).toContain('1200x630 or 1080x1920');
        expect(imageProblem(png(1200, 630, 11 * 1024 * 1024))).toContain('10 MB');
        expect(imageProblem(new TextEncoder().encode('<svg onload="alert(1)"></svg>'))).toContain('not a PNG');
        expect(imageProblem(new Uint8Array())).toContain('not a PNG');
    });
});

describe('an ending already on the wall', () => {
    const entry: WallEntry = {
        issue: 4,
        name: 'Zoé',
        date: '2026-12-27',
        version: 'v10.0.0',
        playSeconds: 36_720,
        refactors: 84,
        commits: 5_200_000,
    };

    it('is refused in another issue, whatever the name, and one number apart is another ending', () => {
        expect(copyProblem([entry], { ...entry, issue: 9, name: 'Ada' })).toContain('#4');
        expect(copyProblem([], entry)).toBeNull();
        for (const change of [
            { date: '2026-12-28' },
            { version: 'v21.0.0' },
            { playSeconds: 1 },
            { refactors: 1 },
            { commits: 1 },
        ]) {
            expect(copyProblem([entry], { ...entry, issue: 9, ...change }), JSON.stringify(change)).toBeNull();
        }
    });
});

describe('the player of an issue', () => {
    const entry = (issue: number, player?: number) => ({ issue, name: '', ...(player && { player }) }) as WallEntry;

    it('is new without another issue of the same account on the wall, whatever the names', () => {
        expect(playerOf([], [])).toBeUndefined();
        expect(playerOf([entry(4), entry(7)], [])).toBeUndefined();
        // Labelled, but refused or not added yet.
        expect(playerOf([entry(4), entry(7)], [9])).toBeUndefined();
    });

    it('is the one of their first entry, for the second as for the third', () => {
        expect(playerOf([entry(4), entry(7)], [7])).toBe(7);
        expect(playerOf([entry(4), entry(7), entry(9, 7)], [9, 7])).toBe(7);
    });

    it('stays the same once their first entry is off the wall, and when it comes back', () => {
        const others = [entry(4), entry(9, 7), entry(12, 7)];
        expect(playerOf(others, [12, 9])).toBe(7);
        expect(playerOf(others, [4])).toBe(4);
    });
});

describe('the list', () => {
    it('is in order of arrival, whatever the order of the issues', () => {
        const entry = (issue: number, date: string) => ({ issue, date }) as WallEntry;
        const list = inOrder([entry(9, '2027-01-02'), entry(10, '2026-12-30'), entry(8, '2027-01-02')]);
        expect(list.map(({ issue }) => issue)).toEqual([10, 8, 9]);
    });

    it('ranks on Grand Refactorings, then on play time, and keeps the order of arrival for a tie', () => {
        const entry = (issue: number, version: string, playSeconds: number) =>
            ({ issue, version, playSeconds }) as WallEntry;
        const arrival = [
            entry(1, 'v10.0.0', 90),
            entry(2, 'v21.0.0', 500),
            entry(3, 'v10.0.0', 40),
            entry(4, 'v109.0.0', 9000),
            entry(5, 'v10.0.0', 40),
        ];
        const issues = (list: WallEntry[]) => list.map(({ issue }) => issue);
        expect(issues(rank(arrival, 'top'))).toEqual([4, 2, 3, 5, 1]);
        expect(issues(rank(arrival, 'arrival'))).toEqual([1, 2, 3, 4, 5]);
    });
});
