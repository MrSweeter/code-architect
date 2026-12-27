<script lang="ts">
    import { LAST_ERA } from '../../core/data/eras';
    import { type EndingRecord, ERA_IDS, type EraId } from '../../core/types';
    import { drawEndCard } from '../end-card/draw';
    import { downloadBlob } from '../lib/download';
    import {
        END_CARD_DESIGNS,
        END_CARD_FORMATS,
        type EndCardDesign,
        type EndCardFormat,
        endCardContent,
        isThemed,
    } from '../lib/end-card';
    import type { Formatter } from '../lib/formatter';
    import { NAME_LENGTH, wallFormUrl } from '../lib/wall';
    import Button from './primitives/Button.svelte';

    let {
        ending,
        fmt,
        name,
        onname,
        onclose,
    }: {
        ending: EndingRecord;
        fmt: Formatter;
        name: string;
        onname: (name: string) => void;
        onclose: () => void;
    } = $props();

    const titleId = $props.id();

    let design: EndCardDesign = $state('sphere');
    let theme: EraId = $state(LAST_ERA);
    /** Follows how the screen is held, until the player picks. */
    let format: EndCardFormat = $state(innerHeight > innerWidth ? 'portrait' : 'landscape');
    let failed = $state(false);
    let canvas: HTMLCanvasElement | undefined = $state();

    const content = $derived(endCardContent(ending, name, fmt));

    $effect(() => {
        if (canvas) {
            drawEndCard(canvas, content, { design, theme, format });
        }
    });

    /** The title takes the focus: on the name field, a phone would open its keyboard over the card. */
    function showModal(node: HTMLDialogElement) {
        const heading = node.querySelector('h2');
        if (heading) {
            heading.autofocus = true;
        }
        node.showModal();
    }

    function save() {
        canvas?.toBlob((blob) => {
            failed = blob === null;
            if (blob) {
                downloadBlob(blob, `code-architect-${content.version}-${design}.png`);
            }
        }, 'image/png');
    }
</script>

<dialog class="end-card-dialog" aria-labelledby={titleId} use:showModal {onclose}>
    <header class="end-card-header">
        <h2 class="celebration-title" id={titleId} tabindex="-1">{fmt.t('endCard.dialogTitle')}</h2>
        <Button variant="ghost" onclick={onclose}>{fmt.t('common.close')}</Button>
    </header>
    <div class="end-card-body">
        <div class="end-card-preview" data-format={format}>
            <canvas bind:this={canvas} aria-label={fmt.t('endCard.preview')}></canvas>
        </div>
        <div class="end-card-options">
            <label class="field">
                <span class="field-label">{fmt.t('endCard.name')}</span>
                <input
                    class="text-input"
                    type="text"
                    maxlength={NAME_LENGTH}
                    autocomplete="nickname"
                    placeholder={fmt.t('endCard.anonymous')}
                    value={name}
                    oninput={(event) => onname(event.currentTarget.value)}
                />
            </label>
            <label class="field">
                <span class="field-label">{fmt.t('endCard.design')}</span>
                <select bind:value={design}>
                    {#each END_CARD_DESIGNS as id (id)}
                        <option value={id}>{fmt.t(`endCard.designs.${id}`)}</option>
                    {/each}
                </select>
            </label>
            {#if isThemed(design)}
                <label class="field">
                    <span class="field-label">{fmt.t('endCard.theme')}</span>
                    <select bind:value={theme}>
                        {#each ERA_IDS as era (era)}
                            <option value={era}>{fmt.t(`era.${era}.name`)}</option>
                        {/each}
                    </select>
                </label>
            {/if}
            <label class="field">
                <span class="field-label">{fmt.t('endCard.format')}</span>
                <select bind:value={format}>
                    {#each END_CARD_FORMATS as id (id)}
                        <option value={id}>{fmt.t(`endCard.formats.${id}`)}</option>
                    {/each}
                </select>
            </label>
        </div>
        <p class="card-hint">{fmt.t('endCard.joinHint')}</p>
    </div>
    {#if failed}
        <p class="card-hint notice" role="alert">{fmt.t('endCard.saveError')}</p>
    {/if}
    <footer class="button-row end-card-actions">
        <Button variant="primary" onclick={save}>{fmt.t('endCard.save')}</Button>
        <a class="btn" href={wallFormUrl(ending, name.trim(), fmt)} target="_blank" rel="noopener">{fmt.t('endCard.join')}</a>
    </footer>
</dialog>
