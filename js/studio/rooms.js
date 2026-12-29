// What stands on the floors: finding room for an item, the changes to items, and what is wrong with them.
import * as E from '../../core/engine.js';
import { edit } from './edit.js';
import { snap } from './shapes.js';
import { standing } from '../library/units.js';
import { overlap } from './polys.js';
import { wallFaults } from './walls.js';
import { windowFaults } from './windows.js';
import { inZone, wayFaults, zones } from './ways.js';
import { LEAST, alone, blocks, faults, fits, rectOf, setSize, sizeOf } from './sizes.js';

export const MOST_ITEMS = 500; // a design file keeps 500 items

// First free spot for one item on a deck: clear of others, of ways between decks, walls and doors, and of the walkway if it can be. From v2. others: items, and what zones() gives. what: a kind, or an item like it. strict: null if there is no such spot.
export function spotFor(f, others, what, strict) {
  const like = what.t ? what : { t: what };
  return alone(like, () => search(f, others.filter((o) => (like.t === 'shelter' ? o.t === 'zone' : o.t !== 'shelter')).map((o) => (o.poly ? o : rectOf(o))), like, strict ? 1 : 3)) || (strict ? null : { x: 0, y: 0, r: 0, free: false });
}
function search(f, others, like, passes) {
  const { t } = like;
  for (let pass = 0; pass < passes; pass += 1) {
    for (let r = 0; r < 2; r += 1) {
      for (let y = f.W / 2; y >= -f.W / 2; y -= 0.1) {
        for (let x = -f.L / 2; x <= f.L / 2; x += 0.1) {
          const q = { ...like, r, x: snap(x, 0.1), y: snap(y, 0.1) };
          if (!E.fitsFloor(f, q)) continue;
          if (pass < 2 && others.some((o) => overlap(rectOf(q), o))) continue;
          if (pass < 1 && t !== 'shelter' && E.inWalkway(f, q)) continue;
          return { x: q.x, y: q.y, r: r, free: pass === 0 };
        }
      }
    }
  }
  return null;
}

const between = (v, most) => (most > 0 ? Math.max(-most, Math.min(most, v)) : 0);

// Keeps an item inside the walls, or as near to that as its size allows.
export function keepInside(floor, item, x, y) {
  const { w, h } = rectOf(item);
  if (!floor.round) return [between(x, floor.L / 2 - w / 2), between(y, floor.W / 2 - h / 2)].map((v) => +v.toFixed(2));
  let k = 1;
  while (k > 0 && !fits(floor, { ...item, x: x * k, y: y * k })) k -= 0.02;
  return [x, y].map((v) => +(v * Math.max(0, k)).toFixed(2));
}

// The farthest that the middle of an item can be from the middle of the floor, along or across, with the other place as it is.
export function farthest(floor, item, along) {
  const { x, y, w, h } = rectOf(item);
  if (!floor.round) return Math.max(0, +((along ? floor.L - w : floor.W - h) / 2).toFixed(2));
  const [mine, other] = along ? [w / 2, Math.abs(y) + h / 2] : [h / 2, Math.abs(x) + w / 2];
  return Math.max(0, Math.floor(100 * (Math.sqrt(Math.max(0, (floor.r + 0.12) ** 2 - other ** 2)) - mine)) / 100); // 0.12 m: what E.fitsFloor allows
}

const find = (layout, id) => layout.items.find((i) => i.id === id);
const floorIn = (layout, item) => E.floorOf(layout.mods.find((m) => m.id === item.m));

