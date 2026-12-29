import { ERAS } from '../../../core/data/eras';
import { CODE_LANGUAGE_IDS, type CodeLanguageId, ERA_IDS, type EraId } from '../../../core/types';
import type { Formatter } from '../formatter';
import { CODE_LANGUAGES } from './languages';

/** What the player picked: `auto` follows the era, anything else pins a language. */
export type CodeLanguageSetting = 'auto' | CodeLanguageId;

export function isCodeLanguageSetting(value: unknown): value is CodeLanguageSetting {
    return value === 'auto' || (CODE_LANGUAGE_IDS as readonly unknown[]).includes(value);
}

/** The language "Auto" shows in an era: the first of the two it brings. */
export function nativeLanguage(era: EraId): CodeLanguageId {
    return ERAS[era].languages[0];
}

/** The other language of an era: the branch prev left, which its commit offers to check out. */
export function branchLanguage(era: EraId): CodeLanguageId {
    return ERAS[era].languages[1];
}

/** The two languages of every era reached so far: nothing from later eras is listed. */
export function languageGroups(era: EraId): { era: EraId; languages: readonly [CodeLanguageId, CodeLanguageId] }[] {
    return ERA_IDS.filter((id) => id <= era).map((id) => ({ era: id, languages: ERAS[id].languages }));
}

/** The language shown: the pinned one if its era is reached, else the era's native language. */
export function resolveLanguage(setting: CodeLanguageSetting, era: EraId): CodeLanguageId {
    const reached = languageGroups(era).some((group) => (group.languages as readonly string[]).includes(setting));
    return setting !== 'auto' && reached ? setting : nativeLanguage(era);
}

/** Name as the player reads it: proper nouns stay as they are, Prompt is translated. */
export function languageName(id: CodeLanguageId, fmt: Formatter): string {
    return id === 'prompt' ? fmt.t('codeLanguage.prompt') : CODE_LANGUAGES[id].name;
}
