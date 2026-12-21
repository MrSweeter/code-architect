<script lang="ts">
    import { currentEra } from '../../core/formulas';
    import { LOCALE_LABELS, LOCALES, type Locale } from '../../i18n';
    import { DESIGN_IDS, type DesignId } from '../designs';
    import type { GameController } from '../game.svelte';
    import { type CodeLanguageSetting, languageGroups, languageName, nativeLanguage } from '../lib/code/resolve';
    import Button from './primitives/Button.svelte';

    let {
        game,
        design,
        ondesign,
    }: {
        game: GameController;
        design: DesignId;
        ondesign: (id: DesignId) => void;
    } = $props();

    const fmt = $derived(game.fmt);
    const stats = $derived(game.state.stats);
    const era = $derived(currentEra(game.state));
    const groups = $derived(languageGroups(era));
    /** A pin from an era not reached yet is kept in storage but shows as Auto. */
    const selected = $derived(
        game.codeLanguage === 'auto' || game.language !== game.codeLanguage ? 'auto' : game.codeLanguage,
    );

    let exported = $state('');
    let importText = $state('');
    let notice = $state('');
    let confirmingReset = $state(false);

    function showExport() {
        exported = game.exportSave();
    }

    async function copyExport() {
        try {
            await navigator.clipboard.writeText(exported);
            notice = fmt.t('settings.copied');
        } catch (error) {
            // Clipboard can be refused (permissions, insecure context): the text stays selectable.
            console.warn('[code-architect] Clipboard unavailable.', error);
        }
    }

    function runImport() {
        const imported = game.importSave(importText);
        notice = fmt.t(imported ? 'settings.importDone' : 'settings.importError');
        if (imported) {
            importText = '';
        }
    }

    function save() {
        game.save();
        notice = fmt.t('settings.saved');
    }

    function reset() {
        confirmingReset = false;
        game.hardReset();
    }
</script>

<div class="settings">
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
            <span class="field-label">{fmt.t('settings.design')}</span>
            <select value={design} onchange={(event) => ondesign(event.currentTarget.value as DesignId)}>
                {#each DESIGN_IDS as id (id)}
                    <option value={id}>{fmt.t(`design.${id}`)}</option>
                {/each}
            </select>
        </label>
        <label class="field">
            <span class="field-label">{fmt.t('settings.codeLanguage')}</span>
            <select
                value={selected}
                onchange={(event) => game.setCodeLanguage(event.currentTarget.value as CodeLanguageSetting)}
            >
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
        <label class="field field-inline">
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
            <Button onclick={save}>{fmt.t('settings.save')}</Button>
            <Button onclick={showExport}>{fmt.t('settings.export')}</Button>
        </div>
        {#if exported}
            <p class="card-hint">{fmt.t('settings.exportHint')}</p>
            <textarea class="save-text" readonly rows="3" value={exported}></textarea>
            <Button variant="ghost" onclick={copyExport}>{fmt.t('settings.copy')}</Button>
        {/if}
        <label class="field">
            <span class="field-label">{fmt.t('settings.import')}</span>
            <textarea class="save-text" rows="3" placeholder={fmt.t('settings.importPlaceholder')} bind:value={importText}
            ></textarea>
        </label>
        <Button disabled={!importText.trim()} onclick={runImport}>{fmt.t('settings.import')}</Button>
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
