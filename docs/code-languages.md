# Code languages

The script, the shop signatures and the console show code in a language the player picks in the settings. Each era
brings two languages from its period, and the first one is its native language. The choice is cosmetic: formulas,
costs and RAM are the same in every language, and the simulator ignores it. See [eras/](eras/README.md).

## Languages

Twenty, two per era, the native one first.

| Era | Native (Auto) | Second | Why |
| :--- | :--- | :--- | :--- |
| 1 Terminal (1970s) | **C** | Fortran | C gave `Hello, World`, so the ending (Era 10) loops back to the first language |
| 2 8-bit (1980s) | **BASIC** | Assembly (generic 8-bit) | Numbered lines and `GOTO` on the family TV; assembly for the `POKE` crowd |
| 3 Web 1.0 (1990s) | **JavaScript** (inside HTML) | Perl | The script shown as an HTML page; Perl runs `cgi-bin/form.pl` |
| 4 Dark IDE (2000s) | **Java** | C# | The two big IDE languages of the decade |
| 5 Open Source (early 2010s) | **Python** | Ruby | Package culture; `import [pkg]` reads naturally |
| 6 Cloud & Big Data (late 2010s) | **Go** | Scala | Cloud services in Go, Big Data jobs in Scala |
| 7 Generative AI (2020s) | **Prompt** (natural language) | Rust | Code written as sentences to the AI. The only language that follows the game's language (EN/FR) |
| 8 Quantum (2040s) | **QASM** | Q# | Quantum circuit languages |
| 9 Organic Code (2070s) | **Helix** (fictional, codons) | Synapse (fictional, thoughts) | Code stored in DNA, then code thought through the neural link |
| 10 The Singularity (beyond) | **TypeScript** (the game's own source) | Lisp (code is data) | Fourth wall: the game itself is written in TypeScript |

Language names are proper nouns and stay the same in EN and FR. "Auto" and "Prompt (natural language)" / "Prompt
(langage naturel)" are translated. Prompt is the only language that follows the game's language. Helix and Synapse are
invented, so no real language is copied there.

### Samples

The same four pieces of the script in each language, with `[niv]` = 5, `sleep` = 500 ms, crit chance 5 % and crit ×10.
They show each language's style; the editor's exact output comes from `src/ui/lib/code/languages.ts`.

| Language | `let x = [niv]` | Loop with `sleep` | `if (rand < [%])` | `print("Hello, World")` |
| :--- | :--- | :--- | :--- | :--- |
| C | `int x = 5;` | `while (1) { earn(); sleep_ms(500); }` | `if (randf() < 0.05) gain *= 10;` | `printf("Hello, World\n");` |
| Fortran | `INTEGER :: X = 5` | `DO; CALL EARN(); CALL SLEEP_MS(500); END DO` | `IF (RAND() < 0.05) GAIN = GAIN * 10` | `PRINT *, 'Hello, World'` |
| BASIC | `10 LET X = 5` | `20 GOSUB 100 : FOR D = 1 TO 500 : NEXT D : GOTO 20` | `30 IF RND(1) < 0.05 THEN G = G * 10` | `PRINT "HELLO, WORLD"` |
| Assembly | `X: .BYTE 5` | `LOOP: JSR EARN · JSR WAIT · JMP LOOP` | `JSR RAND · CMP #13 · BCS SKIP` | `JSR PRINT ; "HELLO, WORLD"` |
| JavaScript | `<script> var x = 5; </script>` | `setInterval(earn, 500);` | `if (Math.random() < 0.05) gain *= 10;` | `document.write("Hello, World");` |
| Perl | `my $x = 5;` | `while (1) { earn(); usleep(500_000); }` | `$gain *= 10 if rand() < 0.05;` | `print "Hello, World\n";` |
| Java | `int x = 5;` | `while (true) { earn(); Thread.sleep(500); }` | `if (Math.random() < 0.05) gain *= 10;` | `System.out.println("Hello, World");` |
| C# | `var x = 5;` | `while (true) { Earn(); Thread.Sleep(500); }` | `if (rng.NextDouble() < 0.05) gain *= 10;` | `Console.WriteLine("Hello, World");` |
| Python | `x = 5` | `while True: earn(); time.sleep(0.5)` | `if random() < 0.05: gain *= 10` | `print("Hello, World")` |
| Ruby | `x = 5` | `loop { earn; sleep 0.5 }` | `gain *= 10 if rand < 0.05` | `puts "Hello, World"` |
| Go | `x := 5` | `for { earn(); time.Sleep(500 * time.Millisecond) }` | `if rand.Float64() < 0.05 { gain *= 10 }` | `fmt.Println("Hello, World")` |
| Scala | `var x = 5` | `while (true) { earn(); Thread.sleep(500) }` | `if (Random.nextDouble() < 0.05) gain *= 10` | `println("Hello, World")` |
| Prompt (EN) | `Set x to 5.` | `Forever: earn, then wait 500 ms.` | `With a 5 % chance, multiply the gain by 10.` | `Say "Hello, World".` |
| Prompt (FR) | `Mets x à 5.` | `Pour toujours : gagne, puis attends 500 ms.` | `Avec 5 % de chance, multiplie le gain par 10.` | `Dis « Hello, World ».` |
| Rust | `let mut x = 5;` | `loop { earn(); sleep(Duration::from_millis(500)); }` | `if rng.gen::<f64>() < 0.05 { gain *= 10.0; }` | `println!("Hello, World");` |
| QASM | `const int x = 5;` | `while (true) { earn(); delay[500ms] q; }` | `rx(0.45) q; if (measure q) gain *= 10;` | `output "Hello, World";` |
| Q# | `mutable x = 5;` | `repeat { Earn(); Wait(500); } until false;` | `if DrawRandomDouble(0.0, 1.0) < 0.05 { set gain *= 10; }` | `Message("Hello, World");` |
| Helix | `GEN X ATG 5` | `CYCLE { EXPRESS EARN; REST 500 }` | `MUTATE 5% GAIN ×10` | `EXPRESS "Hello, World"` |
| Synapse | `think x ≈ 5` | `dream { earn } every 500ms` | `sometimes(5%) gain ×= 10` | `feel "Hello, World"` |
| TypeScript | `const x: number = 5;` | `while (true) { earn(); await sleep(500); }` | `if (rng() < 0.05) gain *= 10;` | `console.log('Hello, World');` |
| Lisp | `(defvar x 5)` | `(loop (earn) (sleep 0.5))` | `(when (< (random 1.0) 0.05) (setf gain (* gain 10)))` | `(print "Hello, World")` |

- The QASM `output` line and the Helix and Synapse syntax are made up for the game, written to look like their family.
- In Prompt, numbers follow the game's language (`0.05` / `0,05`).

## Rules

- **Cosmetic only.** No number depends on the language.
- **Coverage:** everything that shows code: the script editor and its files, the run line and run button, the shop
  signatures, the console purchase lines, and the `Hello, World` line of the final release card and of the end screen.
- **Availability:** the languages of every era reached so far, so they stay through Refactorings. Languages of eras
  not reached yet are hidden, so nothing is spoiled; the shop teaser already hints at the next era.
- **Auto (default):** the current era's native language. It switches by itself when a new era opens. Picking a
  language pins it.
- **Fallback:** a pinned language from an era not reached shows the Auto language instead. This can happen after a hard
  reset, an imported save or New Game+. The pin is kept and comes back once that era is reached again.
- **Era unlock:** one console line announces the new languages, e.g. "New code languages: Go, Scala (Settings)" /
  "Nouveaux langages : Go, Scala (Paramètres)".
- **Checkout:** the second language is a branch prev left. Its commit ([lore.md](lore.md)) is pinned in the console
  once three of the era's instructions are installed, with a `git checkout perl` button, then `git checkout main` to go
  back. A branch wins over the settings and ends at the next release, so each era still opens in its own language. A
  language picked in the settings, a hard reset or an imported save ends it too. The line comes back after a reload
  until the player is done with it (`branchClosed`, in the save), and while they are on the branch. New Game+ offers
  every branch again. An era left with fewer than three instructions leaves its commit in the git log, without a button.
- **Settings UI:** a "Code language" select under Design. The first option is "Auto (C)", with the current native
  language in brackets, then one `<optgroup>` per reached era, labelled with the era name, holding its two languages.
  On a branch, a first option says so.
- **Storage:** a UI preference in localStorage (`code-architect/code-language`, value `auto` or a language id), like the
  design and sound settings. It is not part of the save, so exports and imports do not carry it. The branch has its own
  key, `code-architect/checkout`: it survives a reload.
- **Reference signatures:** the signatures in `UPGRADES` (`src/core/data/upgrades.ts`) are JavaScript-like pseudo-code
  that gives each instruction its meaning. The game always shows them in the chosen language.

### What follows the language and what stays with the era

| Follows the language | Stays with the era |
| :--- | :--- |
| Script editor (syntax, colours, indentation) | Palette, fonts and screen decoration |
| Editor files: their names, the library code and the manifest and data formats | Anomaly console labels (`?SYNTAX ERROR`, `404 Not Found`…): they are the machine's message |
| Run line and run button label (`run();`, `RUN`, `(run)`, `Run.` / `Lance.`) | Era 9: the DNA helix in the gutter |
| Shop signatures and console purchase lines | |
| BASIC line numbers (part of the code text) | |
| The `gameData` constants that `edit(gameData)` rewrites: a section of the manifest file | |
| Final release card (`v10.0.0`) and end screen: the `Hello, World` line | |

## Editor files

Every language has five files, one tab each. The terminal of Era 1 has no tabs and shows the main script alone. From
Era 2 on, every design shows the tabs. The open file is a UI state: it is not saved, and it stays open when the player
buys.

| Role | What it shows | Written in |
| :--- | :--- | :--- |
| Main | The script of this run. Each instruction sits where it acts, with its level. | The code language |
| Library | The function each call of the main script stands for: its formula with the BALANCE constants, the level as a parameter, the live multiplier as a comment. | The code language |
| Manifest | What survives a Refactor: the version, the Refactors, the skills as dependencies, the `gameData` constants. | The file's own format |
| Data | The run as it goes, refreshed each tick while open: money and rates, resources, counters, alerts. | The file's own format |
| Stdout | `stdout.log` (`STDOUT.LOG` in Fortran, BASIC and Assembly): every line the script said to itself so far, oldest first. The console keeps 30 lines; this file keeps the whole story. | A plain log, the same in every language |

**Where an instruction acts in the main script** (`SLOTS` in `src/ui/lib/script.ts`):
- **Gain:** a `gain *= name(level)` line inside `earn()`: `goto_loop` (as `momentum`), `peek_poke`, `hit_counter`,
  `pull_request`, `multi_thread`, `cloud_workers`, `load_balancer`, `neural_net`, `qubit_gate` and `simulate`.
- **Speed:** a step of the loop, before its `sleep`: `data_read`, `gpu_cluster` and `dyson_sphere`.
- **Jobs:** a call before the loop, for the producers and the timers: `html_page`, `marquee`, `fork_proc`, `cgi_form`,
  `publish_pkg`, `ci_pipeline`, `ai_optimizer`, `fine_tune`, `entangle`, `dna_store`, `replicate`, `natural_select`,
  `neural_link` and `rewrite_const`.
- **Structure, never folded:** `x`, `boost`, `K`, `mult`, `luck`, `crit = cache(n)`, `jackpot = grover(n)`, `earn()`,
  GOSUB's `run()` (it runs `earn()` level+1 times), the loop, `try`, and `printf(x)` right above the run line it pays.

**Folding:** the instructions of a past era fold into one call per slot: `<era>_boost()`, `<era>_speed()` and
`<era>_jobs()`. The era names are `micro`, `web`, `oss`, `cloud`, `ai`, `quantum`, `organic` and `cosmic`. Eras 1 and 4
bring mostly structure, which never folds; Era 1's one job, `fork()`, stays on its own line. A folded line still pulses
when one of its instructions is bought, and greys when a 404 disables one. The library defines each folded call as the
calls it stands for.

**Formats of the manifest and data files.** One neutral document, written per file type:
- Make, JCL, DOS `CONFIG.SYS`, an INI-style `LINK.CFG`, CSS custom properties and `.htaccess`;
- Ant and MSBuild XML;
- pip, Gemfile, `go.mod` and sbt, where the skills are the dependencies;
- TOML, YAML, ASDF and JSON (with `$comment`);
- for the data files: a core dump, a print listing, BASIC `DATA` lines, a 6502 hex dump, a guestbook, an Apache access
  log, app logs, CSV, Prometheus, JSON Lines, Markdown, FASTA and a REPL transcript.

The data file shows a resource only once its instruction is installed, so it spoils no later era.

## Rendering model

**Constructs.** The script is described once, without a language, as about 12 constructs
(`src/ui/lib/code/constructs.ts`): comment, declaration, assignment, call, function block, infinite loop, counted loop,
sleep, if, try/catch, import, print. Each language renders those constructs, so the instruction signatures and the final
release line are derived, not written by hand 20 times.

**Per-language settings:**

| id | Name | Main | Library | Manifest | Data | Comment | Naming case | Line numbers | Run line |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `c` | C | `main.c` | `utils.h` | `Makefile` | `core.dump` | `/* */` | snake_case | no | `run();` |
| `fortran` | Fortran | `MAIN.F` | `UTILS.F` | `JOB.JCL` | `SYSOUT.LST` | `!` | UPPER | no | `CALL RUN()` |
| `basic` | BASIC | `PROGRAM.BAS` | `DATA.BAS` | `CONFIG.SYS` | `SCORES.DAT` | `REM` | UPPER | **yes** (`10`, `20`…) | `RUN` |
| `asm` | Assembly | `MAIN.ASM` | `MACROS.INC` | `LINK.CFG` | `MEMDUMP.HEX` | `;` | UPPER | no | `JSR RUN` |
| `javascript` | JavaScript | `index.html` | `script.js` | `style.css` | `guestbook.txt` | `//` | camelCase | no | `run();` |
| `perl` | Perl | `form.pl` | `counter.cgi` | `.htaccess` | `access.log` | `#` | snake_case | no | `run();` |
| `java` | Java | `Main.java` | `Utils.java` | `build.xml` | `app.log` | `//` | camelCase | no | `run();` |
| `csharp` | C# | `Program.cs` | `Utils.cs` | `App.csproj` | `trace.log` | `//` | PascalCase | no | `Run();` |
| `python` | Python | `main.py` | `utils.py` | `requirements.txt` | `stats.csv` | `#` | snake_case | no | `run()` |
| `ruby` | Ruby | `main.rb` | `utils.rb` | `Gemfile` | `production.log` | `#` | snake_case | no | `run` |
| `go` | Go | `main.go` | `utils.go` | `go.mod` | `metrics.prom` | `//` | camelCase | no | `run()` |
| `scala` | Scala | `Main.scala` | `Utils.scala` | `build.sbt` | `events.jsonl` | `//` | camelCase | no | `run()` |
| `prompt` | Prompt | `prompt.txt` | `context.md` | `settings.yml` | `transcript.md` | `Note:` / `Remarque :` | words | no | `Run.` / `Lance.` |
| `rust` | Rust | `main.rs` | `lib.rs` | `Cargo.toml` | `telemetry.json` | `//` | snake_case | no | `run();` |
| `qasm` | QASM | `circuit.qasm` | `gates.inc` | `backend.json` | `shots.csv` | `//` | snake_case | no | `run q;` |
| `qsharp` | Q# | `Main.qs` | `Operations.qs` | `project.qsproj` | `results.json` | `//` | PascalCase | no | `Run();` |
| `helix` | Helix | `genome.dna` | `proteins.dna` | `organism.yml` | `sequence.fasta` | `~` | UPPER | no | `EXPRESS RUN` |
| `synapse` | Synapse | `mind.syn` | `memory.syn` | `body.syn.json` | `dreams.log` | `…` | lower | no | `run…` |
| `typescript` | TypeScript | `game.ts` | `formulas.ts` | `gameData.json` | `telemetry.json` | `//` | camelCase | no | `run();` |
| `lisp` | Lisp | `universe.lisp` | `macros.lisp` | `system.asd` | `repl.log` | `;` | kebab-case | no | `(run)` |

The `stdout.log` file is the same in every language and is left out of the table.

**Instructions from another era.** An instruction tied to an era's syntax becomes the closest construct in the chosen
language. If there is none, it becomes a call named after the instruction, in the language's naming case. This is how
the shop signatures and the console purchase lines read; the script itself writes each instruction where it acts (see
"Editor files"). Examples:

| Instruction | Reference | In Python | In C | In Lisp |
| :--- | :--- | :--- | :--- | :--- |
| `goto_loop` | `GOTO 10` | `while True:` | `for (;;)` | `(loop …)` |
| `gosub` | `GOSUB 100` | `earn()` | `earn();` | `(earn)` |
| `marquee` | `<marquee>` | `marquee()` | `marquee();` | `(marquee)` |
| `import_lib` | `import [pkg]` | `import [pkg]` | `#include <[pkg].h>` | `(require '[pkg])` |
| `try_catch` | `try { ... } catch` | `try:` | `if (setjmp(env) == 0)` | `(handler-case …)` |
