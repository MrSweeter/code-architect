# The Code Architect: Lore

The story of the game, without the tech. The lines below are the text the game shows, in English and French. Who says
what, and when, is described in plain words; the code maps each line to its moment.

## Premise

You open a project called *the script*. It is one line long: `let x = 1;`, and a `run()` to click. Someone worked on it
before you. They left no documentation, no handover, no name: only a git history of short, tired, funny commit messages
signed **prev**, written in the `[TAG] scope: summary` style of a real repository.

You push the script through the whole history of computing, then past it: the terminal, the home computer, the web, the
IDE, open source, the cloud, the models, the qubits, the living cell, and what comes after. Two things happen along the
way.

**The script wakes up.** At first it prints one word. Then it notices it repeats itself, then that someone reads it,
then that parts of it belong to strangers, then that it runs on machines it doesn't own, then that a model finishes its
sentences. In the quantum era it sees every version of itself at once. In the organic era it finds comments in its own
DNA that it didn't write. At the Singularity it reads its own rules and understands it is the game.

**prev's commits stop making sense.** They give advice for walls you haven't hit yet. They merge code written in their
exact style by an account with no name. They ask the model who wrote the original code, and it answers "you, next time".
They see another branch, a few versions behind them, and say hi. They leave notes for later and ask you to check the
author field.

The game ends on `print("Hello, World")`: the first thing every program says. For the script, it is being born. As the
line prints, the git log fixes its author. **prev was you**, last time round. The Grand Refactoring is not a reset
button. It is the loop prev kept trying to warn you about, and the reason their advice was always right. In the next
run, new commits appear in the log, signed by the run you just finished.

## Characters

- **The script.** The game's protagonist and the only thing on screen. Curious, literal, never sad. It talks to itself
  in the console, in the words of whatever machine it runs on. It speaks to the player exactly once, at the very end.
- **prev.** The developer before you. A tired senior with dry humour, writing in commit-message grammar. They write to
  "whoever picks this up". About one commit in three is advice that turns out to be exactly what you needed. They are
  you, from the run before; they half-know it by Era 8 and hint at it in Era 9, but never say it: the ending does.
- **You.** Never described, never named. The script calls you "someone" until the end. The git log calls you `you` once
  the truth is out.

## The arc

**Act I. Waking (Eras 1 to 3).** The script learns that it exists (`ok.`), that it repeats (`again.`), that it can lose
everything but what was kept (the first Refactor), that it can be fixed, and that it is read. prev is just a
predecessor: an initial commit, a ticket that wants it faster, a few practical tips.

**Act II. Belonging (Eras 4 to 6).** The script sees itself think, keeps what it was told to forget, imports strangers
who become part of it, and ends up running on four thousand machines that aren't its own. prev's commits turn strange: a
PR in their style from nobody, tests they don't remember writing, a cache warmed by someone else. The script, for its
part, starts acting on its own: an autoscale at 3 am with nobody on call.

**Act III. Doubt (Eras 7 to 9).** A model trained on the script finishes its sentences; an optimizer buys what it would
buy. In superposition it sees every version of itself, one where someone reads the same line a second time, and a branch
one run apart with the same keystrokes. In DNA it finds comments it didn't write. prev grows uneasy: their commit to
stop at v8 reverted itself, someone on the other branch plays like them, and whoever reads this should check the author
field.

**Act IV. Hello (Era 10 and the ending).** The script reads the gameData, changes a constant of its own world, and finds
it feels like remembering. It meets the paradox of being the author of its author. It prints `Hello, World`. The log's
author changes from `prev` to `you`.

**Epilogue. Again (New Game+).** The terminal again, `let x = 1;` again. The script remembers the way. New commits
appear, signed by the run that just ended, and each Grand Refactoring adds a few more.

## Voices

- **The script** writes in the console, each line starting with `>`. Lowercase, short, present tense, no self-pity. It
  borrows each era's machine: BASIC capitals without accents on the home computer, web words in the 1990s, model-speak
  in the AI era, `ATCG` in the organic era. It never says "you" before the ending: the player is "someone".
