// Can people live in it? Five checks of the fitted decks: every deck and every item can be reached, doors and openings are wide enough for a suit, no door swings into an item, and private places can be closed off.
// A deck is looked at as a grid of small squares. A person needs a path as wide as their shoulders and reaches things at arm's length. These sizes are estimates.
import * as E from '../../core/engine.js';
import { kindOf, standing } from '../library/units.js';
import { outsideDoor } from './hull.js';
import { LAND, around, overlap } from './polys.js';
import { rectOf } from './sizes.js';
import { frameOf, gatesOf, hingeOf, hostOf, isDoor, isWall, lineOf, partKind, sideOf, swings } from './walls.js';
import { isWay, landing, openingOf, reaches, topDeck } from './ways.js';

const CELL = 0.1, BODY = 0.24, ARM = 0.36; // metres: a square, half the width of a path, and how far a person reaches from there
export const SUIT = { wide: 0.8, high: 1.5, long: 1, round: 1.6 }; // metres: least door width and height, least length of a deck opening (its width is as a door's), least spiral stair
export const LIMITS = `A person needs a path 0.5 m wide. A person in a suit needs a door ${SUIT.wide} × ${SUIT.high} m, an opening between decks ${SUIT.long} × ${SUIT.wide} m, or a spiral stair ${SUIT.round} m across.`;
const PRIVATE = ['toilet', 'hygiene', 'sleep'], QUIET = [...PRIVATE, 'shelter', 'o2', 'co2', 'water', 'power', 'fire', 'store', 'crop']; // what may stand in a private room
const place = (m, dk) => `${m}, deck ${dk + 1}`;

// The squares of one deck. at(x, y): the number of a square, or -1. has: 1 for floor.
function gridOf(floor) {
  const nx = Math.ceil(floor.L / CELL), ny = Math.ceil(floor.W / CELL), x0 = -nx * CELL / 2, y0 = -ny * CELL / 2, middle = (i) => [x0 + (i % nx + 0.5) * CELL, y0 + (Math.floor(i / nx) + 0.5) * CELL];
  const at = (x, y) => { const i = Math.floor((x - x0) / CELL + 1e-6), j = Math.floor((y - y0) / CELL + 1e-6); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; }, has = new Uint8Array(nx * ny);
  for (let i = 0; i < has.length; i += 1) { const [x, y] = middle(i); has[i] = !floor.round || Math.hypot(x, y) <= floor.r ? 1 : 0; }
  const beside = (i) => [i % nx ? i - 1 : -1, i % nx < nx - 1 ? i + 1 : -1, i - nx, i + nx < nx * ny ? i + nx : -1].filter((k) => k >= 0);
  const box = ({ x, y, w, h }, put) => { for (let b = y - h / 2 + CELL / 2; b < y + h / 2 - 1e-6; b += CELL) for (let a = x - w / 2 + CELL / 2; a < x + w / 2 - 1e-6; a += CELL) { const i = at(a, b); if (i >= 0) put(i); } };
  const near = ([x, y], far, fn) => { const k = Math.ceil(far / CELL); for (let b = -k; b <= k; b += 1) for (let a = -k; a <= k; a += 1) { const i = at(x + a * CELL, y + b * CELL); if (i < 0) continue; const [p, q] = middle(i), d = Math.hypot(p - x, q - y); if (d <= far) fn(i, d); } };
  return { size: nx * ny, middle, at, has, beside, box, near };
}

