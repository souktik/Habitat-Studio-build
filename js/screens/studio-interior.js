// Build > Interior: one deck as a floor plan and in 3D, side by side. Add, move, turn and arrange what stands on it.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { button, choice, select } from '../frame/controls.js';
import { showInspector, workspace } from '../frame/workspace.js';
import { download, fileName } from '../export/files.js';
import { makeWay, moveUnit, putOnDeck, removeUnit, turnOnDeck } from '../library/place.js';
import { isUnit, nameOf, find, onDecks } from '../library/units.js';
import { stageBox, stageFailed } from '../stage-box.js';
import { moveKeys, moveTools, saveTool, tool } from '../studio/base-view.js';
import { ON_DECK, addMark, cad, measured } from '../studio/cad.js';
import { chosen, letGo, moduleName, redraw, take } from '../studio/chosen.js';
import { deckInspector } from '../studio/deck-inspector.js';
import { floorPlan } from '../studio/floor-svg.js';
import * as rooms from '../studio/rooms.js';
import { scheduleCsv } from '../studio/schedule.js';
import { arrange as arrangement } from '../studio/sizes.js';
import { emptyBase } from '../studio/start.js';

// Kept while the page is open. mod and dk: the deck on show. sel: the chosen item. note: the result of the last button, for that design only.
const ui = { mod: null, dk: 0, sel: null, focus: null, note: null, noteFor: null };
const say = (note) => { ui.note = note; ui.noteFor = null; };

function arrange(app) {
  const { items, left } = arrangement(app.c);
  ui.sel = null;
  // If next to nothing landed on the deck on show, go to the fullest one, so that the result can be seen.
  const on = (m, dk) => items.filter((i) => i.m === m && i.dk === dk).length, full = items.reduce((best, i) => (on(i.m, i.dk) > on(best.m, best.dk) ? i : best), items[0]);
  if (full && on(ui.mod, ui.dk) < 3) Object.assign(ui, { mod: full.m, dk: full.dk });
  say(left.length ? { ok: false, text: `No room left for ${[...new Set(left)].join(', ').toLowerCase()}. Add a module, make one bigger, or make an area smaller.` } : { ok: true, text: 'Everything on the list is placed.' });
  rooms.arrangeAll(app, items, makeWay);
}

// Which module and deck, its size, and Arrange all.
function bar(app, layout, things, { mod, dk, floor }, show) {
  const { decks, round, L, W } = floor, all = Array.from({ length: decks }, (_, k) => [k, `Deck ${k + 1}`]);
  const pick = decks > 4 ? select('Deck', all, dk, (k) => show(mod.id, +k)) : choice('Deck', all, dk, (k) => show(mod.id, k));
  return h('div', { class: 'splitbar' }, select('Module and its number of items', layout.mods.map((m) => [m.id, `${m.id} ${moduleName(m)} (${things.filter((i) => i.m === m.id).length})`]), mod.id, (id) => show(id, 0)), decks > 1 && pick,
    decks > 0 && h('span', { class: 'muted' }, round ? `${L.toFixed(1)} m across` : `${L.toFixed(1)} × ${W.toFixed(1)} m`), h('span', { class: 'push' }), button('Arrange all', () => arrange(app), { sign: 'layout-grid', title: 'Fills every deck of the base and replaces what is there. Undo brings it back.' }));
}

const emptyDeck = (app) => h('div', { class: 'glass empty' }, h('h2', null, 'This deck is empty'), h('p', { class: 'muted' }, 'Arrange all places everything the crew needs, on every deck. Or add items one by one from the Inspector.'),
  h('div', { class: 'btns' }, button('Arrange all', () => arrange(app), { main: true, sign: 'layout-grid' })));

