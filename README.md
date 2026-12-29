# The Code Architect / L'Architecte du Code

**An incremental game where your upgrades are lines of code.** You start with `let x = 1;` and a `run();` to click, then
grow the script across ten eras of computing, from a 1970s terminal to the Singularity.

**[Play in your browser](https://mrsweeter.github.io/code-architect/)**, on a computer or a phone, in English or French.
It's free, with no account: your game is saved in your browser. Once loaded, it can be installed and played offline.

[![Era 4, Dark IDE: the script in Java in an editor, the next release to reach, and the instructions to buy](docs/images/game.webp)](https://mrsweeter.github.io/code-architect/)

## The game

1. **Write the script.** Every instruction you buy appears in the code, and the code is what earns money. `while (true)`
   makes it run by itself.
2. **Refactor.** Start the script over and turn the run into Git Commits, which make the next one stronger.
3. **Ship.** With enough Commits, `git tag v1.0.0 && deploy --prod` opens the next era, with its own look, language,
   instructions and bugs to patch.
4. **Say hello.** After about ten hours of play, the last release prints `Hello, World`. A Grand Refactoring (New Game+)
   can then start it all again, with Commits doubled.

Along the way, the script wakes up and talks to itself in the console, while a previous developer leaves commits in the
git log.

![The nine other eras: Terminal, 8-bit, Web 1.0, Open Source, Cloud, AI, Quantum, Organic and Singularity](docs/images/eras.webp)

In the settings, you can also pick one of three designs (Classic IDE, Ops Dashboard, Retro Desk), one of 20
programming languages for the script, and the currency it earns.

## Wall of fame

Reach the ending, and the game draws a card of your numbers, in one of six designs. Save it, share it, or send it to
join the **[wall of fame](https://mrsweeter.github.io/code-architect/wall/)**. Joining takes a GitHub account. The game
itself sends nothing: it opens a form with your numbers filled in, and you choose to submit it.

![The six designs: Dyson sphere, Retro desk, Ten machines, Ten numbers, Foil card and The tower](docs/images/cards-landscape.webp)

![The wall of fame: a player's line, open on their end card, beside a Dyson sphere with one lit panel out of 40](docs/images/wall-sphere.webp)

*These are examples: the name is the author's, the numbers are those of a bot.*

<details>
<summary>More images: the cards in portrait and how to make one</summary>

![The same six designs in portrait](docs/images/cards-portrait.webp)

![The end card dialog: the card, then the name, the design, the era theme and the format to choose](docs/images/card-dialog.webp)

</details>

<details>
<summary>The end screen (spoiler: it shows the last lines of the story)</summary>

![The end screen: Hello, World, the numbers of the ending, then the buttons to make an end card and to see the wall](docs/images/end-screen.webp)

</details>

## Feedback

Found a bug, or an era that drags on? [Open an issue](https://github.com/MrSweeter/code-architect/issues/new/choose).
Attach your save if you can (Settings, "Download save"): it shows exactly where you are.

## Run it locally

With Node 24:

```sh
npm install
npm run dev        # then open http://localhost:5173/
```

The game is a static site in Svelte 5 and TypeScript, without a backend. The rules are pure TypeScript, so the tests and
a balance simulator play the same engine as the browser. The other commands, the architecture and the releases are in
[docs/development.md](docs/development.md).

## Docs

| Document | What it holds |
| :--- | :--- |
| [GAME.md](GAME.md) | The rules, the instruction tree and the pacing. Spoils the game. |
| [docs/eras/](docs/eras/README.md) | The timeline, then the ten eras one by one. |
| [docs/lore.md](docs/lore.md) | The story, ending included. |
| [docs/code-languages.md](docs/code-languages.md) | The 20 languages the script can be shown in. |
| [DESIGN.md](DESIGN.md) | The UI and UX: tokens, designs, effects, screen, shop, keyboard, text. |
| [CHANGELOG.md](CHANGELOG.md) | What each version changes for players. |
| [docs/development.md](docs/development.md) | Commands, architecture, debug panel, saves, wall of fame, simulator, CI and releases. |
| [AGENTS.md](AGENTS.md) | The rules every change follows, for coding agents and people. [.claude/](.claude/) holds the shared Claude Code setup. |
| [docs/design-doc.fr.md](docs/design-doc.fr.md) | The original design doc, in French. Historical: its numbers are old. |
