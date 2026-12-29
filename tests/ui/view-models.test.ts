import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/core/data/balance';
import { ERAS } from '../../src/core/data/eras';
import { UPGRADES } from '../../src/core/data/upgrades';
import { moneyForCommits, upgradeBatchCost } from '../../src/core/formulas';
import { CODE_LANGUAGES } from '../../src/ui/lib/code/languages';
import { tokenize } from '../../src/ui/lib/code/tokenize';
import { createFormatter } from '../../src/ui/lib/formatter';
import { goalCard, goalNeedsAttention } from '../../src/ui/lib/goal';
import { logForEvent } from '../../src/ui/lib/log';
import { skillRefusal, upgradeRefusal } from '../../src/ui/lib/refusal';
import { buildScript } from '../../src/ui/lib/script';
import { shopGroups, shortcutRows, skillRows, upgradeRows } from '../../src/ui/lib/shop';
import { compactStats, visitorEffect, visitorTip } from '../../src/ui/lib/status';
import { makeState } from '../helpers';

const en = createFormatter('en');
const fr = createFormatter('fr');
const text = (lines: ReturnType<typeof buildScript>) =>
    lines.map((line) => '    '.repeat(line.indent) + line.tokens.map((token) => token.text).join(''));

describe('tokenize', () => {
    it('colours keywords, calls, numbers, strings and comments', () => {
        expect(
            tokenize("let x = run(42); // 'hi'", CODE_LANGUAGES.typescript, 'en').map((token) => token.kind),
        ).toEqual([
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
        const lines = buildScript(makeState(), en, 'c');
        expect(text(lines)).toContain('int x = 1;');
        expect(text(lines).some((line) => line.startsWith('while'))).toBe(false);
        expect(lines.at(-1)?.runnable).toBe(true);
    });

    it('grows with the instructions installed', () => {
        const state = makeState({
            upgrades: { while_loop: 1, func_compress: 2, try_catch: 1, if_crit: 5, var_mult: 2 },
            patch: { era: 4, lifetimeCommits: 50 },
        });
        const source = text(buildScript(state, en, 'c'));
        expect(source).toContain(`double mult = ${1 + BALANCE.multPerLevel * 2};`);
        expect(source).toContain('double luck = 0.01;');
        expect(source).toContain('if (setjmp(env) == 0) {');
        expect(source).toContain('        for (int i = 0; i < 3; i++) earn();');
        expect(source).toContain('} else { patch(e); }');
    });

    it('shows the x milestone boost only once it multiplies', () => {
        const before = text(buildScript(makeState({ upgrades: { var_x: 24 } }), en, 'c'));
        expect(before.some((line) => line.includes('boost'))).toBe(false);
        const after = text(buildScript(makeState({ upgrades: { var_x: 40, var_mult: 2 } }), en, 'c'));
        expect(after).toContain(`double boost = ${BALANCE.milestoneVarX};`);
        expect(after.some((line) => line.includes('x * boost * mult'))).toBe(true);
    });

    it('translates the comments', () => {
        expect(text(buildScript(makeState(), fr, 'c'))[0]).toContain('SCRIPT PRINCIPAL');
    });
});

describe('upgradeRows', () => {
    it('lists the reached era plus a locked teaser of the next one, without run()', () => {
        const rows = upgradeRows(makeState({ patch: { money: 20 } }), en, 'c');
        expect(rows.map((row) => row.id)).not.toContain('manual_run');
        expect(rows.find((row) => row.id === 'var_x')).toMatchObject({ status: 'ready', action: 'upgrade' });
        expect(rows.find((row) => row.id === 'while_loop')).toMatchObject({ status: 'funds', action: 'install' });
        expect(rows.find((row) => row.id === 'goto_loop')).toMatchObject({ status: 'locked', statusLabel: 'Era 2' });
        expect(rows.some((row) => row.id === 'html_page')).toBe(false);
    });

    it('locks an instruction until its parent is installed, naming the parent in the code language', () => {
        const state = makeState({ patch: { money: 1e3 } });
        expect(upgradeRows(state, en, 'c').find((row) => row.id === 'sleep_time')).toMatchObject({
            status: 'requires',
            statusLabel: `Needs ${upgradeRows(state, en, 'c').find((row) => row.id === 'while_loop')?.signature}`,
        });
        state.upgrades.while_loop = 1;
        expect(upgradeRows(state, en, 'c').find((row) => row.id === 'sleep_time')?.status).toBe('ready');
    });

    it('formats costs in the player language', () => {
        const row = upgradeRows(makeState({ upgrades: { var_x: 60 } }), fr, 'c').find((item) => item.id === 'var_x');
        expect(row?.costLabel.replace(/[\u202f\u00a0]/g, ' ')).toBe('174 196 $');
        expect(row?.levelLabel).toBe('niv 60');
    });
});

describe('upgradeRows buy amount', () => {
    const row = (state: ReturnType<typeof makeState>, amount: 1 | 10 | 100 | 'max', id = 'var_x') =>
        upgradeRows(state, en, 'c', amount).find((item) => item.id === id);

    it('prices the whole batch and labels its size', () => {
        const state = makeState({ patch: { money: 1e6 } });
        expect(row(state, 1)).toMatchObject({ count: 1, countLabel: '', status: 'ready' });
        expect(row(state, 10)).toMatchObject({
            count: 10,
            countLabel: 'x10',
            costLabel: en.money(upgradeBatchCost(state, 'var_x', 10)),
            status: 'ready',
        });
    });

    it('caps the batch at the levels left and blocks a batch it cannot pay', () => {
        const state = makeState({ upgrades: { while_loop: 1, sleep_time: 95 }, patch: { money: 1 } });
        expect(row(state, 100, 'sleep_time')).toMatchObject({ count: 5, countLabel: 'x5', status: 'funds' });
        expect(row(state, 'max')).toMatchObject({ count: 1, countLabel: '', status: 'funds' });
        expect(row(state, 10, 'goto_loop')).toMatchObject({ countLabel: '', status: 'locked' });
        const fresh = makeState({ patch: { money: 1e99 } });
        expect(row(fresh, 100, 'sleep_time')).toMatchObject({ action: 'install', count: 1, countLabel: '' });
    });
});

describe('compactStats', () => {
    it('keeps every currency of the era on the folded status bar of a phone', () => {
        expect(compactStats(4)).not.toContain('stars');
        expect(compactStats(5)).toContain('stars');
        expect(compactStats(7)).not.toContain('qubits');
        expect(compactStats(8)).toEqual(['ram', 'commits', 'stars', 'qubits']);
    });
});

describe('goalCard', () => {
    it('shows the next release locked while it needs Commits, with what a Refactoring would give', () => {
        const locked = goalCard(makeState({ patch: { lifetimeCommits: 1, money: 1e30 } }), en, 'c');
        expect(locked).toMatchObject({
            kind: 'locked',
            title: 'Release v1.0.0',
            value: 1,
            max: 3,
            progressLabel: '1 / 3 Commits',
            progressShort: '1 / 3',
            ready: false,
        });
        expect(locked?.description).toContain('+0 now');
        const state = makeState({ patch: { lifetimeCommits: 1 } });
        state.runMoneyEarned = moneyForCommits(state, 2);
        expect(goalCard(state, en, 'c')?.description).toContain('This Refactoring unlocks release v1.0.0');
    });

    it('offers the release of the current era, ready once the run can pay it', () => {
        const saving = goalCard(makeState({ patch: { lifetimeCommits: 3, money: 0 } }), en, 'c');
        expect(saving).toMatchObject({ kind: 'release', title: 'Release v1.0.0', ready: false });
        expect(saving?.progressShort).toBe(`${en.money(0)} / ${en.money(ERAS[2].releaseCost)}`);
        expect(saving?.command).toBe('git tag v1.0.0 && deploy --prod');
        const ready = goalCard(makeState({ patch: { lifetimeCommits: 3, money: ERAS[2].releaseCost } }), en, 'c');
        expect(ready?.ready).toBe(true);
    });

    it('turns into the Singularity in the last era, and disappears once reached', () => {
        const era10 = { era: 10 as const, lifetimeCommits: 5e6, money: BALANCE.singularityCost };
        expect(goalCard(makeState({ patch: era10 }), en, 'c')).toMatchObject({
            kind: 'singularity',
            command: 'git tag v10.0.0 && printf("Hello, World\\n");',
            ready: true,
        });
        expect(goalCard(makeState({ patch: { ...era10, singularityAt: 100 } }), en, 'c')).toBeNull();
    });

    it('asks for attention from a release unlock, but not while locked, and for the Singularity once affordable', () => {
        const locked = goalCard(makeState({ patch: { lifetimeCommits: 1, money: 1e30 } }), en, 'c');
        expect(goalNeedsAttention(locked)).toBe(false);
        const release = goalCard(makeState({ patch: { lifetimeCommits: 3, money: 0 } }), en, 'c');
        expect(goalNeedsAttention(release)).toBe(true);
        const saving = goalCard(makeState({ patch: { era: 10, lifetimeCommits: 5e6, money: 0 } }), en, 'c');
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

    it('shows the income change of a purchase: the skill gain minus the bonus it spends', () => {
        const state = makeState({ upgrades: { while_loop: 1 }, patch: { commits: 40, lifetimeCommits: 40 } });
        const rows = skillRows(state, en);
        const jit = rows.find((row) => row.id === 'jit_compiler');
        expect(jit?.incomeEffect).toBeGreaterThan(0);
        expect(jit?.incomeLabel).toMatch(/^income \+/);
        const ram = rows.find((row) => row.id === 'ram_expansion');
        expect(ram?.incomeEffect).toBeLessThan(0);
        expect(skillRows(state, fr).find((row) => row.id === 'ram_expansion')?.incomeLabel).toMatch(/^revenu −/);
        expect(rows.find((row) => row.id === 'offline_calc')).toMatchObject({ incomeEffect: null, incomeLabel: null });
    });
});

describe('logForEvent', () => {
    it('renders lazily so a language switch re-translates the console', () => {
        const draft = logForEvent({ type: 'refactor', commits: 1500, version: 'v2.4.0' }, 1);
        expect(draft?.render(en, 'c')).toBe('Refactoring tagged v2.4.0: +1,500 Commits');
        expect(draft?.render(fr, 'c').replace(/[\u202f\u00a0]/g, ' ')).toBe(
            'Refactoring taggé v2.4.0 : +1 500 Commits',
        );
    });

    it('names instructions by their code and skills by their name', () => {
        expect(logForEvent({ type: 'purchase', target: 'var_x', level: 3, auto: true }, 1)?.render(en, 'c')).toBe(
            '[AI] int x = [niv]; -> level 3',
        );
        expect(
            logForEvent({ type: 'purchase', target: 'jit_compiler', level: 1, auto: false }, 1)?.render(fr, 'c'),
        ).toBe('Compilation JIT -> niveau 1');
    });

    it('names releases after the era they complete', () => {
        expect(logForEvent({ type: 'release-unlocked', era: 2, version: 'v1.0.0' }, 1)?.render(en, 'c')).toBe(
            'Release v1.0.0 unlocked: ship it from its card, above the instructions',
        );
        expect(logForEvent({ type: 'released', era: 6, version: 'v5.0.0' }, 1)?.render(en, 'c')).toBe(
            'Shipped v5.0.0: welcome to the Cloud & Big Data era',
        );
    });

    it('ignores plain cycles', () => {
        expect(logForEvent({ type: 'cycle', amount: 1, manual: false }, 1)).toBeNull();
    });
});

describe('shopGroups', () => {
    const state = () => makeState({ patch: { era: 4, lifetimeCommits: 50 } });

    it('pins let x and the loop on top, then the current era, the next teaser, and earlier eras from the newest', () => {
        const groups = shopGroups(state(), en, 'c');
        expect(groups.map((group) => [group.era, group.kind])).toEqual([
            [null, 'always'],
            [4, 'current'],
            [5, 'next'],
            [3, 'past'],
            [2, 'past'],
            [1, 'past'],
        ]);
        expect(groups[0]?.rows.map((row) => row.id)).toEqual(['var_x', 'while_loop']);
        expect(groups.find((group) => group.era === 1)?.rows.map((row) => row.id)).toEqual([
            'sleep_time',
            'printf_x',
            'define_k',
            'fork_proc',
        ]);
    });

    it('pins the loop only until bought, and again once a refactor resets it', () => {
        const bought = makeState({ patch: { era: 4, lifetimeCommits: 50 }, upgrades: { while_loop: 1 } });
        const groups = shopGroups(bought, en, 'c');
        expect(groups[0]?.rows.map((row) => row.id)).toEqual(['var_x']);
        expect(groups.find((group) => group.era === 1)?.rows.map((row) => row.id)).toContain('while_loop');
        bought.upgrades.while_loop = 0;
        expect(shopGroups(bought, en, 'c')[0]?.rows.map((row) => row.id)).toEqual(['var_x', 'while_loop']);
    });

    /** Era 4 reached with Era 1 completed (x and the loop sit above the eras), Era 2 short of one level, Era 3 untouched. */
    const played = () =>
        makeState({
            patch: { era: 4, lifetimeCommits: 50 },
            upgrades: {
                sleep_time: 100,
                printf_x: 10,
                define_k: 10,
                fork_proc: 1,
                goto_loop: 25,
                gosub: 25,
                peek_poke: 20,
                data_read: 19,
            },
        });

    it('marks an era completed when every instruction is maxed', () => {
        const groups = shopGroups(played(), en, 'c');
        expect(groups.filter((group) => group.completed).map((group) => group.era)).toEqual([1]);
    });

    it('keeps unfinished earlier eras open and folds completed ones, unless the player chose', () => {
        const byDefault = shopGroups(played(), en, 'c');
        expect(byDefault.filter((group) => group.collapsed).map((group) => group.era)).toEqual([1]);
        const chosen = shopGroups(played(), en, 'c', { 1: true, 3: false });
        expect(chosen.filter((group) => group.collapsed).map((group) => group.era)).toEqual([3]);
    });

    it('gives the number keys to the current era only, maxed rows included, so they never move', () => {
        const keys = (state: ReturnType<typeof played>, folds = {}) =>
            shortcutRows(shopGroups(state, en, 'c', folds)).map((row) => row.id);
        const expected = ['var_mult', 'if_crit', 'func_compress', 'try_catch'];
        expect(keys(played())).toEqual(expected);
        expect(keys(played(), { 1: true, 3: false })).toEqual(expected);
        const maxed = played();
        maxed.upgrades.if_crit = 10;
        expect(keys(maxed)).toEqual(expected);
    });

    it('leaves out instructions with a letter of their own', () => {
        expect(shortcutRows(shopGroups(makeState(), en, 'c')).map((row) => row.id)).toEqual([
            'sleep_time',
            'printf_x',
            'define_k',
            'fork_proc',
        ]);
    });
});

describe('upgradeRows notFound', () => {
    it('flags the instruction a 404 disables, and only that one', () => {
        const state = makeState({ upgrades: { while_loop: 1 } });
        state.anomalies.push({
            uid: 1,
            kind: 'not_found',
            spawnedAt: 0,
            expiresAt: null,
            autoPatchAt: null,
            lockedSlots: 0,
            target: 'while_loop',
        });
        const rows = upgradeRows(state, en, 'c');
        expect(rows.find((row) => row.id === 'while_loop')?.notFound).toBe(true);
        expect(rows.filter((row) => row.notFound)).toHaveLength(1);
    });
});

describe('visitorEffect', () => {
    const patch = { visitors: 1000 };

    it('points to counter.cgi while visitors do nothing yet', () => {
        const state = makeState({ upgrades: { html_page: 3 }, patch });
        expect(visitorEffect(state, en)).toBe('boost gain via counter.cgi');
        expect(visitorEffect(state, fr)).toBe('boostent le gain via counter.cgi');
    });

    it('shows the gain multiplier once the hit counter runs', () => {
        const state = makeState({ upgrades: { html_page: 3, hit_counter: 2 }, patch });
        const factor = 1 + BALANCE.hitCounterPerLevel * 2 * 3;
        expect(visitorEffect(state, en)).toBe(`gain x${en.number(factor)}`);
    });

    it('shows the automatic clicks once CGI forms run', () => {
        const state = makeState({ upgrades: { html_page: 100, cgi_form: 1 }, patch });
        const clicks = BALANCE.cgiClickSharePerLevel * 100;
        expect(visitorEffect(state, en)).toBe(`+${en.number(clicks)} clicks/s`);
        expect(visitorEffect(state, fr)).toBe(`+${fr.number(clicks)} clics/s`);
    });

    it('shows both effects together', () => {
        const state = makeState({ upgrades: { html_page: 100, hit_counter: 1, cgi_form: 1 }, patch });
        expect(visitorEffect(state, en)).toMatch(/^gain x.+ · \+.+ clicks\/s$/);
    });

    it('explains the meter in the tooltip', () => {
        expect(visitorTip(en)).toContain('counter.cgi');
        expect(visitorTip(en)).toContain('cgi-bin/form.pl');
    });
});

describe('touch wording', () => {
    it('speaks of taps on a touch screen, in both languages', () => {
        expect(createFormatter('en', true).t('console.patch')).toBe('Tap to patch');
        expect(createFormatter('fr', true).t('script.runHint')).toBe('Toucher pour lancer');
        expect(createFormatter('en').t('console.patch')).toBe('Click to patch');
        // Text with no mouse or key in it is the same.
        expect(createFormatter('en', true).t('tab.git')).toBe(en.t('tab.git'));
    });
});

describe('refusals', () => {
    it('points at what a refused purchase lacks, and at nothing when it is maxed', () => {
        expect(upgradeRefusal('var_x', 'funds')?.target).toEqual({ type: 'stat', stat: 'money' });
        expect(upgradeRefusal('pull_request', 'funds')?.target).toEqual({
            type: 'stat',
            stat: UPGRADES.pull_request.currency,
        });
        expect(upgradeRefusal('try_catch', 'ram')?.target).toEqual({ type: 'stat', stat: 'ram' });
        expect(upgradeRefusal('sleep_time', 'requires')?.target).toEqual({ type: 'upgrade', id: 'while_loop' });
        expect(upgradeRefusal('quantum_sup', 'locked')?.target).toEqual({ type: 'goal' });
        expect(upgradeRefusal('while_loop', 'maxed')).toBeNull();
        expect(skillRefusal('jit_compiler', 'funds')?.target).toEqual({ type: 'stat', stat: 'commits' });
        expect(skillRefusal('jit_compiler', 'maxed')).toBeNull();
    });
});
