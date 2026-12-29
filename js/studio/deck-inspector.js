// The inspector beside the floor plan: the chosen item, or the deck with the layout score and everything that can be added to it.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { button, figures, head, notice, number, part } from '../frame/controls.js';
import { sourceTag } from '../source.js';
import { signOf, unitName } from '../library/units.js';
import * as rooms from './rooms.js';
import { deckBody, unitFoot } from './unit-panel.js';
import { doorPanel, gatePanel, handPanel, wallPanel, wallsPart } from './wall-panel.js';
import { deckOf, isWall } from './walls.js';
import { windowPanel, windowsPart } from './window-panel.js';
import { isWindow } from './windows.js';
import { betweenPart, wayPanel } from './way-panel.js';
import { isWay } from './ways.js';
import { livingPart } from './living-panel.js';
import { LEAST, isUsual, layoutScore, rectOf, sameSize } from './sizes.js';

const GOOD = 70; // a good layout, out of 100
let details = false; // whether the lines of the score are open, kept while the page is open

export const nameOf = (item) => E.INTERIOR[item.t].name;
export const deckName = (mod, dk) => `${mod.id}, deck ${dk + 1}`;

function itemPanel(app, { mod, dk, floor }, item, all, why, act) {
  const { w, h: deep } = rectOf(item), kind = E.INTERIOR[item.t], name = nameOf(item), alike = all.filter((i) => i.t === item.t), free = !isUsual(item);
  const place = (word, value, along, put) => { const far = rooms.farthest(floor, item, along); return number(word, value, { step: 0.1, unit: 'm', low: -far, high: far }, put); };
  const size = (word, value, most, put) => number(word, value, { step: 0.1, unit: 'm', low: LEAST, high: Math.max(LEAST, most) }, put);
  return {
    name: 'Inspector', of: item.id, foot: [button('Turn', () => act.turn(item.id), { sign: 'rotate-cw' }), button('Delete', () => act.remove(item.id), { sign: 'trash-2', class: 'btn danger' })],
    body: [head(name, deckName(mod, dk), () => act.tap(null)), why && h('div', { class: 'part' }, notice(false, `This item ${why}.`)),
      part('Size', size('Size along', w, rooms.mostFor(floor, true, deep), (v) => act.resize(item.id, v, deep)), size('Size across', deep, rooms.mostFor(floor, false, w), (v) => act.resize(item.id, w, v)),
        (free || alike.some((i) => !sameSize(i, item))) && h('div', { class: 'btns' }, free && button('Usual size', () => act.usual(item.id)), alike.some((i) => !sameSize(i, item)) && button(`Same size for all ${alike.length}`, () => act.sizeAll(item.id), { title: `Gives every item of the kind “${name}” in the base this size` })),
        h('p', { class: 'muted' }, 'Or drag a corner on the floor plan. The size changes the plan, the 3D picture and the layout score, not the mass or the simulation.')),
      part('Place on the floor', place('Along', item.x, true, (x) => act.move(item.id, x, item.y)), place('Across', item.y, false, (y) => act.move(item.id, item.x, y)), h('p', { class: 'muted' }, 'Measured from the middle of the deck.')),
      part('Figures', figures([['Usual size', `${kind.w} × ${kind.h} m`, 'estimate', 'est'], ['Floor area', `${(w * deep).toFixed(2)} m²`, 'calculated', 'calc']]))]
  };
}

function scorePart(app) {
  const { score, rows } = layoutScore(app.c), ok = score >= GOOD;
  return part('Layout score of the whole base',
    h('div', { class: 'score' }, h('strong', { class: ok ? 'good' : 'warn' }, score), h('span', { class: 'muted' }, `of 100. ${GOOD} or more is good.`), sourceTag('estimate', 'est', 'Layout score')),
    h('span', { class: 'track still' + (ok ? '' : ' bad'), style: { '--fill': score + '%', '--limit': GOOD + '%' } }, h('i'), h('b')),
    h('details', { class: 'lesson', open: details, onToggle: (event) => { details = event.target.open; } }, h('summary', null, icon('chevron-right', 14), 'What counts'),
      h('ul', { class: 'checks' }, rows.map((r) => h('li', { 'aria-label': `${r.ok ? 'Done' : 'Not yet'}: ${r.text}, ${r.pts} of ${r.max}` }, h('span', { class: r.ok ? 'good' : 'muted' }, icon(r.ok ? 'circle-check' : 'minus')), h('span', null, r.text), h('span', { class: 'muted' }, `${r.pts}/${r.max}`))))));
}

