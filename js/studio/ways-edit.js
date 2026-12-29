// Every change to the ways between decks. Each one goes through edit(), so Undo works.
import * as E from '../../core/engine.js';
import { edit } from './edit.js';
import { keepInside } from './rooms.js';
import { asItem, kindOfWay, lostParts } from './ways.js';

export const MOST_PARTS = 200; // of the interior structure, as in a design file

const floorOf = (layout, part) => E.floorOf(layout.mods.find((m) => m.id === part.m));
// Keeps the opening inside the walls.
export const settled = (floor, part, x = part.x, y = part.y) => { const [px, py] = keepInside(floor, asItem(part), x, y); return { ...part, x: px, y: py }; };

export function freshId(structure) { let n = 1; while (structure.some((p) => p.id === 'S' + n)) n += 1; return 'S' + n; }

// part: everything but its id. before(id) is called before the screen is drawn again.
export function addWay(app, part, before = () => {}) {
  edit(app, (layout) => {
    if (layout.structure.length >= MOST_PARTS) return;
    const id = freshId(layout.structure);
    layout.structure.push({ ...settled(floorOf(layout, part), part), id, ...(part.t === 'lift' ? { to: part.to || part.dk + 1 } : {}) });
    before(id);
  });
}

function change(app, id, fn) {
  edit(app, (layout) => { layout.structure = layout.structure.map((p) => (p.id === id ? settled(floorOf(layout, p), fn(p)) : p)); });
}

export const moveWay = (app, id, x, y) => change(app, id, (p) => ({ ...p, x, y }));
export const turnWay = (app, id) => change(app, id, (p) => ({ ...p, r: (p.r + 1) % 4 }));

// wide and deep: the opening as it lies on the floor. at: its new middle, or nothing if it stays.
export const resizeWay = (app, id, wide, deep, at) => change(app, id, (p) => {
  const { low, high } = kindOfWay(p), odd = p.r % 2, limit = (v, i) => +Math.max(low[i], Math.min(high[i], v)).toFixed(2), now = asItem(p);
  let [w, h] = odd ? [deep, wide] : [wide, deep];
  if (p.t === 'spiral') w = h = Math.abs(wide - now.w) > Math.abs(deep - now.h) ? wide : deep;
  return { ...p, w: limit(w, 0), h: limit(h, 1), ...(at ? { x: at[0], y: at[1] } : {}) };
});

// Another kind of way in the same place, with the usual size of that kind.
export const changeKind = (app, id, t) => change(app, id, ({ to, ...p }) => ({ ...p, t, w: E.STRUCTURE[t].w, h: E.STRUCTURE[t].h, ...(t === 'lift' ? { to: p.dk + 1 } : {}) }));
export const usualOpening = (app, id) => change(app, id, (p) => ({ ...p, w: kindOfWay(p).w, h: kindOfWay(p).h }));
// The lowest and the highest deck of an elevator, or the lower deck of the others.
export const joinDecks = (app, id, dk, to) => change(app, id, (p) => ({ ...p, dk, ...(p.t === 'lift' ? { to } : {}) }));

// Removes any part of the structure; the doors of a wall go with it.
export const removePart = (app, id) => edit(app, (layout) => { layout.structure = layout.structure.filter((p) => p.id !== id && p.on !== id); });
export const dropLostParts = (layout) => { const lost = new Set(lostParts(layout).map((p) => p.id)); layout.structure = layout.structure.filter((p) => !lost.has(p.id)); };
