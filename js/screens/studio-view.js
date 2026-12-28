// Build > Design studio > 3D view: the whole base on its site. Turn it, zoom, lift the soil off, and save a picture.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { stageBox, stageFailed } from '../stage-box.js';
import { download, fileName } from '../export/files.js';
import { totals } from '../totals.js';

// Kept while the page is open.
const ui = { soil: true, names: true };
const count = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;

// Why there is no soil to show, or null.
function noSoil({ design }, mods) {
  if (!design.cover) return 'No soil cover chosen. Add it under Systems, Radiation shield.';
  if (design.mobile) return 'A mobile base cannot carry soil cover.';
  return mods.some((m) => !m.mob && m.type !== 'airlock') ? null : 'No module here can carry soil cover.';
}

export function render(root, app) {
  const { mods, links, auto } = E.layout(app.c), why = noSoil(app.c, mods), slot = stageBox('viewbox'), said = h('span', { class: 'small muted', role: 'status' });
  let shown = null, over = false;
  const hint = why || 'Drag to turn. Scroll or pinch to zoom.';
  const toggle = (key, name, disabled, act) => {
    const button = h('button', { type: 'button', class: 'chipbtn', role: 'switch', 'aria-label': name, disabled, onClick: () => { ui[key] = !ui[key]; paint(); act(); } });
    const paint = () => {
      const on = ui[key] && !disabled;
      button.classList.toggle('on', on);
      button.setAttribute('aria-checked', String(on));
      button.textContent = (on ? '● ' : '○ ') + name;
    };
    paint();
    return button;
  };
  async function savePicture() {
    try {
      download(fileName(app, ' 3D view.png'), 'image/png', await shown.viewer.picture());
      said.textContent = 'Picture saved in your downloads.';
    } catch (error) {
      console.error(error);
      said.textContent = 'The picture could not be saved. Try again.';
    }
  }
  const save = h('button', { type: 'button', class: 'chipbtn', disabled: true, onClick: savePicture }, 'Save picture');
  said.textContent = hint;
  root.append(totals(app), h('section', { class: 'panel stack', 'aria-label': '3D view' },
    h('div', { class: 'wrap planbar' },
      toggle('soil', 'Soil cover', !!why, () => shown && shown.viewer && shown.viewer.setBase(app.c, ui.soil)),
      toggle('names', 'Names', false, () => shown && shown.viewer && shown.viewer.setNames(ui.names)), save, said),
    slot,
    h('div', { class: 'small muted' }, mods.length ? `${count(mods.length, 'module')} · ${count(links.length, 'connector')} · ${E.format.number(Math.round(E.moduleSpec(app.c).PV))} m³ · ${auto ? 'automatic layout' : 'your layout'}` : 'No modules yet. Add them under Systems or on the Site plan.')));
  // three.js is large, so it is fetched only when a 3D picture is needed.
  import('../three/stage.js').then(({ stage }) => {
    if (over) return;
    shown = stage(slot, app, { view: 'studio', names: ui.names, soil: ui.soil, label: '3D picture of the base on its site' });
    save.disabled = !shown.viewer;
    if (!shown.viewer && !why) said.textContent = '';
  }).catch((error) => stageFailed(slot, error));
  return () => { over = true; if (shown) shown.stop(); };
}
