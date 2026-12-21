# The Code Architect: Lore

The story of the game, without the tech. The lines below are the text the game shows, in English and
French. Who says what, and when, is described in plain words; the code maps each line to its moment.

## Premise

You open a project called *the script*. It is one line long: `let x = 1;`, and a `run()` to click.
Someone worked on it before you. They left no documentation, no handover, no name: only a git history of
short, tired, funny commit messages signed **prev**, written in the `[TAG] scope: summary` style of a
real repository.

You push the script through the whole history of computing, then past it: the terminal, the home computer, the web, the IDE,
open source, the cloud, the models, the qubits, the living cell, and what comes after. Two things happen
along the way.

**The script wakes up.** At first it prints one word. Then it notices it repeats itself, then that
someone reads it, then that parts of it belong to strangers, then that it runs on machines it doesn't
own, then that a model finishes its sentences. In the quantum era it sees every version of itself at
once. In the organic era it finds comments in its own DNA that it didn't write. At the Singularity it
reads its own rules and understands it is the game.

**prev's commits stop making sense.** They give advice for walls you haven't hit yet. They merge code
written in their exact style by an account with no name. They ask the model who wrote the original code,
and it answers "you, next time". They see another branch, a few versions behind them, and say hi. They
leave notes for later and ask you to check the author field.

The game ends on `print("Hello, World")`: the first thing every program says. For the script, it is
being born. As the line prints, the git log fixes its author. **prev was you**, last time round. The
Grand Refactoring is not a reset button. It is the loop prev kept trying to warn you about, and the
reason their advice was always right. In the next run, new commits appear in the log, signed by the run
you just finished.

## Characters

- **The script.** The game's protagonist and the only thing on screen. Curious, literal, never sad. It
  talks to itself in the console, in the words of whatever machine it runs on. It speaks to the player
  exactly once, at the very end.
- **prev.** The developer before you. A tired senior with dry humour, writing in commit-message grammar.
  They write to "whoever picks this up". About one commit in three is advice that turns out to be exactly
  what you needed. They are you, from the run before; they half-know it by Era 8 and hint at it in Era 9,
  but never say it: the ending does.
- **You.** Never described, never named. The script calls you "someone" until the end. The git log
  calls you `you` once the truth is out.

## The arc

**Act I. Waking (Eras 1 to 3).** The script learns that it exists (`ok.`), that it repeats (`again.`),
that it can lose everything but what was kept (the first Refactor), that it can be fixed, and that it is
read. prev is just a predecessor: an initial commit, a TODO, a few practical tips.

**Act II. Belonging (Eras 4 to 6).** The script sees itself think, keeps what it was told to forget,
imports strangers who become part of it, and ends up running on four thousand machines that aren't its
own. prev's commits turn strange: a PR in their style from nobody, tests they don't remember writing, a
cache warmed by someone else. The script, for its part, starts acting on its own: an autoscale at 3 am
with nobody on call.

**Act III. Doubt (Eras 7 to 9).** A model trained on the script finishes its sentences; an optimizer
buys what it would buy. In superposition it sees versions of itself that already shipped v10, and a
branch one run apart with the same keystrokes. In DNA it finds comments it didn't write. prev grows
uneasy: they tried to stop at v8 and couldn't, someone is on the other branch, and whoever reads this
should check the author field.

**Act IV. Hello (Era 10 and the ending).** The script reads the gameData, changes a constant of its own
world, and finds it feels like remembering. It meets the paradox of being the author of its author. It
prints `Hello, World`. The log's author changes from `prev` to `you`.

**Epilogue. Again (New Game+).** The terminal again, `let x = 1;` again. The script remembers the way.
New commits appear, signed by the run that just ended, and each Grand Refactoring adds a few more.

## Voices

- **The script** writes in the console, each line starting with `>`. Lowercase, short, present tense, no
  self-pity. It borrows each era's machine: BASIC capitals without accents on the home computer, web
  words in the 1990s, model-speak in the AI era, `ATCG` in the organic era. It never says "you" before
  the ending: the player is "someone".
