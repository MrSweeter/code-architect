import { BALANCE } from '../../core/data/balance';
import { REWRITES } from '../../core/data/rewrites';
import type { AnomalyKind, SkillId, UpgradeId } from '../../core/types';
import type { MessageParams } from '../../i18n';
import type { Formatter } from './formatter';

/**
 * Placeholder values of the instruction, skill and anomaly texts, read from BALANCE so a retuned
 * constant can never leave a stale number in a description. Ratios render as `{pct}`-style strings
 * with the percent sign of the language (`20%`, `20 %` with a non-breaking space in French).
 */
function helpers(fmt: Formatter) {
    const sign = fmt.locale === 'fr' ? ' %' : '%';
    return {
        pct: (ratio: number) => `${fmt.number(ratio * 100)}${sign}`,
        num: (value: number) => fmt.number(value),
        sec: (seconds: number) => fmt.duration(seconds),
    };
}

export function upgradeDescriptionParams(fmt: Formatter, id: UpgradeId): MessageParams {
    const { pct, num, sec } = helpers(fmt);
    const B = BALANCE;
    switch (id) {
        case 'var_x':
            return { factor: num(B.milestoneVarX), every: REWRITES.milestone_every[0] };
        case 'sleep_time':
            return { pct: pct(1 - B.sleepFactor) };
        case 'printf_x':
            return { share: num(B.printfXPerLevel) };
        case 'define_k':
            return { value: num(B.defineGainPerLevel) };
        case 'fork_proc':
            return { value: num(B.forkCyclesPerLevel) };
        case 'goto_loop':
            return { rate: pct(B.momentumPerSecond), cap: pct(B.momentumCapPerLevel) };
        case 'peek_poke':
            return { pct: pct(B.pokePerFreeSlot) };
        case 'data_read':
            return { pct: pct(B.dataReadPerLevel) };
        case 'marquee':
            return { pct: pct(B.marqueePerLevel) };
        case 'hit_counter':
            return { value: num(B.hitCounterPerLevel) };
        case 'cgi_form':
            return { pct: pct(B.cgiClickSharePerLevel) };
        case 'var_mult':
            return { value: num(B.multPerLevel) };
        case 'if_crit':
            return { pct: pct(B.critChancePerLevel) };
        case 'try_catch':
            return { pct: pct(B.tryCatchReductionPerLevel) };
        case 'import_lib':
            return { factor: num(B.importGainFactor), pct: pct(B.importBugPerLevel) };
        case 'pull_request':
            return { factor: num(B.pullRequestGainFactor) };
        case 'ci_pipeline':
            return { pct: pct(B.ciCostReductionPerLevel), max: pct(B.ciCostReductionMax) };
        case 'cloud_workers':
            return { pct: pct(B.cloudWorkerPerLevel) };
        case 'cache_layer':
            return { value: num(B.critMultPerCacheLevel) };
        case 'load_balancer':
            return { pct: pct(B.loadBalancerPerLevel) };
        case 'gpu_cluster':
            return { pct: pct(B.gpuSpeedPerLevel) };
        case 'neural_net':
            return { value: num(B.neuralNetPerLevel) };
        case 'ai_optimizer':
            return { seconds: sec(B.aiOptimizerPeriod) };
        case 'fine_tune':
            return { pct: pct(1 - B.fineTunePeriodFactor) };
        case 'quantum_sup':
            return { pct: pct(B.quantumChancePerLevel), mult: num(B.quantumMult) };
        case 'grover':
            return {
                step: num(B.groverMultPerLevel),
                first: num(B.quantumMult),
                second: num(B.quantumMult + B.groverMultPerLevel),
            };
        case 'dna_store':
            return { ram: B.dnaRamPerLevel };
        case 'replicate':
            return { seconds: sec(B.replicatePeriod), pct: pct(B.replicateChancePerLevel) };
        case 'natural_select':
            return { pct: pct(B.naturalSelectPerLevel) };
        case 'neural_link':
            return { pct: pct(B.neuralLinkPerLevel) };
        case 'dyson_sphere':
            return { value: num(B.dysonSpeedPerLevel) };
        case 'simulate':
            return { factor: num(B.simulateGainFactor) };
        default:
            return {};
    }
}

export function skillDescriptionParams(fmt: Formatter, id: SkillId): MessageParams {
    const { pct, num, sec } = helpers(fmt);
    const B = BALANCE;
    switch (id) {
        case 'jit_compiler':
            return { value: num(B.jitPerLevel) };
        case 'auto_patcher':
            return { seconds: sec(B.autoPatchDelay), pct: pct(B.autoPatchRewardShare) };
        case 'code_legacy':
            return { pct: pct(B.legacyKeepPerLevel) };
        case 'offline_calc':
            return { duration: sec(B.offlineMaxSeconds), pct: pct(B.offlineIncomeShare) };
        case 'ram_expansion':
            return { ram: B.ramPerExpansion };
        case 'commit_boost':
            return { pct: pct(B.commitBoostPerLevel) };
        default:
            return {};
    }
}

/** Reward and penalty texts of an anomaly; the caller adds `target` and `delta` where needed. */
export function anomalyDescriptionParams(fmt: Formatter, kind: AnomalyKind): MessageParams {
    const { pct, num, sec } = helpers(fmt);
    const B = BALANCE;
    switch (kind) {
        case 'syntax_err':
            return { duration: sec(B.hotfixSeconds) };
        case 'not_found':
            return { factor: num(B.bookmarkVisitorFactor), duration: sec(B.bookmarkSeconds) };
        case 'mem_leak':
            return {
                pct: pct(1 - B.memLeakSpeedFactor),
                factor: num(B.overclockSpeedFactor),
                duration: sec(B.overclockSeconds),
            };
        case 'dep_break':
            return { stars: B.depBreakStars };
        case 'ddos_attack':
            return { pct: pct(B.ddosLockedShare) };
        case 'hallucination':
            return { factor: num(B.trainingDataGainFactor), duration: sec(B.trainingDataSeconds) };
        case 'paradox':
            return { pct: pct(B.paradoxCommitBonus) };
        default:
            return {};
    }
}

export function anomalyReward(fmt: Formatter, kind: AnomalyKind): string {
    return fmt.t(`anomaly.${kind}.reward`, anomalyDescriptionParams(fmt, kind));
}
