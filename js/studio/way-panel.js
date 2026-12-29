// The inspector of a way between decks, and what the inspector of a deck says about them.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { button, figures, head, line, notice, number, part, select } from '../frame/controls.js';
import { gaps } from './arrange.js';
import { moduleName } from './chosen.js';
import { farthest } from './rooms.js';
import { wayWords } from './way-svg.js';
import { BARRIER, LAND, OPENING, RAIL, TWO_DECKS, asItem, isPublished, kindOfWay, reaches, topDeck } from './ways.js';

const SIGN = { ladder: 'ladder', stair: 'stairs-arrow-up-right', spiral: 'stairs-arrow-up-right', lift: 'elevator' };
const deckNames = (decks, from, to) => Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => [k + from, `Deck ${k + from + 1}`]);
const kinds = (floor, now) => Object.values(E.STRUCTURE).filter((k) => k.is === 'way' && (k.id !== 'spiral' || floor.round || now === 'spiral')).map((k) => [k.id, k.name]);

// deck: { mod, dk, floor }. why: what is wrong with it. act: what the buttons of the screen do.
export function wayPanel({ mod, dk, floor }, way, why, act) {
  const { decks } = floor, item = asItem(way), { low, high, name } = kindOfWay(way), odd = way.r % 2, step = E.deckStep(mod), top = topDeck(way, decks), climb = (top - way.dk) * step, usual = way.w === kindOfWay(way).w && way.h === kindOfWay(way).h;
  const size = (word, value, k, put) => number(word, value, { step: 0.1, unit: 'm', low: low[odd ? 1 - k : k], high: high[odd ? 1 - k : k] }, put);
  const place = (word, value, along, put) => { const far = farthest(floor, item, along); return number(word, value, { step: 0.1, unit: 'm', low: -far, high: far }, put); };
  const from = select('From', deckNames(decks, 0, decks - 2), way.dk, (v) => act.join(way.id, +v, Math.max(+v + 1, top))), to = way.t === 'lift' ? select('To', deckNames(decks, way.dk + 1, decks - 1), top, (v) => act.join(way.id, way.dk, +v)) : h('span', null, `Deck ${top + 1}`);
  return {
    name: 'Inspector', of: way.id, foot: [button('Turn', () => act.turn(way.id), { sign: 'rotate-cw' }), button('Delete', () => act.remove(way.id), { sign: 'trash-2', class: 'btn danger' })],
    body: [head(name, wayWords(way, dk, decks).replace(name, `${mod.id}, deck ${dk + 1}:`), () => act.tap(null)), why && h('div', { class: 'part' }, notice(false, `It ${why}.`)),
      part('Kind', line('Type', select('Type', kinds(floor, way.t), way.t, (t) => act.kind(way.id, t))), line('From', from), line('To', to),
        dk > way.dk ? button(`Show it on deck ${way.dk + 1}`, () => act.show(mod.id, way.dk, way.id)) : button(`Show its opening on deck ${way.dk + 2}`, () => act.show(mod.id, way.dk + 1, way.id))),
      part('Opening in the floor above', size('Size along', item.w, 0, (v) => act.resize(way.id, v, item.h)), size('Size across', item.h, 1, (v) => act.resize(way.id, item.w, v)), !usual && button('Usual size', () => act.usual(way.id)),
        h('p', { class: 'muted' }, `The opening is in the same place on both decks. ${LAND} m of floor stays free at the foot and at the head.`)),
      part('Place on the floor', place('Along', item.x, true, (x) => act.move(way.id, x, item.y)), place('Across', item.y, false, (y) => act.move(way.id, item.x, y)), h('p', { class: 'muted' }, 'Measured from the middle of the deck.')),
      part('Figures', figures([['Opening', `${way.w} × ${way.h} m`, ...(isPublished(way) ? ['published', OPENING] : ['estimate', 'est'])], ['Height it climbs', `${climb.toFixed(2)} m`, 'calculated', 'calc'],
        way.t === 'stair' && ['Slope', `${Math.round(Math.atan2(step, way.w) * 180 / Math.PI)}°`, 'calculated', 'calc'], ['Guard rail', `${RAIL} m high`, 'published', BARRIER], ['Mass', `${Math.round(E.structureMass(way, mod) * 1000)} kg`, 'estimate', 'est']].filter(Boolean)),
      h('p', { class: 'muted' }, 'It adds mass only, as the cargo “Interior structure”.'))]
  };
}

// For the inspector of a deck: the ways that this deck has, the decks that nothing leads to, or why there can be none.
export function betweenPart({ mod, dk, floor }, layout, act) {
  const { decks } = floor;
  if (!decks) return null;
  if (decks < 2) return part('Between decks', h('p', { class: 'muted' }, `${mod.id} ${moduleName(mod)} has one deck, so a ladder, stair or elevator has nowhere to go. ${TWO_DECKS}`), button('Change its size on the Site plan', () => act.resizeModule(mod.id)));
  const here = layout.structure.filter((p) => p.m === mod.id && reaches(p, dk, decks)), missing = gaps(layout, mod);
  return part('Between decks', here.length > 0 && h('ul', { class: 'palette' }, here.map((p) => h('li', null, h('button', { type: 'button', class: 'leaf', 'data-way': p.id, 'data-keep': p.id, onClick: () => act.tap(p.id) }, icon(SIGN[p.t]), h('span', { class: 'leafname' }, wayWords(p, dk, decks)))))),
    missing.map((k) => h('div', { class: 'line mine' }, h('span', null, `Nothing joins deck ${k + 1} and deck ${k + 2} yet.`), button('Add a ladder', () => act.addLadder(k), { 'data-gap': k }))));
}
