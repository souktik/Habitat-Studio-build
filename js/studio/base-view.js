// The base in 3D with its tools, shared by every screen that shows it: turn, zoom, soil, names and "Save this picture".
import { h } from '../dom.js';
import { iconButton } from '../frame/controls.js';
import { download, fileName } from '../export/files.js';
import { stageBox, stageFailed } from '../stage-box.js';

const ui = { soil: true, names: true }; // kept while the page is open

export const tool = (sign, name, onClick, more) => iconButton(sign, name, onClick, { tip: 'right', ...more });

// The buttons that move any 3D picture. ask(fn) returns a click handler that calls fn(viewer).
export const moveTools = (ask, whole) => [tool('rotate-ccw', 'Turn left', ask((v) => v.spin(-20))), tool('rotate-cw', 'Turn right', ask((v) => v.spin(20))), tool('zoom-in', 'Zoom in', ask((v) => v.zoom(1 / 1.25))), tool('zoom-out', 'Zoom out', ask((v) => v.zoom(1.25))), tool('maximize', whole, ask((v) => v.home()))];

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

// Returns { slot (goes into the view), said (the line at its foot), tools, refit, start(options for stage()), viewer() (waits until this base is in the picture; null if this browser has no 3D), stop }.
export function baseView(app, mods, hint) {
  const why = noSoil(app.c, mods), slot = stageBox('fill'), said = h('div', { class: 'viewnote glass', role: 'status' }, hint);
  let shown = null, over = false, ready = null;
  const ask = (fn) => () => { if (shown && shown.viewer) fn(shown.viewer); };
  const flip = (key, sign, name, off, act) => {
    const button = tool(sign, off || name, () => { ui[key] = !ui[key]; button.classList.toggle('on', ui[key]); button.setAttribute('aria-pressed', ui[key]); ask(act)(); }, { on: ui[key] && !off, disabled: !!off });
    return button;
  };
  const save = saveTool(app, ask, '3D view', (text) => { said.textContent = text; }), moves = moveTools(ask, 'Show the whole base');
  return {
    slot, said, refit: ask((v) => v.refit()),
    tools: [...moves, null, flip('soil', 'mountain', 'Soil cover', why, (v) => v.setBase(app.c, ui.soil)), flip('names', 'tag', 'Names', null, (v) => v.setNames(ui.names)), null, save],
    // three.js is large, so it is fetched only when a 3D picture is needed.
    start(options) {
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
    stop() { over = true; if (shown) shown.stop(); }
  };
}