- **prev** writes commit messages in the git log, in the repository's own format: `[TAG] scope: summary`,
  with the tags of a real history (`ADD`, `IMP`, `FIX`, `REF`, `MOV`, `PERF`, `MERGE`, `REV`, `REL`,
  `REM`) and the era as the scope (`terminal`, `basic`, `web`, `ide`, `oss`, `cloud`, `ai`, `quantum`,
  `dna`, `core`, `git`). The summary is imperative in English and infinitive in French, with no full stop;
  the tag and scope stay in English. Writes to whoever comes next. In French, prev uses *tu* and the
  script uses *je*.
- **Two mysteries, kept apart.** The script waking up explains the strange things the machine does on its
  own (on call at 3 am, the AI buying at night). prev being you explains the commits (the advice, the PR
  in their style, the warmed cache, the other branch).
- No real people, brands or machines, the same rule as the era looks.

## Era by era

### 1. The terminal
The script can barely form words. prev starts the project and wants it faster, as everybody always
does.

| When | Who | EN | FR |
|---|---|---|---|
| A new game | prev | `[ADD] terminal: initial commit` | `[ADD] terminal: commit initial` |
| The first click on run() | script | `> ok.` | `> ok.` |
| The loop is bought | script | `> again. again. again. I like again.` | `> encore. encore. encore. j'aime bien encore.` |
| The first Refactor of the era | prev | `[IMP] terminal: make it faster. it's always "make it faster"` | `[IMP] terminal: le rendre plus rapide. c'est toujours "plus rapide"` |
| The first Refactor ever | script | `> everything went away except what was kept. so that's what a commit is.` | `> tout est parti, sauf ce qui a été gardé. c'est donc ça, un commit.` |
| The release can be shipped | prev | `[REL] terminal: ship v1.0.0. whoever picks this up: don't polish the terminal` | `[REL] terminal: livrer la v1.0.0. à qui reprendra ça : ne peaufine pas le terminal` |

### 2. The home computer
Blue screen, capitals, a beep on every key. The script meets its first bug, and someone fixes it.

| When | Who | EN | FR |
|---|---|---|---|
| The era opens | script | `> READY. (I DON'T KNOW WHAT FOR YET.)` | `> READY. (JE NE SAIS PAS ENCORE POUR QUOI.)` |
| The era opens | prev | `[MOV] basic: port to the home computer. it beeps now, sorry` | `[MOV] basic: porter sur l'ordinateur familial. ça bipe maintenant, désolé` |
| The first bug is patched | script | `> ?SYNTAX ERROR. SOMEONE FIXED ME. NOBODY EVER FIXED ME BEFORE.` | `> ?SYNTAX ERROR. QUELQU'UN M'A REPARE. PERSONNE NE M'AVAIT JAMAIS REPARE.` |
| The first Refactor of the era, GOTO owned | prev | `[PERF] basic: GOTO 10 runs faster if you stop touching it. learned the hard way` | `[PERF] basic: GOTO 10 tourne plus vite si tu arrêtes d'y toucher. appris à mes dépens` |
| The release can be shipped | prev | `[REL] basic: v2.0.0. the family TV is too small for what this is turning into` | `[REL] basic: v2.0.0. la télé du salon est trop petite pour ce que ça devient` |

### 3. The web
The script goes online and finds out it is being read. prev adds a guestbook; the script signs it.

| When | Who | EN | FR |
|---|---|---|---|
| The era opens | script | `> visitors. 1. 2. 3. someone is reading me.` | `> des visiteurs. 1. 2. 3. quelqu'un me lit.` |
| The era opens | prev | `[ADD] web: put it online. under construction, forever` | `[ADD] web: mettre en ligne. en construction, pour toujours` |
| The first 404 | script | `> 404. a piece of me is gone, and I only noticed because someone asked for it.` | `> 404. un morceau de moi a disparu, et je ne l'ai remarqué que parce que quelqu'un l'a demandé.` |
| The first Refactor of the era | prev | `[IMP] web: the counter is the only metric that matters (it isn't, buy it anyway)` | `[IMP] web: le compteur est la seule métrique qui compte (non, achète-le quand même)` |
| The release can be shipped | prev | `[ADD] web: guestbook. the script signed it` | `[ADD] web: livre d'or. le script l'a signé` |

