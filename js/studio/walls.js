// Walls inside a deck and the doors in them, and the doorways where connectors arrive: where they are, the floor they need, and what is wrong with them. No drawing and no changes to the design here.
// A wall is { id, t, m, dk, x, y, x2, y2 }: a line from its start to its end. A door in it is { id, t, m, dk, on (the wall), at (metres from the start of the wall to the middle of the door), w, h (width and height), r }.
// A door at a connector is { id, t, m, link (the module at the other end), w, h, r }. r: 0 to 3; 1 and 3 have the hinge at the other side, 2 and 3 open to the other side of the wall (a door at a connector always opens into its module).
import * as E from '../../core/engine.js';
import { LAND, around, overlap, patch } from './polys.js';

export const SHORTEST = 0.3; // metres of wall
const PULL = 0.25, EVEN = 0.15, AISLE = 0.4, EDGE = 0.1; // metres: how near an end is drawn to the hull or to another wall; how nearly straight a line is made straight; half the walkway; wall beside a connector's doorway
const r3 = (v) => +v.toFixed(3);

export const partKind = (part) => E.STRUCTURE[part.t];
const is = (what) => (part) => !!part && partKind(part).is === what;
export const isWall = is('wall'), isDoor = is('door');
export const swings = (part) => part.t === 'hinged' || part.t === 'hatch';
export const kindsOf = (what) => Object.values(E.STRUCTURE).filter((k) => k.is === what);

export const lengthOf = (wall) => Math.hypot(wall.x2 - wall.x, wall.y2 - wall.y);
// A wall as a line with a direction: { x, y, ux, uy, len, thick }.
export function lineOf(wall) { const len = lengthOf(wall) || 1e-6; return { x: wall.x, y: wall.y, ux: (wall.x2 - wall.x) / len, uy: (wall.y2 - wall.y) / len, len, thick: partKind(wall).thick }; }

// The deck of module m on which a connector to module o arrives: the highest one whose floor lies below the connector. Heights as in js/three/shell.js.
export function connectorDeck(m, o) {
  const axis = (x) => x.d / 2 + (x.mob ? 1.35 : 0.75), floorAt = (dk) => axis(m) + (m.o === 'standing' ? 0.3 - m.d / 2 + dk * 2.7 : m.d >= 5.5 ? (dk * 0.4 - 0.36) * m.d : -0.34 * m.d), { decks } = E.floorOf(m);
  let dk = 0;
  while (dk + 1 < decks && floorAt(dk + 1) <= Math.min(axis(m), axis(o)) - 0.8) dk += 1;
  return dk;
}

// The doorways of a module, one for each connector: { id, link, m, dk, x, y (its middle, on the wall of the hull), ux, uy (along that wall; its left side is the inside) }.
export function gatesOf(layout, mod) {
  const floor = E.floorOf(mod), i = layout.mods.findIndex((m) => m.id === mod.id), half = partKind({ t: 'hatch' }).high[0] / 2 + EDGE;
  if (!floor.decks || i < 0) return [];
  const at = (id) => layout.mods.findIndex((m) => m.id === id), pairs = layout.links.map((l) => (Array.isArray(l) ? l : [at(l.a), at(l.b)])); // the engine gives places in the list, a design under change has ids
  return pairs.filter(([a, b]) => a === i || b === i).map(([a, b]) => {
    const other = layout.mods[a === i ? b : a], way = Math.atan2(other.y - mod.y, other.x - mod.x) - mod.a * Math.PI / 180, c = Math.cos(way), s = Math.sin(way), gate = { id: `gate-${other.id}`, link: other.id, m: mod.id, dk: connectorDeck(mod, other) };
    if (floor.round) return { ...gate, x: r3(c * floor.r), y: r3(s * floor.r), ux: -s, uy: c };
    const [p, q] = [floor.L / 2, floor.W / 2], end = Math.abs(c) * q >= Math.abs(s) * p, k = end ? p / Math.abs(c) : q / Math.abs(s), hold = (v, most) => r3(Math.max(-most, Math.min(most, v)));
    return end ? { ...gate, x: Math.sign(c) * p, y: hold(s * k, Math.max(0, q - half)), ux: 0, uy: Math.sign(c) } : { ...gate, x: hold(c * k, Math.max(0, p - half)), y: Math.sign(s) * q, ux: -Math.sign(s), uy: 0 };
  });
}
export const gateOf = (layout, part) => { const mod = layout.mods.find((m) => m.id === part.m); return (mod && gatesOf(layout, mod).find((g) => g.link === part.link)) || null; };

