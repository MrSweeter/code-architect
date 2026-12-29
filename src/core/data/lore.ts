import { hasEnded } from '../formulas';
import {
    type AnomalyKind,
    type EraId,
    type GameState,
    LORE_IDS,
    type LoreId,
    type LoreVoice,
    REWRITE_IDS,
    type UpgradeId,
} from '../types';
import { ERAS } from './eras';

export interface LoreDef {
    voice: LoreVoice;
    /** Quoted on the screen of the release that opens this era (one script line, one commit). */
    opens?: EraId;
    /** New Game+ commits: the Grand Refactorings needed, which also names the run that wrote them. */
    ngPlus?: number;
    when: (state: GameState) => boolean;
}

/** Era `era` is reached. */
const reached = (era: EraId) => (state: GameState) => state.era >= era;

/**
 * A Refactor was done in `era`. A later era counts too, so a beat the player skipped still unlocks on
 * the way, and the ending counts for Era 10, whose last Refactor may come after it.
 */
const refactoredIn = (era: EraId) => (state: GameState) =>
    state.era > era || state.singularityAt !== null || (state.era === era && state.eraRefactors >= 1);

/** Enough lifetime Commits for the release that leaves `era`. */
const shippable = (era: Exclude<EraId, 10>) => (state: GameState) =>
    state.era > era || state.lifetimeCommits >= ERAS[(era + 1) as EraId].unlockLifetimeCommits;

const bought = (id: UpgradeId) => (state: GameState) => state.upgrades[id] > 0;

/** The save keeps no patch count per anomaly kind: the beat comes with the first one seen. */
const spawned = (kind: AnomalyKind) => (state: GameState) => state.anomalies.some((anomaly) => anomaly.kind === kind);

const newGamePlus =
    (cycles: number, also: (state: GameState) => boolean = () => true) =>
    (state: GameState) =>
        state.ngPlus >= cycles && also(state);

/** The story of docs/lore.md; the text lives in the catalogs under `lore.<id>`. */
export const LORE: Record<LoreId, LoreDef> = {
    p1_init: { voice: 'prev', when: () => true },
    s1_ok: { voice: 'script', when: (state) => state.stats.manualRuns >= 1 },
    s1_again: { voice: 'script', when: bought('while_loop') },
    p1_faster: { voice: 'prev', when: refactoredIn(1) },
    s1_commit: { voice: 'script', when: (state) => state.refactorCount >= 1 || state.era > 1 },
    p1_ready: { voice: 'prev', when: shippable(1) },

    s2_ready: { voice: 'script', opens: 2, when: reached(2) },
    p2_port: { voice: 'prev', opens: 2, when: reached(2) },
    s2_fixed: { voice: 'script', when: (state) => state.stats.anomaliesPatched >= 1 },
    p2_goto: {
        voice: 'prev',
        when: (state) => state.era > 2 || (refactoredIn(2)(state) && bought('goto_loop')(state)),
    },
    p2_tv: { voice: 'prev', when: shippable(2) },

    s3_visitors: { voice: 'script', opens: 3, when: reached(3) },
    p3_online: { voice: 'prev', opens: 3, when: reached(3) },
    s3_404: { voice: 'script', when: spawned('not_found') },
    p3_counter: { voice: 'prev', when: refactoredIn(3) },
    p3_guestbook: { voice: 'prev', when: shippable(3) },

    s4_dark: { voice: 'script', opens: 4, when: reached(4) },
    p4_ide: { voice: 'prev', opens: 4, when: reached(4) },
    s4_leak: { voice: 'script', when: spawned('mem_leak') },
    p4_leaks: { voice: 'prev', when: refactoredIn(4) },
    p4_catch: { voice: 'prev', when: shippable(4) },

    s5_stars: { voice: 'script', opens: 5, when: reached(5) },
    p5_mit: { voice: 'prev', opens: 5, when: reached(5) },
    s5_strangers: { voice: 'script', when: spawned('dep_break') },
    p5_pr: { voice: 'prev', when: refactoredIn(5) },
    p5_green: { voice: 'prev', when: shippable(5) },

    s6_machines: { voice: 'script', opens: 6, when: reached(6) },
    p6_cloud: { voice: 'prev', opens: 6, when: reached(6) },
    s6_spike: { voice: 'script', when: spawned('ddos_attack') },
    p6_cache: { voice: 'prev', when: refactoredIn(6) },
    p6_oncall: { voice: 'prev', when: shippable(6) },

    s7_model: { voice: 'script', opens: 7, when: reached(7) },
    p7_model: { voice: 'prev', opens: 7, when: reached(7) },
    s7_optimizer: { voice: 'script', when: bought('ai_optimizer') },
    p7_night: { voice: 'prev', when: refactoredIn(7) },
    p7_next: { voice: 'prev', when: shippable(7) },

    s8_every: { voice: 'script', opens: 8, when: reached(8) },
    p8_port: { voice: 'prev', opens: 8, when: reached(8) },
    s8_branch: { voice: 'script', when: bought('entangle') },
    p8_stop: { voice: 'prev', when: refactoredIn(8) },
    p8_hi: { voice: 'prev', when: shippable(8) },

    s9_dream: { voice: 'script', opens: 9, when: reached(9) },
    p9_dna: { voice: 'prev', opens: 9, when: reached(9) },
    s9_mutation: { voice: 'script', when: spawned('mutation') },
    p9_author: { voice: 'prev', when: refactoredIn(9) },
    p9_junk: { voice: 'prev', when: shippable(9) },

    s10_game: { voice: 'script', opens: 10, when: reached(10) },
    p10_keys: { voice: 'prev', opens: 10, when: reached(10) },
    s10_remember: { voice: 'script', when: (state) => REWRITE_IDS.some((id) => state.rewrites[id] > 0) },
    s10_paradox: { voice: 'script', when: spawned('paradox') },
    p10_last: { voice: 'prev', when: refactoredIn(10) },

    s_hello: { voice: 'script', when: hasEnded },
    p_reveal: { voice: 'you', when: hasEnded },
    s_incident: { voice: 'script', when: (state) => state.stats.incidents >= 1 && state.critical === null },

    s_again: { voice: 'script', when: newGamePlus(1) },
    n1_notes: { voice: 'you', ngPlus: 1, when: newGamePlus(1, (state) => state.refactorCount >= 1 || state.era > 1) },
    n4_leaks: { voice: 'you', ngPlus: 1, when: newGamePlus(1, reached(4)) },
    n7_night: { voice: 'you', ngPlus: 1, when: newGamePlus(1, reached(7)) },
    n10_loop: { voice: 'you', ngPlus: 1, when: newGamePlus(1, reached(10)) },
    n_third: { voice: 'you', ngPlus: 2, when: newGamePlus(2) },
};

/** Beats that have a full screen to themselves: the opening of a new game, a release, the ending. */
export function hasOwnScreen(id: LoreId): boolean {
    return id === 'p1_init' || id === 's_hello' || id === 'p_reveal' || LORE[id].opens !== undefined;
}

/** The script line and the commit quoted on the screen of the release that opens `era`. */
export function eraOpening(era: EraId): { script: LoreId | null; commit: LoreId | null } {
    const ids = LORE_IDS.filter((id) => LORE[id].opens === era);
    return {
        script: ids.find((id) => LORE[id].voice === 'script') ?? null,
        commit: ids.find((id) => LORE[id].voice !== 'script') ?? null,
    };
}
