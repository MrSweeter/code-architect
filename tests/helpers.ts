import { collectingContext } from '../src/core/engine/context';
import { createInitialState } from '../src/core/state';
import type { GameEvent, GameState, Rng, SkillId, UpgradeId } from '../src/core/types';

export const NOW = 1_700_000_000_000;

/** RNG returning the given values in turn, then repeating the last one. */
export function sequenceRng(...values: number[]): Rng {
    let index = 0;
    return () => values[Math.min(index++, values.length - 1)] ?? 0.5;
}

/**
 * The events of an action without the story beats it unlocked: a fixture state starts with no lore,
 * so an action there unlocks every earlier beat at once, which a real game never does.
 */
export function withoutLore(events: GameEvent[]): GameEvent[] {
    return events.filter((event) => event.type !== 'lore');
}

export function makeContext(rng: Rng = sequenceRng(0.99)) {
    return collectingContext(rng);
}

export interface StateSetup {
    upgrades?: Partial<Record<UpgradeId, number>>;
    skills?: Partial<Record<SkillId, number>>;
    patch?: Partial<GameState>;
}

export function makeState({ upgrades = {}, skills = {}, patch = {} }: StateSetup = {}): GameState {
    const state = createInitialState(NOW);
    Object.assign(state.upgrades, upgrades);
    Object.assign(state.skills, skills);
    return Object.assign(state, patch);
}