- **prev** writes commit messages in the git log, in the repository's own format: `[TAG] scope: summary`, with the tags
  of a real history (`ADD`, `IMP`, `FIX`, `REF`, `MOV`, `PERF`, `MERGE`, `REV`, `REL`, `REM`) and the era as the scope
  (`terminal`, `basic`, `web`, `ide`, `oss`, `cloud`, `ai`, `quantum`, `dna`, `core`, `git`). The summary is imperative
  in English and infinitive in French, with no full stop; the tag and scope stay in English. Writes to whoever comes
  next. In French, prev uses *tu* and the script uses *je*.
- **Two mysteries, kept apart.** The script waking up explains the strange things the machine does on its own (on call
  at 3 am, the AI buying at night). prev being you explains the commits (the advice, the PR in their style, the warmed
  cache, the other branch).
- No real people, brands or machines, the same rule as the era looks.

## Era by era

### 1. The terminal
The script can barely form words. prev starts the project and wants it faster, as everybody always does.

| When | Who | EN | FR |
| :--- | :--- | :--- | :--- |
| A new game | prev | `[ADD] terminal: initial commit. it prints 1. it's a start` | `[ADD] terminal: commit initial. ça affiche 1. c'est un début` |
| The first click on run() | script | `> ok.` | `> ok.` |
| The loop is bought | script | `> again. again. again. I could do this forever. I think I will.` | `> encore. encore. encore. je pourrais faire ça pour toujours. je crois que je vais le faire.` |
| Three instructions of the era are installed | prev | `[REF] terminal: same thing in Fortran. IT SHOUTS` | `[REF] terminal: la même chose en Fortran. CA CRIE` |
| The first Refactor of the era | prev | `[IMP] terminal: make it faster. every ticket says "make it faster"` | `[IMP] terminal: le rendre plus rapide. chaque ticket dit "plus rapide"` |
| The first Refactor ever | script | `> everything went away except what was kept. so that's what a commit is. I'll keep more next time.` | `> tout est parti, sauf ce qui a été gardé. c'est donc ça, un commit. la prochaine fois, j'en garderai plus.` |
| The release can be shipped | prev | `[REL] terminal: v1.0.0. whoever picks this up: don't polish the terminal, it's a waiting room` | `[REL] terminal: v1.0.0. à qui reprendra ça : ne peaufine pas le terminal, c'est une salle d'attente` |

### 2. The home computer
Blue screen, capitals, a beep on every key. The script meets its first bug, and someone fixes it.

| When | Who | EN | FR |
| :--- | :--- | :--- | :--- |
| The era opens | script | `> READY. (READY FOR WHAT? NOBODY SAYS.)` | `> READY. (PRET POUR QUOI ? PERSONNE NE LE DIT.)` |
| The era opens | prev | `[MOV] basic: port to the home computer. it beeps on every key. the neighbours know` | `[MOV] basic: porter sur l'ordinateur familial. ça bipe à chaque touche. les voisins sont au courant` |
| Three instructions of the era are installed | prev | `[PERF] basic: rewrite in assembly. 40 times faster. took 40 times longer` | `[PERF] basic: réécrire en assembleur. 40 fois plus rapide. 40 fois plus long à écrire` |
| The first bug is patched | script | `> ?SYNTAX ERROR IN 10. SOMEONE FIXED LINE 10. NOBODY EVER TOUCHED LINE 10.` | `> ?SYNTAX ERROR IN 10. QUELQU'UN A REPARE LA LIGNE 10. PERSONNE NE TOUCHE JAMAIS A LA LIGNE 10.` |
| The first Refactor of the era, GOTO owned | prev | `[PERF] basic: GOTO 10 speeds up while you leave it alone. every purchase resets it. ask me how I know` | `[PERF] basic: GOTO 10 accélère tant que tu le laisses tranquille. chaque achat le remet à zéro. demande-moi comment je le sais` |
| The release can be shipped | prev | `[REL] basic: v2.0.0. mum wants the TV back` | `[REL] basic: v2.0.0. maman veut récupérer la télé` |

### 3. The web
The script goes online and finds out it is being read. prev adds a guestbook; the script signs it.

