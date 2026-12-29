// Puts library parts in the base, and moves, turns and removes them one by one. Every change goes through edit(), so Undo works.
import * as E from '../../core/engine.js';
import { cad } from '../studio/cad.js';
import { edit } from '../studio/edit.js';
import { keepInside, spotFor } from '../studio/rooms.js';
import { corners, crosses, equipment, snap } from '../studio/shapes.js';
import { rectOf } from '../studio/sizes.js';
import { inZone, zones } from '../studio/ways.js';
import { clash, find, footprint, isUnit, onDecks, standing } from './units.js';

export const MOST = 40; // of one kind of equipment, as in the design file
const FAR = 300, REACH = 140, ROOM = 3, AWAY = 25, TALL = 6; // metres: the limit of a design file; how far to look for free ground; free ground around a part; from a lander to the modules; taller parts go behind the base

const box = ({ x, y, a = 0, w, h }) => ({ o: 'lying', x, y, a, len: w, d: h });
const around = (mods) => { const all = mods.flatMap((m) => corners(m)), xs = all.map(([x]) => x), ys = all.map(([, y]) => y); return all.length ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] : [0, 0, 0, 0]; };

// Free ground for one piece, as near to the base as it can be. taken: corners of what is there already.
function ground(mods, taken, id, each) {
  const { w, h, top } = footprint(id, each), [x0, y0, x1, y1] = around(mods), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, lander = find(id).cats[0] === 'lander', tall = top > TALL, spots = [];
  const gap = (x, y) => Math.max(x0 - x - w / 2, x - w / 2 - x1, y0 - y - h / 2, y - h / 2 - y1);
  for (let x = -REACH; x <= REACH; x += 2) for (let y = -REACH; y <= REACH; y += 2) {
    const px = snap(cx + x, 0.5), py = snap(cy + y, 0.5);
    if (Math.abs(px) > FAR || Math.abs(py) > FAR || (lander && mods.length && gap(px, py) < AWAY)) continue;
    spots.push([Math.hypot(x, y) + ((tall ? py < cy : py > cy) ? AWAY : 0), px, py]);
  }
  spots.sort((a, b) => a[0] - b[0]);
  const free = spots.find(([, x, y]) => { const mine = corners(box({ x, y, w, h }), -ROOM); return !taken.some((other) => crosses(mine, other)); });
  return free ? [free[1], free[2], 0] : [snap(Math.min(FAR, x1 + REACH), 0.5), snap(cy, 0.5), 0];
}

// Free floor for one piece, with the walkway clear: { m, dk, x, y, r }, or null. The emptiest deck comes first; `first` names a deck to try before it.
function floor(mods, all, id, first) {
  const { w, h } = footprint(id), like = { t: 'library', part: id, w, h };
  const decks = mods.flatMap((m) => { const f = E.floorOf(m); return Array.from({ length: f.decks }, (_, dk) => { const here = all.filter((i) => i.m === m.id && i.dk === dk); return { m: m.id, dk, f, here, full: here.length / (f.L * f.W) - (first && first.m === m.id && first.dk === dk ? 1e3 : 0) }; }); });
  for (const { m, dk, f, here } of decks.sort((a, b) => a.full - b.full)) {
    const spot = spotFor(f, here, like, true);
    if (spot) return { m, dk, x: spot.x, y: spot.y, r: spot.r };
  }
  return null;
}

const entryOf = (layout, id) => layout.kit.find((k) => k.id === id);
const inLayout = (c, layout) => ({ ...c, design: { ...c.design, design: layout } });

// Gives every piece in the kit that has no place yet one; null if no deck has room. ids: only these parts.
function settleIn(c, layout, ids) {
  const wanted = (u) => ids.includes(u.id) && (entryOf(layout, u.id).at || [])[u.i] === undefined, units = E.libraryUnits(layout.kit), fresh = units.filter(wanted);
  if (!fresh.length) return;
  const isFresh = new Set(fresh.map((u) => u.key)), full = new Set();
  const taken = [...layout.mods.map((m) => corners(m)), ...E.outsideItems(inLayout(c, layout)).filter((e) => !isFresh.has(e.key)).map((e) => corners(box({ ...equipment(e), x: e.x, y: e.y, a: e.a })))];
  fresh.forEach((u) => {
    const entry = entryOf(layout, u.id);
    entry.at = entry.at || [];
    if (!u.deck) {
      const at = ground(layout.mods, taken, u.id, u.each);
      entry.at[u.i] = at;
      taken.push(corners(box({ x: at[0], y: at[1], ...footprint(u.id, u.each) })));
      return;
    }
    entry.at[u.i] = full.has(u.id) ? null : floor(layout.mods, [...standing(layout), ...zones(layout)], u.id, entry.at[u.i - 1]);
    if (!entry.at[u.i]) full.add(u.id); // no room for one, so none for the next
  });
}

