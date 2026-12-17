import type { GameEvent, Rng } from '../types';

export interface EngineContext {
    rng: Rng;
    emit: (event: GameEvent) => void;
}

/** Context that collects events in an array; handy for tests and the simulator. */
export function collectingContext(rng: Rng): EngineContext & { events: GameEvent[] } {
    const events: GameEvent[] = [];
    return { rng, events, emit: (event) => events.push(event) };
}
