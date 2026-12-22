import type { EraDef, EraId } from '../types';

/**
 * The 10 eras of plan/ERA_00_OVERVIEW.md. Up to v4.0.0 a release costs 25 x threshold^3 $, rounded: the
 * rule behind the first build's 25 k$ / 25 M$ / 25 Md$. From v6.0.0 on that rule grew
 * 200-600x per era, faster than income, and each late era became one run of 1-2.5 h saving for its
 * release; those prices are tuned with the simulator instead. Base RAM fits the instructions of Era 1, then
 * leaves each later era the same shortfall as before Era 1 grew to seven.
 */
export const ERAS: Record<EraId, EraDef> = {
    1: { id: 1, unlockLifetimeCommits: 0, releaseCost: 0, baseRam: 8, ramUnit: 'KB', languages: ['c', 'fortran'] },
    2: { id: 2, unlockLifetimeCommits: 3, releaseCost: 700, baseRam: 12, ramUnit: 'KB', languages: ['basic', 'asm'] },
    3: {
        id: 3,
        unlockLifetimeCommits: 10,
        releaseCost: 25_000,
        baseRam: 18,
        ramUnit: 'MB',
        languages: ['javascript', 'perl'],
    },
    4: {
        id: 4,
        // 50 by the price rule above; 80 keeps the player in Era 3 long enough to play its visitors.
        unlockLifetimeCommits: 80,
        releaseCost: 3e6,
        baseRam: 28,
        ramUnit: 'MB',
        languages: ['java', 'csharp'],
    },
    5: {
        id: 5,
        unlockLifetimeCommits: 250,
        releaseCost: 4e8,
        baseRam: 38,
        ramUnit: 'GB',
        languages: ['python', 'ruby'],
    },
    6: {
        id: 6,
        unlockLifetimeCommits: 1500,
        releaseCost: 8.5e10,
        baseRam: 54,
        ramUnit: 'GB',
        languages: ['go', 'scala'],
    },
    7: {
        id: 7,
        unlockLifetimeCommits: 10_000,
        releaseCost: 2.5e12,
        baseRam: 72,
        ramUnit: 'TB',
        languages: ['prompt', 'rust'],
    },
    8: {
        id: 8,
        unlockLifetimeCommits: 75_000,
        releaseCost: 1e15,
        baseRam: 92,
        ramUnit: 'PB',
        languages: ['qasm', 'qsharp'],
    },
    9: {
        id: 9,
        unlockLifetimeCommits: 600_000,
        releaseCost: 2e17,
        baseRam: 106,
        ramUnit: 'EB',
        languages: ['helix', 'synapse'],
    },
    10: {
        id: 10,
        unlockLifetimeCommits: 5_000_000,
        releaseCost: 6e19,
        baseRam: 132,
        ramUnit: 'YB',
        languages: ['typescript', 'lisp'],
    },
};

export const LAST_ERA: EraId = 10;
