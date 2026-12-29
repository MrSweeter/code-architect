# Changelog

What changes for players in each version of The Code Architect, newest first. These versions are the site's, not the
`vMAJOR.MINOR.PATCH` you ship in the game.

## v0.1.3 - 2026-12-29

### New

- **The story on full screens.** A new game, each release and the first ending have a drawn screen, in two styles to
  choose from. New story lines are pinned in the console for the time to read them, and a dot on the Git tab marks an
  unread commit.
- **prev's branches.** In every era, prev leaves a branch in the era's second language: check it out from the console.
- **Your currency.** Dollar, euro, pound, yen or bitcoin, in the settings. Only the symbol changes, and a currency
  waits for the era where it exists.
- **Wall of fame.** Players now light up a Dyson sphere, with a ranking and a foil card each to collect. Several endings
  sent from one GitHub account are grouped under one player.

### Changed

- Era 1 has a new text-mode terminal look in the Classic and Desk designs.
- On phones, the instructions get most of the screen, and the game always uses the Classic design. Your chosen design
  comes back on a wider screen.
- `run()` earns nothing during a critical incident: fix it first.
- A purchase you can't make now shows what is missing.
- Every level of `x` costs about 15 % less.
- Only your own clicks and key presses count.
- The wall checks an entry as soon as it is sent, and refuses one that was changed by hand or is already there.
  Before you send yours, press **"Reload to update" in the settings** if it shows: older versions don't add the check code
  it needs.

### Fixed

- The button that fixes an incident stays in sight, and its text is readable in the Desk design.
- The number of a `run()` from the keyboard no longer lands outside the editor.
- Era 2 fits the window in the Classic design.
- The Foil card no longer looks framed twice.

Saves of the earlier betas still load.

[All changes](https://github.com/MrSweeter/code-architect/compare/v0.1.2-beta.1...v0.1.3)

## v0.1.2-beta.1 - 2026-12-27

### Fixed

- Accepted players now show on the wall of fame.
- The wall opens for players who installed the game, even without the final slash in its address.

[All changes](https://github.com/MrSweeter/code-architect/compare/v0.1.2-beta.0...v0.1.2-beta.1)

## v0.1.2-beta.0 - 2026-12-27

### Changed

- Players join the wall of fame as soon as their entry is accepted, without waiting for a new version of the game.

[All changes](https://github.com/MrSweeter/code-architect/compare/v0.1.1-beta.0...v0.1.2-beta.0)

## v0.1.1-beta.0 - 2026-12-27

### New

- **End card.** At the ending, make an image of your numbers: six designs, landscape or portrait.
- **Wall of fame.** A page for the players who reached the ending. The game opens a form with your numbers filled in and
  sends nothing itself. If you finished before this version, you can make a card too.

### Fixed

- The end screen scrolls on phones, so the Grand Refactoring can be reached.
- iOS no longer zooms in on text fields.

[All changes](https://github.com/MrSweeter/code-architect/compare/v0.1.0-beta.0...v0.1.1-beta.0)

## v0.1.0-beta.0 - 2026-12-23

The first public beta.

- Ten eras of computing, about ten hours to the ending, then New Game+.
- Three designs, 20 programming languages for the script, English and French.
- Plays on a computer or a phone, can be installed and played offline.
- Saves stay in your browser, and can be downloaded and imported as a file.

[All changes](https://github.com/MrSweeter/code-architect/commits/v0.1.0-beta.0)
