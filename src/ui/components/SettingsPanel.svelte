<script lang="ts">
    import { prefersReducedMotion } from 'svelte/motion';
    import { currentEra } from '../../core/formulas';
    import { CURRENCY_SYMBOLS, type CurrencyCode, LOCALE_LABELS, LOCALES, type Locale } from '../../i18n';
    import { DESIGN_IDS, type DesignId } from '../designs';
    import type { GameController } from '../game.svelte';
    import { type CodeLanguageSetting, languageGroups, languageName, nativeLanguage } from '../lib/code/resolve';
    import { currencyChoices, FIRST_ERA } from '../lib/currency';
    import { downloadBlob } from '../lib/download';
    import { STORY_DRAWINGS, type StoryDrawing, shownDrawing } from '../lib/story';
    import Button from './primitives/Button.svelte';

    let {
        game,
        design,
        ondesign,
        onupdate,
    }: {
        game: GameController;
        design: DesignId;
        ondesign: (id: DesignId) => void;
        /** Reloads into the new version of the installed game; absent until one waits. */
        onupdate?: (() => void) | undefined;
    } = $props();

    const fmt = $derived(game.fmt);
    const stats = $derived(game.state.stats);
    const era = $derived(currentEra(game.state));
    const groups = $derived(languageGroups(era));
    /**
     * A pin from an era not reached yet is kept in storage but shows as Auto. A branch has an option of its own, so
     * that its language can still be picked for good.
     */
    const selected = $derived(
        game.onBranch
            ? 'branch'
            : game.codeLanguage === 'auto' || game.language !== game.codeLanguage
              ? 'auto'
              : game.codeLanguage,
    );

    let notice = $state('');
    let confirmingReset = $state(false);
    let fileInput: HTMLInputElement | undefined = $state();

    function download() {
        const file = game.exportSave();
        downloadBlob(new Blob([file.text], { type: file.mime }), file.name);
    }

    async function importFile(event: Event & { currentTarget: HTMLInputElement }) {
        const input = event.currentTarget;
        const file = input.files?.[0];
        // Cleared, so picking the same file again still fires `change`.
        input.value = '';
        if (!file) {
            return;
        }
        const imported = game.importSave(await file.text());
        notice = fmt.t(imported ? 'settings.importDone' : 'settings.importError');
    }

    function reset() {
        confirmingReset = false;
        game.hardReset();
    }
</script>

