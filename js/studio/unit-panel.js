// The inspector of one library part that stands in the base: its place, its figures, and what it does. Used beside the site plan, the 3D view and the floor plan.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { button, figures, line, notice, number, part, select } from '../frame/controls.js';
import * as lib from '../library/parts.js';
import { modelRows } from '../library/model-table.js';
import { MOST, addUnits, moveUnit, putOnDeck, removeUnit, turnTo } from '../library/place.js';
import { find, nameOf } from '../library/units.js';
import { stepNow } from './cad.js';

const FAR = 300; // metres, as in edit.js
const alike = (unit) => (unit.whole && unit.units > 1 ? `all ${unit.units}` : '');

const facts = (app, unit) => {
  const p = find(unit.id), { lines } = lib.effect(app.c, p), mine = lib.inBase(app.c).find((x) => x.id === unit.id), count = unit.units * unit.each;
  return [part('Figures', figures([...modelRows(p, nameOf(p)), ...(mine && mine.mass ? [[count > 1 ? `Mass of all ${count}` : 'Mass', E.format.tonnes(mine.mass), 'calculated', 'calc']] : [])])),
    part('What it does', h('p', { class: 'muted' }, lines[1] || lines[0]), button('Show it in the library', () => { lib.shown.part = unit.id; app.go('build', 'library'); }))];
};

// Every deck of the base, as choices. A piece without a place has none chosen.
function deckChoice(app, unit, put) {
  const all = E.layout(app.c).mods.flatMap((m) => Array.from({ length: E.floorOf(m).decks }, (_, dk) => [`${m.id}/${dk}`, `${m.id}, deck ${dk + 1}`]));
  if (!all.length) return h('p', { class: 'muted' }, 'It needs a deck to stand on. Add a module first.');
  const now = unit.at && all.some(([key]) => key === `${unit.at.m}/${unit.at.dk}`) ? `${unit.at.m}/${unit.at.dk}` : '';
  return line('Stands on', select('Stands on', [...(now ? [] : [['', 'No deck yet']]), ...all], now, (key) => { if (key) { const [m, dk] = key.split('/'); put(m, +dk); } }));
}

// item: from E.outsideItems.
export function outsideBody(app, item) {
  const move = (x, y) => moveUnit(app, item.key, x, y), step = { step: stepNow(), unit: 'm', low: -FAR, high: FAR };
  return [part('Place', number('East', +item.x.toFixed(2), step, (v) => move(v, item.y)), number('North', +item.y.toFixed(2), step, (v) => move(item.x, v)),
    number('Angle', item.a, { step: 15, unit: '°' }, (a) => turnTo(app, item.key, a))), facts(app, { ...item, id: item.part })];
}

// unit: from E.libraryUnits, for a piece that stands on a deck. show(m, dk, key) opens its floor plan.
export function unitBody(app, unit, show) {
  const placed = unit.at && E.layout(app.c).mods.some((m) => m.id === unit.at.m && unit.at.dk < E.floorOf(m).decks);
  return [part('Place', !placed && notice(false, 'It is in your base, but it stands on no deck yet.'), deckChoice(app, unit, (m, dk) => putOnDeck(app, unit.key, m, dk)), placed && button('Show it on its deck', () => show(unit.at.m, unit.at.dk, unit.key), { sign: 'layout-grid', 'data-do': 'deck' })), facts(app, unit)];
}

// item: from onDecks, on the deck that is on show. act: what the buttons of the floor plan do.
export function deckBody(app, floor, item, why, act) {
  const { w, h: deep } = item.r ? { w: item.h, h: item.w } : item, at = (word, value, room, put) => number(word, value, { step: 0.1, unit: 'm', low: -room / 2, high: room / 2 }, put);
  return [why && h('div', { class: 'part' }, notice(false, `This part ${why}.`)),
    part('Place on the floor', deckChoice(app, item.unit, (m, dk) => act.toDeck(item.id, m, dk)), at('Along', item.x, +(floor.L - w).toFixed(1), (x) => act.move(item.id, x, item.y)), at('Across', item.y, +(floor.W - deep).toFixed(1), (y) => act.move(item.id, item.x, y)), h('p', { class: 'muted' }, 'Measured from the middle of the deck.')), facts(app, item.unit)];
}

// The buttons at the foot of the panel. done(): what the screen does before the part goes.
export function unitFoot(app, unit, { turn, added, done }) {
  const more = !unit.whole && unit.units < MOST;
  return [turn && button('Turn', turn, { sign: 'rotate-cw' }), more && button('Add one', () => added(addUnits(app, unit.id, 1)[0]), { sign: 'plus' }),
    button(`Delete ${alike(unit)}`.trim(), () => { done(); removeUnit(app, unit.key); }, { sign: 'trash-2', class: 'btn danger', title: alike(unit) && 'The base counts this set once, so its pieces go together' })].filter(Boolean);
}
