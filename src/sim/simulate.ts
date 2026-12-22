import { UPGRADES } from '../core/data/upgrades';
import { patchAnomaly } from '../core/engine/anomalies';
import { collectingContext, type EngineContext } from '../core/engine/context';
import { incidentFixStep } from '../core/engine/criticals';
import { applyOfflineProgress, recordSessionAverage } from '../core/engine/offline';
import { refactor } from '../core/engine/prestige';
import { releaseBlocker } from '../core/engine/release';
import { manualRun, tick } from '../core/engine/tick';
import { currentEra } from '../core/formulas';
import { createSeededRng } from '../core/rng';
import { createInitialState } from '../core/state';
import { type EraId, type GameEvent, type GameState, type Rng, UPGRADE_IDS, type UpgradeId } from '../core/types';
import {
    type HumanTraits,
    type Policy,
    savingForGoal,
    shipGoals,
    shouldRefactor,
    spendCommits,
    spendMoney,
} from './policy';

/** Pacing of one era, to spot walls: long waits with nothing to buy. */
export interface EraPacing {
    /** Seconds from the era opening to its release being unlocked by Commits (null: never, or last era). */
    releaseUnlockedAfter: number | null;
    /** Seconds from the release unlocked to the next era: the run spent saving its price. */
    releaseWall: number | null;
    /** Longest stretch, in seconds, without buying an instruction level (Refactorings end a stretch). */
    longestIdle: number;
    /** Seconds from the era opening until every instruction of the era has its first level. */
    contentInstalledAfter: number | null;
    /** Instructions of the era still not installed when it ended: priced beyond their era. */
    notInstalled: UpgradeId[];
}

export interface SimulationReport {
    firstAutomationAt: number | null;
    eraReachedAt: Partial<Record<EraId, number>>;
    /** When the Singularity, the ending, was reached. */
    singularityAt: number | null;
    refactors: { at: number; commits: number; runSeconds: number }[];
    anomaliesPatched: number;
    /** Critical anomalies that struck, and the seconds of play production stayed down for them. */
    incidents: number;
    downtime: number;
    pacing: Partial<Record<EraId, EraPacing>>;
    /** Calendar seconds when the simulation stopped, breaks included. */
    endedAt: number;
    /** Seconds spent with the game open: `endedAt` without the session breaks. */
    playedSeconds: number;
    /** Money granted by the offline catch-up after the session breaks. */
    offlineEarned: number;
    final: GameState;
}

export interface SimulationOptions {
    policy: Policy;
    /** Seconds of play to simulate; session breaks come on top. */
    maxSeconds: number;
    step?: number;
    seed?: number;
    /** Stop as soon as this era is reached. */
    stopAtEra?: EraId;
    /** Stop at the ending: free play after it says nothing about the pace. */
    stopAtEnding?: boolean;
}

function patchDue(state: GameState, policy: Policy, ctx: ReturnType<typeof collectingContext>): void {
    const delay = policy.patchDelay;
    if (delay === null) {
        return;
    }
    // Chosen before acting: patching removes anomalies from `state.anomalies`.
    const due = state.anomalies.filter((anomaly) => state.time - anomaly.spawnedAt >= delay);
    for (const anomaly of due) {
        patchAnomaly(state, anomaly.uid, ctx);
    }
}

/** One step of the incident fix per second once the bot has noticed; `atVisit` for those who notice on a visit. */
function fixIncidentDue(state: GameState, policy: Policy, ctx: EngineContext, atVisit: boolean): void {
    const critical = state.critical;
    if (!critical) {
        return;
    }
    const delay = policy.incidentFixDelay;
    if (delay === null) {
        // Back at the screen: the whole fix, a few seconds the bot spends there anyway.
        while (atVisit && state.critical) {
            incidentFixStep(state, ctx);
        }
        return;
    }
    if (state.time - critical.spawnedAt >= delay) {
        incidentFixStep(state, ctx);
    }
}

