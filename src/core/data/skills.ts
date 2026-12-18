import type { SkillDef, SkillId } from '../types';

export const SKILLS: Record<SkillId, SkillDef> = {
    jit_compiler: {
        id: 'jit_compiler',
        baseCost: 5,
        costMult: 1.15,
        maxLevel: 250,
    },
    auto_patcher: {
        id: 'auto_patcher',
        baseCost: 15,
        costMult: null,
        maxLevel: 1,
    },
    code_legacy: {
        id: 'code_legacy',
        baseCost: 50,
        costMult: 2,
        maxLevel: 5,
    },
    offline_calc: {
        id: 'offline_calc',
        baseCost: 100,
        costMult: null,
        maxLevel: 1,
    },
    ram_expansion: {
        id: 'ram_expansion',
        baseCost: 10,
        costMult: 1.6,
        maxLevel: 15,
    },
    commit_boost: {
        id: 'commit_boost',
        baseCost: 25,
        costMult: 1.5,
        maxLevel: 50,
    },
};
