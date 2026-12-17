<script lang="ts">
    import type { UpgradeId } from '../../core/types';
    import type { Formatter } from '../lib/formatter';
    import type { ScriptLine } from '../lib/script';

    let {
        lines,
        fmt,
        highlight = null,
        onrun,
    }: {
        lines: ScriptLine[];
        fmt: Formatter;
        highlight?: UpgradeId | null;
        onrun: (x: number, y: number) => void;
    } = $props();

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
        <span class="editor-tab editor-tab-active">main.js</span>
        <span class="editor-tab">utils.js</span>
        <span class="editor-tab">config.json</span>
    </div>
    <ol class="code">
        {#each lines as line, index (index)}
            <li
                class="code-line"
                class:code-line-pulse={line.upgrade !== undefined && line.upgrade === highlight}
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
    <button type="button" class="run-button" onclick={run}>
        <span class="run-button-code">run()</span>
        <span class="run-button-hint">{fmt.t('script.runHint')}</span>
    </button>
</div>
