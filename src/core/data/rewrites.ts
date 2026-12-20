import type { RewriteId } from '../types';

/**
 * Values of each constant that `edit(gameData)` can rewrite: tier 0 is the default, each pick moves one
 * tier up. 5 constants x 2 tiers = the 10 levels of rewrite_const.
 */
export const REWRITES: Record<RewriteId, readonly [number, number, number]> = {
    /** Seconds per cycle before any speed bonus. */
    base_delay: [1, 0.5, 0.25],
    /** var_x milestone interval, in levels. */
    milestone_every: [25, 20, 15],
    /** Income bonus coefficient of unspent Commits. */
    commit_bonus: [0.2, 0.24, 0.288],
    /** Base multiplier of a lucky cycle. */
    crit_base: [100, 150, 200],
    /** Shortest average gap between two anomalies, in seconds: 154 RAM slots would give one every 6.5 s. */
    anomaly_cap: [15, 30, 60],
};

export const MAX_REWRITE_TIER = 2;
