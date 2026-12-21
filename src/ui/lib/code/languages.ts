import type { CodeLanguageId } from '../../../core/types';
import type { ConstructOf, Value } from './constructs';
import {
    asCall,
    block,
    braceRenderer,
    conditionOf,
    isFloatDeclaration,
    line,
    nest,
    percentText,
    seconds,
} from './syntax';
import type { CodeLanguage, Line, RenderContext } from './types';

const words = (text: string): ReadonlySet<string> => new Set(text.split(/\s+/).filter(Boolean));

const args = (call: ConstructOf<'call'>, x: RenderContext): string => call.args.map((arg) => x.value(arg)).join(', ');
const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);
const numeric = (value: Value): boolean => typeof value === 'number';
const typed = (params: string[], write: (param: string) => string): string => params.map(write).join(', ');
const paramList = (t: ConstructOf<'function'>, x: RenderContext): string[] =>
    (t.params ?? []).map((param) => x.variable(param));

//#region Brace languages

/** `[ms]` stays a placeholder; a number of milliseconds becomes `500_000` microseconds for Perl. */
const microseconds = (ms: number | string): string =>
    typeof ms === 'number' ? String(ms * 1000).replace(/\B(?=(\d{3})+(?!\d))/g, '_') : `${ms} * 1000`;

const c: CodeLanguage = {
    id: 'c',
    name: 'C',
    files: { main: 'main.c', library: 'utils.h', manifest: 'Makefile', data: 'core.dump', stdout: 'stdout.log' },
    comment: { open: '/*', close: '*/' },
    naming: 'snake',
    lineNumbers: false,
    run: 'run();',
    keywords: words('int double void while for if else return include'),
    render: braceRenderer({
        semi: ';',
        decl: (n, v, d) => `${isFloatDeclaration(d) ? 'double' : 'int'} ${n} = ${v}`,
        func: (n, p, r) => `${r ? 'double' : 'void'} ${n}(${typed(p, (a) => `int ${a}`)})`,
        loop: 'while (1)',
        gotoLoop: 'for (;;)',
        counted: (t) => `for (int i = 0; i < ${t}; i++)`,
        sleep: (ms) => `sleep_ms(${ms})`,
        import: (pkg) => `#include <${pkg}.h>`,
        print: (t) => `printf("${t}\\n")`,
        chance: (p) => `randf() < ${p}`,
        tryHead: 'if (setjmp(env) == 0) {',
        tryFoot: (h) => `} else { ${h} }`,
    }),
};

const java: CodeLanguage = {
    id: 'java',
    name: 'Java',
    files: { main: 'Main.java', library: 'Utils.java', manifest: 'build.xml', data: 'app.log', stdout: 'stdout.log' },
    comment: { open: '//' },
    naming: 'camel',
    lineNumbers: false,
    run: 'run();',
    keywords: words('int double void static while for if try catch import new return true false Exception'),
    render: braceRenderer({
        semi: ';',
        decl: (n, v, d) => `${isFloatDeclaration(d) ? 'double' : 'int'} ${n} = ${v}`,
        func: (n, p, r) => `static ${r ? 'double' : 'void'} ${n}(${typed(p, (a) => `int ${a}`)})`,
        loop: 'while (true)',
        counted: (t) => `for (int i = 0; i < ${t}; i++)`,
        sleep: (ms) => `Thread.sleep(${ms})`,
        import: (pkg) => `import ${pkg};`,
        print: (t) => `System.out.println("${t}")`,
        chance: (p) => `Math.random() < ${p}`,
        tryFoot: (h) => `} catch (Exception e) { ${h} }`,
    }),
};

const csharp: CodeLanguage = {
    id: 'csharp',
    name: 'C#',
    files: { main: 'Program.cs', library: 'Utils.cs', manifest: 'App.csproj', data: 'trace.log', stdout: 'stdout.log' },
    comment: { open: '//' },
    naming: 'pascal',
    variableNaming: 'camel',
    lineNumbers: false,
    run: 'Run();',
    keywords: words('var static void int double while for if try catch using new return true false Exception'),
    render: braceRenderer({
        semi: ';',
        decl: (n, v) => `var ${n} = ${v}`,
        func: (n, p, r) => `static ${r ? 'double' : 'void'} ${n}(${typed(p, (a) => `int ${a}`)})`,
        loop: 'while (true)',
        counted: (t) => `for (var i = 0; i < ${t}; i++)`,
        sleep: (ms) => `Thread.Sleep(${ms})`,
        import: (pkg) => `using ${pkg};`,
        print: (t) => `Console.WriteLine("${t}")`,
        chance: (p) => `rng.NextDouble() < ${p}`,
        tryFoot: (h) => `} catch (Exception e) { ${h} }`,
    }),
};

const javascript: CodeLanguage = {
    id: 'javascript',
    name: 'JavaScript',
    files: {
        main: 'index.html',
        library: 'script.js',
        manifest: 'style.css',
        data: 'guestbook.txt',
        stdout: 'stdout.log',
    },
    comment: { open: '//' },
    naming: 'camel',
    lineNumbers: false,
    run: 'run();',
    keywords: words('var function while for if try catch import from await return true false'),
    render: braceRenderer({
        semi: ';',
        decl: (n, v) => `var ${n} = ${v}`,
        func: (n, p) => `function ${n}(${p.join(', ')})`,
        loop: 'while (true)',
        counted: (t) => `for (var i = 0; i < ${t}; i++)`,
        sleep: (ms) => `await sleep(${ms})`,
        import: (pkg) => `import ${pkg} from '${pkg}';`,
        print: (t) => `document.write("${t}")`,
        chance: (p) => `Math.random() < ${p}`,
        hoistSleep: { head: 'setInterval(() => {', foot: (ms) => `}, ${ms});` },
    }),
    // The Web 1.0 editor shows the script as an HTML page.
    finalize: (lines, role) => (role === 'main' ? [line('<script>'), ...nest(lines), line('</script>')] : lines),
};

