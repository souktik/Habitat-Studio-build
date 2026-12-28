// The base in 3D with its tools, shared by every screen that shows it: turn, zoom, soil, names and "Save this picture".
import { isHigh, setDetail } from '../detail.js';
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { choice, iconButton } from '../frame/controls.js';
import { keyOf, listen } from '../frame/keys.js';
import { closePopover, popover } from '../frame/popover.js';
import { download, fileName } from '../export/files.js';
import { stageBox, stageFailed } from '../stage-box.js';

const ui = { soil: true, names: true }; // kept while the page is open

// data-does: the action in js/frame/keys.js, so that the tooltip can name its key.
export const tool = (sign, name, onClick, more = {}) => iconButton(sign, name, onClick, { tip: 'right', 'data-keys': more['data-does'] && keyOf(more['data-does']), ...more });

const VIEWS = [['start', 'First view'], ['top', 'From above'], ['front', 'From the front (south)'], ['side', 'From the side (east)'], ['iso', 'Isometric']];
function viewMenu(button, ask) {
  let flat = false;
  ask((v) => { flat = v.parallel; })();
  popover(button, 'Views and detail', h('div', { class: 'poplist' }, VIEWS.map(([id, words]) => h('button', { type: 'button', class: 'popitem', 'data-view': id, onClick: () => { closePopover(); ask((v) => v.look(id))(); } }, h('span', null, words), h('kbd', null, keyOf(id)))),
    choice('Kind of picture', [[false, 'Perspective'], [true, 'Parallel']], flat, () => { closePopover(); ask((v) => v.project())(); }),
    h('div', { class: 'popline' }, h('span', { class: 'muted' }, 'Detail'), choice('Detail', [['high', 'High'], ['light', 'Light']], isHigh() ? 'high' : 'light', (level) => { closePopover(); setDetail(level); })),
    h('p', { class: 'popnote muted' }, 'Light is for a slow computer or connection.')), 'right');
}

// The keys that move any 3D picture. Returns a function that stops listening.
export const moveKeys = (ask, more) => listen({ ...Object.fromEntries(VIEWS.map(([id]) => [id, ask((v) => v.look(id))])), project: ask((v) => v.project()), fit: ask((v) => v.home()), zoomIn: ask((v) => v.zoom(1 / 1.25)), zoomOut: ask((v) => v.zoom(1.25)), ...more });

// The buttons that move any 3D picture. ask(fn) returns a click handler that calls fn(viewer).
export const moveTools = (ask, whole) => [tool('rotate-ccw', 'Turn left', ask((v) => v.spin(-20))), tool('rotate-cw', 'Turn right', ask((v) => v.spin(20))), tool('zoom-in', 'Zoom in', ask((v) => v.zoom(1 / 1.25)), { 'data-does': 'zoomIn' }), tool('zoom-out', 'Zoom out', ask((v) => v.zoom(1.25)), { 'data-does': 'zoomOut' }), tool('maximize', whole, ask((v) => v.home()), { 'data-does': 'fit' }),
  tool('axis-3d', 'Views and detail', (event) => viewMenu(event.currentTarget, ask), { 'aria-expanded': false, 'data-menu': 'views' })];

// Saves the picture on screen. tell(text) says how it went.
export const saveTool = (app, ask, what, tell) => tool('camera', 'Save this picture', ask(async (viewer) => {
  try {
    download(fileName(app, ` ${what}.png`), 'image/png', await viewer.picture());
    tell('Picture saved in your downloads.');
  } catch (error) {
    console.error(error);
    tell('The picture could not be saved. Try again.');
  }
}), { disabled: true });

// Why there is no soil to show, or null.
function noSoil({ design }, mods) {
  if (!design.cover) return 'No soil cover chosen. Add it under Systems, Radiation shield';
  if (design.mobile) return 'A mobile base cannot carry soil cover';
  return mods.some((m) => !m.mob && m.type !== 'airlock') ? null : 'No module here can carry soil cover';
}

// Returns { slot (goes into the view), said (the line at its foot), tools (moves and rest are its two parts), ask(fn(viewer)), refit, start(options for stage()), viewer() (waits until this base is in the picture; null if this browser has no 3D), stop }.
export function baseView(app, mods, hint) {
  const why = noSoil(app.c, mods), slot = stageBox('fill'), said = h('div', { class: 'viewnote glass', role: 'status' }, hint);
  let shown = null, over = false, ready = null, stopKeys = null;
  const ask = (fn) => () => { if (shown && shown.viewer) fn(shown.viewer); };
  const flip = (key, sign, name, off, act) => {
    const button = tool(sign, off || name, () => { ui[key] = !ui[key]; button.classList.toggle('on', ui[key]); button.setAttribute('aria-pressed', ui[key]); ask(act)(); }, { on: ui[key] && !off, disabled: !!off });
    return button;
  };
  const save = saveTool(app, ask, '3D view', (text) => { said.textContent = text; }), moves = moveTools(ask, 'Show the whole base');
  const names = flip('names', 'tag', 'Names', null, (v) => v.setNames(ui.names)), rest = [flip('soil', 'mountain', 'Soil cover', why, (v) => v.setBase(app.c, ui.soil)), names, null, save];
  return {
    slot, said, moves, rest, ask: (fn) => ask(fn)(), refit: ask((v) => v.refit()), tools: [...moves, null, ...rest],
    // three.js is large, so it is fetched only when a 3D picture is needed.
    start(options) {
      stopKeys = moveKeys(ask, { names: () => names.click() });
      ready = import('../three/stage.js').then(({ stage }) => {
        if (over) return;
        shown = stage(slot, app, { view: 'studio', names: ui.names, soil: ui.soil, label: '3D picture of the base on its site', ...options });
        save.disabled = !shown.viewer;
        if (!shown.viewer) { said.remove(); moves.forEach((x) => { x.disabled = true; }); }
      }).catch((error) => stageFailed(slot, error));
    },
    async viewer() {
      await ready;
      if (!shown || !shown.viewer) return null;
      if (!await shown.viewer.setBase(app.c, ui.soil)) throw new Error('The 3D picture is not ready');
      return shown.viewer;
    },
    stop() { over = true; if (stopKeys) stopKeys(); if (shown) shown.stop(); }
  };
}
