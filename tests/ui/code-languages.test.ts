import { describe, expect, it } from 'vitest';
import { ERAS } from '../../src/core/data/eras';
import { sleepMs } from '../../src/core/formulas';
import { CODE_LANGUAGE_IDS, type CodeLanguageId, ERA_IDS, UPGRADE_IDS } from '../../src/core/types';
import { GameController } from '../../src/ui/game.svelte';
import { FORMATS } from '../../src/ui/lib/code/formats';
import { CODE_LANGUAGES } from '../../src/ui/lib/code/languages';
import { helloWorld, runLine, signatureLine } from '../../src/ui/lib/code/render';
import { languageGroups, nativeLanguage, resolveLanguage } from '../../src/ui/lib/code/resolve';
import { buildFile } from '../../src/ui/lib/files';
import { createFormatter } from '../../src/ui/lib/formatter';
import { endingCommand } from '../../src/ui/lib/goal';
import { languagesUnlockedLog } from '../../src/ui/lib/log';
import { buildScript, SLOTS } from '../../src/ui/lib/script';
import { memoryStore, STORAGE_KEYS } from '../../src/ui/storage';
import { makeState } from '../helpers';

const en = createFormatter('en');
const fr = createFormatter('fr');

const source = (lines: ReturnType<typeof buildScript>) =>
    lines.map((line) => '    '.repeat(line.indent) + line.tokens.map((token) => token.text).join(''));

/** Every instruction installed, in the last era. */
const everything = () =>
    makeState({
        upgrades: Object.fromEntries(UPGRADE_IDS.map((id) => [id, 2])),
        skills: { auto_patcher: 1 },
        patch: { era: 10, lifetimeCommits: 5e6 },
    });

describe('language resolution', () => {
    it('follows the native language of the era on Auto', () => {
        expect(resolveLanguage('auto', 1)).toBe('c');
        expect(resolveLanguage('auto', 6)).toBe('go');
        expect(resolveLanguage('auto', 10)).toBe('typescript');
    });

    it('keeps a pinned language of a reached era, the second one included', () => {
        expect(resolveLanguage('fortran', 1)).toBe('fortran');
        expect(resolveLanguage('c', 7)).toBe('c');
    });

    it('falls back to Auto for a language of an era not reached yet', () => {
        expect(resolveLanguage('rust', 3)).toBe('javascript');
        expect(resolveLanguage('lisp', 1)).toBe('c');
    });

    it('lists the two languages of every reached era, and nothing later', () => {
        expect(languageGroups(2).map((group) => group.languages)).toEqual([
            ['c', 'fortran'],
            ['basic', 'asm'],
        ]);
    });

    it('has 20 definitions, two per era, native first', () => {
        expect(CODE_LANGUAGE_IDS).toHaveLength(20);
        for (const era of ERA_IDS) {
            expect(nativeLanguage(era)).toBe(ERAS[era].languages[0]);
        }
        expect(Object.keys(CODE_LANGUAGES).sort()).toEqual([...CODE_LANGUAGE_IDS].sort());
    });
});

describe('GameController code language', () => {
    it('stores the choice outside the save, and only when it persists', () => {
        const storage = memoryStore();
        const game = new GameController({ storage, locale: 'en' });
        expect(game.language).toBe('c');
        game.setCodeLanguage('fortran');
        expect(game.language).toBe('fortran');
        expect(storage.getItem(STORAGE_KEYS.codeLanguage)).toBe('fortran');

        const artboard = new GameController({ storage: memoryStore(), persist: false, locale: 'en' });
        artboard.setCodeLanguage('fortran');
        expect(artboard.language).toBe('fortran');
    });

    it('shows Auto for a pinned language of an era not reached, and keeps the pin', () => {
        const storage = memoryStore({ [STORAGE_KEYS.codeLanguage]: 'rust' });
        const game = new GameController({ storage, locale: 'en' });
        expect(game.codeLanguage).toBe('rust');
        expect(game.language).toBe('c');
        expect(storage.getItem(STORAGE_KEYS.codeLanguage)).toBe('rust');
    });

    it('ignores a stored value that is no language', () => {
        const game = new GameController({ storage: memoryStore({ [STORAGE_KEYS.codeLanguage]: 'cobol' }) });
        expect(game.codeLanguage).toBe('auto');
    });
});