const perl: CodeLanguage = {
    id: 'perl',
    name: 'Perl',
    files: { main: 'form.pl', library: 'counter.cgi', manifest: '.htaccess', data: 'access.log', stdout: 'stdout.log' },
    comment: { open: '#' },
    naming: 'snake',
    sigil: '$',
    lineNumbers: false,
    run: 'run();',
    keywords: words('my sub while for foreach if eval use print return'),
    render: braceRenderer({
        semi: ';',
        decl: (n, v) => `my ${n} = ${v}`,
        func: (n, p) => `sub ${n}${p.length ? `(${p.join(', ')})` : ''}`,
        loop: 'while (1)',
        counted: (t) => `for my $i (1..${t})`,
        sleep: (ms) => `usleep(${microseconds(ms)})`,
        import: (pkg) => `use ${pkg};`,
        print: (t) => `print "${t}\\n"`,
        chance: (p) => `rand() < ${p}`,
        postfixIf: true,
        braceBody: true,
        tryHead: 'eval {',
        tryFoot: () => '}; patch($@) if $@;',
    }),
};

const go: CodeLanguage = (() => {
    const base = braceRenderer({
        semi: '',
        decl: (n, v) => `${n} := ${v}`,
        func: (n, p, r) => `func ${n}(${typed(p, (a) => `${a} int`)})${r ? ' float64' : ''}`,
        loop: 'for',
        counted: (t) => `for i := 0; i < ${t}; i++`,
        sleep: (ms) => `time.Sleep(${ms} * time.Millisecond)`,
        import: (pkg) => `import "${pkg}"`,
        print: (t) => `fmt.Println("${t}")`,
        chance: (p) => `rand.Float64() < ${p}`,
        bareIf: true,
    });
    return {
        id: 'go',
        name: 'Go',
        files: { main: 'main.go', library: 'utils.go', manifest: 'go.mod', data: 'metrics.prom', stdout: 'stdout.log' },
        comment: { open: '//' },
        naming: 'camel',
        lineNumbers: false,
        run: 'run()',
        keywords: words('func for if import range return defer recover nil int float64'),
        render: {
            ...base,
            // Go has no try: recover() in a deferred function plays that part.
            trycatch: (t, x) => [
                line(`defer func() { if e := recover(); e != nil { ${x.inline(t.handler)} } }()`),
                ...x.render(t.body),
            ],
        },
    };
})();

const scala: CodeLanguage = {
    id: 'scala',
    name: 'Scala',
    files: {
        main: 'Main.scala',
        library: 'Utils.scala',
        manifest: 'build.sbt',
        data: 'events.jsonl',
        stdout: 'stdout.log',
    },
    comment: { open: '//' },
    naming: 'camel',
    lineNumbers: false,
    run: 'run()',
    keywords: words('var val def while for if try catch import case new Unit Int Double true false Exception return'),
    render: braceRenderer({
        semi: '',
        decl: (n, v) => `var ${n} = ${v}`,
        func: (n, p, r) => `def ${n}(${typed(p, (a) => `${a}: Int`)}): ${r ? 'Double' : 'Unit'}`,
        loop: 'while (true)',
        counted: (t) => `for (i <- 0 until ${t})`,
        sleep: (ms) => `Thread.sleep(${ms})`,
        import: (pkg) => `import ${pkg}._`,
        print: (t) => `println("${t}")`,
        chance: (p) => `Random.nextDouble() < ${p}`,
        tryFoot: (h) => `} catch { case e: Exception => ${h} }`,
    }),
};

const rust: CodeLanguage = {
    id: 'rust',
    name: 'Rust',
    files: { main: 'main.rs', library: 'lib.rs', manifest: 'Cargo.toml', data: 'telemetry.json', stdout: 'stdout.log' },
    comment: { open: '//' },
    naming: 'snake',
    lineNumbers: false,
    run: 'run();',
    keywords: words('let mut fn loop while for in if let use Err Ok return u32 f64'),
    render: braceRenderer({
        semi: ';',
        decl: (n, v) => `let mut ${n} = ${v}`,
        // Rust does not multiply a float by an integer.
        assign: (n, op, v) => `${n} ${op} ${/^\d+$/.test(v) ? `${v}.0` : v}`,
        func: (n, p, r) => `fn ${n}(${typed(p, (a) => `${a}: u32`)})${r ? ' -> f64' : ''}`,
        loop: 'loop',
        counted: (t) => `for _ in 0..${t}`,
        sleep: (ms) => `sleep(Duration::from_millis(${ms}))`,
        import: (pkg) => `use ${pkg};`,
        print: (t) => `println!("${t}")`,
        chance: (p) => `rng.gen::<f64>() < ${p}`,
        bareIf: true,
        tryHead: 'if let Err(e) = catch_unwind(|| {',
        tryFoot: (h) => `}) { ${h} }`,
    }),
};