// The deck of any part of the structure, or null if it has none now.
export function deckOf(layout, part) { if (!part.link) return part.dk; const gate = gateOf(layout, part); return gate && gate.dk; }

// Where a door is: { x, y (its middle), ux, uy, thick, gate }, or null if its wall or connector is gone. host: the wall or the gate.
export function frameOf(door, host) {
  if (!host) return null;
  if (door.link) return { x: host.x, y: host.y, ux: host.ux, uy: host.uy, thick: 0.1, gate: true };
  const { x, y, ux, uy, thick } = lineOf(host);
  return { x: r3(x + ux * door.at), y: r3(y + uy * door.at), ux, uy, thick, gate: false };
}
export const hostOf = (layout, door) => (door.link ? gateOf(layout, door) : layout.structure.find((p) => p.id === door.on) || null);
export const sideOf = (door) => (!door.link && door.r & 2 ? -1 : 1); // the side it opens to: 1 is the left of the wall's direction
export const hingeOf = (door) => (door.r & 1 ? 1 : -1); // the end of the door where the hinge is, or towards which it slides

const zone = (part, dk, kind, poly, land) => ({ t: 'zone', kind, of: part.id, m: part.m, dk, r: 0, ...around(poly), poly, ...(land ? { land } : {}) });
export function wallZone(wall) { const line = lineOf(wall), half = line.thick / 2; return zone(wall, wall.dk, 'wall', patch(line, 0, line.len, -half, half)); }
// The free floor on both sides of a door, as deep as its leaf where it swings.
export function doorZone(door, frame, dk) {
  const half = frame.thick / 2, free = Math.max(LAND, swings(door) ? door.w : 0) + half, left = sideOf(door) > 0;
  return zone(door, dk, 'door', patch(frame, -door.w / 2, door.w / 2, frame.gate ? 0 : left ? -LAND - half : -free, left ? free : LAND + half), true);
}
// What walls and doors take of the floors, in the shape of items (see ways.js, zones).
export function wallZones(layout) {
  return (layout.structure || []).flatMap((p) => {
    if (isWall(p)) return [wallZone(p)];
    if (!isDoor(p)) return [];
    const host = hostOf(layout, p);
    return host ? [doorZone(p, frameOf(p, host), host.dk)] : [];
  });
}

// Is a point on the floor? slack: how far over its edge still counts.
const inside = (floor, [x, y], slack = 0.02) => (floor.round ? Math.hypot(x, y) <= floor.r + slack : Math.abs(x) <= floor.L / 2 + slack && Math.abs(y) <= floor.W / 2 + slack);
const inAisle = (floor, x, y) => (floor.round ? Math.hypot(x, y) < AISLE - 0.01 : floor.W >= 3 && Math.abs(y) < AISLE - 0.01);
// Metres of walkway that a wall closes: a door in it leaves it open.
function closes(floor, wall, doors) {
  const { x, y, ux, uy, len } = lineOf(wall), step = 0.02;
  let sum = 0;
  for (let s = step / 2; s < len; s += step) if (inAisle(floor, x + ux * s, y + uy * s) && !doors.some((d) => Math.abs(d.at - s) < d.w / 2)) sum += step;
  return sum;
}
// Does a wall lie on another one?
function along(wall, other) {
  const a = lineOf(wall), [p, q] = [[other.x, other.y], [other.x2, other.y2]].map(([x, y]) => [(x - a.x) * a.ux + (y - a.y) * a.uy, Math.abs((y - a.y) * a.ux - (x - a.x) * a.uy)]);
  return p[1] < 0.05 && q[1] < 0.05 && Math.min(a.len, Math.max(p[0], q[0])) - Math.max(0, Math.min(p[0], q[0])) > 0.1;
}