// `before` gets the new id and whether it found free room, before the screen is drawn again.
export function addItem(app, mod, dk, t, before) {
  edit(app, (layout) => {
    const { free, ...spot } = spotFor(E.floorOf(mod), [...layout.items.filter((i) => i.m === mod.id && i.dk === dk), ...zones(layout, mod.id, dk)], t);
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

// The most an item can measure one way on this floor when it measures `other` the other way.
export const mostFor = (floor, along, other) => Math.floor(10 * (floor.round ? Math.sqrt(Math.max(0, 4 * floor.r ** 2 - other ** 2)) : along ? floor.L : floor.W) + 1e-6) / 10;

// wide and deep: as the item lies on the floor. Without a place it keeps its middle, or moves in from the wall.
export function resizeItem(app, id, wide, deep, at) {
  edit(app, (layout) => {
    const item = find(layout, id);
    setSize(item, wide, deep);
    [item.x, item.y] = at || keepInside(floorIn(layout, item), item, item.x, item.y);
  });
}

export function usualSize(app, id) {
  edit(app, (layout) => {
    const item = find(layout, id);
    delete item.w;
    delete item.h;
    [item.x, item.y] = keepInside(floorIn(layout, item), item, item.x, item.y);
  });
}

// Gives every item of one kind, on all decks, the size of this one.
export function sizeAll(app, id) {
  edit(app, (layout) => {
    const like = find(layout, id), { w, h } = sizeOf(like);
    layout.items.filter((i) => i.t === like.t && i.id !== id).forEach((item) => {
      setSize(item, item.r ? h : w, item.r ? w : h);
      if (layout.mods.some((m) => m.id === item.m)) [item.x, item.y] = keepInside(floorIn(layout, item), item, item.x, item.y);
    });
  });
}

// The size and place after a side or corner is dragged by dx, dy metres: the opposite side stays. grip: [-1, 0 or 1, the same across]. null if it does not fit.
export function stretch(floor, item, grip, dx, dy) {
  const from = rectOf(item), by = [dx, dy], walls = [floor.L / 2, floor.W / 2];
  const [w, h] = [from.w, from.h].map((size, k) => {
    if (!grip[k]) return size;
    const room = floor.round ? Infinity : size / 2 + walls[k] - grip[k] * [item.x, item.y][k];
    return +Math.max(LEAST, Math.min(room, snap(size + grip[k] * by[k], 0.1))).toFixed(2);
  });
  const next = { ...item, x: +(item.x + grip[0] * (w - from.w) / 2).toFixed(3), y: +(item.y + grip[1] * (h - from.h) / 2).toFixed(3) };
  setSize(next, w, h);
  return floor.round && !fits(floor, next) && (w > from.w || h > from.h) ? null : next;
}

// Removes every item for which `gone` is true.
export function removeItems(app, gone) {
  edit(app, (layout) => { layout.items = layout.items.filter((i) => !gone(i)); });
}

// Replaces all items of the base with the engine's own arrangement. then(layout): what else has to change with it.
export function arrangeAll(app, items, then) {
  edit(app, (layout) => { layout.items = structuredClone(items); then(layout); });
}

// Items on a deck that is no longer there, because the module changed on the site plan.
export function lostItems({ mods, items }) {
  const decks = new Map(mods.map((m) => [m.id, E.floorOf(m).decks]));
  return items.filter((i) => !(i.dk < decks.get(i.m)));
}

// Id of an item, a library part or a part of the structure → what is wrong with it. `items` and `structure` replace the ones in the design, to look at a move before it is made.
export function problems(c, items = standing(E.layout(c)), structure = E.layout(c).structure) {
  if (!c.design.design || !(items.length + structure.length)) return new Map();
  const layout = { ...E.layout(c), structure }, taken = zones(layout), found = new Map([...wayFaults(layout), ...wallFaults(layout, taken), ...windowFaults(layout)]);
  const bad = items.length ? faults(c, items) : {}; // goes by place in the list
  const floors = new Map(layout.mods.map((m) => [m.id, E.floorOf(m)]));
  items.forEach((item, i) => {
    const zone = inZone(taken, item, rectOf(item));
    const why = [bad[i] === 'out' && 'does not fit on this floor', bad[i] === 'over' && 'overlaps another item', zone && (zone.kind === 'wall' ? 'stands in a wall' : zone.kind === 'door' ? 'stands in front of a door' : zone.land ? 'stands at the foot or head of a way between decks' : 'stands in a way between decks'),
      item.t !== 'shelter' && floors.has(item.m) && blocks(floors.get(item.m), item) && 'blocks the walkway'].filter(Boolean);
    if (why.length) found.set(item.id, why.join(' and '));
  });
  return found;
}
