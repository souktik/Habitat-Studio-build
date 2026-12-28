// Build > 3D view: the whole base on its site. Turn it, zoom, lift the soil off, choose a part, and save a picture.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { iconButton } from '../frame/controls.js';
import { workspace } from '../frame/workspace.js';
import { download, fileName } from '../export/files.js';
import { stageBox, stageFailed } from '../stage-box.js';
import { chosen, choose, current, model } from '../studio/chosen.js';
import { inspector } from '../studio/inspector.js';
import { emptyBase } from '../studio/start.js';
import { modelTree } from '../studio/tree.js';

const ui = { soil: true, names: true }; // kept while the page is open

// Why there is no soil to show, or null.
function noSoil({ design }, mods) {
  if (!design.cover) return 'No soil cover chosen. Add it under Systems, Radiation shield';
  if (design.mobile) return 'A mobile base cannot carry soil cover';
  return mods.some((m) => !m.mob && m.type !== 'airlock') ? null : 'No module here can carry soil cover';
}

export function render(root, app) {
  chosen.tool = 'select'; // connecting is done on the plan
  const all = model(app), { mods } = all, why = noSoil(app.c, mods), slot = stageBox('fill'), said = h('div', { class: 'viewnote glass', role: 'status' }, 'Drag to turn, scroll to zoom, press a part to choose it.');
  let shown = null, over = false;
  current(all);
  const ask = (fn) => () => { if (shown && shown.viewer) fn(shown.viewer); };
  const tool = (sign, name, onClick, more) => iconButton(sign, name, onClick, { tip: 'right', ...more });
  const flip = (key, sign, name, off, act) => {
    const button = tool(sign, off || name, () => { ui[key] = !ui[key]; button.classList.toggle('on', ui[key]); button.setAttribute('aria-pressed', ui[key]); ask(act)(); }, { on: ui[key] && !off, disabled: !!off });
    return button;
  };
  const save = tool('camera', 'Save this picture', ask(async (viewer) => {
    try {
      download(fileName(app, ' 3D view.png'), 'image/png', await viewer.picture());
      said.textContent = 'Picture saved in your downloads.';
    } catch (error) {
      console.error(error);
      said.textContent = 'The picture could not be saved. Try again.';
    }
  }), { disabled: true });
  const moves = [tool('rotate-ccw', 'Turn left', ask((v) => v.spin(-20))), tool('rotate-cw', 'Turn right', ask((v) => v.spin(20))), tool('zoom-in', 'Zoom in', ask((v) => v.zoom(1 / 1.25))), tool('zoom-out', 'Zoom out', ask((v) => v.zoom(1.25))), tool('maximize', 'Show the whole base', ask((v) => v.home()))];
  const space = workspace(root, {
    tools: [...moves, null, flip('soil', 'mountain', 'Soil cover', why, (v) => v.setBase(app.c, ui.soil)), flip('names', 'tag', 'Names', null, (v) => v.setNames(ui.names)), null, save],
    left: { name: 'Model', body: modelTree(app, all) }, right: inspector(app, all), view: slot, over: mods.length ? said : emptyBase(app), refit: ask((v) => v.refit())
  });
  space.fit();
  // three.js is large, so it is fetched only when a 3D picture is needed.
  import('../three/stage.js').then(({ stage }) => {
    if (over) return;
    shown = stage(slot, app, { view: 'studio', names: ui.names, soil: ui.soil, label: '3D picture of the base on its site', buttons: false, inset: space.inset, chosen: chosen.key, onPick: (key) => choose(app, key) });
    save.disabled = !shown.viewer;
    if (!shown.viewer) { said.remove(); moves.forEach((x) => { x.disabled = true; }); }
  }).catch((error) => stageFailed(slot, error));
  return () => { over = true; space.stop(); if (shown) shown.stop(); };
}
