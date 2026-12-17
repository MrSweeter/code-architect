import type { EraDef, EraId } from '../types';

export const ERAS: Record<EraId, EraDef> = {
    1: { id: 1, unlockLifetimeCommits: 0, releaseCost: 0, baseRam: 4, ramUnit: 'KB' },
    2: { id: 2, unlockLifetimeCommits: 10, releaseCost: 25_000, baseRam: 12, ramUnit: 'MB' },
    3: { id: 3, unlockLifetimeCommits: 100, releaseCost: 2.5e7, baseRam: 26, ramUnit: 'GB' },
    4: { id: 4, unlockLifetimeCommits: 1000, releaseCost: 2.5e10, baseRam: 44, ramUnit: 'TB' },
};
