import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/core/data/balance';
import { patchAnomaly, spawnAnomaly } from '../../src/core/engine/anomalies';
import { runReplication } from '../../src/core/engine/automation';
import { refactor } from '../../src/core/engine/prestige';
import { buyUpgrade } from '../../src/core/engine/purchase';
import {
    currentVersion,
    formatVersion,
    grandRefactor,
    reachSingularity,
    releaseVersion,
} from '../../src/core/engine/release';
import { applyRewrite, pendingRewrites } from '../../src/core/engine/rewrite';
import { manualRun, tick } from '../../src/core/engine/tick';
import {
    aiOptimizerPeriod,
    anomalyChancePerSecond,
    autoClicksPerSecond,
    critMultiplier,
    cyclesPerSecond,
    expectedRollMultiplier,
    gainPerCycle,
    hitCounterFactor,
    incomePerSecond,
    level,
    momentumFactor,
    pokeFactor,
    prestigeGain,
    quantumMultiplier,
    ramFree,
    ramMax,
    upgradeCost,
    visitorsPerSecond,
} from '../../src/core/formulas';
import { type ActiveAnomaly, type AnomalyKind, type GameState, UPGRADE_IDS } from '../../src/core/types';
import { makeContext, makeState, sequenceRng, withoutLore } from '../helpers';

/** Installs all 42 instructions: 158 RAM slots, far above the anomaly cap without it. */
function installEverything(state: GameState): void {
    for (const id of UPGRADE_IDS) {
        state.upgrades[id] = Math.max(1, state.upgrades[id]);
    }
}

/** Shows an anomaly as if it had spawned, without rolling for it. */
function showAnomaly(state: GameState, kind: AnomalyKind, extra: Partial<ActiveAnomaly> = {}): ActiveAnomaly {
    const anomaly: ActiveAnomaly = {
        uid: state.nextAnomalyUid++,
        kind,
        spawnedAt: state.time,
        expiresAt: null,
        autoPatchAt: null,
        lockedSlots: 0,
        ...extra,
    };
    state.anomalies.push(anomaly);
    return anomaly;
}

describe('Era 1, Terminal', () => {
    it('adds a share of x to each run() click with printf(x), outside the multipliers', () => {
        const state = makeState({ upgrades: { var_x: 3, printf_x: 2, gosub: 1 } });
        expect(manualRun(state, makeContext())).toBeCloseTo(3 * 2 + BALANCE.printfXPerLevel * 2 * 3);
    });

    it('adds #define K to the gain of x, outside its milestone bonus', () => {
        const state = makeState({ upgrades: { var_x: 25, define_k: 3 } });
        expect(gainPerCycle(state)).toBeCloseTo(25 * BALANCE.milestoneVarX + BALANCE.defineGainPerLevel * 3);
    });

    it('adds the cycles of fork() after the speed-ups, so the JIT compiler leaves them alone', () => {
        const state = makeState({ upgrades: { while_loop: 1 }, skills: { jit_compiler: 4 } });
        const before = cyclesPerSecond(state);
        state.upgrades.fork_proc = 1;
        expect(cyclesPerSecond(state)).toBeCloseTo(before + BALANCE.forkCyclesPerLevel);
    });
});

describe('Era 2, 8-bit', () => {
    it('builds GOTO momentum until the player buys, up to +10% per level', () => {
        const state = makeState({ upgrades: { goto_loop: 2 }, patch: { era: 2, time: 10 } });
        expect(momentumFactor(state)).toBeCloseTo(1.05);
        state.time = 1000;
        expect(momentumFactor(state)).toBeCloseTo(1.2);
        state.money = 1e6;
        buyUpgrade(state, 'var_x', makeContext());
        expect(momentumFactor(state)).toBe(1);
    });

    it('keeps the momentum when the AI optimizer buys', () => {
        const state = makeState({ upgrades: { goto_loop: 2 }, patch: { era: 2, time: 40, money: 1e6 } });
        buyUpgrade(state, 'var_x', makeContext(), true);
        expect(momentumFactor(state)).toBeCloseTo(1.2);
    });

    it('fires one more cycle per GOSUB level on each click', () => {
        const state = makeState({ upgrades: { var_x: 3, gosub: 4 } });
        expect(manualRun(state, makeContext())).toBe(15);
    });

    it('pays POKE for every free RAM slot', () => {
        const state = makeState({ upgrades: { peek_poke: 2 }, patch: { era: 2 } });
        expect(ramFree(state)).toBe(8);
        expect(pokeFactor(state)).toBeCloseTo(1 + BALANCE.pokePerFreeSlot * 2 * 8);
    });

    it('speeds the loop up with DATA tables, GPUs and the Dyson sphere', () => {
        const state = makeState({ upgrades: { while_loop: 1, data_read: 10, gpu_cluster: 5, dyson_sphere: 3 } });
        expect(cyclesPerSecond(state)).toBeCloseTo(
            (1 + BALANCE.dataReadPerLevel * 10) *
                (1 + BALANCE.gpuSpeedPerLevel * 5) *
                (1 + BALANCE.dysonSpeedPerLevel * 3),
        );
    });
});

