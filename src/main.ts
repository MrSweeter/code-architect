import { mount } from 'svelte';
import App from './ui/App.svelte';
import { registerPwa } from './ui/pwa.svelte';
import './ui/styles/index.css';

const target = document.getElementById('app');
if (!target) {
    throw new Error('Missing #app element.');
}

export default mount(App, { target, props: { pwa: registerPwa() } });