function shop(state: GameState, policy: Policy, ctx: EngineContext, report: SimulationReport, clock: number): void {
    spendMoney(state, ctx);
    if (shouldRefactor(state, policy)) {
        const runSeconds = state.time;
        const commits = refactor(state, ctx);
        report.refactors.push({ at: clock, commits, runSeconds });
        spendCommits(state, ctx, policy);
        spendMoney(state, ctx);
    }
}

/** A factor of `1 ± share`, uniform: the unevenness of a human player. */
function jitter(rng: Rng, share: number): number {
    return 1 + share * (2 * rng() - 1);
}

/** Seconds a human player spends reading what this step brought: new cards, a new era, the story. */
function readingSeconds(events: readonly GameEvent[], human: HumanTraits, firstRefactor: boolean): number {
    let seconds = 0;
    for (const event of events) {
        if (event.type === 'purchase' && !event.auto && event.level === 1 && event.target in UPGRADES) {
            seconds += human.readInstallSeconds;
        } else if (event.type === 'released') {
            const opened = UPGRADE_IDS.filter((id) => UPGRADES[id].era === event.era).length;
            seconds += human.readEraInstructionSeconds * opened;
        } else if (event.type === 'lore') {
            seconds += human.readLoreSeconds;
        } else if (event.type === 'refactor' && firstRefactor) {
            seconds += human.readFirstRefactorSeconds;
        }
    }
    return seconds;
}

/** Follows purchases, Refactorings and release unlocks tick by tick to fill `report.pacing`. */
class PacingTracker {
    private readonly firstInstall = new Map<string, number>();
    private levels = 0;
    private refactors = 0;
    private lastEvent = 0;
    private era: EraId = 1;
    private eraStart = 0;
    private unlockedAt: number | null = null;

    constructor(private readonly report: SimulationReport) {
        report.pacing[1] = this.blank();
    }

    observe(state: GameState, clock: number): void {
        const era = currentEra(state);
        if (era !== this.era) {
            this.closeIdle(clock);
            this.closeEra(clock);
            this.era = era;
            this.eraStart = clock;
            this.unlockedAt = null;
            this.lastEvent = clock;
            this.report.pacing[era] = this.blank();
        }
        const pacing = this.report.pacing[era] as EraPacing;
        if (this.unlockedAt === null && releaseBlocker(state) !== 'commits' && releaseBlocker(state) !== 'last') {
            this.unlockedAt = clock;
            pacing.releaseUnlockedAfter = clock - this.eraStart;
        }
        let levels = 0;
        for (const id of UPGRADE_IDS) {
            levels += state.upgrades[id];
            if (state.upgrades[id] > 0 && !this.firstInstall.has(id)) {
                this.firstInstall.set(id, clock);
            }
        }
        if (levels > this.levels || this.report.refactors.length !== this.refactors) {
            this.closeIdle(clock);
            this.lastEvent = clock;
        }
        this.levels = levels;
        this.refactors = this.report.refactors.length;
    }

    finish(clock: number): void {
        this.closeIdle(clock);
        this.closeEra(clock);
    }

    private blank(): EraPacing {
        return {
            releaseUnlockedAfter: null,
            releaseWall: null,
            longestIdle: 0,
            contentInstalledAfter: null,
            notInstalled: [],
        };
    }

    private closeIdle(clock: number): void {
        const pacing = this.report.pacing[this.era] as EraPacing;
        pacing.longestIdle = Math.max(pacing.longestIdle, clock - this.lastEvent);
    }

    private closeEra(clock: number): void {
        const pacing = this.report.pacing[this.era] as EraPacing;
        pacing.releaseWall = this.unlockedAt === null ? null : clock - this.unlockedAt;
        const ids = UPGRADE_IDS.filter((id) => UPGRADES[id].era === this.era);
        pacing.notInstalled = ids.filter((id) => !this.firstInstall.has(id));
        pacing.contentInstalledAfter =
            pacing.notInstalled.length === 0
                ? Math.max(0, ...ids.map((id) => this.firstInstall.get(id) as number)) - this.eraStart
                : null;
    }
}