describe('Era 3, Web 1.0', () => {
    it('brings visitors, boosted by the marquee, that raise the gain through the hit counter', () => {
        const state = makeState({ upgrades: { html_page: 4, marquee: 2, hit_counter: 5 }, patch: { era: 3 } });
        const visitors = 4 * (1 + BALANCE.marqueePerLevel * 2);
        expect(visitorsPerSecond(state)).toBeCloseTo(visitors);
        tick(state, 10, makeContext());
        expect(state.visitors).toBeCloseTo(visitors * 10);
        state.visitors = 1000;
        expect(hitCounterFactor(state)).toBeCloseTo(1 + BALANCE.hitCounterPerLevel * 5 * 3);
    });

    it('turns visitors into automatic clicks through CGI forms, with their GOSUB cycles', () => {
        const state = makeState({ upgrades: { var_x: 2, html_page: 100, cgi_form: 2, gosub: 1 }, patch: { era: 3 } });
        const clicks = BALANCE.cgiClickSharePerLevel * 2 * 100;
        expect(autoClicksPerSecond(state)).toBeCloseTo(clicks);
        expect(incomePerSecond(state)).toBeCloseTo(2 * 2 * clicks);
        tick(state, 10.1, makeContext());
        expect(state.money).toBeCloseTo(2 * 2 * clicks * 10);
    });

    it('disables an instruction during a 404 until it is patched, then bookmarks the visitors', () => {
        const state = makeState({ upgrades: { var_x: 3, while_loop: 1, marquee: 2, html_page: 1 }, patch: { era: 3 } });
        const ctx = makeContext(sequenceRng(0.99));
        const notFound = spawnAnomaly(state, 'not_found', ctx);
        const target = notFound.target;
        expect(target).toBeDefined();
        expect(['manual_run', 'var_x', 'while_loop']).not.toContain(target);
        if (target) {
            expect(level(state, target)).toBe(0);
        }
        patchAnomaly(state, notFound.uid, ctx);
        expect(state.buffs).toEqual([{ kind: 'bookmark', expiresAt: BALANCE.bookmarkSeconds }]);
        expect(visitorsPerSecond(state)).toBeCloseTo((1 + BALANCE.marqueePerLevel * 2) * BALANCE.bookmarkVisitorFactor);
    });
});

describe('Era 5, Open Source', () => {
    it('multiplies the gain with imports and merged pull requests, and a broken dependency cancels imports', () => {
        const state = makeState({ upgrades: { var_x: 1, import_lib: 2, pull_request: 1 }, patch: { era: 5 } });
        expect(gainPerCycle(state)).toBeCloseTo(BALANCE.importGainFactor ** 2 * BALANCE.pullRequestGainFactor);
        showAnomaly(state, 'dep_break');
        expect(gainPerCycle(state)).toBeCloseTo(BALANCE.pullRequestGainFactor);
    });

    it('makes bugs 3% more frequent per import, capped at one every 15 s', () => {
        const state = makeState({ upgrades: { while_loop: 1, import_lib: 10 }, patch: { era: 5 } });
        expect(anomalyChancePerSecond(state)).toBeCloseTo((7 / 1000) * 1.3);
        installEverything(state);
        expect(anomalyChancePerSecond(state)).toBeCloseTo(1 / 15);
    });

    it('produces stars that pay for pull requests', () => {
        const state = makeState({ upgrades: { publish_pkg: 5 }, patch: { era: 5, money: 1e9 } });
        tick(state, 10, makeContext());
        expect(state.stars).toBe(50);
        expect(buyUpgrade(state, 'pull_request', makeContext()).ok).toBe(true);
        expect(state.stars).toBe(0);
        expect(state.money).toBe(1e9);
    });

    it('cuts every cost by 2% per CI level, never more than 40%', () => {
        const state = makeState({ upgrades: { ci_pipeline: 5 } });
        expect(upgradeCost(state, 'while_loop')).toBeCloseTo(25 * 0.9);
        state.upgrades.ci_pipeline = 20;
        expect(upgradeCost(state, 'while_loop')).toBeCloseTo(25 * 0.6);
        state.upgrades.ci_pipeline = 40;
        expect(upgradeCost(state, 'while_loop')).toBeCloseTo(25 * 0.6);
    });
});