describe('buildScript in every language', () => {
    it.each(CODE_LANGUAGE_IDS)('%s renders a small and a full script with its run line', (id) => {
        const def = CODE_LANGUAGES[id];
        for (const formatter of [en, fr]) {
            for (const state of [makeState(), everything()]) {
                const lines = buildScript(state, formatter, id);
                const run = lines.find((line) => line.runnable);
                expect(run?.upgrade).toBe('manual_run');
                expect(run?.tokens.map((token) => token.text).join('')).toContain(runLine(def, formatter.locale));
            }
        }
    });

    it.each(CODE_LANGUAGE_IDS)('%s shows all 42 instructions in a full script, on their line or folded', (id) => {
        const lines = buildScript(everything(), en, id);
        const tagged = new Set(lines.flatMap((line) => [line.upgrade, ...(line.folds ?? [])]));
        for (const upgrade of UPGRADE_IDS) {
            expect(tagged.has(upgrade), `${id}: ${upgrade}`).toBe(true);
        }
    });

    it.each(CODE_LANGUAGE_IDS)('%s gives every instruction a signature', (id) => {
        for (const upgrade of UPGRADE_IDS) {
            expect(signatureLine(upgrade, CODE_LANGUAGES[id], 'en').length).toBeGreaterThan(0);
        }
    });
});

describe('plan samples', () => {
    const lineOf = (
        id: CodeLanguageId,
        pattern: string,
        state = makeState({ upgrades: { while_loop: 1, if_crit: 1 }, patch: { era: 4, lifetimeCommits: 50 } }),
    ) =>
        source(buildScript(state, en, id))
            .find((line) => line.includes(pattern))
            ?.trim();

    it('C', () => {
        expect(lineOf('c', 'int x')).toBe('int x = 1;');
        expect(lineOf('c', 'randf()')).toContain('if (randf() < luck) gain *= 100;');
        expect(source(buildScript(makeState({ upgrades: { while_loop: 1 } }), en, 'c'))).toContain('while (1) {');
        expect(helloWorld(CODE_LANGUAGES.c, 'en')).toBe('printf("Hello, World\\n");');
        expect(runLine(CODE_LANGUAGES.c, 'en')).toBe('run();');
    });

    it('BASIC numbers its lines and uses REM', () => {
        const lines = source(buildScript(makeState(), en, 'basic'));
        expect(lines[0]).toMatch(/^10 REM MAIN SCRIPT/);
        expect(lines).toContain('20 LET X = 1');
        expect(lines.at(-1)).toMatch(/^RUN : REM /);
        expect(helloWorld(CODE_LANGUAGES.basic, 'en')).toBe('PRINT "HELLO, WORLD"');
    });

    it('BASIC loops back with GOTO to the line number of the loop', () => {
        const lines = source(buildScript(makeState({ upgrades: { while_loop: 1 } }), en, 'basic'));
        const start = lines.find((line) => line.endsWith('REM LOOP'));
        const goto = lines.find((line) => line.includes('GOTO'));
        expect(goto?.endsWith(`GOTO ${start?.split(' ')[0]}`)).toBe(true);
    });

    it('Python', () => {
        expect(lineOf('python', 'x =')).toBe('x = 1');
        expect(source(buildScript(makeState({ upgrades: { while_loop: 1 } }), en, 'python'))).toContain(
            `    time.sleep(${sleepMs(makeState({ upgrades: { while_loop: 1 } })) / 1000})`,
        );
        expect(lineOf('python', 'random()')).toBe('if random() < luck: gain *= 100');
        expect(helloWorld(CODE_LANGUAGES.python, 'en')).toBe('print("Hello, World")');
    });

    it('JavaScript is wrapped in HTML and loops with setInterval', () => {
        const lines = source(buildScript(makeState({ upgrades: { while_loop: 1 } }), en, 'javascript'));
        expect(lines[0]).toBe('<script>');
        expect(lines).toContain('    var x = 1;');
        expect(lines.some((line) => line.includes('setInterval(() => {'))).toBe(true);
        expect(lines.some((line) => line.includes(`}, ${sleepMs(makeState())});`))).toBe(true);
        expect(lines.at(-2)).toContain('run();');
        expect(lines.at(-1)).toBe('</script>');
        expect(helloWorld(CODE_LANGUAGES.javascript, 'en')).toBe('document.write("Hello, World");');
    });

    it('Prompt follows the game language', () => {
        const state = makeState({ upgrades: { if_crit: 1 }, patch: { era: 7, lifetimeCommits: 10_000 } });
        expect(source(buildScript(state, en, 'prompt'))).toContain('Set x to 1.');
        expect(source(buildScript(state, fr, 'prompt'))).toContain('Mets x à 1.');
        expect(source(buildScript(state, fr, 'prompt')).some((line) => line.includes('Avec une chance de'))).toBe(true);
        expect(helloWorld(CODE_LANGUAGES.prompt, 'fr')).toBe('Dis « Hello, World ».');
        expect(runLine(CODE_LANGUAGES.prompt, 'fr')).toBe('Lance.');
        expect(runLine(CODE_LANGUAGES.prompt, 'en')).toBe('Run.');
    });

    it('QASM rotates a qubit for a chance', () => {
        const lines = source(buildScript(makeState({ upgrades: { if_crit: 1 }, patch: { era: 4 } }), en, 'qasm'));
        expect(lines).toContain('    if (measure q) gain *= 100;');
    });

    it('Lisp and Helix', () => {
        expect(helloWorld(CODE_LANGUAGES.lisp, 'en')).toBe('(print "Hello, World")');
        expect(lineOf('lisp', 'defvar')).toBe('(defvar x 1)');
        expect(helloWorld(CODE_LANGUAGES.helix, 'en')).toBe('EXPRESS "Hello, World"');
        expect(lineOf('helix', 'GEN')).toBe('GEN X ATG 1');
        expect(runLine(CODE_LANGUAGES.helix, 'en')).toBe('EXPRESS RUN');
    });

    it('TypeScript, the late-era language', () => {
        expect(lineOf('typescript', 'const x')).toBe('const x: number = 1;');
        expect(helloWorld(CODE_LANGUAGES.typescript, 'en')).toBe("console.log('Hello, World');");
    });
});