/** Plays the game with a bot so the design numbers (eras, run length, total time) can be checked. */
export function simulate({
    policy,
    maxSeconds,
    step = 1,
    seed = 42,
    stopAtEra,
    stopAtEnding = false,
}: SimulationOptions): SimulationReport {
    const state = createInitialState(0);
    const ctx = collectingContext(createSeededRng(seed));
    const report: SimulationReport = {
        firstAutomationAt: null,
        eraReachedAt: { 1: 0 },
        singularityAt: null,
        refactors: [],
        anomaliesPatched: 0,
        incidents: 0,
        downtime: 0,
        pacing: {},
        endedAt: 0,
        playedSeconds: 0,
        offlineEarned: 0,
        final: state,
    };
    let clock = 0;
    let played = 0;
    let sessionEndsAt = policy.session?.playSeconds ?? Number.POSITIVE_INFINITY;
    let clickDebt = 0;
    let nextShopAt = 0;
    const pacing = new PacingTracker(report);
    const { human } = policy;
    // Its own stream, so the game's rolls keep their seed whatever the human traits draw.
    const humanRng = createSeededRng(seed + 1000);
    /** A human player reads or looks away until then: no clicks, no shop visits. */
    let busyUntil = 0;
    while (played < maxSeconds) {
        clock += step;
        played += step;
        const busy = clock < busyUntil;
        if (human && !busy && humanRng() < human.lookAwayChance * step) {
            const [shortest, longest] = human.lookAwaySeconds;
            busyUntil = clock + shortest + (longest - shortest) * humanRng();
        }
        const visiting = !busy && clock >= nextShopAt;
        const clickRate = policy.clicksPerSecond * (human ? jitter(humanRng, human.clickJitter) : 1);
        if (busy) {
            // Away from the keyboard: no clicks.
        } else if (!policy.clicksAtVisits) {
            clickDebt += clickRate * step;
        } else if (visiting) {
            clickDebt += clickRate * policy.shopEvery;
        }
        for (; clickDebt >= 1; clickDebt--) {
            manualRun(state, ctx);
        }
        tick(state, step, ctx);
        if (state.critical) {
            report.downtime += step;
        }
        patchDue(state, policy, ctx);
        fixIncidentDue(state, policy, ctx, visiting);
        if (visiting) {
            nextShopAt = clock + policy.shopEvery * (human ? jitter(humanRng, human.shopJitter) : 1);
            shipGoals(state, ctx);
            if (!savingForGoal(state)) {
                shop(state, policy, ctx, report, clock);
                shipGoals(state, ctx);
            }
        }
        report.firstAutomationAt ??= state.upgrades.while_loop > 0 ? clock : null;
        const era = currentEra(state);
        report.eraReachedAt[era] ??= clock;
        report.singularityAt ??= state.singularityAt === null ? null : clock;
        pacing.observe(state, clock);
        if (human) {
            const firstRefactor =
                report.refactors.length === 1 && ctx.events.some((event) => event.type === 'refactor');
            busyUntil = Math.max(busyUntil, clock) + readingSeconds(ctx.events, human, firstRefactor);
        }
        ctx.events.length = 0;
        if ((stopAtEra !== undefined && era >= stopAtEra) || (stopAtEnding && report.singularityAt !== null)) {
            break;
        }
        if (policy.session && played >= sessionEndsAt && played < maxSeconds) {
            // The tab closes: nothing runs during the break, the catch-up pays it on return.
            recordSessionAverage(state);
            state.lastSavedAt = clock * 1000;
            clock += policy.session.breakSeconds;
            report.offlineEarned += applyOfflineProgress(state, clock * 1000, ctx);
            sessionEndsAt += policy.session.playSeconds;
            nextShopAt = clock;
        }
    }
    pacing.finish(clock);
    report.anomaliesPatched = state.stats.anomaliesPatched;
    report.incidents = state.stats.incidents;
    report.endedAt = clock;
    report.playedSeconds = played;
    return report;
}