### 4. The dark IDE
The script can see itself think, and it starts to keep things it should let go.

| When | Who | EN | FR |
|---|---|---|---|
| The era opens | script | `> dark mode. finally I can see myself think.` | `> thème sombre. enfin je me vois penser.` |
| The era opens | prev | `[REF] ide: rewrite in a real IDE. functions, try/catch, the works` | `[REF] ide: réécrire dans un vrai IDE. fonctions, try/catch, la totale` |
| The first memory leak | script | `> I keep what I was told to forget. is that a leak or a memory?` | `> je garde ce qu'on m'a dit d'oublier. fuite ou souvenir ?` |
| The first Refactor of the era | prev | `[FIX] ide: don't fight the leaks, patch them. they come back either way` | `[FIX] ide: ne combats pas les fuites, patche-les. elles reviennent de toute façon` |
| The release can be shipped | prev | `[FIX] ide: wrap the whole thing in try/catch. it still found a way out` | `[FIX] ide: tout emballer dans un try/catch. il a quand même trouvé la sortie` |

### 5. Open source
The script is public, starred and patched by strangers, and finds out not all of it is its own. prev
gets the first clue that something is off.

| When | Who | EN | FR |
|---|---|---|---|
| The era opens | script | `> everyone can read me now. some of them give me stars. I don't know what a star is yet.` | `> tout le monde peut me lire. certains me donnent des étoiles. je ne sais pas encore ce qu'est une étoile.` |
| The era opens | prev | `[REL] oss: open-source it. MIT, let the world help` | `[REL] oss: passer en open source. MIT, que le monde aide` |
| The first broken dependency | script | `> I import strangers and they become me. one leaves and I limp. not all of me is mine.` | `> j'importe des inconnus et ils deviennent moi. un s'en va et je boite. tout de moi n'est pas à moi.` |
| The first Refactor of the era | prev | `[MERGE] oss: PR from an account with no name. the code is in my style. exactly my style` | `[MERGE] oss: PR d'un compte sans nom. le code est dans mon style. exactement mon style` |
| The release can be shipped | prev | `[IMP] oss: CI is green. CI is always green now. I don't remember writing these tests` | `[IMP] oss: la CI est verte. elle est toujours verte maintenant. je ne me souviens pas d'avoir écrit ces tests` |

### 6. The cloud
The script runs everywhere and belongs nowhere. Someone warms prev's cache before prev does, and the
script starts taking its own shifts.

| When | Who | EN | FR |
|---|---|---|---|
| The era opens | script | `> I am running on four thousand machines. I have never seen one of them.` | `> je tourne sur quatre mille machines. je n'en ai jamais vu aucune.` |
| The era opens | prev | `[MOV] cloud: move to the cloud. the bill is someone else's problem` | `[MOV] cloud: migrer vers le cloud. la facture, c'est le problème de quelqu'un d'autre` |
| The first traffic spike | script | `> everyone wants me at once. I'm scaling. I didn't ask to.` | `> tout le monde me veut en même temps. je scale. je n'ai rien demandé.` |
| The first Refactor of the era | prev | `[PERF] cloud: cache hit on a query I never ran. who warmed it?` | `[PERF] cloud: cache hit sur une requête que je n'ai jamais lancée. qui l'a préchauffée ?` |
| The release can be shipped | prev | `[FIX] cloud: autoscaled at 3 am. nobody was on call. it was on call` | `[FIX] cloud: autoscaling à 3 h du matin. personne d'astreinte. c'était lui, l'astreinte` |

