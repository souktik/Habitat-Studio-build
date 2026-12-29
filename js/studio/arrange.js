// Arrange all: the engine's arrangement, with a way up between all decks. Ways, walls and doors that are there stay. A module with more than one deck gets a ladder where it has none, and what would stand in the way moves.
import * as E from '../../core/engine.js';
import { spotFor } from './rooms.js';
import { MOST_PARTS, freshId } from './ways-edit.js';
import { bestSpot, inZone, lostParts, reaches, zones } from './ways.js';
import { doorways, outOfReach } from './living.js';
import { arrange, blocks, fits, layoutScore, rectOf } from './sizes.js';

// The lower decks of a module from which nothing leads up.
export function gaps(layout, mod) {
  const { decks } = E.floorOf(mod);
  return Array.from({ length: Math.max(0, decks - 1) }, (_, dk) => dk).filter((dk) => !layout.structure.some((p) => p.m === mod.id && reaches(p, dk, decks) && reaches(p, dk + 1, decks)));
}

const TRIES = 24, REACH = 12; // places compared for one item that has to move, and for one that nobody can reach

// Moves one item off the ways between decks, walls and doors: the free place with the best layout score, as near as it can be. False if there is none.
function rehouse(c, layout, item, decks, gates, judge) {
  const others = layout.items.filter((i) => i !== item), spots = [], taken = [...zones(layout), ...gates], touch = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 0.02 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 - 0.02;
  const isFree = (moved) => {
    const { floor } = decks.find((d) => d.m === moved.m && d.dk === moved.dk), mine = rectOf(moved);
    return fits(floor, moved) && !blocks(floor, moved) && !inZone(taken, moved, mine) && !others.some((o) => o.m === moved.m && o.dk === moved.dk && o.t !== 'shelter' && touch(rectOf(o), mine));
  };
  decks.forEach(({ m, dk, floor }) => {
    const here = [...others.filter((i) => i.m === m && i.dk === dk), ...taken.filter((z) => z.m === m && z.dk === dk)];
    for (const bias of [0, 1]) { const spot = spotFor(floor, bias ? [...here, { t: 'zone', m, dk, r: 0, x: -floor.L / 4, y: 0, w: floor.L / 2, h: floor.W }] : here, { ...item, m, dk }, true); if (spot) spots.push({ m, dk, x: spot.x, y: spot.y, r: spot.r }); }
    // Beside every other item too, so that the search is not only for the first corner.
    others.filter((i) => i.m === m && i.dk === dk).forEach((o) => {
      const p = rectOf(o), q = rectOf({ ...item, r: o.r });
      [1, -1].forEach((side) => spots.push({ m, dk, x: +(o.x + side * (p.w + q.w) / 2).toFixed(2), y: o.y, r: o.r, check: true }));
    });
  });
  const rate = (spot) => { const moved = { ...item, m: spot.m, dk: spot.dk, x: spot.x, y: spot.y, r: spot.r }; return { spot, score: layoutScore({ ...c, design: { ...c.design, design: { ...layout, items: [...others, moved] } } }).score, far: (spot.m === item.m ? 0 : 20) + Math.hypot(spot.x - item.x, spot.y - item.y) + (spot.dk === item.dk ? 0 : 3) }; };
  let good = spots.filter((s) => !s.check || isFree({ ...item, m: s.m, dk: s.dk, x: s.x, y: s.y, r: s.r })).sort((a, b) => (a.m === item.m ? 0 : 1) - (b.m === item.m ? 0 : 1)).slice(0, TRIES).map(rate).sort((a, b) => b.score - a.score || a.far - b.far);
  if (judge) good = good.slice(0, REACH).map((g) => ({ ...g, cut: judge({ m: g.spot.m, dk: g.spot.dk, x: g.spot.x, y: g.spot.y, r: g.spot.r }) })).sort((a, b) => a.cut - b.cut);
  if (!good.length) return false;
  const { m, dk, x, y, r } = good[0].spot;
  Object.assign(item, { m, dk, x, y, r });
  return true;
}

// Things that nobody can reach go where a person can, if that puts no other thing out of reach.
function bringOut(c, layout, decks, gates) {
  layout.mods.forEach((mod) => {
    const here = decks.filter((d) => d.m === mod.id), cut = () => outOfReach(layout, mod), swap = (item, moved) => { const old = { ...item }; Object.assign(item, moved); const many = cut().length; Object.assign(item, old); return many; };
    let bad = here.length ? cut() : [];
    bad.slice(0, 8).forEach(({ id }) => {
      const item = bad.length && layout.items.find((i) => i.id === id && bad.some((b) => b.id === id)), old = item && { ...item };
      if (!item || !rehouse(c, layout, item, here, gates, (moved) => swap(item, moved))) return;
      const now = cut();
      if (now.length < bad.length) bad = now; else Object.assign(item, old);
    });
  });
}

// One try. small: see bestSpot. Returns { items, structure, left, lost: how much found no room because of the ladders }.
function attempt(c, { items, left }, small) {
  const now = E.layout(c), gone = new Set(lostParts(now).map((p) => p.id)), out = [];
  const layout = { ...structuredClone(E.editableLayout(c)), items: structuredClone(items) };
  layout.structure = layout.structure.filter((p) => !gone.has(p.id));
  const gates = doorways(layout); // people come in here, so nothing stands in front
  layout.mods.forEach((mod) => gaps(layout, mod).forEach((dk) => {
    const near = layout.structure.find((p) => p.m === mod.id && p.dk + 1 === dk), spot = layout.structure.length < MOST_PARTS && bestSpot(layout, mod, dk, 'ladder', { near, small, keep: gates });
    if (!spot) { out.push(`a ladder from deck ${dk + 1} in ${mod.id}`); return; }
    const { x, y, r, w, h } = spot;
    layout.structure.push({ id: freshId(layout.structure), t: 'ladder', m: mod.id, dk, x, y, r, w, h });
  }));
  const taken = [...zones(layout), ...gates], decks = layout.mods.flatMap((m) => { const floor = E.floorOf(m); return Array.from({ length: floor.decks }, (_, dk) => ({ m: m.id, dk, floor })); });
  layout.items.filter((i) => inZone(taken, i, rectOf(i))).forEach((item) => {
    if (rehouse(c, layout, item, decks, gates)) return;
    if (rehouse(c, layout, item, decks, doorways(layout, 0.55)) || !inZone(zones(layout), item, rectOf(item))) return; // a tight fit past it, or where it was: the checks say what is in front of a doorway
    layout.items = layout.items.filter((i) => i !== item);
    out.push(E.INTERIOR[item.t].name);
  });
  bringOut(c, layout, decks, gates);
  return { items: layout.items, structure: layout.structure, left: [...left, ...out], lost: out.reduce((sum, name) => sum + (/^a ladder/.test(name) ? 100 : 1), 0) };
}

// { items, structure, left: names of what found no room }. The design does not change yet. In a small module the openings get smaller, if that leaves more room.
export function arrangeBase(c) {
  const start = arrange(c), tries = [];
  for (const small of [0, 1, 2]) {
    tries.push(attempt(c, start, small));
    if (!tries[tries.length - 1].lost) break;
  }
  return tries.reduce((best, one) => (one.lost < best.lost ? one : best));
}