// Everything about one deck: where a person can stand (`free`), where walls are with doors open (`walls`) and closed (`shut`).
function deckMap(layout, mod, dk, floor, items) {
  const grid = gridOf(floor), solid = new Uint8Array(grid.size), walls = new Uint8Array(grid.size), shut = new Uint8Array(grid.size), free = new Uint8Array(grid.has), list = layout.structure || [];
  list.filter((p) => isWall(p) && p.m === mod.id && p.dk === dk).forEach((wall) => {
    const { x, y, ux, uy, len } = lineOf(wall), doors = list.filter((d) => d.on === wall.id);
    for (let s = 0; s <= len + 0.01; s += CELL / 4) { const i = grid.at(x + ux * s, y + uy * s); if (i < 0) continue; shut[i] = 1; if (!doors.some((d) => Math.abs(d.at - s) < d.w / 2)) walls[i] = solid[i] = 1; }
  });
  items.filter((i) => i.t !== 'shelter').forEach((i) => grid.box(rectOf(i), (k) => { solid[k] = 1; }));
  const ways = list.filter((p) => p.m === mod.id && reaches(p, dk, floor.decks));
  ways.filter((p) => p.t !== 'ladder' || dk > p.dk).forEach((p) => grid.box(openingOf(p), (k) => { solid[k] = 1; })); // one can walk past the foot of a ladder
  for (let i = 0; i < grid.size; i += 1) if (solid[i]) grid.near(grid.middle(i), BODY, (k) => { free[k] = 0; });
  // The hull: a round deck is as wide as its circle.
  for (let i = 0; i < grid.size; i += 1) { const [x, y] = grid.middle(i); if (floor.round ? Math.hypot(x, y) > floor.r - BODY : Math.abs(x) > floor.L / 2 - BODY || Math.abs(y) > floor.W / 2 - BODY) free[i] = 0; }
  // The square nearest to a point where a person can stand.
  const stand = (p, far) => { let best = -1, least = Infinity; grid.near(p, far, (i, d) => { if (free[i] && d < least) { least = d; best = i; } }); return best; };
  return { ...grid, dk, items, ways, free, walls, shut, stand, seen: new Uint8Array(grid.size) };
}

// Can a person who stands in a square that was reached touch this item, with no wall between?
function touched(map, item) {
  const q = rectOf(item), far = BODY + ARM;
  for (let i = 0; i < map.size; i += 1) {
    if (!map.seen[i]) continue;
    const [x, y] = map.middle(i), a = Math.max(q.x - q.w / 2, Math.min(q.x + q.w / 2, x)), b = Math.max(q.y - q.h / 2, Math.min(q.y + q.h / 2, y)), d = Math.hypot(a - x, b - y);
    if (d > far) continue;
    let clear = true;
    for (let s = 0; s < d - 0.02 && clear; s += CELL / 4) if (map.walls[map.at(x + (a - x) * s / d, y + (b - y) * s / d)]) clear = false;
    if (clear) return true;
  }
  return false;
}

// Walks through a module from its doorways. Returns { maps, met (decks that were reached), stuck: doorways that something stands in front of }.
function walk(layout, mod, items) {
  const floor = E.floorOf(mod), out = outsideDoor(layout, mod), doors = [...gatesOf(layout, mod), ...(out ? [out] : [])], maps = Array.from({ length: floor.decks }, (_, dk) => deckMap(layout, mod, dk, floor, items.filter((i) => i.m === mod.id && i.dk === dk)));
  const queue = [], met = new Set(), stuck = [], enter = (map, i) => { if (i >= 0 && !map.seen[i]) { map.seen[i] = 1; met.add(map.dk); queue.push([map, i]); } };
  doors.forEach((g) => { const i = maps[g.dk].stand([g.x - g.uy * 0.45, g.y + g.ux * 0.45], 0.3); if (i < 0) { stuck.push(g); met.add(g.dk); } else enter(maps[g.dk], i); });
  if (!doors.length) enter(maps[0], maps[0].stand([0, 0], floor.L)); // no doorway yet: another warning says so
  const feet = maps.map((map) => map.ways.map((p) => ({ p, i: map.stand((({ x, y }) => [x, y])(landing(p, map.dk > p.dk)), 0.25) })));
  while (queue.length) {
    const [map, i] = queue.pop();
    feet[map.dk].filter((f) => f.i === i).forEach(({ p }) => { for (let dk = p.dk; dk <= topDeck(p, floor.decks); dk += 1) { met.add(dk); const there = feet[dk].find((f) => f.p === p); if (there) enter(maps[dk], there.i); } });
    map.beside(i).forEach((k) => { if (map.free[k]) enter(map, k); });
  }
  return { maps, met, stuck, doors, floor };
}