const typescript: CodeLanguage = {
    id: 'typescript',
    name: 'TypeScript',
    files: {
        main: 'game.ts',
        library: 'formulas.ts',
        manifest: 'gameData.json',
        data: 'telemetry.json',
        stdout: 'stdout.log',
    },
    comment: { open: '//' },
    naming: 'camel',
    lineNumbers: false,
    run: 'run();',
    keywords: words('const let function while for if try catch import from await number return true false'),
    render: braceRenderer({
        semi: ';',
        decl: (n, v) => `${n === 'gain' ? 'let' : 'const'} ${n}: number = ${v}`,
        func: (n, p, r) => `function ${n}(${typed(p, (a) => `${a}: number`)})${r ? ': number' : ''}`,
        loop: 'while (true)',
        counted: (t) => `for (let i = 0; i < ${t}; i++)`,
        sleep: (ms) => `await sleep(${ms})`,
        import: (pkg) => `import { ${pkg} } from '${pkg}';`,
        print: (t) => `console.log('${t}')`,
        chance: (p) => `rng() < ${p}`,
    }),
};

const qsharp: CodeLanguage = (() => {
    const base = braceRenderer({
        semi: ';',
        decl: (n, v) => `mutable ${n} = ${v}`,
        assign: (n, op, v) => `set ${n} ${op} ${v}`,
        func: (n, p, r) => `operation ${n}(${typed(p, (a) => `${a} : Int`)}) : ${r ? 'Double' : 'Unit'}`,
        loop: 'repeat',
        loopFoot: '} until false;',
        counted: (t) => `for i in 1..${t}`,
        sleep: (ms) => `Wait(${ms})`,
        import: (pkg) => `open ${pkg};`,
        print: (t) => `Message("${t}")`,
        chance: (p) => `DrawRandomDouble(0.0, 1.0) < ${p}`,
        bareIf: true,
    });
    return {
        id: 'qsharp',
        name: 'Q#',
        files: {
            main: 'Main.qs',
            library: 'Operations.qs',
            manifest: 'project.qsproj',
            data: 'results.json',
            stdout: 'stdout.log',
        },
        comment: { open: '//' },
        naming: 'pascal',
        variableNaming: 'camel',
        lineNumbers: false,
        run: 'Run();',
        keywords: words('mutable set operation repeat until for in if open Unit Int Double false true return'),
        render: { ...base, trycatch: (t, x) => asCall(t, 'try catch', x, (n) => `${n}();`) },
    };
})();

const qasm: CodeLanguage = (() => {
    const base = braceRenderer({
        semi: ';',
        decl: (n, v, d) => `const ${isFloatDeclaration(d) ? 'float' : 'int'} ${n} = ${v}`,
        func: (n, p, r) => `def ${n}(${typed(p, (a) => `int ${a}`)})${r ? ' -> float' : ''}`,
        loop: 'while (true)',
        counted: (t) => `for int i in [0:${t - 1}]`,
        sleep: (ms) => `delay[${ms}ms] q`,
        import: (pkg) => `include "${pkg}.inc";`,
        print: (t) => `output "${t}"`,
        chance: (p) => p,
    });
    return {
        id: 'qasm',
        name: 'QASM',
        files: {
            main: 'circuit.qasm',
            library: 'gates.inc',
            manifest: 'backend.json',
            data: 'shots.csv',
            stdout: 'stdout.log',
        },
        comment: { open: '//' },
        naming: 'snake',
        lineNumbers: false,
        run: 'run q;',
        keywords: words('const int float def while for in if include output rx measure delay return'),
        render: {
            ...base,
            // A chance is a rotation of the qubit followed by a measurement, not a random number.
            if: (t, x) => {
                const then = t.effect ? ` ${x.inline(t.effect)}` : '';
                if ('chance' in t.condition) {
                    const p = t.condition.chance;
                    const angle = numeric(p)
                        ? String(Number((2 * Math.asin(Math.sqrt(p as number))).toFixed(2)))
                        : `theta(${x.value(p)})`;
                    return [line(`rx(${angle}) q;`), line(`if (measure q)${then}`)];
                }
                return [line(`if (${conditionOf(t, x, (p) => p)})${then}`)];
            },
            trycatch: (t, x) => asCall(t, 'try catch', x, (n) => `${n}();`),
        },
    };
})();

//#endregion
//#region Line-oriented languages

