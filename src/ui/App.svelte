<script lang="ts">
    import { onDestroy, onMount } from 'svelte';
    import GameScreen from './components/GameScreen.svelte';
    import { DEBUG_ENABLED } from './debug/flag';
    import { type DesignId, isDesignId } from './designs';
    import { GameController } from './game.svelte';
    import { describeTarget, shortcutFor } from './lib/shortcuts';
    import { tabInfo } from './lib/tab';
    import { WebAudioPlayer } from './sound';
    import { browserStore, STORAGE_KEYS } from './storage';

    const storage = browserStore();
    const params = new URLSearchParams(location.search);
    const requested = params.get('design') ?? storage.getItem(STORAGE_KEYS.design);

    const game = new GameController({ storage, languages: navigator.languages, sound: new WebAudioPlayer() });
    let design: DesignId = $state(isDesignId(requested) ? requested : 'classic');

    const faviconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    /** Resolved against the page's own favicon URL, so it follows the relative build base. */
    const faviconBase = faviconLink?.href ?? location.href;

    $effect(() => {
        document.documentElement.lang = game.locale;
        const tab = tabInfo(game.state, game.fmt);
        document.title = tab.title;
        if (faviconLink) {
            faviconLink.href = new URL(tab.favicon, faviconBase).href;
        }
    });

    function changeDesign(id: DesignId) {
        design = id;
        storage.setItem(STORAGE_KEYS.design, id);
    }

    /** Where a keyboard run() shows its floating number: on the run() line, in screen coordinates. */
    function runLinePosition(): { x: number; y: number } | undefined {
        const screen = document.querySelector<HTMLElement>('.screen');
        const line = document.querySelector<HTMLElement>('.code-run');
        if (!screen || !line) {
            return undefined;
        }
        const screenBox = screen.getBoundingClientRect();
        const lineBox = line.getBoundingClientRect();
        return { x: lineBox.left - screenBox.left + 40, y: lineBox.top - screenBox.top };
    }

    /** The focused control was clicked rather than reached with Tab: Space and Enter stay game keys. */
    let focusedByPointer = false;

    function onKeydown(event: KeyboardEvent) {
        if (event.key === 'Tab') {
            focusedByPointer = false;
        }
        if (game.celebration) {
            // The celebration screen is modal: its focused button handles Space and Enter.
            if (event.key === 'Escape') {
                game.closeCelebration();
            }
            return;
        }
        const action = shortcutFor({
            key: event.key,
            repeat: event.repeat,
            modifier: event.ctrlKey || event.metaKey || event.altKey,
            ...describeTarget(event.target, focusedByPointer),
        });
        if (!action) {
            return;
        }
        event.preventDefault();
        if (action.type === 'run' && focusedByPointer && event.target instanceof HTMLElement) {
            // Held-key repeats are not prevented: off the clicked control, they cannot press it on keyup.
            event.target.blur();
        }
        game.shortcut(action, action.type === 'run' ? runLinePosition() : undefined);
    }

    onMount(() => game.start());
    onDestroy(() => game.stop());
</script>

<svelte:window onkeydown={onKeydown} onpointerdown={() => (focusedByPointer = true)} />

<GameScreen {game} {design} ondesign={changeDesign} debug={DEBUG_ENABLED} />
