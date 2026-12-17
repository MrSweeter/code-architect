import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/core/data/balance';
import { ERAS } from '../../src/core/data/eras';
import { createFormatter } from '../../src/ui/lib/formatter';
import { goalCard, goalNeedsAttention } from '../../src/ui/lib/goal';
import { logForEvent } from '../../src/ui/lib/log';
import { buildScript, tokenize } from '../../src/ui/lib/script';
import { skillRows, upgradeRows } from '../../src/ui/lib/shop';
import { makeState } from '../helpers';

const en = createFormatter('en');
const fr = createFormatter('fr');
const text = (lines: ReturnType<typeof buildScript>) =>
    lines.map((line) => '    '.repeat(line.indent) + line.tokens.map((token) => token.text).join(''));

describe('tokenize', () => {
    it('colours keywords, calls, numbers, strings and comments', () => {
        expect(tokenize("let x = run(42); // 'hi'").map((token) => token.kind)).toEqual([
            'keyword',
            'plain',
            'variable',
            'plain',
            'operator',
            'plain',
            'function',
            'plain',
            'number',
            'operator',
            'operator',
            'plain',
            'comment',
        ]);
    });
});

describe('buildScript', () => {
    it('starts with a single variable and the clickable run()', () => {
        const lines = buildScript(makeState(), en);
        expect(text(lines)).toContain('let x = 1;');
        expect(text(lines).some((line) => line.startsWith('while'))).toBe(false);
        expect(lines.at(-1)?.runnable).toBe(true);
    });

    it('grows with the instructions installed', () => {
        const state = makeState({
            upgrades: { while_loop: 1, func_compress: 2, try_catch: 1, if_crit: 5, var_mult: 2 },
            patch: { era: 2, lifetimeCommits: 10 },
        });
        const source = text(buildScript(state, en));
        expect(source).toContain('let mult = 1.5;');
        expect(source).toContain('let critChance = 0.1;');
        expect(source).toContain('try {');
        expect(source).toContain('        for (let i = 0; i < 3; i++) earn();');
        expect(source).toContain('} catch (e) { patch(e); }');
    });

    it('translates the comments', () => {
        expect(text(buildScript(makeState(), fr))[0]).toContain('SCRIPT PRINCIPAL');
    });
});

describe('upgradeRows', () => {
    it('lists the reached era plus a locked teaser of the next one, without run()', () => {
        const rows = upgradeRows(makeState({ patch: { money: 20 } }), en);
        expect(rows.map((row) => row.id)).not.toContain('manual_run');
        expect(rows.find((row) => row.id === 'var_x')).toMatchObject({ status: 'ready', action: 'upgrade' });
        expect(rows.find((row) => row.id === 'while_loop')).toMatchObject({ status: 'funds', action: 'install' });
        expect(rows.find((row) => row.id === 'var_mult')).toMatchObject({ status: 'locked', statusLabel: 'Era 2' });
        expect(rows.some((row) => row.id === 'multi_thread')).toBe(false);
    });

    it('formats costs in the player language', () => {
        const row = upgradeRows(makeState({ upgrades: { var_x: 60 } }), fr).find((item) => item.id === 'var_x');
        expect(row?.costLabel.replace(/[\u202f\u00a0]/g, ' ')).toBe('205 551 $');
        expect(row?.levelLabel).toBe('niv 60');
    });
});

describe('goalCard', () => {
    it('stays hidden until the Commits unlock the next release', () => {
        expect(goalCard(makeState({ patch: { lifetimeCommits: 9, money: 1e30 } }), en)).toBeNull();
    });

    it('offers the release of the current era, ready once the run can pay it', () => {
        const saving = goalCard(makeState({ patch: { lifetimeCommits: 10, money: 0 } }), en);
        expect(saving).toMatchObject({ kind: 'release', title: 'Release v1.0.0', ready: false });
        expect(saving?.command).toBe('git tag v1.0.0 && deploy --prod');
        const ready = goalCard(makeState({ patch: { lifetimeCommits: 10, money: ERAS[2].releaseCost } }), en);
        expect(ready?.ready).toBe(true);
    });

    it('turns into the Singularity in the last era, and disappears once reached', () => {
        const era4 = { era: 4 as const, lifetimeCommits: 1000, money: BALANCE.singularityCost };
        expect(goalCard(makeState({ patch: era4 }), en)).toMatchObject({
            kind: 'singularity',
            command: 'git tag v4.0.0 && ai.rewrite(self)',
            ready: true,
        });
        expect(goalCard(makeState({ patch: { ...era4, singularityAt: 100 } }), en)).toBeNull();
    });

    it('asks for attention from a release unlock, but for the Singularity only once affordable', () => {
        const release = goalCard(makeState({ patch: { lifetimeCommits: 10, money: 0 } }), en);
        expect(goalNeedsAttention(release)).toBe(true);
        const saving = goalCard(makeState({ patch: { era: 4, lifetimeCommits: 1000, money: 0 } }), en);
        expect(goalNeedsAttention(saving)).toBe(false);
        expect(goalNeedsAttention(null)).toBe(false);
    });
});

describe('skillRows', () => {
    it('shows level, cost and affordability', () => {
        const rows = skillRows(makeState({ patch: { commits: 10 } }), en);
        expect(rows.find((row) => row.id === 'jit_compiler')).toMatchObject({
            status: 'ready',
            costLabel: '5 Commits',
        });
        expect(rows.find((row) => row.id === 'auto_patcher')).toMatchObject({ status: 'funds' });
    });
});

describe('logForEvent', () => {
    it('renders lazily so a language switch re-translates the console', () => {
        const draft = logForEvent({ type: 'refactor', commits: 1500, version: 'v2.4.0' });
        expect(draft?.render(en)).toBe('Refactoring tagged v2.4.0: +1,500 Commits');
        expect(draft?.render(fr).replace(/[\u202f\u00a0]/g, ' ')).toBe('Refactoring taggé v2.4.0 : +1 500 Commits');
    });

    it('names instructions by their code and skills by their name', () => {
        expect(logForEvent({ type: 'purchase', target: 'var_x', level: 3, auto: true })?.render(en)).toBe(
            '[AI] let x = [niv] -> level 3',
        );
        expect(logForEvent({ type: 'purchase', target: 'jit_compiler', level: 1, auto: false })?.render(fr)).toBe(
            'Compilation JIT -> niveau 1',
        );
    });

    it('names releases after the era they complete', () => {
        expect(logForEvent({ type: 'release-unlocked', era: 2 })?.render(en)).toBe(
            'Release v1.0.0 unlocked: ship it from the instructions tab',
        );
        expect(logForEvent({ type: 'released', era: 3 })?.render(en)).toBe(
            'Shipped v2.0.0: welcome to the Cloud & Big Data era',
        );
    });

    it('ignores plain cycles', () => {
        expect(logForEvent({ type: 'cycle', amount: 1, manual: false })).toBeNull();
    });
});
