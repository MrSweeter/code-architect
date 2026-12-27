import { mount } from 'svelte';
import { createFormatter } from '../ui/lib/formatter';
import { storedLocale } from '../ui/lib/locale';
import { browserStore } from '../ui/storage';
import '../ui/styles/base.css';
import '../ui/styles/effects.css';
import '../ui/styles/designs/classic.css';
import './wall.css';
import { WALL_ENTRIES } from './entries';
import Wall from './Wall.svelte';

const target = document.getElementById('app');
if (!target) {
    throw new Error('Missing #app element.');
}

const fmt = createFormatter(storedLocale(browserStore(), navigator.languages));
document.documentElement.lang = fmt.locale;
document.title = `${fmt.t('wall.title')} - ${fmt.t('app.title')}`;

export default mount(Wall, { target, props: { entries: WALL_ENTRIES, fmt } });