export function render(root, app) {
  const layout = E.layout(app.c), { mods, items } = layout;
  if (!mods.length) {
    const space = workspace(root, { view: h('div', { class: 'fill' }), over: emptyBase(app), refit() {} });
    space.fit();
    return space.stop;
  }
  if (chosen.deck) Object.assign(ui, { mod: chosen.deck.m, dk: chosen.deck.dk, sel: chosen.deck.key });
  chosen.deck = null;
  const parts = onDecks(layout), all = [...items, ...parts.items];
  const mod = mods.find((m) => m.id === ui.mod) || mods.find((m) => E.floorOf(m).decks > 0) || mods[0], floor = E.floorOf(mod), wrong = rooms.problems(app.c);
  ui.mod = mod.id;
  ui.dk = Math.max(0, Math.min(ui.dk, floor.decks - 1));
  const { dk } = ui, deck = { mod, floor, dk, items: all.filter((i) => i.m === mod.id && i.dk === dk) }, sel = deck.items.find((i) => i.id === ui.sel);
  if (!sel) ui.sel = null;
  if (ui.noteFor === null) ui.noteFor = app.c.design;
  if (ui.noteFor !== app.c.design) ui.note = null;

  const moved = (id, act) => { ui.sel = id; say(null); act(); }, remove = (gone) => { ui.sel = null; say(null); rooms.removeItems(app, gone); }, lost = rooms.lostItems(layout);
  const act = {
    show(m, k, id = null) { Object.assign(ui, { mod: m, dk: k, sel: id }); redraw(app); },
    tap(id) { ui.sel = id; if (!id || isUnit(id)) chosen.key = id; if (id) showInspector(); redraw(app); },
    move: (id, x, y) => moved(id, () => (isUnit(id) ? moveUnit : rooms.moveItem)(app, id, x, y)), turn: (id) => moved(id, () => (isUnit(id) ? turnOnDeck : rooms.turnItem)(app, id)),
    remove: (id) => { if (isUnit(id)) { chosen.key = null; ui.sel = null; say(null); removeUnit(app, id); } else remove((i) => i.id === id); },
    toDeck: (id, m, k) => { Object.assign(ui, { mod: m, dk: k, sel: id }); putOnDeck(app, id, m, k, (free) => say(free ? null : { ok: false, text: `No free room for ${nameOf(find(id.slice(4, id.lastIndexOf('-'))))} on this deck. Move it, or choose another deck.` })); },
    resize: (id, wide, deep, at) => moved(id, () => rooms.resizeItem(app, id, wide, deep, at)), usual: (id) => moved(id, () => rooms.usualSize(app, id)), sizeAll: (id) => moved(id, () => rooms.sizeAll(app, id)),
    gone() { ui.sel = null; chosen.key = null; say(null); }, added(u) { if (u && u.at) act.show(u.at.m, u.at.dk, u.key); else { ui.sel = null; say({ ok: false, text: 'It is in your base, but no deck has free room for it.' }); redraw(app); } },
    clear: () => remove((i) => i.m === mod.id && i.dk === dk), dropLost: () => remove((i) => lost.some((x) => x.id === i.id)),
    add: (kind) => rooms.addItem(app, mod, dk, kind.id, (id, free) => { ui.sel = null; say(free ? { ok: true, text: `${kind.name} added.` } : { ok: false, text: `No free room for ${kind.name.toLowerCase()} on this deck. Move it, or choose another deck.` }); })
  };
  let shown = null, over = false;
  const ask = (fn) => () => { if (shown && shown.viewer) fn(shown.viewer); }, hold = (id) => { ui.focus = id; }; // from the plan, so the keyboard stays on the item
  const measuring = chosen.tool === 'measure', tell = (name) => { note.textContent = measured(cad.marks[name], ON_DECK); };
  const plan = floor.decks > 0 && floorPlan(app, deck, ui, { measuring, marked: () => tell('floor'), moving: (id, x, y, size) => ask((v) => v.move(id, x, y, size))(), tap: (id) => { hold(id); act.tap(id); }, remove: act.remove, move: (id, x, y) => { hold(id); act.move(id, x, y); }, turn: (id) => { hold(id); act.turn(id); }, resize: (id, ...size) => { hold(id); act.resize(id, ...size); } });
  const words = measuring ? measured([], ON_DECK) : sel && sel.part ? 'Drag to move, or press R to turn it. A library part keeps the size of its model.' : floor.round ? 'Drag to move. Choose an item and drag a corner to resize it. The circle in the middle must stay clear.' : `Drag to move. Choose an item and drag a corner to resize it. Squares are 0.5 m.${floor.W >= 3 ? ' Keep the shaded walkway clear.' : ''}`, note = h('p', { class: 'muted', role: 'status' }, words);
  const picture = stageBox('fill'), moves = moveTools(ask, 'Show the whole deck'), save = saveTool(app, ask, `${mod.id} deck ${dk + 1}`, (text) => { note.textContent = text; });
  const schedule = tool('download', 'Save the room schedule', () => download(fileName(app, ' schedule.csv'), 'text/csv;charset=utf-8', '\ufeff' + scheduleCsv(app.c)));
  const view = h('div', { class: 'board' }, bar(app, layout, all, deck, act.show),
    plan ? h('div', { class: 'panes' }, h('section', { class: 'pane', 'aria-label': 'Floor plan' }, plan.el, !deck.items.length && emptyDeck(app)), h('section', { class: 'pane', id: 'deck-3d', 'aria-label': '3D picture of this deck' }, picture))
      : h('div', { class: 'panes' }, h('p', { class: 'nothing muted' }, 'This module is an airlock. Nothing else is fitted inside it.')), plan && note);
  const space = workspace(root, { tools: plan ? [...moves, null, tool('ruler', 'Measure', () => take(app, 'measure'), { on: measuring, 'data-does': 'measure' }), null, save, schedule] : [schedule], right: { ...deckInspector(app, deck, sel, { all: items, wrong, lost, note: ui.note, parts }, act), needed: plan && !deck.items.length }, view, refit: () => { if (plan) plan.fit(); ask((v) => v.refit())(); } });
  space.fit();
  if (!plan) return space.stop;
  if (ui.focus) plan.focus(ui.focus);
  ui.focus = null;
  // three.js is large, so the floor plan does not wait for it.
  import('../three/stage.js').then(({ stage }) => {
    if (over) return;
    shown = stage(picture, app, { view: `deck ${mod.id} ${dk}`, deck, names: true, small: window.innerWidth <= 860, chosen: ui.sel, ruler: 'deck', ...(measuring ? { onPoint: (point) => { addMark('deck', point); tell('deck'); } } : { onPick: act.tap }), label: `3D picture of ${mod.id}, deck ${dk + 1}, with its roof off` });
    save.disabled = !shown.viewer;
    if (!shown.viewer) moves.forEach((x) => { x.disabled = true; });
  }).catch((error) => stageFailed(picture, error));
  const keys = moveKeys(ask, { measure: () => take(app, 'measure'), ...(sel ? { remove: () => act.remove(sel.id), turn: () => act.turn(sel.id) } : {}), escape: () => { if (measuring) letGo(app, cad.marks.floor.length ? 'floor' : 'deck'); else if (sel) act.tap(null); } });
  return () => { over = true; keys(); space.stop(); if (shown) shown.stop(); };
}
