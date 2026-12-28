// Build > Design studio > Interior: fit out each deck, see the layout score, and take the room schedule away.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { sourceTag } from '../source.js';
import { totals } from '../totals.js';
import { download, fileName } from '../export/files.js';
import { canUndo, undo } from '../studio/edit.js';
import { floorPlan } from '../studio/floor-svg.js';
import * as rooms from '../studio/rooms.js';
import { scheduleCsv } from '../studio/schedule.js';

// Kept while the page is open. mod and dk: the deck on show. sel: the chosen item. note: the result of the last button, for that design only.
const ui = { mod: null, dk: 0, sel: null, focus: null, note: '', noteFor: null };
const show = (app) => app.go(app.screen, app.tab); // draws the screen again when only the choice changed
const say = (text) => { ui.note = text; ui.noteFor = null; };
const count = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
const chip = (text, on, onClick, props) => h('button', { type: 'button', class: 'chipbtn' + (on ? ' on' : ''), 'aria-pressed': on, onClick, ...props }, text);
const button = (text, onClick, props) => h('button', { type: 'button', class: 'ghost', onClick, ...props }, text);
const nameOf = (item) => E.INTERIOR[item.t].name;

function choose(app, mod, dk) {
  Object.assign(ui, { mod, dk, sel: null });
  show(app);
}

function tap(app, id) {
  ui.sel = ui.focus = id;
  show(app);
}

function arrange(app) {
  const { items, left } = E.autoArrange(app.c);
  ui.sel = null;
  say(left.length ? `No room left for: ${[...new Set(left)].join(', ')}. Add a module or make one bigger.` : 'Everything on the list is placed.');
  rooms.arrangeAll(app, items);
}

function remove(app, id) {
  ui.sel = null;
  say('');
  rooms.removeItems(app, (i) => i.id === id);
}

function pickers(app, layout, mod, decks, wrong) {
  const flagged = (test) => (layout.items.some((i) => wrong.has(i.id) && test(i)) ? ' !' : '');
  const name = (text, flag) => ({ 'aria-label': text + (flag ? ', has a problem' : '') });
  return h('div', { class: 'wrap planbar' },
    layout.mods.map((m) => { const flag = flagged((i) => i.m === m.id); return chip(m.id + flag, m === mod, () => choose(app, m.id, 0), name(m.id, flag)); }),
    decks > 1 && h('span', { class: 'gap' }),
    decks > 1 && Array.from({ length: decks }, (_, k) => { const flag = flagged((i) => i.m === mod.id && i.dk === k); return chip(`Deck ${k + 1}${flag}`, k === ui.dk, () => choose(app, mod.id, k), name(`Deck ${k + 1}`, flag)); }),
    canUndo(app) && chip('Undo', false, () => { ui.sel = null; say(''); undo(app); }, { 'aria-pressed': null }));
}

function itemCard(app, item, why) {
  if (!item) return h('div', { class: 'itemcard small muted' }, 'Tap an item to turn or remove it. Drag it to move it.');
  const { w, h: deep } = E.itemRect(item);
  return h('div', { class: 'row itemcard', role: 'group', 'aria-label': 'Chosen item' },
    h('div', null, h('strong', { class: 'blk' }, nameOf(item)),
      h('span', { class: 'small muted' }, `${w} × ${deep} m `), sourceTag('estimate', 'est', `Size of ${nameOf(item)}`),
      why && h('div', { class: 'small bad' }, `This item ${why}.`)),
    h('div', { class: 'wrap' }, button('Turn', () => { ui.focus = null; rooms.turnItem(app, item.id); }), button('Remove', () => remove(app, item.id))));
}