const fortran: CodeLanguage = {
    id: 'fortran',
    name: 'Fortran',
    files: { main: 'MAIN.F', library: 'UTILS.F', manifest: 'JOB.JCL', data: 'SYSOUT.LST', stdout: 'STDOUT.LOG' },
    comment: { open: '!' },
    naming: 'upper',
    lineNumbers: false,
    run: 'CALL RUN()',
    keywords: words('INTEGER REAL CALL SUBROUTINE FUNCTION RESULT END DO IF THEN PRINT USE'),
    render: {
        comment: (t, x) => [line(x.comment(t.text))],
        blank: () => [line('')],
        declaration: (t, x) => [
            line(`${isFloatDeclaration(t) ? 'REAL' : 'INTEGER'} :: ${x.variable(t.name)} = ${x.value(t.value)}`),
        ],
        assignment: (t, x) => {
            const name = x.variable(t.name);
            return [
                line(
                    t.op === '='
                        ? `${name} = ${x.value(t.value)}`
                        : `${name} = ${name} ${t.op[0]} ${x.operand(t.value)}`,
                ),
            ];
        },
        call: (t, x) => [line(`CALL ${x.name(t.name)}(${args(t, x)})`)],
        function: (t, x) => {
            const params = paramList(t, x);
            const list = params.length ? `(${params.join(', ')})` : '';
            const name = x.name(t.name);
            return t.returns
                ? block(`REAL FUNCTION ${name}${list || '()'} RESULT(R)`, x.render(t.body), `END FUNCTION ${name}`)
                : block(`SUBROUTINE ${name}${list}`, x.render(t.body), `END SUBROUTINE ${name}`);
        },
        // A Fortran function answers through its RESULT variable.
        return: (t, x) => [line(`R = ${x.value(t.value)}`)],
        loop: (t, x) => block('DO', x.render(t.body), 'END DO'),
        counted: (t, x) => block(`DO I = 1, ${t.times}`, x.render(t.body), 'END DO'),
        sleep: (t) => [line(`CALL SLEEP_MS(${t.ms})`)],
        if: (t, x) => {
            const cond = conditionOf(t, x, (p) => `RAND() < ${p}`);
            return [line(`IF (${cond})${t.effect ? ` ${x.inline(t.effect)}` : ''}`)];
        },
        trycatch: (t, x) => asCall(t, 'try catch', x, (n) => `CALL ${n}()`),
        import: (t) => [line(`USE ${t.pkg.toUpperCase()}`)],
        print: (t) => [line(`PRINT *, '${t.text}'`)],
    },
};

const basicCall = (t: ConstructOf<'call'>, x: RenderContext): string => {
    switch (t.name) {
        case 'earn':
            return 'GOSUB @earn';
        case 'poke':
            return `POKE ${t.args.map((arg) => x.value(arg)).join(',')}`;
        case 'read data':
            return 'READ DATA';
        default:
            return `CALL ${x.name(t.name)}${t.args.length ? `(${args(t, x)})` : ''}`;
    }
};

const basic: CodeLanguage = {
    id: 'basic',
    name: 'BASIC',
    files: {
        main: 'PROGRAM.BAS',
        library: 'DATA.BAS',
        manifest: 'CONFIG.SYS',
        data: 'SCORES.DAT',
        stdout: 'STDOUT.LOG',
    },
    comment: { open: 'REM', inline: ': REM' },
    naming: 'upper',
    lineNumbers: true,
    run: 'RUN',
    keywords: words('REM LET GOSUB GOTO FOR TO NEXT IF THEN RETURN PRINT POKE READ DATA ON ERROR CALL LOAD DEF FN RUN'),
    callValue: (name, args) => `FN ${name}(${args.join(', ')})`,
    render: {
        comment: (t, x) => [line(x.comment(t.text))],
        blank: () => [line('')],
        declaration: (t, x) => [line(`LET ${x.variable(t.name)} = ${x.value(t.value)}`)],
        assignment: (t, x) => {
            const name = x.variable(t.name);
            return [
                line(`LET ${name} = ${t.op === '=' ? x.value(t.value) : `${name} ${t.op[0]} ${x.operand(t.value)}`}`),
            ];
        },
        call: (t, x) => [line(basicCall(t, x))],
        function: (t, x) => {
            const params = paramList(t, x);
            const list = params.length ? `(${params.join(', ')})` : '';
            const only = t.body[0];
            // A one-line function is a DEF FN, the only functions that answer a value in BASIC.
            if (t.returns && t.body.length === 1 && only?.kind === 'return') {
                return [line(`DEF FN ${x.name(t.name)}${list || '()'} = ${x.value(only.value)}`)];
            }
            return [
                { ...line(`REM SUB ${x.name(t.name)}${list}`), label: t.name },
                ...x.render(t.body),
                line('RETURN'),
            ];
        },
        return: (t, x) => [line(`LET R = ${x.value(t.value)}`)],
        loop: (t, x) => [{ ...line('REM LOOP'), label: 'loop' }, ...x.render(t.body), line('GOTO @loop')],
        counted: (t, x) => [line(`FOR I = 1 TO ${t.times}`), ...x.render(t.body), line('NEXT I')],
        sleep: (t) => [line(`FOR D = 1 TO ${t.ms} : NEXT D`)],
        if: (t, x) => {
            const cond = conditionOf(t, x, (p) => `RND(1) < ${p}`);
            return [line(`IF ${cond} THEN${t.effect ? ` ${x.inline(t.effect)}` : ''}`)];
        },
        trycatch: (t, x) => [
            line('ON ERROR GOSUB @handler'),
            ...x.render(t.body),
            { ...line(x.inline(t.handler)), label: 'handler' },
        ],
        import: (t) => [line(`LOAD "${t.pkg.toUpperCase()}"`)],
        print: (t) => [line(`PRINT "${t.text.toUpperCase()}"`)],
    },
    // Numbered lines in steps of ten, as the family TV showed them; no blank lines in a BASIC listing.
    finalize: (lines, role) => {
        // Classic layout: the main program first, ending on END, and the subroutines after it, so that
        // no subroutine body is reached by falling through and every GOSUB lands on its first line.
        // The other files hold only definitions, numbered in order.
        const main = lines.filter((item) => item.text !== '');
        const subroutines: Line[] = [];
        const program: Line[] = [];
        let inSub = false;
        for (const item of main) {
            if (item.label && item.text.startsWith('REM SUB')) {
                inSub = true;
            }
            if (!item.runnable) {
                (inSub ? subroutines : program).push(item);
            }
            if (inSub && item.text === 'RETURN') {
                inSub = false;
            }
        }
        const listing =
            role === 'main' && subroutines.length
                ? [...program, line('END'), ...subroutines, ...main.filter((item) => item.runnable)]
                : main;
        const numbers = new Map<string, number>();
        listing.forEach((item, index) => {
            if (item.label) {
                numbers.set(item.label, (index + 1) * 10);
            }
        });
        return listing.map((item, index) => {
            const text = item.text.replace(/@(\w+)/g, (_, label: string) => String(numbers.get(label) ?? 10));
            return { ...item, indent: 0, text: item.runnable ? text : `${(index + 1) * 10} ${text}` };
        });
    },
};

