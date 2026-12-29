<script lang="ts">
    import { tick } from 'svelte';
    import type { CodeLanguageId, UpgradeId } from '../../core/types';
    import { CODE_LANGUAGES } from '../lib/code/languages';
    import { runLine } from '../lib/code/render';
    import { FILE_ROLES, type FileRole } from '../lib/code/types';
    import type { Formatter } from '../lib/formatter';
    import { runPointOf } from '../lib/run-point';
    import type { ScriptLine } from '../lib/script';

    let {
        lines,
        fmt,
        language,
        highlight = null,
        file,
        held = false,
        onfile,
        onrun,
    }: {
        lines: ScriptLine[];
        fmt: Formatter;
        language: CodeLanguageId;
        highlight?: UpgradeId | null;
        file: FileRole;
        /** A critical anomaly holds run() until its incident fix. */
        held?: boolean;
        onfile: (role: FileRole) => void;
        onrun: (x: number, y: number, event: MouseEvent) => void;
    } = $props();

    const def = $derived(CODE_LANGUAGES[language]);
    const shows = (line: ScriptLine, id: UpgradeId) => line.upgrade === id || line.folds?.includes(id) === true;

    /** A purchase the open file has no line for changed the main script: its tab keeps a dot until opened. */
    let unseen = $state(false);
    $effect(() => {
        if (highlight && file !== 'main' && !lines.some((line) => shows(line, highlight))) {
            unseen = true;
        }
    });

    /**
     * The bought lines can sit below the fold of a long library: bring it into the pane. A line already
     * visible stays put, so the main file never jumps.
     */
    let code: HTMLOListElement | undefined = $state();
    $effect(() => {
        if (!highlight || !code) {
            return;
        }
        const pane = code;
        tick().then(() => {
            const pulsing = pane.querySelectorAll('.code-line-pulse');
            const first = pulsing[0];
            const last = pulsing[pulsing.length - 1];
            if (!first || !last) {
                return;
            }
            // Measured by hand: scrollIntoView would also scroll the page when the editor is half off-screen.
            const top = first.getBoundingClientRect().top;
            const bottom = last.getBoundingClientRect().bottom;
            const paneBox = pane.getBoundingClientRect();
            // A block taller than the pane keeps its first line in sight.
            const offset =
                top < paneBox.top
                    ? top - paneBox.top
                    : Math.min(top - paneBox.top, Math.max(0, bottom - paneBox.bottom));
            if (offset !== 0) {
                const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                pane.scrollBy({ top: offset, behavior: reduced ? 'auto' : 'smooth' });
            }
        });
    });

    /** On a narrow screen the file tabs scroll: keep the open one in sight, without scrolling the page. */
    let tabs: HTMLDivElement | undefined = $state();
    $effect(() => {
        const active = tabs?.querySelector<HTMLElement>(`[data-role="${file}"]`);
        if (!tabs || !active) {
            return;
        }
        const left = active.getBoundingClientRect().left - tabs.getBoundingClientRect().left + tabs.scrollLeft;
        if (left < tabs.scrollLeft) {
            tabs.scrollLeft = left;
        } else if (left + active.offsetWidth > tabs.scrollLeft + tabs.clientWidth) {
            tabs.scrollLeft = left + active.offsetWidth - tabs.clientWidth;
        }
    });

    function open(role: FileRole) {
        if (role === 'main') {
            unseen = false;
        }
        onfile(role);
    }

    function run(event: MouseEvent) {
        // Keyboard activation reports (0, 0): aim the floating number at the button instead.
        const fromPointer = event.clientX !== 0 || event.clientY !== 0;
        const point = fromPointer
            ? { x: event.clientX, y: event.clientY }
            : runPointOf(event.currentTarget as HTMLElement);
        onrun(point.x, point.y, event);
    }
</script>

<div class="editor" data-file={file}>
    <div class="editor-tabs" role="tablist" aria-label={fmt.t('script.files')} bind:this={tabs}>
        {#each FILE_ROLES as role (role)}
            <button
                type="button"
                role="tab"
                class="editor-tab"
                class:editor-tab-active={role === file}
                data-role={role}
                aria-selected={role === file}
                onclick={() => open(role)}
                >{def.files[role]}{#if role === 'main' && unseen}<span
                        class="tab-badge"
                        role="img"
                        aria-label={fmt.t('script.unseen')}
                    ></span>{/if}</button
            >
        {/each}
    </div>
    <ol class="code" class:code-numbered={def.lineNumbers} bind:this={code}>
        {#each lines as line, index (index)}
            <li
                class="code-line"
                class:code-line-pulse={highlight !== null && shows(line, highlight)}
                class:code-line-disabled={line.disabled}
                style:--indent={line.indent}
            >
                {#if line.runnable}
                    <button type="button" class="code-run" disabled={held} onclick={run}>
                        {#each line.tokens as token, tokenIndex (tokenIndex)}<span class="tok tok-{token.kind}"
                                >{token.text}</span
                            >{/each}
                    </button>
                {:else}
                    {#each line.tokens as token, tokenIndex (tokenIndex)}<span class="tok tok-{token.kind}"
                            >{token.text}</span
                        >{/each}
                {/if}
            </li>
        {/each}
    </ol>
    <p class="key-hint">{fmt.t('script.keys')}</p>
    <button type="button" class="run-button" aria-keyshortcuts="Space Enter" disabled={held} onclick={run}>
        <span class="run-button-code">{runLine(def, fmt.locale)}</span>
        <span class="run-button-hint">{fmt.t(held ? 'incident.heldButton' : 'script.runHint')}</span>
    </button>
</div>