// Walls, doors and windows on a deck that is no longer there.
export function lostWalls(layout) {
  const decks = new Map(layout.mods.map((m) => [m.id, E.floorOf(m).decks]));
  return (layout.structure || []).filter((p) => ((isWall(p) || partKind(p).is === 'window') && p.dk >= decks.get(p.m)) || (isDoor(p) && (p.link ? !decks.get(p.m) : p.dk >= decks.get(p.m))));
}

// Id of a wall or door → what is wrong with it. all: what zones() gives for this layout.
export function wallFaults(layout, all) {
  const found = new Map(), floors = new Map(layout.mods.map((m) => [m.id, E.floorOf(m)])), mods = new Map(layout.mods.map((m) => [m.id, m])), lost = new Set(lostWalls(layout)), list = layout.structure || [];
  const same = (z, p, dk) => z.m === p.m && z.dk === dk;
  list.forEach((p) => {
    if (!isWall(p) && !isDoor(p)) return;
    if (lost.has(p)) { found.set(p.id, 'stands on a deck that is no longer there'); return; }
    const floor = floors.get(p.m), why = [];
    if (isWall(p)) {
      const mine = wallZone(p), doors = list.filter((d) => d.on === p.id);
      if (![[p.x, p.y], [p.x2, p.y2]].every((end) => inside(floor, end))) why.push('does not fit on this floor');
      if (closes(floor, p, doors) > 0.15) why.push('closes the walkway: set a door there');
      if (all.some((z) => z.kind === 'way' && same(z, p, p.dk) && overlap(z, mine))) why.push('stands in a way between decks');
      if (list.some((o) => o !== p && isWall(o) && o.m === p.m && o.dk === p.dk && along(p, o))) why.push('lies on another wall');
    } else {
      const host = hostOf(layout, p), frame = frameOf(p, host), mine = doorZone(p, frame, host.dk), shift = hingeOf(p) * p.w;
      if (p.h > E.wallHeight(mods.get(p.m))) why.push('is taller than the wall');
      if (!p.link) {
        const len = lengthOf(host), out = (at) => at - p.w / 2 < -0.01 || at + p.w / 2 > len + 0.01;
        if (out(p.at)) why.push('is wider than its wall'); else if (p.t === 'sliding' && out(p.at + shift)) why.push('has no wall to slide along: move it, turn it, or make the wall longer');
        if (list.some((o) => o !== p && o.on === p.on && Math.abs(o.at - p.at) < (o.w + p.w) / 2 - 0.02)) why.push('overlaps another door');
      }
      if (all.some((z) => z.of !== p.id && z.of !== p.on && !z.land && same(z, p, host.dk) && overlap(z, mine))) why.push('has a wall or an opening in front of it');
    }
    if (why.length) found.set(p.id, why.join(' and '));
  });
  return found;
}

// The part of the straight line through a and b that lies on the floor, as distances from a in the direction of b: [from, to], or null.
function reachOf(floor, a, [ux, uy]) {
  if (floor.round) {
    const b = a[0] * ux + a[1] * uy, k = b * b - (a[0] ** 2 + a[1] ** 2 - floor.r ** 2);
    return k <= 0 ? null : [-b - Math.sqrt(k), -b + Math.sqrt(k)];
  }
  let from = -Infinity, to = Infinity;
  [[a[0], ux, floor.L / 2], [a[1], uy, floor.W / 2]].forEach(([p, u, half]) => {
    if (Math.abs(u) < 1e-9) { if (Math.abs(p) > half + 1e-6) from = Infinity; return; }
    const [s, t] = [(-half - p) / u, (half - p) / u].sort((x, y) => x - y);
    from = Math.max(from, s); to = Math.min(to, t);
  });
  return to > from ? [from, to] : null;
}
const point = (a, [ux, uy], s) => [r3(a[0] + ux * s), r3(a[1] + uy * s)];
const ends = (wall, a, b) => ({ ...wall, x: a[0], y: a[1], x2: b[0], y2: b[1] });
const onHull = (floor, [x, y]) => (floor.round ? Math.abs(Math.hypot(x, y) - floor.r) < 0.03 : Math.abs(Math.abs(x) - floor.L / 2) < 0.03 || Math.abs(Math.abs(y) - floor.W / 2) < 0.03);

