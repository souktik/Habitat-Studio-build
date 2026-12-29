// Windows in the outer hull: where they sit, how they move along it, and what is wrong with them. No drawing and no changes to the design here.
// A window is { id, t, m, dk, x, y (its middle, on the edge of the floor plan), up (from the floor to its middle), w, h }. On a round deck only the direction of x, y counts; in a lying module x, and the side that y is on.
import * as E from '../../core/engine.js';
import { capOf, hullSpot, openingsIn } from './hull.js';
import { around, overlap, patch } from './polys.js';
import { rectOf } from './sizes.js';
import { isWall, partKind, wallZone } from './walls.js';

export const UP = [0.3, 2.4]; // metres, as in a design file
const r3 = (v) => +v.toFixed(3), snap = (v) => Math.round(v * 10) / 10, hold = (v, most) => Math.max(-most, Math.min(most, v));
export const isWindow = (part) => !!part && partKind(part).is === 'window';
export const DESTINY = { title: 'Destiny (ISS module), Wikipedia', says: 'The window of the Destiny laboratory on the Space Station is 20 inches (51 cm) in diameter.', url: 'https://en.wikipedia.org/wiki/Destiny_(ISS_module)' };
export const isDestiny = ({ t, w }) => t === 'round' && w === E.STRUCTURE.round.w;
export const WEAK = 'A window is a weak spot in the radiation cover: glass stops less than the wall, and soil sacks leave it clear. Simulate does not count this, so the dose near a window is higher than the figure shown.';

// The farthest its middle can be from the middle of a lying module: clear of the curved ends.
const farthest = (mod, floor, w) => Math.max(0, Math.min(floor.L / 2 - 0.05, mod.len / 2 - capOf(mod) * 0.6) - w / 2);
// Its place on the hull for a pointer at p, in steps of 0.1 m along the hull (the side is kept near the middle of the deck).
export function onEdge(mod, win, [px, py], step = snap) {
  const floor = E.floorOf(mod);
  if (floor.round) { const a = step(Math.atan2(py, px) * floor.r) / floor.r; return { ...win, x: r3(Math.cos(a) * floor.r), y: r3(Math.sin(a) * floor.r) }; }
  const side = Math.abs(py) < 0.3 && win.y ? Math.sign(win.y) : py < 0 ? -1 : 1;
  return { ...win, x: r3(hold(step(px), farthest(mod, floor, win.w))), y: r3(side * floor.W / 2) };
}
// The window as it sits in the hull now: a module that was made smaller takes its windows along.
export const settledIn = (mod, win) => onEdge(mod, win, [win.x, win.y || 0.001], (v) => v);
// { x, y, ux, uy, thick }: its middle and the direction of the wall, whose left side is the inside.
export function edgeFrame(mod, win) {
  const { x, y } = settledIn(mod, win), floor = E.floorOf(mod);
  return { x, y, ...(floor.round ? { ux: -y / floor.r, uy: x / floor.r } : { ux: y > 0 ? -1 : 1, uy: 0 }), thick: 0.16 };
}
// The other side of the module.
export const across = (mod, win) => { const now = settledIn(mod, win); return onEdge(mod, win, E.floorOf(mod).round ? [-now.x, -now.y] : [now.x, -now.y], (v) => v); };

// One step of far metres in the direction of an arrow key. null: it does not go that way.
export function stepped(mod, win, [i, j], far) {
  const now = settledIn(mod, win), floor = E.floorOf(mod), { ux, uy } = edgeFrame(mod, win), way = i * ux + j * uy;
  if (!floor.round) return i ? onEdge(mod, win, [now.x + i * far, now.y], r3) : j * now.y < 0 ? across(mod, win) : null;
  if (Math.abs(way) < 0.3) return null;
  const a = Math.atan2(now.y, now.x) + Math.sign(way) * far / floor.r;
  return onEdge(mod, win, [Math.cos(a), Math.sin(a)], r3);
}

// With another size, inside the limits of its kind. A round one is as high as it is wide.
export function sizedWindow(win, w, h) {
  const { low, high } = partKind(win), limit = (v, k) => +Math.max(low[k], Math.min(high[k], v)).toFixed(2);
  return win.t === 'round' ? { ...win, w: limit(Math.abs(h - win.h) > Math.abs(w - win.w) ? h : w, 0), h: limit(Math.abs(h - win.h) > Math.abs(w - win.w) ? h : w, 0) } : { ...win, w: limit(w, 0), h: limit(h, 1) };
}

