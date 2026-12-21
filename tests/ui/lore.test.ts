import { describe, expect, it } from 'vitest';
import { CODE_LANGUAGE_IDS, LORE_IDS } from '../../src/core/types';
import { CODE_LANGUAGES } from '../../src/ui/lib/code/languages';
import { buildFile } from '../../src/ui/lib/files';
import { createFormatter } from '../../src/ui/lib/formatter';
import { commitHash, gitLogRows } from '../../src/ui/lib/gitlog';
import { logForEvent } from '../../src/ui/lib/log';
import { makeState } from '../helpers';

const en = createFormatter('en');
const fr = createFormatter('fr');
const text = (line: ReturnType<typeof buildFile>[number]) => line.tokens.map((token) => token.text).join('');

describe('git log', () => {
    it('lists prev commits newest first, without the script lines', () => {
        const state = makeState({ patch: { lore: ['p1_init', 's1_ok', 'p1_faster'] } });
        expect(gitLogRows(state, en).map((row) => [row.author, row.message])).toEqual([
            ['prev', '[IMP] terminal: make it faster. it\'s always "make it faster"'],
            ['prev', '[ADD] terminal: initial commit'],
        ]);
    });

    it('rewrites every author once the ending reveals who prev was', () => {
        const state = makeState({ patch: { lore: ['p1_init', 's_hello', 'p_reveal'] } });
        expect(gitLogRows(state, en).map((row) => row.author)).toEqual(['you', 'you']);
        expect(gitLogRows(state, fr).map((row) => row.author)).toEqual(['toi', 'toi']);
    });

    it('signs New Game+ commits with the tag of the run that wrote them', () => {
        const state = makeState({ patch: { lore: ['p_reveal', 'n1_notes', 'n_third'] } });
        expect(gitLogRows(state, en).map((row) => row.author)).toEqual(['you (v21.0.0)', 'you (v10.0.0)', 'you']);
    });

    it('gives every commit its own stable 7-character hash', () => {
        const hashes = LORE_IDS.map(commitHash);
        expect(new Set(hashes).size).toBe(LORE_IDS.length);
        expect(hashes.every((hash) => /^[0-9a-f]{7}$/.test(hash))).toBe(true);
        expect(commitHash('p1_init')).toBe(commitHash('p1_init'));
    });
});

describe('lore in the console', () => {
    it('prints the script in its own tone and only points to prev', () => {
        const script = logForEvent({ type: 'lore', id: 's1_ok' }, 1);
        expect(script?.tone).toBe('lore');
        expect(script?.render(en, 'c')).toBe('ok.');
        const commit = logForEvent({ type: 'lore', id: 'p1_faster' }, 1);
        expect(commit?.tone).toBe('info');
        expect(commit?.render(en, 'c')).toBe('New commit in the git log, by prev');
        expect(logForEvent({ type: 'lore', id: 'p_reveal' }, 10)?.render(fr, 'c')).toBe(
            'Nouveau commit dans le git log, par toi',
        );
    });
});

describe('stdout.log', () => {
    it('keeps every script line, oldest first, and none of the commits', () => {
        const state = makeState({ patch: { era: 2, lore: ['p1_init', 's1_ok', 'p1_faster', 's1_again'] } });
        expect(buildFile(state, en, 'basic', 'stdout').map(text)).toEqual([
            '# stdout - what the script said to itself, oldest first',
            '> ok.',
            '> again. again. again. I like again.',
        ]);
    });

    it('says so before the script has said anything', () => {
        expect(buildFile(makeState(), fr, 'c', 'stdout').map(text)).toEqual([
            "# stdout - ce que le script s'est dit, du plus ancien au plus récent",
            "# rien pour l'instant",
        ]);
    });

    it('has a tab in every language', () => {
        for (const id of CODE_LANGUAGE_IDS) {
            expect(CODE_LANGUAGES[id].files.stdout).toMatch(/^(stdout\.log|STDOUT\.LOG)$/);
        }
    });
});