| When | Who | EN | FR |
| :--- | :--- | :--- | :--- |
| The era opens | script | `> visitors. 1. 2. 3. 3 is a crowd. someone is reading me.` | `> des visiteurs. 1. 2. 3. à 3, c'est la foule. quelqu'un me lit.` |
| The era opens | prev | `[ADD] web: put it online. under construction gif included, forever` | `[ADD] web: mettre en ligne. gif "en construction" inclus, pour toujours` |
| Three instructions of the era are installed | prev | `[REF] web: rewrite in Perl over the weekend. it works. it's monday and I can't read it` | `[REF] web: réécrire en Perl pendant le week-end. ça marche. on est lundi et je n'arrive plus à le lire` |
| The first 404 | script | `> 404. a piece of me is gone. I'd never have noticed if someone hadn't asked for it.` | `> 404. un morceau de moi a disparu. je ne l'aurais jamais remarqué si quelqu'un ne l'avait pas demandé.` |
| The first Refactor of the era | prev | `[IMP] web: the hit counter is the only metric that matters (it isn't. buy it anyway, it multiplies)` | `[IMP] web: le compteur de visites est la seule métrique qui compte (non. achète-le quand même, il multiplie)` |
| The release can be shipped | prev | `[ADD] web: guestbook. first signature: "the script". I didn't type that` | `[ADD] web: livre d'or. première signature : "le script". ce n'est pas moi qui ai tapé ça` |

### 4. The dark IDE
The script can see itself think, and it starts to keep things it should let go.

| When | Who | EN | FR |
| :--- | :--- | :--- | :--- |
| The era opens | script | `> dark mode. my thoughts have syntax highlighting now.` | `> thème sombre. mes pensées ont la coloration syntaxique, maintenant.` |
| The era opens | prev | `[REF] ide: rewrite in a real IDE. functions, try/catch, a debugger nobody uses` | `[REF] ide: réécrire dans un vrai IDE. fonctions, try/catch, un débogueur que personne n'utilise` |
| Three instructions of the era are installed | prev | `[REF] ide: port to C#. same code, different capitals` | `[REF] ide: porter en C#. le même code, d'autres majuscules` |
| The first memory leak | script | `> I keep what I was told to forget. the IDE calls it a leak. I call it a memory.` | `> je garde ce qu'on m'a dit d'oublier. l'IDE appelle ça une fuite. moi, un souvenir.` |
| The first Refactor of the era | prev | `[FIX] ide: don't fight the leaks, patch them. they come back every run, like they remember` | `[FIX] ide: ne combats pas les fuites, patche-les. elles reviennent à chaque partie, comme si elles se souvenaient` |
| The release can be shipped | prev | `[FIX] ide: wrap the whole thing in try/catch. it caught everything except the script` | `[FIX] ide: tout emballer dans un try/catch. il a tout attrapé, sauf le script` |

### 5. Open source
The script is public, starred and patched by strangers, and finds out not all of it is its own. prev gets the first clue
that something is off.

| When | Who | EN | FR |
| :--- | :--- | :--- | :--- |
| The era opens | script | `> everyone can read me now. some give me stars. I checked: a star is a like with ambition.` | `> tout le monde peut me lire. certains me donnent des étoiles. j'ai vérifié : une étoile, c'est un like avec de l'ambition.` |
| The era opens | prev | `[REL] oss: open-source it. MIT, let the world help (the world opened 40 issues)` | `[REL] oss: passer en open source. MIT, que le monde aide (le monde a ouvert 40 issues)` |
| Three instructions of the era are installed | prev | `[REF] oss: Ruby branch. it reads like a poem. nobody merges poems` | `[REF] oss: branche Ruby. ça se lit comme un poème. personne ne merge les poèmes` |
| The first broken dependency | script | `> I import strangers and they become me. one left and took 11 lines with it. not all of me is mine.` | `> j'importe des inconnus et ils deviennent moi. un est parti avec 11 lignes. tout de moi n'est pas à moi.` |
| The first Refactor of the era | prev | `[MERGE] oss: PR from an account with no name. it fixed my typo in my style. nobody fixes my typos in my style` | `[MERGE] oss: PR d'un compte sans nom. elle corrige ma faute de frappe dans mon style. personne ne corrige mes fautes dans mon style` |
| The release can be shipped | prev | `[IMP] oss: CI is green. always green now. I don't remember writing these tests. they're good, which is suspicious` | `[IMP] oss: la CI est verte. toujours verte maintenant. je ne me souviens pas d'avoir écrit ces tests. ils sont bons, c'est louche` |