<div class="settings">
    {#if onupdate}
        <section class="card">
            <p class="card-hint">{fmt.t('settings.updateReady')}</p>
            <div class="button-row">
                <Button variant="primary" onclick={onupdate}>{fmt.t('settings.update')}</Button>
            </div>
        </section>
    {/if}
    <section class="card">
        <h3 class="card-title">{fmt.t('settings.title')}</h3>
        <label class="field">
            <span class="field-label">{fmt.t('settings.language')}</span>
            <select value={game.locale} onchange={(event) => game.setLocale(event.currentTarget.value as Locale)}>
                {#each LOCALES as locale (locale)}
                    <option value={locale}>{LOCALE_LABELS[locale]}</option>
                {/each}
            </select>
        </label>
        <label class="field">
            <span class="field-label">{fmt.t('settings.currency')}</span>
            <select
                value={game.ownCurrency}
                onchange={(event) => game.setCurrency(event.currentTarget.value as CurrencyCode)}
            >
                {#each currencyChoices(game.ownCurrency, era) as code (code)}
                    {@const name = `${CURRENCY_SYMBOLS[code]} ${fmt.t(`currency.${code}`)}`}
                    <option value={code}
                        >{FIRST_ERA[code] > era ? fmt.t('settings.currencyLater', { name, era: FIRST_ERA[code] }) : name}</option
                    >
                {/each}
            </select>
        </label>
        <label class="field field-design">
            <span class="field-label">{fmt.t('settings.design')}</span>
            <select value={design} onchange={(event) => ondesign(event.currentTarget.value as DesignId)}>
                {#each DESIGN_IDS as id (id)}
                    <option value={id}>{fmt.t(`design.${id}`)}</option>
                {/each}
            </select>
        </label>
        <label class="field">
            <span class="field-label">{fmt.t('story.drawing.label')}</span>
            <select
                value={shownDrawing(game.drawing, prefersReducedMotion.current)}
                onchange={(event) => game.setDrawing(event.currentTarget.value as StoryDrawing)}
            >
                {#each STORY_DRAWINGS as id (id)}
                    <option value={id}>{fmt.t(`story.drawing.${id}`)}</option>
                {/each}
            </select>
        </label>
        <label class="field">
            <span class="field-label">{fmt.t('settings.codeLanguage')}</span>
            <select
                value={selected}
                onchange={(event) => game.setCodeLanguage(event.currentTarget.value as CodeLanguageSetting)}
            >
                {#if game.onBranch}
                    <option value="branch" disabled>
                        {fmt.t('settings.codeLanguageBranch', { branch: game.language })}
                    </option>
                {/if}
                <option value="auto">
                    {fmt.t('settings.codeLanguageAuto', { language: languageName(nativeLanguage(era), fmt) })}
                </option>
                {#each groups as group (group.era)}
                    <optgroup label={fmt.t(`era.${group.era}.name`)}>
                        {#each group.languages as id (id)}
                            <option value={id}>{languageName(id, fmt)}</option>
                        {/each}
                    </optgroup>
                {/each}
            </select>
        </label>
        <label class="field field-inline">
            <input type="checkbox" checked={game.soundOn} onchange={(event) => game.setSound(event.currentTarget.checked)} />
            <span>{fmt.t('settings.sound')}</span>
        </label>
        <label class="field field-inline setting-key-hints">
            <input
                type="checkbox"
                checked={game.keyHintsOn}
                onchange={(event) => game.setKeyHints(event.currentTarget.checked)}
            />
            <span>{fmt.t('settings.keyHints')}</span>
        </label>
        <label class="field field-inline">
            <input type="checkbox" checked={game.hintsOn} onchange={(event) => game.setHints(event.currentTarget.checked)} />
            <span>{fmt.t('settings.hints')}</span>
        </label>
        {#if notice}
            <p class="card-hint notice" role="status">{notice}</p>
        {/if}
        <div class="button-row">
            <Button onclick={download}>{fmt.t('settings.export')}</Button>
            <Button onclick={() => fileInput?.click()}>{fmt.t('settings.importFile')}</Button>
        </div>
        <input bind:this={fileInput} type="file" accept=".json,application/json" hidden onchange={importFile} />
    </section>

    <section class="card">
        <h3 class="card-title">{fmt.t('settings.stats')}</h3>
        <dl class="stats">
            <dt>{fmt.t('settings.playTime')}</dt>
            <dd>{fmt.duration(stats.playSeconds)}</dd>
            {#if game.state.singularityAt !== null}
                <dt>{fmt.t('settings.singularity')}</dt>
                <dd>{fmt.duration(game.state.singularityAt)}</dd>
            {/if}
            <dt>{fmt.t('settings.lifetimeMoney')}</dt>
            <dd>{fmt.money(game.state.lifetimeMoneyEarned)}</dd>
            <dt>{fmt.t('settings.refactors')}</dt>
            <dd>{fmt.number(game.state.refactorCount)}</dd>
            <dt>{fmt.t('settings.manualRuns')}</dt>
            <dd>{fmt.number(stats.manualRuns)}</dd>
            <dt>{fmt.t('settings.crits')}</dt>
            <dd>{fmt.number(stats.crits)}</dd>
            <dt>{fmt.t('settings.patched')}</dt>
            <dd>{fmt.number(stats.anomaliesPatched)}</dd>
            <dt>{fmt.t('settings.incidents')}</dt>
            <dd>{fmt.number(stats.incidents)}</dd>
        </dl>
    </section>

    <section class="card card-danger">
        {#if confirmingReset}
            <p class="card-text">{fmt.t('settings.resetConfirm')}</p>
            <div class="button-row">
                <Button variant="danger" onclick={reset}>{fmt.t('common.confirm')}</Button>
                <Button variant="ghost" onclick={() => (confirmingReset = false)}>{fmt.t('common.cancel')}</Button>
            </div>
        {:else}
            <div class="button-row">
                <Button variant="danger" onclick={() => (confirmingReset = true)}>{fmt.t('settings.reset')}</Button>
                <Button
                    variant="danger"
                    disabled={game.state.critical !== null}
                    title={fmt.t('settings.incidentHint')}
                    onclick={() => game.triggerIncident()}>{fmt.t('settings.incident')}</Button
                >
            </div>
        {/if}
    </section>
</div>