describe('signatures', () => {
    it('follow the language, and turn a missing construct into a call in its naming case', () => {
        expect(signatureLine('var_x', CODE_LANGUAGES.c, 'en')).toBe('int x = [niv];');
        expect(signatureLine('var_x', CODE_LANGUAGES.python, 'en')).toBe('x = [niv]');
        expect(signatureLine('goto_loop', CODE_LANGUAGES.c, 'en')).toBe('for (;;)');
        expect(signatureLine('goto_loop', CODE_LANGUAGES.python, 'en')).toBe('while True:');
        expect(signatureLine('goto_loop', CODE_LANGUAGES.lisp, 'en')).toBe('(loop …)');
        expect(signatureLine('goto_loop', CODE_LANGUAGES.basic, 'en')).toBe('GOTO 10');
        expect(signatureLine('gosub', CODE_LANGUAGES.basic, 'en')).toBe('GOSUB 100');
        expect(signatureLine('gosub', CODE_LANGUAGES.python, 'en')).toBe('earn()');
        expect(signatureLine('marquee', CODE_LANGUAGES.python, 'en')).toBe('marquee()');
        expect(signatureLine('marquee', CODE_LANGUAGES.lisp, 'en')).toBe('(marquee)');
        expect(signatureLine('import_lib', CODE_LANGUAGES.c, 'en')).toBe('#include <[pkg].h>');
        expect(signatureLine('import_lib', CODE_LANGUAGES.python, 'en')).toBe('import [pkg]');
        expect(signatureLine('multi_thread', CODE_LANGUAGES.csharp, 'en')).toBe('MultiThread([niv]);');
        expect(signatureLine('multi_thread', CODE_LANGUAGES.python, 'en')).toBe('multi_thread([niv])');
        expect(signatureLine('try_catch', CODE_LANGUAGES.qsharp, 'en')).toBe('TryCatch();');
    });
});

