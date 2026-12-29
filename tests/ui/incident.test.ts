import { describe, expect, it } from 'vitest';
import { CRITICALS } from '../../src/core/data/criticals';
import { spawnAnomaly } from '../../src/core/engine/anomalies';
import { spawnCritical } from '../../src/core/engine/criticals';
import { GameController } from '../../src/ui/game.svelte';
import { createFormatter } from '../../src/ui/lib/formatter';
import { goalCard } from '../../src/ui/lib/goal';
import { logForEvent } from '../../src/ui/lib/log';
import { buildScript } from '../../src/ui/lib/script';
import { tabInfo } from '../../src/ui/lib/tab';
import { memoryStore } from '../../src/ui/storage';
import { makeContext, makeState, NOW, sequenceRng } from '../helpers';

const fmt = createFormatter('en');

function incidentGame() {
    const state = makeState({ upgrades: { while_loop: 1, var_x: 10 }, patch: { era: 2, criticalEra: 2, time: 100 } });
    spawnAnomaly(state, 'mem_leak', makeContext());
    spawnCritical(state, makeContext());
    return new GameController({ storage: memoryStore(), rng: sequenceRng(0.99), now: () => NOW, state });
}

describe('incident fix in the game controller', () => {
    it('sends P to the incident fix before any anomaly, and logs each command', () => {
        const game = incidentGame();
        const steps = CRITICALS.out_of_memory.steps;
        for (let step = 1; step <= steps.length; step++) {
            game.shortcut({ type: 'patch' });
        }
        expect(game.state.critical).toBeNull();
        expect(game.state.anomalies).toHaveLength(1);
        const lines = game.log.map((entry) => entry.render(fmt, 'basic'));
        expect(lines).toContain(`$ ${steps[0]}`);
        expect(lines).toContain(`$ ${steps[steps.length - 1]}`);
        expect(lines.at(-1)).toMatch(
            /^INCIDENT #1 RESOLVED · \?OUT OF MEMORY ERROR\nDowntime 0 s · 4 steps · fixed in v1\.0\.1/,
        );
        game.shortcut({ type: 'patch' });
        expect(game.state.anomalies).toHaveLength(0);
    });
});

describe('run() during an incident', () => {
    it('pays nothing and shows no number, by click or key, until the fix', () => {
        const game = incidentGame();
        const runComment = () => {
            const line = buildScript(game.state, fmt, 'c').find((candidate) => candidate.runnable);
            return line?.tokens.map((token) => token.text).join('');
        };
        const before = game.state.money;
        game.shortcut({ type: 'run' }, { x: 10, y: 10 });
        game.run(10, 10);
        expect(game.state.money).toBe(before);
        expect(game.floaters).toHaveLength(0);
        expect(runComment()).toContain('Fix the incident first');
        while (game.state.critical) {
            game.fixIncident();
        }
        game.shortcut({ type: 'run' }, { x: 10, y: 10 });
        expect(game.state.money).toBeGreaterThan(before);
        expect(game.floaters).toHaveLength(1);
        expect(runComment()).toContain('Click to run');
    });
});

describe('incident console lines', () => {
    it('opens and resolves an incident with its number, label, downtime and loss', () => {
        const critical = { kind: 'segfault' as const, number: 3, spawnedAt: 0, step: 3, incomeBefore: 10 };
        const opened = logForEvent({ type: 'critical-spawned', critical }, 1);
        expect(opened?.tone).toBe('incident');
        expect(opened?.render(fmt, 'c')).toBe('INCIDENT #3 OPENED · Segmentation fault (core dumped)');
        const fixed = logForEvent({ type: 'critical-fixed', critical, downtime: 90, lost: 900, version: 'v0.2.1' }, 1);
        expect(fixed?.render(createFormatter('fr'), 'c')).toContain('INCIDENT n°3 RÉSOLU');
        expect(fixed?.render(fmt, 'c')).toContain('3 steps · fixed in v0.2.1');
    });
});

describe('goal card during an incident', () => {
    it('holds a release that is otherwise ready', () => {
        const state = makeState({ patch: { lifetimeCommits: 1e9, money: 1e30 } });
        expect(goalCard(state, fmt, 'c')).toMatchObject({ ready: true, held: false });
        spawnCritical(state, makeContext());
        expect(goalCard(state, fmt, 'c')).toMatchObject({ ready: false, held: true });
    });
});

describe('incident button in the settings', () => {
    it("starts the era's critical as a drill, which does not count as the guaranteed one", () => {
        const state = makeState({ upgrades: { while_loop: 1, var_x: 10 }, patch: { era: 3 } });
        const game = new GameController({ storage: memoryStore(), rng: sequenceRng(0.99), now: () => NOW, state });
        game.triggerIncident();
        expect(game.state.critical?.kind).toBe('y2k');
        expect(game.state.criticalEra).toBe(0);
        const number = game.state.critical?.number;
        game.triggerIncident();
        expect(game.state.critical?.number).toBe(number);
    });
});

describe('browser tab during an incident', () => {
    it('turns the favicon red and flags the title, in the player language', () => {
        const state = makeState();
        expect(tabInfo(state, fmt)).toEqual({ title: 'The Code Architect', favicon: 'favicon.svg' });
        spawnCritical(state, makeContext());
        expect(tabInfo(state, fmt)).toEqual({
            title: 'CORE DUMPED · The Code Architect',
            favicon: 'favicon-incident.svg',
        });
        expect(tabInfo(state, createFormatter('fr')).title).toBe("CORE DUMPED · L'Architecte du Code");
        if (state.critical) {
            state.critical.kind = 'kernel_panic';
        }
        expect(tabInfo(state, fmt).title).toBe('KERNEL PANIC · The Code Architect');
        expect(tabInfo(state, createFormatter('fr')).title).toBe("PANIQUE DU NOYAU · L'Architecte du Code");
    });
});