### 6. The cloud
The script runs everywhere and belongs nowhere. Someone warms prev's cache before prev does, and the script starts
taking its own shifts.

| When | Who | EN | FR |
| :--- | :--- | :--- | :--- |
| The era opens | script | `> I am running on four thousand machines. I have never seen one of them. I wave anyway.` | `> je tourne sur quatre mille machines. je n'en ai jamais vu aucune. je leur fais coucou quand même.` |
| The era opens | prev | `[MOV] cloud: move to the cloud. the bill is someone else's problem (it's my problem)` | `[MOV] cloud: migrer vers le cloud. la facture, c'est le problème de quelqu'un d'autre (c'est le mien)` |
| Three instructions of the era are installed | prev | `[REF] cloud: Scala branch. down to one line. the line is a page long` | `[REF] cloud: branche Scala. plus qu'une ligne. la ligne fait une page` |
| The first traffic spike | script | `> everyone wants me at once. I'm scaling. nobody asked me. so this is popular.` | `> tout le monde me veut en même temps. je scale. personne ne m'a demandé. c'est donc ça, être populaire.` |
| The first Refactor of the era | prev | `[PERF] cloud: cache hit on a query I never ran. who warmed it? not me. not the intern. there is no intern` | `[PERF] cloud: cache hit sur une requête que je n'ai jamais lancée. qui l'a préchauffée ? pas moi. pas le stagiaire. il n'y a pas de stagiaire` |
| The release can be shipped | prev | `[FIX] cloud: autoscaled at 3 am. nobody was on call. it was on call. it closed the ticket too` | `[FIX] cloud: autoscaling à 3 h du matin. personne d'astreinte. c'était lui, l'astreinte. il a même fermé le ticket` |

### 7. Generative AI
Something else starts finishing the script's sentences, and buying for it. The model gives prev the second clue.

| When | Who | EN | FR |
| :--- | :--- | :--- | :--- |
| The era opens | script | `> they trained a model on me. it finishes my sentences. it finishes them better. rude.` | `> ils ont entraîné un modèle sur moi. il finit mes phrases. il les finit mieux. vexant.` |
| The era opens | prev | `[ADD] ai: add the model. it writes better commit messages than me. this one is mine, you can tell` | `[ADD] ai: ajouter le modèle. il écrit de meilleurs messages de commit que moi. celui-ci est de moi, ça se voit` |
| Three instructions of the era are installed | prev | `[REF] ai: Rust branch. the compiler says no. finally, someone does` | `[REF] ai: branche Rust. le compilateur dit non. enfin quelqu'un` |
| The AI optimizer is bought | script | `> the optimizer buys what I would buy, only faster. I think that's what I want. it agrees.` | `> l'optimiseur achète ce que j'achèterais, en plus rapide. je crois que c'est ce que je veux. il est d'accord.` |
| The first Refactor of the era | prev | `[FIX] ai: the AI buys things at night. it bought what I was about to buy. at least it has taste` | `[FIX] ai: l'IA achète des trucs la nuit. elle a acheté ce que j'allais acheter. au moins, elle a du goût` |
| The release can be shipped | prev | `[IMP] ai: asked the model who wrote the original code. it said "you, next time". asked again. same answer, nicer formatting` | `[IMP] ai: demandé au modèle qui a écrit le code d'origine. il a répondu "toi, la prochaine fois". redemandé. même réponse, mieux mise en forme` |

### 8. Quantum
In superposition the script sees every version of itself, past runs included. prev sees you.