describe('the ending command', () => {
    it('prints Hello, World in the language shown', () => {
        expect(endingCommand('v10.0.0', 'c', 'en')).toBe('git tag v10.0.0 && printf("Hello, World\\n");');
        expect(endingCommand('v10.0.0', 'lisp', 'en')).toBe('git tag v10.0.0 && (print "Hello, World")');
    });
});

describe('disabled instructions and New Game+', () => {
    it('flags the lines of the instruction a 404 disables', () => {
        const state = makeState({ upgrades: { while_loop: 1, sleep_time: 1 }, patch: { era: 1 } });
        state.anomalies.push({
            uid: 1,
            kind: 'not_found',
            target: 'sleep_time',
            spawnedAt: 0,
            expiresAt: null,
        } as never);
        const disabled = buildScript(state, en, 'c').filter((line) => line.disabled);
        expect(disabled.map((line) => line.upgrade)).toEqual(['sleep_time']);
        expect(buildScript(makeState({ upgrades: { while_loop: 1 } }), en, 'c').some((line) => line.disabled)).toBe(
            false,
        );
    });

    it('signs the top of the script with the comment of the language after New Game+', () => {
        const state = makeState({ patch: { ngPlus: 1 } });
        expect(source(buildScript(state, en, 'c'))[0]).toBe('/* v11.0.0 — Hello, World */');
        expect(source(buildScript(state, en, 'basic'))[0]).toBe('10 REM v11.0.0 — Hello, World');
        expect(source(buildScript(makeState(), en, 'c'))[0]).not.toContain('Hello');
    });
});

describe('era unlock announcement', () => {
    it('names the two new languages in both locales', () => {
        const draft = languagesUnlockedLog(6);
        expect(draft.render(en, 'go')).toBe('New code languages: Go, Scala (Settings)');
        expect(draft.render(fr, 'go')).toBe('Nouveaux langages : Go, Scala (Paramètres)');
        expect(languagesUnlockedLog(7).render(en, 'go')).toContain('Prompt (natural language)');
    });
});

describe('BASIC subroutines', () => {
    const state = makeState({
        upgrades: {
            var_x: 12,
            while_loop: 1,
            sleep_time: 5,
            gosub: 2,
            if_crit: 3,
            try_catch: 1,
            var_mult: 2,
            func_compress: 1,
        },
        patch: { era: 4, lifetimeCommits: 50 },
    });
    const listing = source(buildScript(state, en, 'basic')).filter((line) => /^\d+ /.test(line));
    const number = (line: string) => Number(line.split(' ')[0]);
    const textOf = (n: number) => listing.find((line) => number(line) === n)?.replace(/^\d+ /, '');

    it('sends every GOSUB to the first line of a subroutine, not to a RETURN', () => {
        const targets = listing.flatMap((line) => [...line.matchAll(/GOSUB (\d+)/g)].map((m) => Number(m[1])));
        expect(targets.length).toBeGreaterThan(0);
        for (const target of targets) {
            expect(textOf(target)).toBeDefined();
            expect(textOf(target)).not.toBe('RETURN');
        }
    });

    it('never falls through from line 10 into a subroutine body', () => {
        const end = listing.findIndex((line) => line.endsWith(' END'));
        const sub = listing.findIndex((line) => line.includes('REM SUB'));
        expect(end).toBeGreaterThan(-1);
        expect(sub).toBeGreaterThan(end);
        expect(listing.slice(0, end).some((line) => line.endsWith(' RETURN'))).toBe(false);
    });
});

describe('small chances', () => {
    it('keep two significant digits instead of rounding to 0', () => {
        const state = makeState({ upgrades: { quantum_sup: 2 }, patch: { era: 8, lifetimeCommits: 75_000 } });
        const lines = source(buildScript(state, en, 'c'));
        expect(lines.some((line) => line.includes('superposition(0.0004)'))).toBe(true);
    });
});

