import { currentVersion, formatVersion } from '../../core/engine/release';
import { rewriteValue } from '../../core/formulas';
import { type GameState, REWRITE_IDS, SKILL_IDS } from '../../core/types';
import type { ManifestDoc } from './code/formats';
import type { Formatter } from './formatter';

/** The project as package managers know it: the slug of package.json. */
const TITLE = 'code-architect';

/**
 * The manifest file: what survives a Refactor. The release and the Refactors done, the skills bought
 * with Commits as dependencies, and the constants of gameData with their current value.
 */
export function manifestDoc(state: GameState, fmt: Formatter): ManifestDoc {
    return {
        title: TITLE,
        comment: fmt.t('script.manifestComment'),
        none: fmt.t('script.manifestNone'),
        sections: [
            {
                kind: 'project',
                comment: fmt.t('script.manifestProject'),
                entries: [
                    { key: 'name', value: TITLE },
                    // Package managers want a bare semantic version: the game's v prefix stays in its tags.
                    { key: 'version', value: formatVersion(currentVersion(state)).replace(/^v/, '') },
                    { key: 'era', value: state.era },
                    { key: 'refactors', value: state.refactorCount },
                    { key: 'grand_refactors', value: state.ngPlus },
                    { key: 'commits', value: state.commits },
                    { key: 'lifetime_commits', value: state.lifetimeCommits },
                ],
            },
            {
                kind: 'skills',
                comment: fmt.t('script.manifestSkills'),
                entries: SKILL_IDS.filter((id) => state.skills[id] > 0).map((id) => ({
                    key: id,
                    value: state.skills[id],
                })),
            },
            {
                kind: 'gameData',
                comment: fmt.t('script.manifestGameData'),
                entries: REWRITE_IDS.map((id) => ({
                    key: id,
                    value: rewriteValue(state, id),
                    upgrade: 'rewrite_const' as const,
                })),
            },
        ],
    };
}
