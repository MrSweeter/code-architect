import { mount } from 'svelte';
import { isDesignId } from '../ui/designs';
import '../ui/styles/index.css';
import './artboard.css';
import Artboard from './Artboard.svelte';
import Hub from './Hub.svelte';
import StoryBoard from './story/StoryBoard.svelte';

const target = document.getElementById('app');
if (!target) {
    throw new Error('Missing #app element.');
}

const requested = document.body.dataset.artboard;
export default requested === 'story'
    ? mount(StoryBoard, { target })
    : isDesignId(requested)
      ? mount(Artboard, { target, props: { design: requested } })
      : mount(Hub, { target });
