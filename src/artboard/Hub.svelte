<script lang="ts">
    import { ERA_IDS } from '../core/types';
    import GameScreen from '../ui/components/GameScreen.svelte';
    import { DESIGN_IDS, DESIGNS } from '../ui/designs';
    import { fixtureController } from './fixtures';

    const previews = DESIGN_IDS.map((design) => ({
        design,
        games: ERA_IDS.map((era) => fixtureController(era, 'en')),
    }));
</script>

<div class="artboard">
    <header class="artboard-header">
        <div>
            <p class="artboard-kicker">The Code Architect / L'Architecte du Code</p>
            <h1>Design proposals</h1>
            <p class="artboard-pitch">
                Four directions built on the same components: switching is one CSS layer (<code>data-design</code>).
                Open an artboard for every element in every era, or play a design with
                <code>?design=</code>.
            </p>
        </div>
        <nav class="artboard-nav">
            <a class="play" href="../index.html">Play the game</a>
        </nav>
    </header>

    {#each previews as preview (preview.design)}
        <section class="artboard-section hub-design">
            <div class="hub-head">
                <h2><a href="./{preview.design}.html">{DESIGNS[preview.design].name}</a></h2>
                <a class="play" href="../index.html?design={preview.design}">Play</a>
            </div>
            <p class="artboard-note">{DESIGNS[preview.design].pitch}</p>
            <div class="hub-strip">
                {#each preview.games as game, index (index)}
                    <a class="frame-viewport frame-mini" href="./{preview.design}.html" aria-label="Era {index + 1}">
                        <div class="frame" inert>
                            <GameScreen {game} design={preview.design} />
                        </div>
                    </a>
                {/each}
            </div>
        </section>
    {/each}
</div>
