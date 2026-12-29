<script lang="ts">
    import { onDestroy } from 'svelte';
    import { availableAnomalyKinds, spawnAnomaly } from '../../core/engine/anomalies';
    import { spawnCritical } from '../../core/engine/criticals';
    import { releaseVersion } from '../../core/engine/release';
    import { currentEra } from '../../core/formulas';
    import { ANOMALY_KINDS, ERA_IDS, type EraId, type GameState, HINT_IDS, LORE_IDS } from '../../core/types';
    import Button from '../components/primitives/Button.svelte';
    import type { GameController } from '../game.svelte';
    import { startAutoclicker } from './autoclicker';
    import {
        arriveAtEnding,
        arriveInEra,
        grandRefactorNow,
        makeShippable,
        resetHints,
        unlockLore,
        warp,
    } from './cheats';
    import { scriptsAllowed } from './flag';

    let { game }: { game: GameController } = $props();

    const SPEEDS = [1, 10, 100];
    const WARPS = [
        { label: '+1 min', seconds: 60 },
        { label: '+10 min', seconds: 600 },
        { label: '+1 h', seconds: 3600 },
    ];

    let seed = $state(1);
    let busy = $state('');
    let notice = $state('');

    const era = $derived(currentEra(game.state));
    const available = $derived(new Set(availableAnomalyKinds(game.state)));

    /** The simulation blocks the thread for up to a second: let the busy notice paint first. */
    async function arrive(label: string, build: () => GameState) {
        busy = `Simulating ${label} (seed ${seed})...`;
        notice = '';
        await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
        const started = performance.now();
        game.cheatTo(build());
        busy = '';
        notice = `Simulated in ${Math.round(performance.now() - started)} ms: era ${currentEra(game.state)}, ${game.state.refactorCount} refactors, ${game.state.lifetimeCommits} Commits earned.`;
    }

    function arriveAt(target: EraId) {
        arrive(`era ${target}`, () => arriveInEra(target, seed, Date.now()));
    }

    function previewRelease() {
        const target = Math.max(2, era) as EraId;
        game.celebration = {
            kind: 'release',
            era: target,
            version: releaseVersion((target - 1) as EraId, game.state.ngPlus),
        };
    }

    async function arriveAtTheEnding() {
        await arrive('the ending', () => arriveAtEnding(seed, Date.now()));
        showEndScreen();
    }

    let stopAutoclicker: (() => void) | null = $state(null);
    let presses = $state({ sent: 0, counted: 0 });

    function toggleAutoclicker() {
        if (stopAutoclicker) {
            stopAutoclicker();
            stopAutoclicker = null;
            return;
        }
        presses = { sent: 0, counted: 0 };
        // As a cheat: with ?scripted its runs count, so the save is kept first.
        game.cheat(() => {
            stopAutoclicker = startAutoclicker(
                (runs) => {
                    presses.sent += 1;
                    presses.counted += runs;
                },
                () => game.state.stats.manualRuns,
            );
        });
    }

    // Closing the panel stops it: nothing would show that it still runs.
    onDestroy(() => stopAutoclicker?.());

    function showEndScreen() {
        game.celebration = { kind: 'singularity', version: releaseVersion(10, game.state.ngPlus) };
    }
</script>