// Is the place of this item a room of its own, with every door closed? Returns what is open: null, or in words.
function openTo(layout, map, doors, item) {
  const seen = new Uint8Array(map.size), queue = [], enter = (i) => { if (i >= 0 && !seen[i] && map.has[i] && !map.shut[i]) { seen[i] = 1; queue.push(i); } };
  map.box(rectOf(item), enter);
  while (queue.length) map.beside(queue.pop()).forEach(enter);
  const meets = (box) => { let hit = false; map.box(box, (i) => { if (seen[i]) hit = true; }); return hit; };
  const other = map.items.find((i) => (i.part || !QUIET.includes(i.t)) && meets(rectOf(i)));
  if (other) return `the ${kindOf(other).name.toLowerCase()} area`;
  if (map.ways.some((p) => meets(landing(p, map.dk > p.dk)))) return 'the way between the decks';
  const gate = doors.find((g) => g.dk === map.dk && !(layout.structure || []).some((p) => p.link && p.link === g.link && p.m === g.m) && meets({ x: g.x - g.uy * 0.3, y: g.y + g.ux * 0.3, w: 0.3, h: 0.3 }));
  return gate ? (gate.link ? `the open doorway to ${gate.link}` : 'the way out') : null;
}

// The floor that a door sweeps when it opens: a quarter of a circle.
export function sweep(door, { x, y, ux, uy, thick }) {
  const k = hingeOf(door), q = sideOf(door), half = thick / 2, at = [x + ux * k * door.w / 2 - uy * q * half, y + uy * k * door.w / 2 + ux * q * half];
  const poly = [at, ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI / 2 * i / 8, s = -k * Math.cos(a) * door.w, t = q * Math.sin(a) * door.w; return [at[0] + ux * s - uy * t, at[1] + uy * s + ux * t]; })];
  return { ...around(poly), poly };
}

// The things in this module that nobody can reach, for Arrange all.
export function outOfReach(layout, mod) {
  const { maps, met } = walk(layout, mod, standing(layout));
  return maps.flatMap((map) => map.items.filter((i) => !met.has(map.dk) || !touched(map, i)));
}

// The same words on one deck become one line: "3 × Bunk in M1, deck 1".
function gather(list) {
  const all = new Map();
  list.forEach(({ name, m, dk, key, more = '' }) => { const id = [name, m, dk, more].join('|'), old = all.get(id); if (old) old.n += 1; else all.set(id, { n: 1, name, m, dk, key, more }); });
  return [...all.values()].map(({ n, name, m, dk, key, more }) => ({ text: `${n > 1 ? `${n} × ` : ''}${name} in ${place(m, dk)}${more}`, n, fix: { deck: { m, dk, key } } }));
}

const ROWS = {
  decks: ['Every deck can be reached', 'Decks that nobody can reach'],
  items: ['Every item can be reached from a way out or a connector', 'Things inside that cannot be reached'],
  suit: ['Doors and openings fit a person in a suit', 'Too small for a person in a suit'],
  swing: ['No door swings into an item', 'Doors that swing into an item'],
  private: ['Toilet, hygiene and crew quarters can be closed off', 'Places that need a wall and a door']
};

