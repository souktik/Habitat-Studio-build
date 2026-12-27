// What stands on the floors: finding room for an item, the changes to items, and what is wrong with them.
import * as E from '../../core/engine.js';
import { edit } from './edit.js';
import { snap } from './shapes.js';

export const MOST_ITEMS = 500; // a design file keeps 500 items
const overlapRect = (a, c) => Math.abs(a.x - c.x) < (a.w + c.w) / 2 - 0.02 && Math.abs(a.y - c.y) < (a.h + c.h) / 2 - 0.02;

// First free spot for one item on a deck: clear of others and of the walkway if it can be. From v2.
export function spotFor(f, others, t) {
  const kind = E.INTERIOR[t];
  for (let pass = 0; pass < 3; pass += 1) {
    for (let r = 0; r < 2; r += 1) {
      const w = r ? kind.h : kind.w, h = r ? kind.w : kind.h;
      for (let y = f.W / 2; y >= -f.W / 2; y -= 0.1) {
        for (let x = -f.L / 2; x <= f.L / 2; x += 0.1) {
          const q = { t, r, x: snap(x, 0.1), y: snap(y, 0.1), w: w, h: h };
          if (!E.fitsFloor(f, q)) continue;
          if (pass < 2 && t !== 'shelter' && others.some((o) => o.t !== 'shelter' && overlapRect(q, E.itemRect(o)))) continue;
          if (pass < 1 && t !== 'shelter' && E.inWalkway(f, q)) continue;
          return { x: q.x, y: q.y, r: r, free: pass === 0 };
        }
      }
    }
  }
  return { x: 0, y: 0, r: 0, free: false };
}

const between = (v, most) => (most > 0 ? Math.max(-most, Math.min(most, v)) : 0);

// Keeps an item inside the walls, or as near to that as its size allows.
export function keepInside(floor, item, x, y) {
  const { w, h } = E.itemRect(item);
  if (!floor.round) return [between(x, floor.L / 2 - w / 2), between(y, floor.W / 2 - h / 2)].map((v) => +v.toFixed(2));
  let k = 1;
  while (k > 0 && !E.fitsFloor(floor, { ...item, x: x * k, y: y * k })) k -= 0.02;
  return [x, y].map((v) => +(v * Math.max(0, k)).toFixed(2));
}

const find = (layout, id) => layout.items.find((i) => i.id === id);
const floorIn = (layout, item) => E.floorOf(layout.mods.find((m) => m.id === item.m));

// `before` gets the new id and whether it found free room, before the screen is drawn again.
export function addItem(app, mod, dk, t, before) {
  edit(app, (layout) => {
    const { free, ...spot } = spotFor(E.floorOf(mod), layout.items.filter((i) => i.m === mod.id && i.dk === dk), t);
    do layout.seq += 1; while (find(layout, 'U' + layout.seq));
    const id = 'U' + layout.seq;
    layout.items.push({ id, t, m: mod.id, dk, ...spot });
    before(id, free);
  });
}

export function moveItem(app, id, x, y) {
  edit(app, (layout) => {
    const item = find(layout, id);
    [item.x, item.y] = keepInside(floorIn(layout, item), item, x, y);
  });
}

export function turnItem(app, id) {
  edit(app, (layout) => {
    const item = find(layout, id);
    item.r = item.r ? 0 : 1;
    [item.x, item.y] = keepInside(floorIn(layout, item), item, item.x, item.y);
  });
}

// Removes every item for which `gone` is true.
export function removeItems(app, gone) {
  edit(app, (layout) => { layout.items = layout.items.filter((i) => !gone(i)); });
}

// Replaces all items of the base with the engine's own arrangement.
export function arrangeAll(app, items) {
  edit(app, (layout) => { layout.items = structuredClone(items); });
}

// Items on a deck that is no longer there, because the module changed on the site plan.
export function lostItems({ mods, items }) {
  const decks = new Map(mods.map((m) => [m.id, E.floorOf(m).decks]));
  return items.filter((i) => !(i.dk < decks.get(i.m)));
}

// Item id → what is wrong with it. `items` replaces the ones in the design, to look at a move before it is made.
export function problems(c, items = E.layout(c).items) {
  const own = c.design.design, found = new Map();
  if (!own || !items.length) return found;
  const { bad } = E.layoutScore({ ...c, design: { ...c.design, design: { ...own, items } } }); // bad goes by place in the list
  const floors = new Map(E.layout(c).mods.map((m) => [m.id, E.floorOf(m)]));
  items.forEach((item, i) => {
    const why = [bad[i] === 'out' && 'does not fit on this floor', bad[i] === 'over' && 'overlaps another item',
      item.t !== 'shelter' && floors.has(item.m) && E.inWalkway(floors.get(item.m), item) && 'blocks the walkway'].filter(Boolean);
    if (why.length) found.set(item.id, why.join(' and '));
  });
  return found;
}