describe('instructions written where they act', () => {
    const state = makeState({
        upgrades: {
            while_loop: 1,
            cloud_workers: 12,
            data_read: 7,
            html_page: 20,
            marquee: 3,
            qubit_gate: 1,
            entangle: 8,
        },
        patch: { era: 8, lifetimeCommits: 75_000 },
    });
    const built = buildScript(state, en, 'python');
    const lines = source(built);
    const indexOf = (text: string) => lines.findIndex((line) => line.trim().startsWith(text));

    it('multiplies the gain inside earn(), runs speed-ups in the loop and starts jobs before it', () => {
        const earn = indexOf('def earn():');
        const loop = indexOf('while True:');
        expect(indexOf('gain *= qubit_gate(1)')).toBeGreaterThan(earn);
        expect(indexOf('gain *= qubit_gate(1)')).toBeLessThan(loop);
        expect(indexOf('entangle(8)')).toBeLessThan(loop);
        expect(lines[indexOf('entangle(8)')]?.startsWith(' ')).toBe(false);
    });

    it('folds each past era into one call per slot, which stands for its instructions', () => {
        const earn = indexOf('def earn():');
        const loop = indexOf('while True:');
        expect(indexOf('gain *= cloud_boost()')).toBeGreaterThan(earn);
        expect(indexOf('micro_speed()')).toBeGreaterThan(loop);
        expect(indexOf('web_jobs()')).toBeLessThan(loop);
        expect(built[indexOf('web_jobs()')]?.folds).toEqual(['html_page', 'marquee']);
        expect(lines.some((line) => line.includes('html_page'))).toBe(false);
    });

    it('greys a folded call when a 404 disables one of its instructions', () => {
        const broken = makeState({
            upgrades: { while_loop: 1, html_page: 20, marquee: 3 },
            patch: { era: 8, lifetimeCommits: 75_000 },
        });
        broken.anomalies.push({ uid: 1, kind: 'not_found', target: 'marquee', spawnedAt: 0, expiresAt: null } as never);
        const jobs = buildScript(broken, en, 'python').find((line) => line.folds?.includes('marquee'));
        expect(jobs?.disabled).toBe(true);
    });

    it('pays the quantum jackpot Grover raised, not a fixed 1000', () => {
        const quantum = makeState({
            upgrades: { while_loop: 1, quantum_sup: 1, grover: 2 },
            patch: { era: 8, lifetimeCommits: 75_000 },
        });
        const text = source(buildScript(quantum, en, 'python'));
        expect(text.some((line) => line.trim() === 'jackpot = grover(2)')).toBe(true);
        expect(text.some((line) => line.trim().endsWith('gain *= jackpot'))).toBe(true);
        expect(text.some((line) => line.includes('1000'))).toBe(false);
    });
});

describe('library file', () => {
    const library = (state: ReturnType<typeof makeState>, id: CodeLanguageId) => buildFile(state, en, id, 'library');

    it.each(CODE_LANGUAGE_IDS)('%s defines every call of the main script, folded or inline', (id) => {
        const state = everything();
        const main = buildScript(state, en, id);
        const defined = library(state, id);
        for (const line of main.filter((item) => item.folds)) {
            expect(
                defined.some((item) => item.folds?.join() === line.folds?.join()),
                `${id}: ${line.folds}`,
            ).toBe(true);
        }
        for (const upgrade of new Set(main.map((line) => line.upgrade))) {
            if (upgrade && SLOTS[upgrade]) {
                expect(
                    defined.some((item) => item.upgrade === upgrade),
                    `${id}: ${upgrade}`,
                ).toBe(true);
            }
        }
    });

    it('writes each formula with its constants and the live multiplier', () => {
        const state = makeState({ upgrades: { cloud_workers: 12 }, patch: { era: 6, lifetimeCommits: 1e4 } });
        const text = source(library(state, 'python'));
        expect(text).toContain('def spawn_workers(level):');
        expect(text).toContain('    return 1 + 0.02 * level # x1.24');
    });

    it('writes the live multiplier with the decimals of the language', () => {
        const state = makeState({ upgrades: { cloud_workers: 12 }, patch: { era: 6, lifetimeCommits: 1e4 } });
        const text = source(buildFile(state, fr, 'prompt', 'library'));
        expect(text.some((line) => line.includes('x1,24'))).toBe(true);
        expect(text.some((line) => line.includes('x1.24'))).toBe(false);
    });

    it('keeps a sum together where a language expands *= into name * value', () => {
        const state = makeState({ upgrades: { data_read: 3 }, patch: { era: 2, lifetimeCommits: 10 } });
        expect(
            source(library(state, 'basic')).some((line) => line.includes('LET SPEED = SPEED * (1 + 0.05 * LEVEL)')),
        ).toBe(true);
        expect(
            source(library(state, 'fortran')).some((line) => line.includes('SPEED = SPEED * (1 + 0.05 * LEVEL)')),
        ).toBe(true);
    });

    it('says so while nothing is defined yet', () => {
        const text = source(library(makeState(), 'c'));
        expect(text.some((line) => line.includes('Nothing here yet'))).toBe(true);
    });
});