function floorPanel(app, deck, plan, decks, wrong) {
  const { floor, mod, dk, items } = deck, bad = items.filter((i) => wrong.has(i.id)), sel = items.find((i) => i.id === ui.sel);
  const size = floor.round ? `${floor.L.toFixed(1)} m across` : `${floor.L.toFixed(1)} × ${floor.W.toFixed(1)} m floor`;
  const walkway = floor.round ? 'The shaded circle in the middle must stay clear.' : floor.W >= 3 ? 'The shaded strip is the walkway.' : 'This floor is too narrow for a marked walkway.';
  return h('section', { class: 'panel stack', 'aria-label': 'Floor plan' },
    h('div', { class: 'row floorhead' }, h('h2', null, `${mod.id}${decks > 1 ? ` · deck ${dk + 1}` : ''} · ${size}`), sourceTag('estimate', 'est', 'Floor size')),
    itemCard(app, sel, sel && wrong.get(sel.id)), plan.el,
    bad.length > 0 && h('div', { class: 'small bad', role: 'status' }, `To fix on this deck: ${bad.map((i) => `${nameOf(i)} (${wrong.get(i.id)})`).join(', ')}.`),
    h('div', { class: 'small muted' }, `${floor.round ? '' : 'Grid squares are 0.5 m. '}${walkway} A red outline means the item does not fit, overlaps another or blocks the walkway.`));
}

function palette(app, { mod, dk }, all) {
  const need = new Map(E.interiorNeeds(app.c)), full = all.length >= rooms.MOST_ITEMS;
  const add = (kind) => rooms.addItem(app, mod, dk, kind.id, (id, free) => {
    ui.sel = id;
    say(free ? '' : `No free room for ${kind.name} on this deck. Move it, or choose another deck.`);
  });
  return h('section', { class: 'panel', 'aria-label': 'Add to this deck' }, h('h2', null, 'Add to this deck ', h('span', { class: 'small muted' }, '(placed / needed in the whole base)')),
    h('div', { class: 'wrap' }, Object.values(E.INTERIOR).map((kind) => {
      const have = all.filter((i) => i.t === kind.id).length, want = need.get(kind.id) || 0;
      return h('button', { type: 'button', class: 'chipbtn', 'data-item': kind.id, disabled: full, 'aria-label': `Add: ${kind.name}, ${have} placed${want ? `, ${want} needed` : ''}`, onClick: () => add(kind) },
        h('span', { class: 'dot swatch', style: { background: kind.color } }), kind.name + ' ', h('span', { class: have < want ? 'short' : 'muted' }, want ? `${have} / ${want}` : have));
    })),
    full && h('div', { class: 'small muted' }, `A base can hold ${rooms.MOST_ITEMS} items.`));
}

function scorePanel(app) {
  const { score, rows } = E.layoutScore(app.c);
  return h('section', { class: 'panel', 'aria-label': 'Layout score' },
    h('div', { class: 'row floorhead' }, h('h2', null, 'Layout score, whole base'), h('strong', { class: 'score ' + (score >= 70 ? 'good' : 'short') }, score)),
    h('div', { class: 'row small muted' }, 'Out of 100. 70 or more is a good layout.', sourceTag('estimate', 'est', 'Layout score')),
    rows.map((r) => h('div', { class: 'fig' }, h('span', null, h('strong', { class: r.ok ? 'good' : 'short', role: 'img', 'aria-label': r.ok ? 'Done:' : 'Not yet:' }, r.ok ? '✓' : '✗'), ' ' + r.text), h('span', { class: 'small muted' }, `${r.pts}/${r.max}`))));
}