// Cuts a wall off at the hull. null: nothing worth keeping is on the floor.
export function clipped(floor, wall) {
  const { ux, uy, len } = lineOf(wall), a = [wall.x, wall.y], span = reachOf(floor, a, [ux, uy]);
  if (!span) return null;
  const from = Math.max(0, span[0]), to = Math.min(len, span[1]);
  return to - from < SHORTEST ? null : ends(wall, point(a, [ux, uy], from), point(a, [ux, uy], to));
}
// The nearest point on the floor.
export function onto(floor, [x, y]) {
  if (floor.round) { const far = Math.hypot(x, y), k = far > floor.r ? floor.r / far : 1; return [r3(x * k), r3(y * k)]; }
  return [[x, floor.L / 2], [y, floor.W / 2]].map(([v, most]) => r3(Math.max(-most, Math.min(most, v))));
}

const grid = (v) => Math.round(v * 10) / 10;
// Where an end of a wall goes for a pointer at p: whole 0.1 m, but the hull and other walls attract it, and a line that is nearly straight becomes straight. from: the other end, if there is one. walls: the others on this deck.
export function endAt(floor, walls, p, from) {
  let [x, y] = p.map(grid), fixed = null;
  if (from) { if (Math.abs(p[0] - from[0]) < EVEN) { x = from[0]; fixed = 0; } else if (Math.abs(p[1] - from[1]) < EVEN) { y = from[1]; fixed = 1; } }
  const near = walls.flatMap((w) => [[w.x, w.y], [w.x2, w.y2]]).find((e) => Math.hypot(e[0] - p[0], e[1] - p[1]) < PULL);
  if (near && (fixed === null || Math.abs(near[fixed] - from[fixed]) < 0.01)) return near;
  const hit = walls.map((w) => { // a T with another wall
    const l = lineOf(w), s = (p[0] - l.x) * l.ux + (p[1] - l.y) * l.uy, off = Math.abs((p[1] - l.y) * l.ux - (p[0] - l.x) * l.uy);
    if (s < 0 || s > l.len || off > PULL) return null;
    if (fixed === null) return [r3(l.x + l.ux * s), r3(l.y + l.uy * s)];
    const u = fixed ? [1, 0] : [0, 1], cross = l.ux * u[1] - l.uy * u[0];
    if (Math.abs(cross) < 0.1) return null;
    const t = ((x - l.x) * u[1] - (y - l.y) * u[0]) / cross;
    return [r3(l.x + l.ux * t), r3(l.y + l.uy * t)];
  }).find(Boolean);
  if (hit) return onto(floor, hit);
  if (!floor.round) return onto(floor, [[p[0], x, floor.L / 2, 0], [p[1], y, floor.W / 2, 1]].map(([raw, v, most, k]) => (fixed !== k && Math.abs(raw) > most - PULL ? Math.sign(raw) * most : v)));
  if (Math.hypot(...p) < floor.r - PULL) return [x, y];
  if (fixed === null) return point([0, 0], [p[0] / Math.hypot(...p), p[1] / Math.hypot(...p)], floor.r);
  const other = Math.sqrt(Math.max(0, floor.r ** 2 - (fixed ? y : x) ** 2));
  return fixed ? [r3(Math.sign(p[0]) * other), y] : [x, r3(Math.sign(p[1]) * other)];
}

