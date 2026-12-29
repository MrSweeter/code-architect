---
name: add-text
description: Add or change player-facing text in The Code Architect, in English and French. Use when a component, console line, toast, hint, lore beat, shop description or settings label needs new or different words, or when a hard-coded string turns up in a component.
---

# Add or change player text

All player text lives in two catalogs: `src/i18n/messages/en.ts` (the reference, which the `Messages` type is built
from) and `src/i18n/messages/fr.ts`. Components never hard-code text. The only exception is the debug panel
(`src/ui/debug/`), which is developer-only and stays in English.

## Steps

1. **Find the section.** Keys are grouped by where the text appears (`skill`, `anomaly`, `incident`, `rewrite`,
   `lore`, `hint`, `settings`, ...). Reuse a key that already says the same thing.
2. **Add the English key** in `en.ts`. Placeholders are `{name}`, filled by the caller.
3. **Add the French key** in `fr.ts`, at the same path, with the same placeholder names. TypeScript refuses a catalog
   with a missing key (`Messages` type), and `tests/i18n/i18n.test.ts` checks that every language has the same keys
   and placeholders.
4. **Use it** through the translator the component already receives (`fmt.t('section.key', { name })`). Never build a
   sentence by concatenating keys: word order differs between the languages.
5. **Format numbers, money and durations** with `src/i18n/format.ts` (`formatMoney`, `formatNumber`,
   `formatDuration`). They follow the locale: `$12.5M` in English, `12,5 M$` in French, which also uses the long scale
   (`Md`, `Bn`). In the UI, call `fmt.money`: it also shows the currency the player picked.

## French style

- The French text is as short as the English one, because UI space is tight, especially in the status bar and on
  mobile.
- Keep code in code form: `run()`, `edit(gameData)`, `git tag` stay as they are.
- Put a plain space before `:`, `;`, `!` and `?`, as the existing French strings do.

## Check

```sh
npm run check && npm test
```

For text visible in the game, look at it in both languages: Settings, then Language, on `npm run dev`. The artboards
(`/artboards/`) show every component in every era.
