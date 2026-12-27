import { mount } from 'svelte';
import { createFormatter } from '../ui/lib/formatter';
import { storedLocale } from '../ui/lib/locale';
import type { WallEntry } from '../ui/lib/wall';
import { browserStore } from '../ui/storage';
import '../ui/styles/base.css';
import '../ui/styles/effects.css';
import '../ui/styles/designs/classic.css';
import './wall.css';
import Wall from './Wall.svelte';

const target = document.getElementById('app');
if (!target) {
    throw new Error('Missing #app element.');
}

const fmt = createFormatter(storedLocale(browserStore(), navigator.languages));
document.documentElement.lang = fmt.locale;
document.title = `${fmt.t('wall.title')} - ${fmt.t('app.title')}`;

/** Written at deployment (README, "Wall of fame"), so a new player needs no new build. `null` when it can't be read. */
async function loadEntries(): Promise<WallEntry[] | null> {
    try {
        const response = await fetch('./entries.json', { cache: 'no-cache' });
        return response.ok ? await response.json() : null;
    } catch {
        return null;
    }
}

loadEntries().then((entries) => mount(Wall, { target, props: { entries, fmt } }));