const asmValue = (value: Value, x: RenderContext): string => (numeric(value) ? `#${value}` : x.value(value));

const asm: CodeLanguage = {
    id: 'asm',
    name: 'Assembly',
    files: { main: 'MAIN.ASM', library: 'MACROS.INC', manifest: 'LINK.CFG', data: 'MEMDUMP.HEX', stdout: 'STDOUT.LOG' },
    comment: { open: ';' },
    naming: 'upper',
    lineNumbers: false,
    run: 'JSR RUN',
    keywords: words('LDA LDX LDY STA ADC CLC JSR RTS JMP CMP BCS BNE BEQ DEX SEI'),
    render: {
        comment: (t, x) => [line(x.comment(t.text))],
        blank: () => [line('')],
        declaration: (t, x) => [line(`${x.variable(t.name)}: .BYTE ${x.value(t.value)}`)],
        assignment: (t, x) => {
            const name = x.variable(t.name);
            switch (t.op) {
                case '=':
                    return [line(`LDA ${asmValue(t.value, x)}`), line(`STA ${name}`)];
                case '+=':
                    return [line(`LDA ${name}`), line(`ADC ${asmValue(t.value, x)}`), line(`STA ${name}`)];
                case '*=':
                    return [
                        line(`LDA ${name}`),
                        line(`LDX ${asmValue(t.value, x)}`),
                        line('JSR MUL'),
                        line(`STA ${name}`),
                    ];
            }
        },
        call: (t, x) => [line(`JSR ${x.name(t.name)}${t.args.length ? ` ; ${args(t, x)}` : ''}`)],
        function: (t, x) => {
            const params = paramList(t, x);
            const head = `${x.name(t.name)}:${params.length ? ` ; ${params.join(', ')}` : ''}`;
            return [line(head), ...nest(x.render(t.body)), line('RTS')];
        },
        // The accumulator carries the answer back to the caller.
        return: (t, x) => [line(`LDA ${asmValue(t.value, x)}`)],
        loop: (t, x) => [line('LOOP:'), ...nest(x.render(t.body)), line('JMP LOOP')],
        counted: (t, x) => [
            line(`LDX #${t.times}`),
            line('AGAIN:'),
            ...nest(x.render(t.body)),
            line('DEX'),
            line('BNE AGAIN'),
        ],
        sleep: (t) => [line(`LDY #${t.ms}`), line('JSR WAIT')],
        if: (t, x) => {
            const head =
                'chance' in t.condition
                    ? [
                          line('JSR RAND'),
                          line(
                              `CMP #${numeric(t.condition.chance) ? Math.round((t.condition.chance as number) * 255) : x.value(t.condition.chance)}`,
                          ),
                          line('BCS SKIP'),
                      ]
                    : [line(`JSR ${x.name(t.condition.test)}`), line('BEQ SKIP')];
            return t.effect ? [...head, ...nest(x.render([t.effect])), line('SKIP:')] : head;
        },
        trycatch: (t, x) => [line('JSR TRY'), ...x.render(t.body), line('JSR CATCH'), ...x.render([t.handler])],
        import: (t) => [line(`.INCLUDE "${t.pkg.toUpperCase()}.INC"`)],
        print: (t) => [line(`JSR PRINT ; "${t.text.toUpperCase()}"`)],
    },
};

const python: CodeLanguage = {
    id: 'python',
    name: 'Python',
    files: {
        main: 'main.py',
        library: 'utils.py',
        manifest: 'requirements.txt',
        data: 'stats.csv',
        stdout: 'stdout.log',
    },
    comment: { open: '#' },
    naming: 'snake',
    lineNumbers: false,
    run: 'run()',
    keywords: words('def while for in if try except import as True False pass return'),
    render: {
        comment: (t, x) => [line(x.comment(t.text))],
        blank: () => [line('')],
        declaration: (t, x) => [line(`${x.variable(t.name)} = ${x.value(t.value)}`)],
        assignment: (t, x) => [line(`${x.variable(t.name)} ${t.op} ${x.value(t.value)}`)],
        call: (t, x) => [line(`${x.name(t.name)}(${args(t, x)})`)],
        function: (t, x) => [line(`def ${x.name(t.name)}(${paramList(t, x).join(', ')}):`), ...nest(x.render(t.body))],
        return: (t, x) => [line(`return ${x.value(t.value)}`)],
        loop: (t, x) => [line('while True:'), ...nest(x.render(t.body))],
        counted: (t, x) => {
            const body = x.render(t.body);
            const head = `for _ in range(${t.times}):`;
            const only = body[0];
            return body.length === 1 && only ? [line(`${head} ${only.text}`)] : [line(head), ...nest(body)];
        },
        sleep: (t) => [line(`time.sleep(${seconds(t.ms)})`)],
        if: (t, x) => {
            const cond = conditionOf(t, x, (p) => `random() < ${p}`);
            return [line(t.effect ? `if ${cond}: ${x.inline(t.effect)}` : `if ${cond}:`)];
        },
        trycatch: (t, x) => [
            line('try:'),
            ...nest(x.render(t.body)),
            line('except Exception as e:'),
            line(x.inline(t.handler), 1),
        ],
        import: (t) => [line(`import ${t.pkg}`)],
        print: (t) => [line(`print("${t.text}")`)],
    },
};