export function render(root, app) {
  const layout = E.layout(app.c), { mods, items } = layout;
  root.append(totals(app));
  if (!mods.length) {
    root.append(h('div', { class: 'panel stack' }, h('div', null, 'Add a module on the site plan first. The interior is fitted deck by deck.'),
      h('div', null, h('button', { type: 'button', class: 'cta', onClick: () => app.go('build', 'studio-plan') }, 'Open the site plan'))));
    return undefined;
  }
  const mod = mods.find((m) => m.id === ui.mod) || mods.find((m) => E.floorOf(m).decks > 0) || mods[0];
  const floor = E.floorOf(mod), { decks } = floor, wrong = rooms.problems(app.c), lost = rooms.lostItems(layout);
  ui.mod = mod.id;
  ui.dk = Math.max(0, Math.min(ui.dk, decks - 1));
  const deck = { mod, floor, dk: ui.dk, items: items.filter((i) => i.m === mod.id && i.dk === ui.dk) };
  if (!deck.items.some((i) => i.id === ui.sel)) ui.sel = null;
  if (ui.noteFor === null) ui.noteFor = app.c.design;
  if (ui.noteFor !== app.c.design) ui.note = '';
  const moved = (id, act) => { ui.sel = ui.focus = id; say(''); act(); };
  let shown = null, over = false; // the 3D picture beside the floor plan
  const plan = decks > 0 && floorPlan(app, deck, ui, { moving: (id, x, y) => { if (shown && shown.viewer) shown.viewer.move(id, x, y); }, tap: (id) => tap(app, id), remove: (id) => remove(app, id),
    move: (id, x, y) => moved(id, () => rooms.moveItem(app, id, x, y)), turn: (id) => moved(id, () => rooms.turnItem(app, id)) });
  const clearDeck = () => { ui.sel = null; say(''); rooms.removeItems(app, (i) => i.m === mod.id && i.dk === ui.dk); };
  const picture = h('div', { class: 'deckbox' });
  root.append(
    h('div', { class: 'small muted' }, `${count(mods.length, 'module')} · ${count(items.length, 'item')} · ${layout.auto ? 'automatic layout' : 'your layout'}`),
    pickers(app, layout, mod, decks, wrong),
    h('div', { class: 'studio interior' },
      h('div', { class: 'stack' }, plan ? [floorPanel(app, deck, plan, decks, wrong), palette(app, deck, items)]
        : h('div', { class: 'panel small muted' }, 'This module is an airlock. Nothing else is fitted inside it.')),
      h('aside', { class: 'stack', 'aria-label': 'Arrange and score' },
        plan && h('section', { class: 'panel stack', id: 'deck-3d', 'aria-label': '3D picture of this deck' },
          h('div', { class: 'row floorhead' }, h('h2', null, 'This deck in 3D'), h('span', { class: 'small muted' }, 'Drag to turn')), picture),
        h('button', { type: 'button', class: 'cta', onClick: () => arrange(app) }, 'Arrange all for me'),
        h('div', { class: 'row pair' }, button('Clear deck', clearDeck, { disabled: !plan || !deck.items.length }),
          button('Export schedule', () => download(fileName(app, ' schedule.csv'), 'text/csv;charset=utf-8', '\ufeff' + scheduleCsv(app.c)))),
        h('div', { class: 'small muted', role: 'status' }, ui.note),
        lost.length > 0 && h('div', { class: 'why small' }, `${count(lost.length, 'item')} ${lost.length === 1 ? 'stands' : 'stand'} on a deck that is no longer there. `,
          button('Remove them', () => { say(''); rooms.removeItems(app, (i) => lost.some((x) => x.id === i.id)); })),
        scorePanel(app))));
  if (!plan) return undefined;
  plan.fit();
  if (ui.focus) plan.focus(ui.focus);
  ui.focus = null;
  window.addEventListener('resize', plan.fit);
  // three.js is large, so the floor plan does not wait for it.
  import('../three/stage.js').then(({ stage }) => {
    if (!over) shown = stage(picture, app, { view: `deck ${mod.id} ${ui.dk}`, deck, names: true, small: true, label: `3D picture of ${mod.id}, deck ${ui.dk + 1}, with its roof off` });
  }).catch((error) => { console.error(error); picture.textContent = 'The 3D picture could not be loaded. Reload the page to try again.'; });
  return () => { over = true; if (shown) shown.stop(); window.removeEventListener('resize', plan.fit); };
}