// Designs from before library parts had places: the ones that have none get one when the file is opened. The first piece outside keeps the place it had under kit0, kit1, …
export function settle(c) {
  const layout = c.design.design;
  if (!layout || !layout.kit) return;
  const old = layout.kit.filter((k) => !Array.isArray(k.at));
  if (old.length) {
    E.libraryUnits(layout.kit).forEach((u) => { const at = u.step && layout.pos[u.step], entry = entryOf(layout, u.id); if (at && !u.i && !u.deck && !entry.at) entry.at = [[...at, 0]]; });
    settleIn(c, layout, old.map((k) => k.id));
  }
  Object.keys(layout.pos).filter((key) => /^kit\d+$/.test(key)).forEach((key) => { delete layout.pos[key]; });
}

// Adds n of a part. Returns the keys of the new pieces.
export function addUnits(app, id, n) {
  let fresh = [];
  edit(app, (layout) => {
    const before = E.libraryUnits(layout.kit).filter((u) => u.id === id).map((u) => u.key), same = entryOf(layout, id);
    if (same) same.n = Math.min(MOST, same.n + n); else layout.kit.push({ id, n, at: [] });
    settleIn(app.c, layout, [id]);
    fresh = E.libraryUnits(layout.kit).filter((u) => u.id === id && !before.includes(u.key));
  });
  return fresh;
}

export const removeAll = (app, id) => edit(app, (layout) => { layout.kit = layout.kit.filter((k) => k.id !== id); });

const split = (key) => { const [, id, i] = key.match(/^lib-(.+)-(\d+)$/); return { id, i: +i }; };

// Removes one piece, or the whole set if the base counts it once.
export function removeUnit(app, key) {
  const { id, i } = split(key), unit = E.libraryUnits(E.layout(app.c).kit).find((u) => u.key === key);
  if (!unit) return;
  if (unit.whole || unit.units < 2) { removeAll(app, id); return; }
  // The later ones move up by one, so what is hidden moves with them.
  const off = Array.from({ length: unit.units }, (_, k) => cad.hidden.has(`lib-${id}-${k}`)).filter((_, k) => k !== i);
  [...cad.hidden].filter((x) => isUnit(x) && split(x).id === id).forEach((x) => cad.hidden.delete(x));
  off.forEach((hidden, k) => { if (hidden) cad.hidden.add(`lib-${id}-${k}`); });
  edit(app, (layout) => { const entry = entryOf(layout, id); entry.n -= 1; if (entry.at) entry.at.splice(i, 1); });
}

// change(at, layout) changes the place of one piece, or returns a new one.
function shift(app, key, change) {
  const { id, i } = split(key);
  edit(app, (layout) => {
    const entry = entryOf(layout, id);
    entry.at = entry.at || [];
    entry.at[i] = change(entry.at[i], layout) || entry.at[i];
  });
}
const near = (v) => Math.max(-FAR, Math.min(FAR, v));
const inside = (layout, id, at, x, y) => { const { w, h } = footprint(id); [at.x, at.y] = keepInside(E.floorOf(layout.mods.find((m) => m.id === at.m)), { ...at, t: 'library', part: id, w, h }, x, y); return at; };

export const moveUnit = (app, key, x, y) => shift(app, key, (at, layout) => (Array.isArray(at) ? [near(x), near(y), at[2]] : inside(layout, split(key).id, at, x, y)));
export const turnTo = (app, key, a) => shift(app, key, (at) => [at[0], at[1], ((a % 360) + 360) % 360]);
export const turnOnDeck = (app, key) => shift(app, key, (at, layout) => { at.r = at.r ? 0 : 1; return inside(layout, split(key).id, at, at.x, at.y); });

// Puts one piece on a deck, on free floor if there is some. free(true or false) is told before the screen is drawn again.
export function putOnDeck(app, key, m, dk, free = () => {}) {
  const { id } = split(key), { w, h } = footprint(id);
  shift(app, key, (_, layout) => {
    const spot = spotFor(E.floorOf(layout.mods.find((x) => x.id === m)), [...standing(layout).filter((i) => i.m === m && i.dk === dk && i.id !== key), ...zones(layout, m, dk)], { t: 'library', part: id, w, h });
    free(spot.free);
    return { m, dk, x: spot.x, y: spot.y, r: spot.r };
  });
}

// After Arrange all: a part that now has an item or a way between decks in its place moves to free floor, if there is any.
export function makeWay(layout) {
  const taken = zones(layout);
  onDecks(layout).items.forEach((part) => {
    if (!layout.items.some((i) => clash(part, i)) && !inZone(taken, part, rectOf(part))) return;
    const spot = floor(layout.mods, [...standing(layout).filter((i) => i.id !== part.id), ...taken], part.part, part);
    if (spot) entryOf(layout, part.part).at[part.unit.i] = spot;
  });
}