// The wall moved by dx, dy. On a round floor the ends that touch the hull go on touching it. The same wall if it cannot go there.
export function movedWall(floor, wall, dx, dy) {
  if (!floor.round) {
    const hold = (p, q, d, half) => Math.max(-half - Math.min(p, q), Math.min(half - Math.max(p, q), d)), x = hold(wall.x, wall.x2, dx, floor.L / 2), y = hold(wall.y, wall.y2, dy, floor.W / 2);
    return ends(wall, [r3(wall.x + x), r3(wall.y + y)], [r3(wall.x2 + x), r3(wall.y2 + y)]);
  }
  const { ux, uy, len } = lineOf(wall), a = [wall.x + dx, wall.y + dy], span = reachOf(floor, a, [ux, uy]);
  if (!span) return wall;
  const from = onHull(floor, [wall.x, wall.y]) ? span[0] : Math.max(0, span[0]), to = onHull(floor, [wall.x2, wall.y2]) ? span[1] : Math.min(len, span[1]);
  return to - from < SHORTEST ? wall : ends(wall, point(a, [ux, uy], from), point(a, [ux, uy], to));
}
// Turned by a quarter round its middle, and cut off at the hull.
export function turnedWall(floor, wall) {
  const x = (wall.x + wall.x2) / 2, y = (wall.y + wall.y2) / 2, dx = (wall.x2 - wall.x) / 2, dy = (wall.y2 - wall.y) / 2;
  return clipped(floor, ends(wall, [r3(x + dy), r3(y - dx)], [r3(x - dy), r3(y + dx)])) || wall;
}
// Another length: the start stays, the end moves, no farther than the hull.
export function longWall(floor, wall, len) {
  const { ux, uy } = lineOf(wall), span = reachOf(floor, [wall.x, wall.y], [ux, uy]);
  return ends(wall, [wall.x, wall.y], point([wall.x, wall.y], [ux, uy], Math.max(SHORTEST, Math.min(len, span ? span[1] : len))));
}
export const longest = (floor, wall) => { const { ux, uy, len } = lineOf(wall), span = reachOf(floor, [wall.x, wall.y], [ux, uy]); return Math.floor((span ? span[1] : len) * 100 + 1e-6) / 100; };

export const heldAt = (wall, at, w) => { const len = lengthOf(wall), half = Math.min(w, len) / 2; return r3(Math.max(half, Math.min(len - half, at))); };
// The structure with one part replaced. The doors of a wall keep their place on it, seen from the end that did not move, or from its middle.
export function withPart(structure, part) {
  const old = structure.find((p) => p.id === part.id), list = structure.map((p) => (p.id === part.id ? part : p));
  if (!old || !isWall(part)) return list;
  const was = lengthOf(old), now = lengthOf(part), start = Math.hypot(old.x - part.x, old.y - part.y) < 0.005, end = Math.hypot(old.x2 - part.x2, old.y2 - part.y2) < 0.005;
  return list.map((p) => (p.on === part.id ? { ...p, dk: part.dk, at: heldAt(part, start ? p.at : end ? now - (was - p.at) : now / 2 + p.at - was / 2, p.w) } : p));
}

// The wall or doorway of a deck nearest to a point: { host, at (metres along a wall), far }, or null.
export function hostAt(hosts, [x, y]) {
  return hosts.map((host) => {
    if (host.link) return { host, at: 0, far: Math.hypot(x - host.x, y - host.y) };
    const l = lineOf(host), at = Math.max(0, Math.min(l.len, (x - l.x) * l.ux + (y - l.y) * l.uy));
    return { host, at, far: Math.hypot(l.x + l.ux * at - x, l.y + l.uy * at - y) };
  }).reduce((best, one) => (!best || one.far < best.far ? one : best), null);
}

// A wall right across the deck where the fewest things stand in its way: the first idea when it is drawn by keys.
export function firstWall(floor, items, zones, t) {
  let best = null;
  for (let i = 0; i < floor.L * 4; i += 1) {
    const x = r3((i % 2 ? 1 : -1) * Math.ceil(i / 2) / 10), half = floor.round ? Math.sqrt(Math.max(0, floor.r ** 2 - x * x)) : floor.W / 2;
    if (Math.abs(x) > floor.L / 2 - 0.6 || half < 0.6) continue;
    const wall = { t, x, y: r3(half), x2: x, y2: r3(-half) }, mine = wallZone(wall), cost = [...items, ...zones].filter((o) => overlap(o, mine)).length + 0.05 * Math.abs(x);
    if (!best || cost < best.cost - 1e-6) best = { wall, cost };
  }
  return best ? best.wall : { t, x: 0, y: 0.5, x2: 0, y2: -0.5 };
}
