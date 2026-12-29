<script lang="ts">
    import { onDestroy, onMount, tick } from 'svelte';
    import { MediaQuery } from 'svelte/reactivity';
    import { currentEra } from '../core/formulas';
    import GameScreen from './components/GameScreen.svelte';
    import { DEBUG_ENABLED } from './debug/flag';
    import { type DesignId, isDesignId, PHONE_QUERY, shownDesign } from './designs';
    import { GameController } from './game.svelte';
    import { fromPlayer } from './lib/input';
    import { runPointOf } from './lib/run-point';
    import { describeTarget, shortcutFor } from './lib/shortcuts';
    import { tabInfo } from './lib/tab';
    import type { PwaState } from './pwa.svelte';
    import { WebAudioPlayer } from './sound';
    import { browserStore, STORAGE_KEYS } from './storage';

    let { pwa }: { pwa?: PwaState } = $props();

    const storage = browserStore();
    const params = new URLSearchParams(location.search);
    const requested = params.get('design') ?? storage.getItem(STORAGE_KEYS.design);

    const game = new GameController({ storage, languages: navigator.languages, sound: new WebAudioPlayer() });
    let chosen: DesignId = $state(isDesignId(requested) ? requested : 'classic');

    const faviconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    /** Resolved against the page's own favicon URL, so it follows the relative build base. */
    const faviconBase = faviconLink?.href ?? location.href;

    /** Followed on change: a tablet can gain a mouse, a laptop can be a touch screen. */
    const coarse = matchMedia('(pointer: coarse)');
    game.touch = coarse.matches;
    $effect(() => {
        const update = () => (game.touch = coarse.matches);
        coarse.addEventListener('change', update);
        return () => coarse.removeEventListener('change', update);
    });

    /** Followed on change too: a phone turns, a window narrows. */
    const phone = new MediaQuery(PHONE_QUERY);
    const design = $derived(shownDesign(chosen, phone.current));

    $effect(() => {
        document.documentElement.lang = game.locale;
        const tab = tabInfo(game.state, game.fmt);
        document.title = tab.title;
        if (faviconLink) {
            faviconLink.href = new URL(tab.favicon, faviconBase).href;
        }
    });

    /** The browser bar and the phone's status bar take the colour of the design and era (and of an incident). */
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    $effect(() => {
        void [design, currentEra(game.state), game.state.critical === null];
        tick().then(() => {
            const screen = document.querySelector<HTMLElement>('.screen');
            const bg = screen ? getComputedStyle(screen).getPropertyValue('--bg').trim() : '';
            // A see-through --bg (Desk's monitors stand on the desk) has no colour of its own to give.
            const opaque = bg !== '' && bg !== 'transparent' && !/^rgba?\(.*\/\s*0(\.\d+)?\)$/.test(bg);
            themeColor?.setAttribute('content', opaque ? bg : '#000000');
        });
    });

    function changeDesign(id: DesignId) {
        chosen = id;
        storage.setItem(STORAGE_KEYS.design, id);
    }

    /** The run controls: the bar of phones, the run() line of the main file, the button under the other files. */
    const RUN_CONTROLS = ['.run-bar', '.code-run', '.run-button'];

    /** Where a keyboard run() shows its floating number, in screen coordinates. */
    function keyboardRunPoint(): { x: number; y: number } | undefined {
        const screen = document.querySelector<HTMLElement>('.screen');
        // The CSS hides the controls out of use: those have no box.
        const control = RUN_CONTROLS.map((selector) => document.querySelector(selector)).find(
            (element) => element && element.getClientRects().length > 0,
        );
        if (!screen || !control) {
            return undefined;
        }
        const screenBox = screen.getBoundingClientRect();
        const point = runPointOf(control);
        return { x: point.x - screenBox.left, y: point.y - screenBox.top };
    }

    /** The focused control was clicked rather than reached with Tab: Space and Enter stay game keys. */
    let focusedByPointer = false;

    function onKeydown(event: KeyboardEvent) {
        if (event.key === 'Tab') {
            focusedByPointer = false;
        }
        if (game.endCardOpen) {
            // A native modal dialog: it handles its own keys, Escape included.
            return;
        }
        if (game.story || game.celebration) {
            // Modal, the story over the celebration: the focused button handles Space and Enter.
            if (event.repeat) {
                // A held key closes one screen, not the next one too.
                if (event.key === 'Enter') {
                    event.preventDefault();
                }
            } else if (event.key === 'Escape') {
                if (game.story) {
                    game.closeStory();
                } else {
                    game.closeCelebration();
                }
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
        if (!fromPlayer(event)) {
            game.refuseScript();
            return;
        }
        event.preventDefault();
        if (action.type === 'run' && focusedByPointer && event.target instanceof HTMLElement) {
            // Held-key repeats are not prevented: off the clicked control, they cannot press it on keyup.
            event.target.blur();
        }
        game.shortcut(action, action.type === 'run' ? keyboardRunPoint() : undefined);
    }

    onMount(() => game.start());
    onDestroy(() => game.stop());
</script>

<svelte:window onkeydown={onKeydown} onpointerdown={() => (focusedByPointer = true)} />

<GameScreen {game} {design} ondesign={changeDesign} debug={DEBUG_ENABLED} onupdate={pwa?.update ?? undefined} />
