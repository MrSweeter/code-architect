<script lang="ts">
    import type { CodeLanguageId, UpgradeId } from '../../core/types';
    import { CODE_LANGUAGES } from '../lib/code/languages';
    import { runLine } from '../lib/code/render';
    import type { Formatter } from '../lib/formatter';
    import type { ScriptLine } from '../lib/script';

    let {
        lines,
        fmt,
        language,
        highlight = null,
        onrun,
    }: {
        lines: ScriptLine[];
        fmt: Formatter;
        language: CodeLanguageId;
        highlight?: UpgradeId | null;
        onrun: (x: number, y: number) => void;
    } = $props();

    const def = $derived(CODE_LANGUAGES[language]);

    function run(event: MouseEvent) {
        // Keyboard activation reports (0, 0): aim the floating number at the button instead.
        const target = event.currentTarget as HTMLElement;
        const box = target.getBoundingClientRect();
        const fromPointer = event.clientX !== 0 || event.clientY !== 0;
        onrun(fromPointer ? event.clientX : box.left + 40, fromPointer ? event.clientY : box.top);
    }
</script>

<div class="editor">
    <div class="editor-tabs" aria-hidden="true">
        {#each def.files as file, index (file)}
            <span class="editor-tab" class:editor-tab-active={index === 0}>{file}</span>
        {/each}
    </div>
    <ol class="code" class:code-numbered={def.lineNumbers}>
        {#each lines as line, index (index)}
            <li
                class="code-line"
                class:code-line-pulse={highlight !== null &&
                    (line.upgrade === highlight || line.folds?.includes(highlight))}
                class:code-line-disabled={line.disabled}
                style:--indent={line.indent}
            >
                {#if line.runnable}
                    <button type="button" class="code-run" onclick={run}>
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
    <button type="button" class="run-button" aria-keyshortcuts="Space Enter" onclick={run}>
        <span class="run-button-code">{runLine(def, fmt.locale)}</span>
        <span class="run-button-hint">{fmt.t('script.runHint')}</span>
    </button>
</div>