// The strip of floor in front of a window, deep metres into the room.
const before = (mod, win, deep) => { const poly = patch(edgeFrame(mod, win), -win.w / 2, win.w / 2, 0, deep); return { ...around(poly), poly }; };
// What stands right in front of it. items: everything on the decks.
export const inFront = (mod, win, items) => items.filter((i) => i.m === win.m && i.dk === win.dk && i.t !== 'shelter' && overlap(before(mod, win, 0.35), rectOf(i)));

// Does it stand where a connector or the way out leaves the hull? hole: from openingsIn.
function meets({ at }, { w, h }, { from, way, r }) {
  const d = at.map((v, k) => v - from[k]), along = d[0] * way[0] + d[1] * way[1], side = Math.abs(d[1] * way[0] - d[0] * way[1]);
  return along > 0 && Math.hypot(Math.max(0, side - w / 2), Math.max(0, Math.abs(d[2]) - h / 2)) < r;
}

function faultsOf(layout, mod, win, holes, walls, others) {
  if (win.dk >= E.floorOf(mod).decks) return 'is on a deck that is no longer there';
  const now = settledIn(mod, win), spot = hullSpot(mod, now), why = [];
  if (win.up - win.h / 2 < 0.1 || win.up + win.h / 2 > E.wallHeight(mod)) why.push('does not fit between floor and ceiling');
  if (!spot || Math.hypot(spot.out[0], spot.out[1]) < 0.6) { why.push('is where the hull curves away: change its height above the floor'); return why.join(' and '); }
  const hit = holes.find((hole) => meets(spot, win, hole));
  if (hit) why.push(hit.kind === 'out' ? 'is where the way out leaves the module' : 'is where a connector arrives');
  if (others.some((o) => { const p = hullSpot(mod, settledIn(mod, o)); return p && Math.hypot(p.at[0] - spot.at[0], p.at[1] - spot.at[1]) < (o.w + win.w) / 2 + 0.05 && Math.abs(p.at[2] - spot.at[2]) < (o.h + win.h) / 2 + 0.05; })) why.push('overlaps another window');
  if (walls.some((z) => overlap(before(mod, win, 0.1), z))) why.push('has the end of a wall in it');
  return why.join(' and ');
}
// Id of a window → what is wrong with it.
export function windowFaults(layout) {
  const found = new Map(), all = (layout.structure || []).filter(isWindow);
  new Set(all.map((p) => p.m)).forEach((id) => {
    const mod = layout.mods.find((m) => m.id === id), holes = openingsIn(layout, mod), mine = all.filter((p) => p.m === id), walls = layout.structure.filter((p) => isWall(p) && p.m === id);
    mine.forEach((win) => { const why = faultsOf(layout, mod, win, holes, walls.filter((p) => p.dk === win.dk).map(wallZone), mine.filter((o) => o !== win)); if (why) found.set(win.id, why); });
  });
  return found;
}

// The first idea for a new window: a place without a fault, with nothing in front of it if there is one, as near to the middle of the deck as it can be. ups: heights to try.
export function firstWindow(layout, mod, dk, t, items, ups = [1.5, 1.6, 1.8, 2, 1.3, 1.1]) {
  const floor = E.floorOf(mod), { w, h } = E.STRUCTURE[t], base = { id: 'new', t, m: mod.id, dk, x: 0, y: 1, up: 1.5, w, h }, holes = openingsIn(layout, mod), same = layout.structure.filter((p) => p.m === mod.id), others = same.filter(isWindow), walls = same.filter((p) => isWall(p) && p.dk === dk).map(wallZone);
  const places = floor.round ? Array.from({ length: 48 }, (_, i) => { const a = -Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 24; return [Math.cos(a), Math.sin(a)]; }) : Array.from({ length: Math.ceil(floor.L * 5) }, (_, i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) / 5).flatMap((x) => [[x, 1], [x, -1]]);
  let best = null;
  ups.forEach((up, k) => places.forEach((p, i) => {
    const win = onEdge(mod, { ...base, up }, p), cost = k * 3 + i * 0.02 + (best && best.cost <= k * 3 + i * 0.02 ? 0 : inFront(mod, win, items).length * 10);
    if ((!best || cost < best.cost) && !faultsOf(layout, mod, win, holes, walls, others)) best = { win, cost };
  }));
  return best ? best.win : onEdge(mod, base, [0, 1]);
}