describe('manifest file', () => {
    const state = () => {
        const game = makeState({ skills: { jit_compiler: 3 }, patch: { era: 6, lifetimeCommits: 1e4 } });
        game.rewrites.crit_base = 2;
        return game;
    };
    const manifest = (id: CodeLanguageId, game = state()) => source(buildFile(game, en, id, 'manifest'));

    it.each(CODE_LANGUAGE_IDS)('%s writes its manifest file with the skills and the gameData constants', (id) => {
        expect(FORMATS[CODE_LANGUAGES[id].files.manifest], CODE_LANGUAGES[id].files.manifest).toBeDefined();
        const text = manifest(id).join('\n');
        expect(text).toMatch(/jit.?compiler/i);
        expect(text).toMatch(/crit.?base\D{0,12}200/i);
    });

    it.each(['qasm', 'synapse', 'typescript'] as const)('%s writes JSON that parses', (id) => {
        const parsed = JSON.parse(manifest(id).join('\n'));
        expect(parsed.skills.jit_compiler).toBe(3);
        expect(parsed.gameData.crit_base).toBe(200);
    });

    it('opens the file with what its format needs first', () => {
        expect(manifest('java')[0]).toBe('<?xml version="1.0"?>');
        expect(manifest('fortran')[0]?.startsWith('//ARCHITCT JOB')).toBe(true);
    });

    it('says so while no skill is bought', () => {
        expect(manifest('python', makeState()).some((line) => line.includes('none yet'))).toBe(true);
    });
});

describe('live data file', () => {
    const data = (id: CodeLanguageId, game: ReturnType<typeof makeState>) => source(buildFile(game, en, id, 'data'));
    const busy = () => {
        const game = makeState({ upgrades: { while_loop: 1, html_page: 2 }, patch: { era: 3, time: 100 } });
        game.visitors = 40;
        game.anomalies.push({
            uid: 1,
            kind: 'not_found',
            spawnedAt: 90,
            expiresAt: 130,
            autoPatchAt: null,
            lockedSlots: 0,
        });
        game.buffs.push({ kind: 'bookmark', expiresAt: 110 });
        return game;
    };

    it.each(CODE_LANGUAGE_IDS)('%s writes its data file with the run and the alerts', (id) => {
        expect(FORMATS[CODE_LANGUAGES[id].files.data], CODE_LANGUAGES[id].files.data).toBeDefined();
        const text = data(id, busy()).join('\n');
        expect(text).toContain('00:01:40');
        expect(text).toMatch(/not.?found/i);
        expect(text).toContain('30s');
        expect(text).toMatch(/bookmark/i);
    });

    it.each(['rust', 'qsharp', 'typescript'] as const)('%s writes JSON that parses', (id) => {
        const parsed = JSON.parse(data(id, busy()).join('\n'));
        expect(parsed.resources.visitors).toBe(40);
        expect(parsed.alerts.bookmark).toBe('10s');
    });

    it('shows a resource only once its instruction is installed, and says when all is clear', () => {
        const text = data('python', makeState({ patch: { era: 3 } }));
        expect(text.some((line) => line.includes('visitors'))).toBe(false);
        expect(text.some((line) => line.includes('stars'))).toBe(false);
        expect(text.some((line) => line.includes('all clear'))).toBe(true);
    });
});
