import type { EraId } from '../core/types';

export type SoundCue =
    | 'click'
    | 'buy'
    | 'crit'
    | 'quantum'
    | 'anomaly'
    | 'patch'
    | 'incident'
    | 'fixStep'
    | 'fixed'
    | 'era'
    | 'refactor'
    | 'singularity';

export interface SoundPlayer {
    play(cue: SoundCue, era: EraId): void;
    /** Called from a user gesture: browsers only start audio after one. */
    unlock(): void;
}

interface Note {
    frequency: number;
    duration: number;
    delay?: number;
    volume?: number;
}

const CUES: Record<SoundCue, Note[]> = {
    click: [{ frequency: 660, duration: 0.035, volume: 0.5 }],
    buy: [
        { frequency: 523, duration: 0.06 },
        { frequency: 784, duration: 0.09, delay: 0.06 },
    ],
    crit: [
        { frequency: 880, duration: 0.05 },
        { frequency: 1320, duration: 0.1, delay: 0.05 },
    ],
    quantum: [
        { frequency: 523, duration: 0.06 },
        { frequency: 659, duration: 0.06, delay: 0.06 },
        { frequency: 784, duration: 0.06, delay: 0.12 },
        { frequency: 1047, duration: 0.16, delay: 0.18 },
    ],
    anomaly: [
        { frequency: 220, duration: 0.14 },
        { frequency: 175, duration: 0.2, delay: 0.16 },
    ],
    patch: [
        { frequency: 440, duration: 0.05 },
        { frequency: 660, duration: 0.08, delay: 0.05 },
    ],
    /** A falling alarm, twice: production just stopped. */
    incident: [
        { frequency: 330, duration: 0.18 },
        { frequency: 165, duration: 0.3, delay: 0.18 },
        { frequency: 330, duration: 0.18, delay: 0.6 },
        { frequency: 165, duration: 0.4, delay: 0.78 },
    ],
    fixStep: [{ frequency: 523, duration: 0.05 }],
    fixed: [
        { frequency: 392, duration: 0.07 },
        { frequency: 523, duration: 0.07, delay: 0.07 },
        { frequency: 784, duration: 0.2, delay: 0.14 },
    ],
    era: [
        { frequency: 392, duration: 0.1 },
        { frequency: 523, duration: 0.1, delay: 0.1 },
        { frequency: 659, duration: 0.1, delay: 0.2 },
        { frequency: 784, duration: 0.3, delay: 0.3 },
    ],
    refactor: [
        { frequency: 784, duration: 0.08 },
        { frequency: 523, duration: 0.08, delay: 0.08 },
        { frequency: 1047, duration: 0.25, delay: 0.18 },
    ],
    singularity: [
        { frequency: 523, duration: 0.12 },
        { frequency: 659, duration: 0.12, delay: 0.12 },
        { frequency: 784, duration: 0.12, delay: 0.24 },
        { frequency: 1047, duration: 0.12, delay: 0.36 },
        { frequency: 784, duration: 0.1, delay: 0.5 },
        { frequency: 1047, duration: 0.6, delay: 0.62 },
    ],
};

/** Each era sounds like its hardware: terminal and 8-bit beepers, then softer and stranger waves. */
const ERA_WAVES: Record<EraId, OscillatorType> = {
    1: 'square',
    2: 'square',
    3: 'triangle',
    4: 'triangle',
    5: 'sine',
    6: 'sine',
    7: 'sine',
    8: 'sawtooth',
    9: 'sine',
    10: 'triangle',
};
/** Square and sawtooth are much louder to the ear than sine at the same gain. */
const VOLUME: Record<OscillatorType, number> = {
    square: 0.06,
    sawtooth: 0.05,
    triangle: 0.12,
    sine: 0.14,
    custom: 0.1,
};
/** Eras whose notes wobble in pitch: quantum uncertainty, then the Singularity. */
const DETUNED_ERAS: ReadonlySet<EraId> = new Set<EraId>([8, 10]);
/** At high speed a cue can fire every frame: keep a minimum gap per cue, in seconds. */
const MIN_GAP: Record<SoundCue, number> = {
    click: 0.03,
    buy: 0.05,
    crit: 2,
    quantum: 2,
    anomaly: 0.5,
    patch: 0.05,
    incident: 2,
    fixStep: 0.03,
    fixed: 1,
    era: 1,
    refactor: 1,
    singularity: 2,
};

/** Generated sounds, no audio file to load. */
export class WebAudioPlayer implements SoundPlayer {
    #context: AudioContext | null = null;
    #lastPlayed = new Map<SoundCue, number>();

    unlock(): void {
        void this.#ensureContext()?.resume();
    }

    play(cue: SoundCue, era: EraId): void {
        const context = this.#ensureContext();
        if (context?.state !== 'running') {
            return;
        }
        const now = context.currentTime;
        if (now - (this.#lastPlayed.get(cue) ?? Number.NEGATIVE_INFINITY) < MIN_GAP[cue]) {
            return;
        }
        this.#lastPlayed.set(cue, now);
        for (const note of CUES[cue]) {
            this.#tone(context, note, era, now);
        }
    }

    #tone(context: AudioContext, note: Note, era: EraId, now: number): void {
        const start = now + (note.delay ?? 0);
        const end = start + note.duration;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = ERA_WAVES[era];
        oscillator.frequency.setValueAtTime(note.frequency, start);
        if (DETUNED_ERAS.has(era)) {
            oscillator.detune.setValueAtTime(-30, start);
            oscillator.detune.linearRampToValueAtTime(30, end);
        }
        const peak = VOLUME[ERA_WAVES[era]] * (note.volume ?? 1);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(peak, start + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(start);
        oscillator.stop(end + 0.02);
    }

    #ensureContext(): AudioContext | null {
        if (this.#context) {
            return this.#context;
        }
        try {
            this.#context = new AudioContext();
        } catch (error) {
            // No Web Audio (old browser, locked-down webview): the game simply stays silent.
            console.warn('[code-architect] Web Audio unavailable, sound disabled.', error);
            return null;
        }
        return this.#context;
    }
}