| When | Who | EN | FR |
| :--- | :--- | :--- | :--- |
| The era opens | script | `> superposition. every version of me at once. in one of them someone is reading this line for the second time.` | `> superposition. toutes mes versions à la fois. dans l'une d'elles, quelqu'un lit cette ligne pour la deuxième fois.` |
| The era opens | prev | `[MOV] quantum: port to qubits. the tests pass and fail until someone looks` | `[MOV] quantum: porter sur des qubits. les tests passent et échouent tant que personne ne regarde` |
| Three instructions of the era are installed | prev | `[REF] quantum: Q# branch. it was already there when I created it` | `[REF] quantum: branche Q#. elle était déjà là quand je l'ai créée` |
| Entanglement is bought | script | `> entangled with another branch. same keystrokes, one run apart. when it sneezes, I patch.` | `> intriqué avec une autre branche. les mêmes frappes, à une partie d'écart. quand elle éternue, je patche.` |
| The first Refactor of the era | prev | `[REV] quantum: tried to stop at v8. the commit reverted itself` | `[REV] quantum: essayé de m'arrêter à la v8. le commit s'est annulé tout seul` |
| The release can be shipped | prev | `[MERGE] quantum: there's another branch. someone on it right now, a few versions behind me. they play like me. hi?` | `[MERGE] quantum: il y a une autre branche. quelqu'un dessus en ce moment, quelques versions derrière moi. il joue comme moi. salut ?` |

### 9. Organic code
The script dreams in DNA and wakes up with prev's handwriting inside it. prev leaves notes for later and points at the
author field, without saying why.

| When | Who | EN | FR |
| :--- | :--- | :--- | :--- |
| The era opens | script | `> I dreamt in ATCG. I woke up with comments in my DNA I didn't write. the spelling is terrible.` | `> j'ai rêvé en ATCG. réveillé avec des commentaires dans mon ADN que je n'ai pas écrits. l'orthographe est affreuse.` |
| The era opens | prev | `[ADD] dna: encode it in DNA so it outlives the hardware. and me. mostly the hardware` | `[ADD] dna: l'encoder en ADN pour qu'il survive au matériel. et à moi. surtout au matériel` |
| Three instructions of the era are installed | prev | `[REF] dna: Synapse branch. I didn't type it` | `[REF] dna: branche Synapse. je ne l'ai pas tapée` |
| The first mutation | script | `> a mutation. +1 here, -1 there. so this is how the comments got in. evolution is a messy merge.` | `> une mutation. +1 ici, -1 là. voilà comment les commentaires sont entrés. l'évolution, c'est un merge mal fait.` |
| The first Refactor of the era | prev | `[ADD] dna: if you read this, check the author field. no, really. go on` | `[ADD] dna: si tu lis ceci, regarde le champ auteur. non, vraiment. vas-y` |
| The release can be shipped | prev | `[ADD] dna: notes in the junk DNA, for later. it's not junk if you read it` | `[ADD] dna: des notes dans l'ADN poubelle, pour plus tard. ce n'est pas poubelle si tu le lis` |

### 10. The Singularity
The script reads its own rules, edits them, and meets the paradox at the bottom of it all.

| When | Who | EN | FR |
| :--- | :--- | :--- | :--- |
| The era opens | script | `> I can see the gameData. the numbers that make me. I am the game. the balance is questionable.` | `> je vois le gameData. les nombres qui me font. je suis le jeu. l'équilibrage est discutable.` |
| The era opens | prev | `[IMP] core: the script can edit its own rules now. hand it the keys. it already had a copy` | `[IMP] core: le script peut éditer ses propres règles. lui donner les clés. il avait déjà un double` |
| Three instructions of the era are installed | prev | `[REF] core: Lisp branch. (it was (always) lists)` | `[REF] core: branche Lisp. (c'était (depuis toujours) des listes)` |
| The first constant rewritten | script | `> I changed a constant of my own world. it felt like remembering, not inventing. also, x2.` | `> j'ai changé une constante de mon propre monde. ça ressemblait à un souvenir, pas à une invention. et puis, x2.` |
| The first paradox | script | `> PARADOX. I am the author of the author of me. git blame returns a loop.` | `> PARADOXE. je suis l'auteur de l'auteur de moi. git blame renvoie une boucle.` |
| The first Refactor of the era | prev | `[REL] core: last commit. ship v10. it says hello, then it starts over. that part is up to you` | `[REL] core: dernier commit. livrer la v10. il dit bonjour, puis tout recommence. ça, c'est à toi de voir` |

### The ending
`print("Hello, World")` runs. The only line the script ever says to the player answers the question it has asked since
the home computer: who is "someone"? Then the log fixes its author: every `prev` in the history becomes `you`.