// What the base needs comes first, in the engine's order; then the rest.
function palette(app, all, add) {
  const need = new Map(E.interiorNeeds(app.c)), full = all.length >= rooms.MOST_ITEMS, kinds = Object.values(E.INTERIOR);
  const row = (kind) => {
    const have = all.filter((i) => i.t === kind.id).length, want = need.get(kind.id) || 0;
    return h('li', null, h('button', { type: 'button', class: 'leaf', 'data-item': kind.id, 'data-keep': kind.id, disabled: full, 'aria-label': `Add: ${kind.name}, ${have} placed${want ? `, ${want} needed` : ''}`, onClick: () => add(kind) },
      h('span', { class: 'swatch', style: { background: kind.color } }), h('span', { class: 'leafname' }, kind.name), h('span', { class: have < want ? 'warn' : 'muted' }, want ? `${have} of ${want}` : have || ''), icon('plus', 14)));
  };
  const list = (rows) => h('ul', { class: 'palette' }, rows.map(row));
  return [part('Add what the base needs', full && notice(false, `A base can hold ${rooms.MOST_ITEMS} items.`), list([...need.keys()].map((id) => E.INTERIOR[id]).filter(Boolean))),
    part('Add something else', list(kinds.filter((kind) => !need.has(kind.id))))];
}

// Library parts that wait for a deck, and the way to the library.
function fromLibrary(app, { mod, dk, floor }, { lost }, act) {
  return part('From the component library', lost.map((u) => h('div', { class: 'line mine' }, h('span', null, unitName(u)), button('Place here', () => act.toDeck(u.key, mod.id, dk), { disabled: !floor.decks, 'data-place': u.key }))),
    lost.length > 0 && h('p', { class: 'muted' }, 'These are in your base, but stand on no deck yet.'), button('Open the library', () => app.go('build', 'library'), { sign: 'box' }));
}

// The panel of a library part on this deck.
function unitPanel(app, { mod, dk, floor }, item, why, act) {
  return { name: 'Inspector', of: item.id, foot: unitFoot(app, item.unit, { turn: () => act.turn(item.id), added: act.added, done: () => act.gone() }), body: [head(unitName(item.unit), `Library part on ${deckName(mod, dk)}`, () => act.tap(null)), deckBody(app, floor, item, why, act)] };
}

// The panel of a chosen part of the structure, or of an open doorway.
function builtPanel(deck, { part, gate }, layout, why, act) {
  const { structure } = layout;
  if (gate) return gatePanel(deck, gate, part, why, act);
  return isWay(part) ? wayPanel(deck, part, why, act) : isWindow(part) ? windowPanel(deck, part, layout, why, act) : (isWall(part) ? wallPanel : doorPanel)(deck, part, structure, why, act);
}

// deck: { mod, dk, floor, items, gates, built (its walls and doors) }. sel: the chosen item, or { id, built: { part, gate } }. hand: the kind of wall or door in the hand. info: { layout, all (items of the base), wrong, lost, parts (library parts, from onDecks), note: { ok, text } }. act: what the buttons do.
export function deckInspector(app, deck, sel, { layout, all, wrong, lost, note, parts, hand }, act) {
  if (hand) return handPanel(deck, hand, act);
  if (sel && sel.built) return builtPanel(deck, sel.built, layout, wrong.get(sel.id), act);
  if (sel && sel.part) return unitPanel(app, deck, sel, wrong.get(sel.id), act);
  if (sel) return itemPanel(app, deck, sel, all, wrong.get(sel.id), act);
  const { mod, dk, floor, items } = deck, elsewhere = new Map(), fits = floor.decks > 0;
  const own = items.filter((i) => !i.part), extra = items.length - own.length;
  [...all, ...parts.items, ...layout.structure].filter((i) => wrong.has(i.id)).forEach((i) => { const key = `${i.m}/${layout.structure.includes(i) ? deckOf(layout, i) : i.dk}`; elsewhere.set(key, [...(elsewhere.get(key) || []), i]); });
  const faults = [...elsewhere].map(([key, list]) => { const [m, k] = key.split('/'); return h('button', { type: 'button', class: 'btn', onClick: () => act.show(m, +k, list[0].id) }, `Show ${list.length} on ${m}, deck ${+k + 1}`); });
  return {
    name: 'Inspector', of: `${mod.id} ${dk}`, foot: button('Clear this deck', act.clear, { sign: 'trash-2', class: 'btn danger', disabled: !own.length, title: 'Library parts, walls, doors, windows and the ways between decks stay' }),
    body: [head(fits ? deckName(mod, dk) : mod.id, fits ? `${own.length} ${own.length === 1 ? 'item' : 'items'}${extra ? ` and ${extra} library ${extra === 1 ? 'part' : 'parts'}` : ''} here, ${all.length} ${all.length === 1 ? 'item' : 'items'} in the whole base` : 'An airlock has no deck to fit out'),
      (note || lost.length > 0 || faults.length > 0) && h('div', { class: 'part', role: 'status' }, note && notice(note.ok, note.text),
        lost.length > 0 && [notice(false, `${lost.length} ${lost.length === 1 ? 'thing stands' : 'things stand'} on a deck that is no longer there, or that has no deck above it any more.`), button('Remove them', act.dropLost)],
        faults.length > 0 && [notice(false, 'Outlined in red: things that do not fit, overlap, or block the walkway, a door or a way between decks.'), h('div', { class: 'btns' }, faults)]),
      betweenPart(deck, layout, act), fits && wallsPart(deck, act), fits && windowsPart(deck, act), livingPart(app), scorePart(app), parts.lost.length > 0 && fromLibrary(app, deck, parts, act), fits && palette(app, all, act.add), !parts.lost.length && fromLibrary(app, deck, parts, act)]
  };
}