const ruby: CodeLanguage = {
    id: 'ruby',
    name: 'Ruby',
    files: { main: 'main.rb', library: 'utils.rb', manifest: 'Gemfile', data: 'production.log', stdout: 'stdout.log' },
    comment: { open: '#' },
    naming: 'snake',
    lineNumbers: false,
    run: 'run',
    keywords: words('def end loop do times if begin rescue require puts return'),
    render: {
        comment: (t, x) => [line(x.comment(t.text))],
        blank: () => [line('')],
        declaration: (t, x) => [line(`${x.variable(t.name)} = ${x.value(t.value)}`)],
        assignment: (t, x) => [line(`${x.variable(t.name)} ${t.op} ${x.value(t.value)}`)],
        call: (t, x) => [line(t.args.length ? `${x.name(t.name)}(${args(t, x)})` : x.name(t.name))],
        function: (t, x) => {
            const params = paramList(t, x);
            return block(
                `def ${x.name(t.name)}${params.length ? `(${params.join(', ')})` : ''}`,
                x.render(t.body),
                'end',
            );
        },
        return: (t, x) => [line(`return ${x.value(t.value)}`)],
        loop: (t, x) => block('loop do', x.render(t.body), 'end'),
        counted: (t, x) => {
            const body = x.render(t.body);
            const only = body[0];
            return body.length === 1 && only
                ? [line(`${t.times}.times { ${only.text} }`)]
                : block(`${t.times}.times do`, body, 'end');
        },
        sleep: (t) => [line(`sleep ${seconds(t.ms)}`)],
        if: (t, x) => {
            const cond = conditionOf(t, x, (p) => `rand < ${p}`);
            return [line(t.effect ? `${x.inline(t.effect)} if ${cond}` : `if ${cond}`)];
        },
        trycatch: (t, x) => [
            line('begin'),
            ...nest(x.render(t.body)),
            line('rescue => e'),
            line(x.inline(t.handler), 1),
            line('end'),
        ],
        import: (t) => [line(`require '${t.pkg}'`)],
        print: (t) => [line(`puts "${t.text}"`)],
    },
};

//#endregion
//#region Prompt

const say = (x: RenderContext, en: string, fr: string): string => (x.locale === 'fr' ? fr : en);

const prompt: CodeLanguage = {
    id: 'prompt',
    name: 'Prompt',
    files: {
        main: 'prompt.txt',
        library: 'context.md',
        manifest: 'settings.yml',
        data: 'transcript.md',
        stdout: 'stdout.log',
    },
    comment: { open: { en: 'Note:', fr: 'Remarque :' } },
    naming: 'words',
    lineNumbers: false,
    run: { en: 'Run.', fr: 'Lance.' },
    keywords: words(
        'Set Multiply Add Call Define Forever Repeat Wait With If Try Use Say Run Answer Mets Multiplie Ajoute Appelle Définis Répète Attends Avec Si Essaie Utilise Dis Lance Réponds times fois plus by par to à chance de then puis with avec',
    ),
    // Numbers follow the game's language: 0.05 / 0,05.
    number: (value, locale) => (locale === 'fr' ? value.replace(/(\d)\.(\d)/g, '$1,$2') : value),
    productOf: (parts, locale) => parts.join(locale === 'fr' ? ' fois ' : ' times '),
    sumOf: (parts) => parts.join(' plus '),
    render: {
        comment: (t, x) => [line(x.comment(t.text))],
        blank: () => [line('')],
        declaration: (t, x) => [
            line(
                say(
                    x,
                    `Set ${x.variable(t.name)} to ${x.value(t.value)}.`,
                    `Mets ${x.variable(t.name)} à ${x.value(t.value)}.`,
                ),
            ),
        ],
        assignment: (t, x) => {
            const [name, value] = [x.variable(t.name), x.value(t.value)];
            switch (t.op) {
                case '=':
                    return [line(say(x, `Set ${name} to ${value}.`, `Mets ${name} à ${value}.`))];
                case '*=':
                    return [line(say(x, `Multiply ${name} by ${value}.`, `Multiplie ${name} par ${value}.`))];
                case '+=':
                    return [line(say(x, `Add ${value} to ${name}.`, `Ajoute ${value} à ${name}.`))];
            }
        },
        call: (t, x) => {
            const rest = t.args.length ? say(x, ` with ${args(t, x)}`, ` avec ${args(t, x)}`) : '';
            return [line(say(x, `Call ${x.name(t.name)}${rest}.`, `Appelle ${x.name(t.name)}${rest}.`))];
        },
        function: (t, x) => {
            const params = paramList(t, x).join(', ');
            const name = x.name(t.name);
            return [
                line(
                    params
                        ? say(x, `Define ${name} with ${params}:`, `Définis ${name} avec ${params} :`)
                        : say(x, `Define ${name}:`, `Définis ${name} :`),
                ),
                ...nest(x.render(t.body)),
            ];
        },
        return: (t, x) => [line(say(x, `Answer ${x.value(t.value)}.`, `Réponds ${x.value(t.value)}.`))],
        loop: (t, x) => [line(say(x, 'Forever:', 'Pour toujours :')), ...nest(x.render(t.body))],
        counted: (t, x) => [
            line(say(x, `Repeat ${t.times} times:`, `Répète ${t.times} fois :`)),
            ...nest(x.render(t.body)),
        ],
        sleep: (t, x) => [line(say(x, `Wait ${t.ms} ms.`, `Attends ${t.ms} ms.`))],
        if: (t, x) => {
            const head = ifHead(t, x);
            return [line(t.effect ? `${head}, ${lowerFirst(x.inline(t.effect))}` : head)];
        },
        trycatch: (t, x) => [
            line(say(x, 'Try:', 'Essaie :')),
            ...nest(x.render(t.body)),
            line(
                say(
                    x,
                    `If it fails, ${lowerFirst(x.inline(t.handler))}`,
                    `En cas d'échec, ${lowerFirst(x.inline(t.handler))}`,
                ),
            ),
        ],
        import: (t, x) => [line(say(x, `Use package ${t.pkg}.`, `Utilise le paquet ${t.pkg}.`))],
        print: (t, x) => [line(say(x, `Say "${t.text}".`, `Dis « ${t.text} ».`))],
    },
};