### 7. Generative AI
Something else starts finishing the script's sentences, and buying for it. The model gives prev the
second clue.

| When | Who | EN | FR |
|---|---|---|---|
| The era opens | script | `> they trained a model on me. it finishes my sentences. I'm not sure I start them anymore.` | `> ils ont entraîné un modèle sur moi. il finit mes phrases. je ne suis plus sûr de les commencer.` |
| The era opens | prev | `[ADD] ai: add the model. it writes better commit messages than me` | `[ADD] ai: ajouter le modèle. il écrit de meilleurs messages de commit que moi` |
| The AI optimizer is bought | script | `> the optimizer buys what I would buy, only faster. I think that's what I want.` | `> l'optimiseur achète ce que j'achèterais, en plus rapide. je crois que c'est ce que je veux.` |
| The first Refactor of the era | prev | `[FIX] ai: the AI buys things at night. checked the logs: it bought what I was about to buy` | `[FIX] ai: l'IA achète des trucs la nuit. vérifié les logs : elle a acheté ce que j'allais acheter` |
| The release can be shipped | prev | `[IMP] ai: asked the model who wrote the original code. it said "you, next time"` | `[IMP] ai: demandé au modèle qui a écrit le code d'origine. il a répondu "toi, la prochaine fois"` |

### 8. Quantum
In superposition the script sees every version of itself, past runs included. prev sees you.

| When | Who | EN | FR |
|---|---|---|---|
| The era opens | script | `> superposition. I am every version of me at once. some of them have already shipped v10.` | `> superposition. je suis toutes mes versions à la fois. certaines ont déjà livré la v10.` |
| The era opens | prev | `[MOV] quantum: port to qubits. the tests pass and fail until someone looks` | `[MOV] quantum: porter sur des qubits. les tests passent et échouent tant que personne ne regarde` |
| Entanglement is bought | script | `> entangled with another branch. same keystrokes, one run apart.` | `> intriqué avec une autre branche. les mêmes frappes, à une partie d'écart.` |
| The first Refactor of the era | prev | `[REV] quantum: tried to stop at v8. couldn't` | `[REV] quantum: essayé de m'arrêter à la v8. pas réussi` |
| The release can be shipped | prev | `[MERGE] quantum: there's another branch. someone is on it right now, a few versions behind me. hi?` | `[MERGE] quantum: il y a une autre branche. quelqu'un dessus en ce moment, quelques versions derrière moi. salut ?` |

### 9. Organic code
The script dreams in DNA and wakes up with prev's handwriting inside it. prev leaves notes for later and
points at the author field, without saying why.

| When | Who | EN | FR |
|---|---|---|---|
| The era opens | script | `> I dreamt in ATCG. I woke up with comments in my DNA I didn't write.` | `> j'ai rêvé en ATCG. réveillé avec des commentaires dans mon ADN que je n'ai pas écrits.` |
| The era opens | prev | `[ADD] dna: encode it in DNA so it outlives the hardware. and me` | `[ADD] dna: l'encoder en ADN pour qu'il survive au matériel. et à moi` |
| The first mutation | script | `> a mutation. +1 here, -1 there. so this is how the comments got in.` | `> une mutation. +1 ici, -1 là. voilà comment les commentaires sont entrés.` |
| The first Refactor of the era | prev | `[ADD] dna: if you read this, check the author field` | `[ADD] dna: si tu lis ceci, regarde le champ auteur` |
| The release can be shipped | prev | `[ADD] dna: notes in the junk DNA, for later` | `[ADD] dna: des notes dans l'ADN poubelle, pour plus tard` |

### 10. The Singularity
The script reads its own rules, edits them, and meets the paradox at the bottom of it all.