<div class="settings debug">
    <p class="card-hint">Debug build only. The first cheat keeps your save; restore it below.</p>

    <section class="card">
        <h3 class="card-title">go_to(era)</h3>
        <p class="card-hint">The seeded active bot plays the real engine until it enters the era. Era 1 is a fresh install. "ending" opens the end screen.</p>
        <label class="field field-inline">
            <span class="field-label">seed</span>
            <input type="number" min="0" step="1" bind:value={seed} disabled={busy !== ''} />
        </label>
        <div class="button-row">
            {#each ERA_IDS as id (id)}
                <Button variant={id === era ? 'primary' : 'default'} disabled={busy !== ''} onclick={() => arriveAt(id)}
                    >{id}</Button
                >
            {/each}
            <Button disabled={busy !== ''} onclick={arriveAtTheEnding}>ending</Button>
        </div>
        {#if busy || notice}
            <p class="card-hint" role="status">{busy || notice}</p>
        {/if}
    </section>

    <section class="card">
        <h3 class="card-title">time</h3>
        <div class="button-row">
            {#each SPEEDS as speed (speed)}
                <Button variant={game.speed === speed ? 'primary' : 'default'} onclick={() => game.setSpeed(speed)}
                    >x{speed}</Button
                >
            {/each}
        </div>
        <div class="button-row">
            {#each WARPS as jump (jump.seconds)}
                <Button onclick={() => game.cheat((state, ctx) => warp(state, jump.seconds, ctx))}>{jump.label}</Button>
            {/each}
        </div>
    </section>

    <section class="card">
        <h3 class="card-title">anomalies</h3>
        <p class="card-hint">Greyed out: not possible in this state (later era, already active, no target).</p>
        <div class="button-row">
            {#each ANOMALY_KINDS as kind (kind)}
                <Button
                    disabled={!available.has(kind)}
                    onclick={() => game.cheat((state, ctx) => spawnAnomaly(state, kind, ctx))}>{kind}</Button
                >
            {/each}
        </div>
        <div class="button-row">
            <Button
                variant="danger"
                disabled={game.state.critical !== null}
                title="Not a drill: counts as the era's guaranteed critical."
                onclick={() => game.cheat((state, ctx) => spawnCritical(state, ctx))}>critical</Button
            >
        </div>
    </section>

    <section class="card">
        <h3 class="card-title">goals</h3>
        <div class="button-row">
            <Button onclick={() => game.cheat((state, ctx) => makeShippable(state, ctx))}>make shippable</Button>
            <Button
                disabled={game.state.critical !== null}
                onclick={() => game.cheat((state, ctx) => grandRefactorNow(state, ctx))}>grand refactor now</Button
            >
        </div>
    </section>

    <section class="card">
        <h3 class="card-title">lore()</h3>
        <p class="card-hint">
            {game.state.lore.length}/{LORE_IDS.length} beats unlocked, {game.state.hintsShown.length}/{HINT_IDS.length} hints
            shown. Unlock the beats of an era (docs/lore.md), or pin a hint whatever its rule says.
        </p>
        <div class="button-row">
            {#each ERA_IDS as id (id)}
                <Button onclick={() => game.cheat((state, ctx) => unlockLore(state, id, ctx))}>{id}</Button>
            {/each}
            <Button onclick={() => game.cheat((state, ctx) => unlockLore(state, 'all', ctx))}>all</Button>
        </div>
        <div class="button-row">
            {#each HINT_IDS as id (id)}
                <Button onclick={() => game.forceHint(id)}>{id}</Button>
            {/each}
            <Button variant="danger" onclick={() => game.cheat((state) => resetHints(state))}>reset hints</Button>
        </div>
    </section>

    <section class="card">
        <h3 class="card-title">input</h3>
        <p class="card-hint">
            A script that presses Space every millisecond.
            {scriptsAllowed()
                ? 'Opened with ?scripted: its runs count.'
                : 'The game must count none. Add ?scripted to the address to let it play.'}
        </p>
        <div class="button-row">
            <Button variant={stopAutoclicker ? 'primary' : 'default'} onclick={toggleAutoclicker}
                >{stopAutoclicker ? 'stop autoclicker' : 'run autoclicker'}</Button
            >
        </div>
        {#if presses.sent > 0}
            <p class="card-hint">sent {presses.sent}, counted {presses.counted}</p>
        {/if}
    </section>

    <section class="card">
        <h3 class="card-title">screens</h3>
        <p class="card-hint">The end screen offers the end card once the save has an ending: go_to(ending).</p>
        <div class="button-row">
            <Button onclick={previewRelease}>release</Button>
            <Button onclick={showEndScreen}>end screen</Button>
        </div>
    </section>

    {#if game.hasPrecheat}
        <section class="card card-danger">
            <div class="button-row">
                <Button variant="danger" onclick={() => game.restorePrecheat()}>restore pre-cheat save</Button>
            </div>
        </section>
    {/if}
</div>

<style>
    /* Same look as the settings' select; kept here so the shipped CSS has no debug rule. */
    input {
        width: 7em;
        padding: 6px 8px;
        border: 1px solid var(--border);
        border-radius: var(--radius);
        background: var(--surface-2);
    }
</style>