function ifHead(t: ConstructOf<'if'>, x: RenderContext): string {
    if ('chance' in t.condition) {
        const p = t.condition.chance;
        if (numeric(p)) {
            const pct = String(Number(((p as number) * 100).toFixed(2)));
            return say(x, `With a ${pct} % chance`, `Avec ${pct} % de chance`);
        }
        return say(x, `With a chance of ${x.value(p)}`, `Avec une chance de ${x.value(p)}`);
    }
    const test = `${x.name(t.condition.test)}${t.condition.args.length ? ` ${t.condition.args.map((arg) => x.value(arg)).join(', ')}` : ''}`;
    return say(x, `If ${test} says yes`, `Si ${test} répond oui`);
}

//#endregion
//#region Fictional languages and Lisp

const helixThen = (t: ConstructOf<'if'>, x: RenderContext): string => {
    const then = t.effect;
    if (then?.kind === 'assignment') {
        const sign = then.op === '*=' ? '×' : then.op === '+=' ? '+' : 'ATG ';
        return ` ${x.variable(then.name)} ${sign}${then.op === '=' ? x.value(then.value) : x.operand(then.value)}`;
    }
    return then ? ` ${x.inline(then)}` : '';
};

const helix: CodeLanguage = {
    id: 'helix',
    name: 'Helix',
    files: {
        main: 'genome.dna',
        library: 'proteins.dna',
        manifest: 'organism.yml',
        data: 'sequence.fasta',
        stdout: 'stdout.log',
    },
    comment: { open: '~' },
    naming: 'upper',
    lineNumbers: false,
    run: 'EXPRESS RUN',
    keywords: words('GEN ATG FOLD EXPRESS PROTEIN TAA CYCLE REST MUTATE GUARD REPAIR SPLICE YIELD'),
    productOf: (parts) => parts.join(' × '),
    render: {
        comment: (t, x) => [line(x.comment(t.text))],
        blank: () => [line('')],
        declaration: (t, x) => [line(`GEN ${x.variable(t.name)} ATG ${x.value(t.value)}`)],
        assignment: (t, x) => {
            const sign = t.op === '*=' ? '×' : t.op === '+=' ? '+' : 'ATG ';
            return [line(`FOLD ${x.variable(t.name)} ${sign}${t.op === '=' ? x.value(t.value) : x.operand(t.value)}`)];
        },
        call: (t, x) => [line(`EXPRESS ${x.name(t.name)}${t.args.length ? ` ${args(t, x).replace(/, /g, ' ')}` : ''}`)],
        function: (t, x) => block([`PROTEIN ${x.name(t.name)}`, ...paramList(t, x)].join(' '), x.render(t.body), 'TAA'),
        return: (t, x) => [line(`YIELD ${x.value(t.value)}`)],
        loop: (t, x) => block('CYCLE {', x.render(t.body), '}'),
        counted: (t, x) => block(`CYCLE ${t.times} {`, x.render(t.body), '}'),
        sleep: (t) => [line(`REST ${t.ms}`)],
        if: (t, x) => {
            const cond = 'chance' in t.condition ? percentText(t.condition.chance, x) : `?${x.name(t.condition.test)}`;
            return [line(`MUTATE ${cond}${helixThen(t, x)}`)];
        },
        trycatch: (t, x) => block('GUARD {', x.render(t.body), `} REPAIR ${x.inline(t.handler)}`),
        import: (t) => [line(`SPLICE ${t.pkg.toUpperCase()}`)],
        print: (t) => [line(`EXPRESS "${t.text}"`)],
    },
};