describe('Era 7, AI', () => {
    it('trains the gain, halves it during a hallucination and triples it with the training data', () => {
        const state = makeState({ upgrades: { var_x: 1, neural_net: 2 }, patch: { era: 7 } });
        const trained = 1 + BALANCE.neuralNetPerLevel * 2;
        expect(gainPerCycle(state)).toBeCloseTo(trained);
        const hallucination = showAnomaly(state, 'hallucination');
        expect(gainPerCycle(state)).toBeCloseTo(trained * BALANCE.hallucinationGainFactor);
        patchAnomaly(state, hallucination.uid, makeContext());
        expect(gainPerCycle(state)).toBeCloseTo(trained * BALANCE.trainingDataGainFactor);
    });

    it('lets fine-tuning shorten the AI optimizer period', () => {
        expect(aiOptimizerPeriod(makeState({ upgrades: { fine_tune: 2 } }))).toBeCloseTo(10 * 0.85 ** 2);
    });
});

describe('Era 8, Quantum', () => {
    it('raises the superposition multiplier per Grover level', () => {
        const state = makeState({ upgrades: { quantum_sup: 1, grover: 2 } });
        expect(quantumMultiplier(state)).toBe(BALANCE.quantumMult + BALANCE.groverMultPerLevel * 2);
        expect(expectedRollMultiplier(state)).toBeCloseTo(
            1 + BALANCE.quantumChancePerLevel * (quantumMultiplier(state) - 1),
        );
    });
});

describe('Era 9, Organic', () => {
    it('adds 2 RAM slots per DNA storage level', () => {
        expect(ramMax(makeState({ upgrades: { dna_store: 3 }, patch: { era: 9 } }))).toBe(106 + 6);
    });

    it('replicates instructions every 10 s, never past their max', () => {
        const state = makeState({ upgrades: { replicate: 25, sleep_time: 100, var_x: 5, while_loop: 1 } });
        const ctx = makeContext(sequenceRng(0));
        runReplication(state, 9, ctx);
        expect(state.upgrades.var_x).toBe(5);
        runReplication(state, 1, ctx);
        expect(state.upgrades).toMatchObject({ var_x: 6, sleep_time: 100, while_loop: 1, replicate: 25 });
        expect(ctx.events).toEqual([{ type: 'replicated', targets: ['var_x'] }]);
    });

    it('mutates an instruction by 10% of its levels and lets a patch undo a bad mutation', () => {
        const state = makeState({ upgrades: { var_x: 40 }, patch: { era: 9 } });
        const ctx = makeContext(sequenceRng(0.4, 0.9));
        const mutation = spawnAnomaly(state, 'mutation', ctx);
        expect(mutation).toMatchObject({ target: 'var_x', levelDelta: -4 });
        expect(state.upgrades.var_x).toBe(36);
        patchAnomaly(state, mutation.uid, ctx);
        expect(state.upgrades.var_x).toBe(40);
    });

    it('keeps a good mutation, more often with natural selection, within the max', () => {
        const state = makeState({ upgrades: { sleep_time: 98, natural_select: 10 }, patch: { era: 9 } });
        const ctx = makeContext(sequenceRng(0.4, 0.99));
        const mutation = spawnAnomaly(state, 'mutation', ctx);
        expect(mutation).toMatchObject({ target: 'sleep_time', levelDelta: 2 });
        patchAnomaly(state, mutation.uid, ctx);
        expect(state.upgrades.sleep_time).toBe(100);
    });

    it('makes a click worth a share of the income through the neural link', () => {
        const state = makeState({ upgrades: { var_x: 10, while_loop: 1, neural_link: 50 } });
        expect(manualRun(state, makeContext())).toBe(10 + 0.5 * 10);
    });
});