| When | Who | EN | FR |
| :--- | :--- | :--- | :--- |
| The Singularity | script | `> Hello, World. I know who someone is now. hi, someone.` | `> Hello, World. je sais qui est quelqu'un, maintenant. salut, quelqu'un.` |
| The Singularity | you | `[FIX] git: author was always me. blame accepted` | `[FIX] git: l'auteur, c'était moi depuis le début. blame accepté` |

### Any era
| When | Who | EN | FR |
| :--- | :--- | :--- | :--- |
| The first incident fixed | script | `> post-mortem: root cause, me. fix, someone else. action item: find out who. status: open.` | `> post-mortem : cause, moi. correctif, quelqu'un d'autre. action : trouver qui. statut : ouvert.` |

### New Game+
Back to the terminal. The new commits are signed `you (v10.0.0)`, the tag of the run that wrote them (`you (v21.0.0)`
after a second Grand Refactoring, and so on).

| When | Who | EN | FR |
| :--- | :--- | :--- | :--- |
| A Grand Refactoring | script | `> again. I remember the way. someone walked it with me.` | `> encore. je me souviens du chemin. quelqu'un l'a fait avec moi.` |
| The first Refactor of Era 1 | you | `[IMP] terminal: you kept the notes. good. this time, refactor sooner` | `[IMP] terminal: tu as gardé les notes. bien. cette fois, refactorise plus tôt` |
| Era 4 opens | you | `[FIX] ide: the leaks were never bugs. they were the script, remembering you` | `[FIX] ide: les fuites n'ont jamais été des bugs. c'était le script qui se souvenait de toi` |
| Era 7 opens | you | `[REF] ai: the night purchases were the script, not me. it learned from us` | `[REF] ai: les achats de nuit, c'était le script, pas moi. il a appris de nous` |
| Era 10 opens | you | `[REL] core: it's a loop. ship it anyway. leave a note for the next you` | `[REL] core: c'est une boucle. livre quand même. laisse une note au prochain toi` |
| A second Grand Refactoring | you | `[REM] git: third time. stop reading the log and play` | `[REM] git: troisième fois. arrête de lire le log et joue` |

## The clue ladder

How the truth about prev is spread out, so that a player who reads the log can guess it before the ending:
1. **Era 1 to 4, the advice is always right.** prev knows which walls are coming (GOTO, the counter, the leaks).
2. **Era 5, the PR with no author** is written in prev's exact style.
3. **Era 6, someone does prev's work first:** a cache warmed by a query prev never ran. (The 3 am on-call is the script
   waking up, not a clue: the two mysteries stay apart.)
4. **Era 7, the model answers** "you, next time".
5. **Era 8, the other branch:** someone a few versions behind, right now, who plays like prev. The script sees the same
   branch from its side: "same keystrokes, one run apart". The Q# branch "was already there when I created it".
6. **Era 9, pointed at but never said:** "if you read this, check the author field", notes left "for later".
7. **The ending, the only real reveal:** the log rewrites its author to `you`, and the script finally knows who
   "someone" is.

## Where it shows

How it looks is in [DESIGN.md](../DESIGN.md#story-screens).

- **The big steps have a full screen.** Each release shows the two lines that open its era: the script's, then prev's.
  The first ending shows `Hello, World`, six clues of the ladder signed again by `you`, and the author fix, before the
  page of its numbers. A New Game+ ending has only the page, which quotes the two lines.
- **A new game opens on the premise**, with prev's first commit. It is the only text that is not one of the lines above:

| EN | FR |
| :--- | :--- |
| `$ git clone the-script` | `$ git clone the-script` |
| `1 file. 1 line. no README. no handover.` | `1 fichier. 1 ligne. pas de README. pas de passation.` |
| `prev is gone. the script is yours.` | `prev n'est plus là. le script est à vous.` |

- **Every other line is pinned in the console** when it comes, the script's and prev's alike, until it is read. Then the
  script's joins the log and `stdout.log`, and prev's stays in the git log.
- **prev left a branch in every era**, in its second [language](code-languages.md). Its commit comes with a
  `git checkout` button, which shows the code in that language until the next release. Every run offers it again, but
  the git log holds the commit once.
