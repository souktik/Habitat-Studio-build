// The empty box for a 3D picture. It says that the picture is loading until js/three/stage.js, which is large, has arrived and takes over.
import { h } from './dom.js';

export const LOADING = 'Loading the 3D picture…';

// look: 'slot', 'viewbox' or 'deckbox', which sets its size.
export const stageBox = (look) => h('div', { class: look + ' stage' }, h('span', { class: 'muted stagenote', role: 'status' }, LOADING));

// Says in the box that three.js or a file it needs did not arrive.
export function stageFailed(box, error) {
  console.error(error);
  box.replaceChildren(h('span', { class: 'muted stagenote', role: 'status' }, 'The 3D picture could not be loaded. Reload the page to try again.'));
}