describe('Era 10, Singularity', () => {
    it('multiplies the gain per nested universe', () => {
        expect(gainPerCycle(makeState({ upgrades: { var_x: 1, simulate: 3 } }))).toBeCloseTo(
            BALANCE.simulateGainFactor ** 3,
        );
    });

    it('freezes production during a paradox, and a patched one adds 1% to the next Refactoring only', () => {
        const state = makeState({
            upgrades: { var_x: 5 },
            patch: { era: 10, runMoneyEarned: 1e6 * BALANCE.prestigeMoneyDivisor },
        });
        const paradox = showAnomaly(state, 'paradox');
        expect(gainPerCycle(state)).toBe(0);
        expect(prestigeGain(state)).toBe(100);
        patchAnomaly(state, paradox.uid, makeContext());
        expect(gainPerCycle(state)).toBe(5);
        expect(prestigeGain(state)).toBe(101);
        refactor(state, makeContext());
        expect(state.paradoxesPatched).toBe(0);
    });

    it('spends edit(gameData) levels on constants, two tiers each, for one run', () => {
        const state = makeState({ upgrades: { rewrite_const: 3, while_loop: 1, if_crit: 1 } });
        const ctx = makeContext();
        expect(pendingRewrites(state)).toBe(3);
        expect(applyRewrite(state, 'base_delay', ctx)).toBe(true);
        expect(applyRewrite(state, 'base_delay', ctx)).toBe(true);
        expect(applyRewrite(state, 'base_delay', ctx)).toBe(false);
        expect(cyclesPerSecond(state)).toBe(4);
        expect(applyRewrite(state, 'crit_base', ctx)).toBe(true);
        expect(critMultiplier(state)).toBe(150);
        expect(pendingRewrites(state)).toBe(0);
        expect(ctx.events.at(-1)).toEqual({ type: 'rewrite', constant: 'crit_base', tier: 1 });
        state.runMoneyEarned = BALANCE.prestigeMoneyDivisor;
        refactor(state, ctx);
        expect(Object.values(state.rewrites)).toEqual([0, 0, 0, 0, 0]);
    });

    it('stretches the anomaly cap when rewritten', () => {
        const state = makeState({ patch: { era: 10 } });
        installEverything(state);
        expect(anomalyChancePerSecond(state)).toBeCloseTo(1 / 15);
        state.rewrites.anomaly_cap = 2;
        expect(anomalyChancePerSecond(state)).toBeCloseTo(1 / 60);
    });
});

describe('Grand Refactoring (New Game+)', () => {
    function endedGame(): GameState {
        const state = makeState({
            upgrades: { var_x: 300, dyson_sphere: 4 },
            skills: { jit_compiler: 80 },
            patch: { era: 10, lifetimeCommits: 6e6, commits: 3e6, money: BALANCE.singularityCost },
        });
        state.stats.playSeconds = 40_000;
        reachSingularity(state, makeContext());
        return state;
    }

    it('is only offered after the ending', () => {
        expect(grandRefactor(makeState({ patch: { era: 10 } }), makeContext())).toBe(false);
    });

    it('starts over in Era 1 with nothing but the play statistics, tagged v11.0.0', () => {
        const state = endedGame();
        expect(formatVersion(currentVersion(state))).toBe('v10.0.0');
        const ctx = makeContext();
        expect(grandRefactor(state, ctx)).toBe(true);
        expect(state).toMatchObject({
            era: 1,
            ngPlus: 1,
            commits: 0,
            lifetimeCommits: 0,
            money: 0,
            singularityAt: null,
        });
        expect(state.skills.jit_compiler).toBe(0);
        expect(state.upgrades.var_x).toBe(1);
        expect(state.stats.playSeconds).toBe(40_000);
        expect(withoutLore(ctx.events)).toEqual([{ type: 'grand-refactor', ngPlus: 1, version: 'v11.0.0' }]);
        expect(releaseVersion(1, state.ngPlus)).toBe('v12.0.0');
    });

    it('doubles the Commits of every Refactoring for each cycle', () => {
        const state = endedGame();
        grandRefactor(state, makeContext());
        state.runMoneyEarned = 1e3 * BALANCE.prestigeMoneyDivisor;
        expect(prestigeGain(state)).toBe(20);
    });
});

describe('Refactoring', () => {
    it('resets visitors, stars and momentum with the run', () => {
        const state = makeState({
            patch: {
                runMoneyEarned: 1e3 * BALANCE.prestigeMoneyDivisor,
                visitors: 900,
                stars: 40,
                lastPurchaseAt: 300,
            },
        });
        refactor(state, makeContext());
        expect(state).toMatchObject({ visitors: 0, stars: 0, lastPurchaseAt: 0, time: 0 });
    });
});
