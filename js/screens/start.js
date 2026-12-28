// The landing page: a picture of a base made by this app, and under it a title block like that of a drawing sheet, with the name, what to do, and who made it.
import * as E from '../../core/engine.js';
import { BETA, MAKER, NAME_LINES, SAYS } from '../brand.js';
import { h, s } from '../dom.js';
import { icon } from '../icon.js';
import { readDesign, saveDesign } from '../export/files.js';
import { button } from '../frame/controls.js';
import { followLinks } from '../frame/follow.js';
import { closePopover, popover } from '../frame/popover.js';
import { DIMENSIONS, H, W } from '../start-picture.js';

const picture = (file) => new URL(`../../img/${file}`, import.meta.url).href;

// Lines and sizes over the picture. The box of the drawing is cropped just like the picture under it, so the two stay together.
const dimensions = () => s('svg', { class: 'startdims', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMinYMid slice', 'aria-hidden': 'true' },
  DIMENSIONS.map(({ d, x, y, turn, text }) => s('g', null, s('path', { class: 'under', d }), s('path', { d }), s('text', { x, y, transform: `rotate(${turn} ${x} ${y})` }, text))));

// Once the picture is there, the 3D parts are fetched in the background, unless the person saves data.
function warmUp() {
  const saving = navigator.connection && navigator.connection.saveData;
  if (!saving) (window.requestIdleCallback || setTimeout)(() => import('../three/warm.js').then((x) => x.warm()).catch((error) => console.warn(error)));
}

const described = ({ c, name }) => `${name || 'My habitat'}, ${E.SITES[c.site].name}, crew of ${c.crew}, ${c.days} days`;

export function render(root, app) {
  const said = h('p', { class: 'startsaid', role: 'status' }), begun = app.begun;
  const say = (bad, ...words) => { said.className = 'startsaid' + (bad ? ' warn' : ' muted'); said.replaceChildren(...words); };
  if (begun) say(false, `Saved in this browser: ${described(app)}`);

  // A saved design is not thrown away without a word.
  const start = (event) => {
    const fresh = () => { closePopover(); app.restart(); app.go('site'); };
    if (!begun) fresh();
    else popover(event.currentTarget, 'Start a new design?', h('div', { class: 'popbody startask' }, h('p', null, 'It takes the place of the one saved in this browser. Undo brings that one back until you close or reload the page.'),
      h('div', { class: 'btns' }, button('Start new design', fresh, { main: true }), button('Save the old one as a file', () => saveDesign(app)))), 'above');
  };
  const resume = () => app.go(...(app.last || (E.layout(app.c).mods.length ? ['build', 'studio-view'] : ['site'])));
  const pick = h('input', { type: 'file', accept: '.json,application/json', 'aria-label': 'Open a design file', onChange: async () => {
    const [file] = pick.files;
    if (!file) return;
    const design = await readDesign(file);
    pick.value = ''; // so the same file can be chosen again
    if (design && app.open(design)) app.go(...(E.layout(app.c).mods.length ? ['build', 'studio-view'] : ['site']));
    else say(true, `${file.name} is not a design file from this app. Choose a .json file saved under Share.`);
  } });

  const image = h('img', { class: 'startpicture', alt: 'A base of four connected modules on the ridge of Shackleton crater, with solar masts, radiators, a rover and two astronauts. Earth is above the horizon.', width: W, height: H, fetchpriority: 'high', onLoad: warmUp,
    srcset: `${picture('start-1280.webp')} 1280w, ${picture('start-2560.webp')} 2560w`, sizes: 'max(100vw, 178vh)', src: picture('start-1280.webp') });
  root.append(h('div', { class: 'start' }, h('div', { class: 'startview' }, image, dimensions()),
    h('div', { class: 'titleblock glass' },
      h('div', { class: 'cell who' }, h('p', { class: 'bigname', 'aria-hidden': 'true' }, NAME_LINES.map((words) => h('span', null, words, ' '))), h('p', { class: 'muted' }, h('span', { class: 'beta' }, BETA), MAKER)),
      h('div', { class: 'cell what' }, h('p', { class: 'says' }, SAYS),
        h('div', { class: 'btns' }, begun && button('Continue my design', resume, { main: true }), button('Start designing', start, { main: !begun, 'aria-expanded': begun ? false : null }), h('label', { class: 'btn filebtn' }, icon('folder-open'), 'Open a design file', pick)), said),
      h('nav', { class: 'cell follow', 'aria-label': 'Follow LASAR LAB' }, h('h2', null, 'Follow LASAR LAB'), followLinks()))));
  return closePopover;
}