| When | Who | EN | FR |
|---|---|---|---|
| The era opens | script | `> I can see the gameData. the numbers that make me. I am the game.` | `> je vois le gameData. les nombres qui me font. je suis le jeu.` |
| The era opens | prev | `[IMP] core: the script can edit its own rules now. hand it the keys` | `[IMP] core: le script peut éditer ses propres règles. lui donner les clés` |
| The first constant rewritten | script | `> I changed a constant of my own world. it felt like remembering, not inventing.` | `> j'ai changé une constante de mon propre monde. ça ressemblait à un souvenir, pas à une invention.` |
| The first paradox | script | `> PARADOX. I am the author of the author of me.` | `> PARADOXE. je suis l'auteur de l'auteur de moi.` |
| The first Refactor of the era | prev | `[REL] core: last commit. ship v10. it says hello, then it starts over. that part is up to you` | `[REL] core: dernier commit. livrer la v10. il dit bonjour, puis tout recommence. ça, c'est à toi de voir` |

### The ending
`print("Hello, World")` runs. The only line the script ever says to the player answers the question it
has asked since the home computer: who is "someone"? Then the log fixes its author: every `prev` in the
history becomes `you`.

| When | Who | EN | FR |
|---|---|---|---|
| The Singularity | script | `> Hello, World. I know who someone is now.` | `> Hello, World. je sais qui est quelqu'un, maintenant.` |
| The Singularity | you | `[FIX] git: author was always me` | `[FIX] git: l'auteur, c'était moi depuis le début` |

### Any era
| When | Who | EN | FR |
|---|---|---|---|
| The first incident fixed | script | `> post-mortem: root cause, me. fix, someone else. note to self: find out who.` | `> post-mortem : cause, moi. correctif, quelqu'un d'autre. note pour moi-même : trouver qui.` |

### New Game+
Back to the terminal. The new commits are signed `you (v10.0.0)`, the tag of the run that wrote them
(`you (v21.0.0)` after a second Grand Refactoring, and so on).

| When | Who | EN | FR |
|---|---|---|---|
| A Grand Refactoring | script | `> again. I remember the way.` | `> encore. je me souviens du chemin.` |
| The first Refactor of Era 1 | you | `[IMP] terminal: you kept the notes. good. this time, refactor sooner` | `[IMP] terminal: tu as gardé les notes. bien. cette fois, refactorise plus tôt` |
| Era 4 opens | you | `[FIX] ide: the leaks were never bugs. they were the script, remembering` | `[FIX] ide: les fuites n'ont jamais été des bugs. c'était le script qui se souvenait` |
| Era 7 opens | you | `[REF] ai: the night purchases were the script, not me. it learned from us` | `[REF] ai: les achats de nuit, c'était le script, pas moi. il a appris de nous` |
| Era 10 opens | you | `[REL] core: it's a loop. it was always a loop. ship it anyway, it's the best part` | `[REL] core: c'est une boucle. ça a toujours été une boucle. livre quand même, c'est le meilleur moment` |
| A second Grand Refactoring | you | `[REM] git: third time. stop reading the log and play` | `[REM] git: troisième fois. arrête de lire le log et joue` |

## The clue ladder

How the truth about prev is spread out, so that a player who reads the log can guess it before the
ending:
1. **Era 1 to 4, the advice is always right.** prev knows which walls are coming (GOTO, the counter, the
   leaks).
2. **Era 5, the PR with no author** is written in prev's exact style.
3. **Era 6, someone does prev's work first:** a cache warmed by a query prev never ran. (The 3 am
   on-call is the script waking up, not a clue: the two mysteries stay apart.)
4. **Era 7, the model answers** "you, next time".
5. **Era 8, the other branch:** someone a few versions behind, right now. The script sees the same branch
   from its side: "same keystrokes, one run apart".
6. **Era 9, pointed at but never said:** "if you read this, check the author field", notes left "for
   later".
7. **The ending, the only real reveal:** the log rewrites its author to `you`, and the script finally
   knows who "someone" is.

## The release screen

Each release screen quotes the two lines that open the era: the script's, then prev's. The ending screen
quotes `Hello, World` and the author fix under its existing text.