const synapse: CodeLanguage = {
    id: 'synapse',
    name: 'Synapse',
    files: {
        main: 'mind.syn',
        library: 'memory.syn',
        manifest: 'body.syn.json',
        data: 'dreams.log',
        stdout: 'stdout.log',
    },
    comment: { open: '…' },
    naming: 'lower',
    lineNumbers: false,
    run: 'run…',
    keywords: words('think thought dream every pause sometimes when attempt instead repeat remember feel become'),
    productOf: (parts) => parts.join(' × '),
    render: {
        comment: (t, x) => [line(x.comment(t.text))],
        blank: () => [line('')],
        declaration: (t, x) => [line(`think ${x.variable(t.name)} ≈ ${x.value(t.value)}`)],
        assignment: (t, x) => {
            const op = t.op === '=' ? '≈' : t.op === '*=' ? '×=' : '+=';
            return [line(`${x.variable(t.name)} ${op} ${x.value(t.value)}`)];
        },
        call: (t, x) => [line(t.args.length ? `${x.name(t.name)}(${args(t, x)})` : x.name(t.name))],
        function: (t, x) => {
            const params = paramList(t, x);
            return block(
                `thought ${x.name(t.name)}${params.length ? `(${params.join(', ')})` : ''} {`,
                x.render(t.body),
                '}',
            );
        },
        return: (t, x) => [line(`become ${x.value(t.value)}`)],
        loop: (t, x) => {
            const sleep = t.body.find((item) => item.kind === 'sleep');
            if (sleep?.kind === 'sleep') {
                const foot: Line = {
                    ...line(`} every ${sleep.ms}ms`),
                    ...(sleep.upgrade && { upgrade: sleep.upgrade }),
                };
                return [line('dream {'), ...nest(x.render(t.body.filter((item) => item !== sleep))), foot];
            }
            return block('dream {', x.render(t.body), '}');
        },
        counted: (t, x) => {
            const body = x.render(t.body);
            const only = body[0];
            return body.length === 1 && only
                ? [line(`repeat ${t.times} { ${only.text} }`)]
                : block(`repeat ${t.times} {`, body, '}');
        },
        sleep: (t) => [line(`pause ${t.ms}ms`)],
        if: (t, x) => {
            const cond =
                'chance' in t.condition
                    ? `sometimes(${percentText(t.condition.chance, x)})`
                    : `when ${x.name(t.condition.test)}(${t.condition.args.map((arg) => x.value(arg)).join(', ')})`;
            return [line(t.effect ? `${cond} ${x.inline(t.effect)}` : cond)];
        },
        trycatch: (t, x) => block('attempt {', x.render(t.body), `} instead { ${x.inline(t.handler)} }`),
        import: (t) => [line(`remember ${t.pkg}`)],
        print: (t) => [line(`feel "${t.text}"`)],
    },
};

const lispArgs = (t: ConstructOf<'call'>, x: RenderContext): string => t.args.map((arg) => ` ${x.value(arg)}`).join('');

const lisp: CodeLanguage = {
    id: 'lisp',
    name: 'Lisp',
    files: {
        main: 'universe.lisp',
        library: 'macros.lisp',
        manifest: 'system.asd',
        data: 'repl.log',
        stdout: 'stdout.log',
    },
    comment: { open: ';' },
    naming: 'kebab',
    lineNumbers: false,
    run: '(run)',
    keywords: words('defvar defun setf loop when dotimes handler-case error require sleep print random'),
    callStyle: 'prefix',
    dashed: true,
    callValue: (name, args) => `(${[name, ...args].join(' ')})`,
    sumOf: (parts) => `(+ ${parts.join(' ')})`,
    productOf: (parts) => `(* ${parts.join(' ')})`,
    render: {
        comment: (t, x) => [line(x.comment(t.text))],
        blank: () => [line('')],
        declaration: (t, x) => [line(`(defvar ${x.variable(t.name)} ${x.value(t.value)})`)],
        assignment: (t, x) => {
            const name = x.variable(t.name);
            const value = t.op === '=' ? x.value(t.value) : `(${t.op[0]} ${name} ${x.value(t.value)})`;
            return [line(`(setf ${name} ${value})`)];
        },
        call: (t, x) => [line(`(${x.name(t.name)}${lispArgs(t, x)})`)],
        function: (t, x) => block(`(defun ${x.name(t.name)} (${paramList(t, x).join(' ')})`, x.render(t.body), ')'),
        // The last form of a defun is its value.
        return: (t, x) => [line(x.value(t.value))],
        loop: (t, x) => block('(loop', x.render(t.body), ')'),
        counted: (t, x) => block(`(dotimes (i ${t.times})`, x.render(t.body), ')'),
        sleep: (t) => [line(`(sleep ${seconds(t.ms)})`)],
        if: (t, x) => {
            const cond =
                'chance' in t.condition
                    ? `(< (random 1.0) ${x.value(t.condition.chance)})`
                    : `(${x.name(t.condition.test)}${t.condition.args.map((arg) => ` ${x.value(arg)}`).join('')})`;
            return [line(`(when ${cond}${t.effect ? ` ${x.inline(t.effect)}` : ''}${t.effect ? ')' : ''}`)];
        },
        trycatch: (t, x) => block('(handler-case', x.render(t.body), `(error (e) ${x.inline(t.handler)}))`),
        import: (t) => [line(`(require '${t.pkg})`)],
        print: (t) => [line(`(print "${t.text}")`)],
    },
};

//#endregion

const ALL: readonly CodeLanguage[] = [
    c,
    fortran,
    basic,
    asm,
    javascript,
    perl,
    java,
    csharp,
    python,
    ruby,
    go,
    scala,
    prompt,
    rust,
    qasm,
    qsharp,
    helix,
    synapse,
    typescript,
    lisp,
];

export const CODE_LANGUAGES: Readonly<Record<CodeLanguageId, CodeLanguage>> = Object.fromEntries(
    ALL.map((language) => [language.id, language]),
) as Record<CodeLanguageId, CodeLanguage>;

export const languageOf = (id: CodeLanguageId): CodeLanguage => CODE_LANGUAGES[id];
