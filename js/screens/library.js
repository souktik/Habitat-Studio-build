// Build > Component library: every technology in E.LIBRARY as a tile, with search and a menu of kinds. Details are in the inspector.
import * as E from '../../core/engine.js';
import { h, clear } from '../dom.js';
import { icon } from '../icon.js';
import { button, select } from '../frame/controls.js';
import { showInspector, workspace } from '../frame/workspace.js';
import { partPanel } from '../library/inspector.js';
import * as lib from '../library/parts.js';
import { find, kinds, tile } from '../library/tiles.js';
import { chosen, redraw, showOnDeck } from '../studio/chosen.js';

const { tech } = E.LIBRARY;
// Kept while the page is open. said: the last message, shown only while the design is still the one it was about.
const ui = { cat: 'all', words: '', said: null };

export function render(root, app) {
  const have = lib.inBase(app.c), part = tech.find((t) => t.id === lib.shown.part), said = ui.said && ui.said.design === app.c.design ? ui.said : null;
  const count = h('span', { class: 'muted', role: 'status' }), grid = h('div', { class: 'parts keepscroll', role: 'group', 'aria-label': 'Technologies' });
  const pick = (t) => {
    lib.shown.part = t.id;
    ui.said = null;
    showInspector();
    redraw(app);
    if (window.innerWidth <= 860) requestAnimationFrame(() => { const panel = document.querySelector('.panel-right'); if (panel) panel.scrollIntoView({ block: 'start' }); }); // one column: the inspector is below the tiles
  };
  const act = {
    change(key, value) { if (key) lib.setValue(part, key, value); else lib.resetValues(part); ui.said = null; redraw(app); },
    add() { const said = lib.addPart(app, part); ui.said = { ...said, design: app.c.design }; }, // the new drawing starts after this, so it shows the message
    // Where a part stands: its deck, or its place on the site plan.
    show(key) {
      const unit = lib.unitOf(app.c, key);
      chosen.key = key;
      if (unit && unit.deck && unit.at) showOnDeck(app, unit.at.m, unit.at.dk, key); else app.go('build', 'studio-plan');
    }
  };

  function fill() {
    const list = find(ui.cat, ui.words, have);
    count.textContent = `${list.length} of ${tech.length}`;
    clear(grid).append(...(list.length ? list.map((t) => tile(t, lib.countIn(have, t), t === part, pick)) : [h('div', { class: 'nothing' },
      h('p', null, ui.words ? `Nothing matches “${ui.words}”.` : 'Nothing from the library is in your base yet.'), button('Show everything', () => { Object.assign(ui, { cat: 'all', words: '' }); redraw(app); }))]));
  }
  // Typing changes only the tiles, so the field keeps its cursor.
  const search = h('input', { class: 'input', type: 'search', placeholder: 'Name, maker or status', 'aria-label': 'Search the library', value: ui.words, onInput: () => { ui.words = search.value; fill(); grid.scrollTop = 0; } });
  const bar = h('div', { class: 'splitbar' }, h('label', { class: 'search' }, icon('search'), search), select('Kind of technology', kinds(have), ui.cat, (cat) => { ui.cat = cat; fill(); grid.scrollTop = 0; }), count);
  fill();
  const space = workspace(root, { right: partPanel(app, part, have, said, act), view: h('div', { class: 'board' }, bar, grid), refit() {} });
  space.fit();
  return space.stop;
}