function look(c) {
  const layout = E.layout(c), list = layout.structure || [], items = standing(layout), found = { decks: [], items: [], suit: [], swing: [], private: [] };
  if (!items.length && !list.length) return Object.entries(ROWS).map(([id, [name, bad]]) => ({ id, name, bad, ok: null, faults: [] }));
  layout.mods.filter((m) => E.floorOf(m).decks > 0).forEach((mod) => {
    const { maps, met, stuck, doors, floor } = walk(layout, mod, items), joined = (dk) => maps[dk].ways.length > 0;
    maps.forEach((map) => {
      if (!met.has(map.dk)) found.decks.push({ name: joined(map.dk) ? 'A blocked way' : 'No way up or down', m: mod.id, dk: map.dk, key: joined(map.dk) ? map.ways[0].id : null });
      map.items.forEach((i) => {
        if (met.has(map.dk) && !touched(map, i)) found.items.push({ name: kindOf(i).name, m: mod.id, dk: map.dk, key: i.id });
        const to = PRIVATE.includes(i.t) && openTo(layout, map, doors, i);
        if (to) found.private.push({ name: kindOf(i).name, m: mod.id, dk: map.dk, key: i.id, more: `, open to ${to}` });
      });
    });
    stuck.forEach((g) => found.items.push({ name: g.link ? `The doorway to ${g.link}` : 'The way out', m: mod.id, dk: g.dk, key: g.link ? (list.find((p) => p.m === mod.id && p.link === g.link) || g).id : null, more: ', something stands in front of it' }));
    list.filter((p) => p.m === mod.id).forEach((p) => {
      const { name } = partKind(p);
      if (isWay(p) && (p.t === 'spiral' ? p.w < SUIT.round : Math.min(p.w, p.h) < SUIT.wide || Math.max(p.w, p.h) < SUIT.long)) found.suit.push({ name: `The opening of the ${name.toLowerCase()}`, m: mod.id, dk: p.dk, key: p.id });
      if (!isDoor(p)) return;
      const host = hostOf(layout, p);
      if (!host || host.dk >= floor.decks) return;
      const at = { m: mod.id, dk: host.dk, key: p.id };
      if (p.w < SUIT.wide || p.h < SUIT.high) found.suit.push({ name, ...at });
      const swept = swings(p) && sweep(p, frameOf(p, host)), hit = swept && maps[host.dk].items.find((i) => i.t !== 'shelter' && overlap(swept, rectOf(i)));
      if (hit) found.swing.push({ name, ...at, more: `, into the ${kindOf(hit).name.toLowerCase()}` });
    });
  });
  const none = { items: !items.length, private: !items.some((i) => PRIVATE.includes(i.t)), swing: !list.some((p) => isDoor(p) && swings(p)), suit: !list.some((p) => isDoor(p) || isWay(p)) };
  return Object.entries(ROWS).map(([id, [name, bad]]) => { const faults = gather(found[id]); return { id, name, bad, ok: faults.length ? false : none[id] ? null : true, faults }; });
}

let last = { key: '', rows: [] }; // the status bar asks at every redraw
// [{ id, name, bad (the heading of its faults), ok (null: nothing to look at yet), faults: [{ text, n, fix }] }]. js/studio/fixes.js opens a fix.
export function living(c) {
  const { mods, links, hatches, items, structure, kit } = E.layout(c), key = JSON.stringify([mods, links, hatches, items, structure, kit]);
  if (key !== last.key) last = { key, rows: look(c) };
  return last.rows;
}
// One line for each check that fails, for "What to fix".
export const livingWarnings = (c) => living(c).filter((r) => r.faults.length).map(({ bad, faults }) => ({ text: `${bad}: ${faults[0].text}${faults.length > 1 ? `, and ${faults.length - 1} more` : ''}.`, fix: faults[0].fix }));

// The floor that Arrange all keeps free in front of doorways that have no door of their own, in the shape of `zones` in ways.js.
export const doorways = (layout, wide = 0.9) => layout.mods.flatMap((mod) => { const out = outsideDoor(layout, mod); return [...gatesOf(layout, mod), ...(out ? [out] : [])]; }).map((g) => {
  const deep = LAND, poly = [[-wide / 2, 0], [wide / 2, 0], [wide / 2, deep], [-wide / 2, deep]].map(([s, t]) => [g.x + g.ux * s - g.uy * t, g.y + g.uy * s + g.ux * t]);
  return { t: 'zone', kind: 'door', of: g.id, m: g.m, dk: g.dk, r: 0, ...around(poly), poly, land: true };
});
