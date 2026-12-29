// Ways between decks (ladder, stair, elevator): their shape seen from above, the floor they need on each deck, and what is wrong with them. No drawing and no changes here.
// A part is { id, t, m, dk (the lower deck), to (elevator only: the highest deck), x, y (middle of the opening), r (quarter turns), w, h (the opening along and across, before it is turned) }.
// Before it is turned, people get on and off a ladder, a spiral stair and an elevator on the side y > 0. A straight stair starts at x > 0 and arrives at x < 0.
import * as E from '../../core/engine.js';
import { LAND, overlap } from './polys.js';
import { blocks, fits, rectOf } from './sizes.js';
import { lostWalls, wallZones } from './walls.js';

export { LAND };
export const RAIL = 1.07; // height of the guard rail
export const TWO_DECKS = 'Two decks need a module that lies down and is 5.5 m wide or more, or one that stands up and is 5.4 m long or more.';
const NASA = { title: 'Vertical Translation System for the Common Habitat Architecture (Howard and Campbell, NASA, 2022)', url: 'https://ntrs.nasa.gov/api/citations/20220010356/downloads/Vertical%20Translation%20System%20for%20the%20Common%20Habitat%20Architecture.pdf' };
export const OPENING = { ...NASA, says: 'The hatches and the passage between decks measure 40 × 60 inches (1.02 × 1.52 m), so that a person in a suit and a rack-sized load fit through.' };
export const BARRIER = { ...NASA, says: 'The safety barrier round the passage is 42 inches (1.07 m) tall.' };

export const isPart = (id) => /^S\d+$/.test(id || ''); // of the structure: a way, a wall or a door
export const isWay = (part) => E.STRUCTURE[part.t].is === 'way';
export const kindOfWay = (part) => E.STRUCTURE[part.t];
export const isPublished = ({ w, h }) => w === 1.52 && h === 1.02;
// The highest deck it reaches in a module with this many decks.
export const topDeck = (part, decks) => Math.min(part.t === 'lift' ? Math.max(part.to || 0, part.dk + 1) : part.dk + 1, decks - 1);
export const reaches = (part, dk, decks) => isWay(part) && dk >= part.dk && dk <= topDeck(part, decks) && part.dk + 1 < decks;

// A point given before the turn, on the floor.
export function onFloor({ x, y, r }, [a, b]) {
  const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][r];
  return [+(x + c * a - s * b).toFixed(3), +(y + s * a + c * b).toFixed(3)];
}
const box = (part, a, b, w, h) => { const [x, y] = onFloor(part, [a, b]), odd = part.r % 2; return { x, y, w: odd ? h : w, h: odd ? w : h }; };
export const openingOf = (part) => box(part, 0, 0, part.w, part.h);
// The free floor at the foot or at the head.
export function landing(part, head) {
  if (part.t === 'stair') return box(part, (head ? -1 : 1) * (part.w + LAND) / 2, 0, LAND, part.h);
  return box(part, 0, (part.h + LAND) / 2, part.t === 'spiral' ? Math.min(part.w, 1) : part.w, LAND);
}

// The way as an item of the floor plan, with the size that it has on the floor.
export const asItem = (part) => { const { w, h } = openingOf(part); return { id: part.id, t: 'way', way: part, m: part.m, dk: part.dk, x: part.x, y: part.y, w, h, r: 0 }; };
export const fromItem = ({ way, x, y, w, h }) => ({ ...way, x, y, ...(way.r % 2 ? { w: h, h: w } : { w, h }) });

// The guard rail round the opening, before it is turned: { rail: lines of points, gate: [from, to] or null (a stair is open at its head) }.
export function guard({ t, w, h }) {
  const a = w / 2, b = h / 2;
  if (t === 'stair') return { rail: [[[-a, b], [a, b], [a, -b], [-a, -b]]], gate: null };
  if (t === 'spiral') {
    const open = Math.asin(Math.min(0.9, 0.45 / a)), from = Math.PI / 2 + open, long = 2 * Math.PI - 2 * open, at = (k) => [Math.cos(from + long * k) * a, Math.sin(from + long * k) * a];
    return { rail: [Array.from({ length: 25 }, (_, i) => at(i / 24))], gate: [at(1), at(0)] };
  }
  const wide = Math.min(w, 0.8), from = t === 'ladder' ? -a : -wide / 2, to = from + wide; // beside the ladder, or in the middle
  return { rail: [[[from, b], [-a, b], [-a, -b], [a, -b], [a, b], [to, b]]], gate: [[from, b], [to, b]] };
}

const decksIn = (layout) => new Map(layout.mods.map((m) => [m.id, E.floorOf(m)]));

// The floor that one way takes on every deck it reaches, in the shape of items, so that others can keep clear of it. land: somebody only stands there.
export function zonesOf(part, decks) {
  if (part.dk + 1 >= decks) return [];
  return Array.from({ length: topDeck(part, decks) - part.dk + 1 }, (_, k) => k + part.dk).flatMap((dk) => {
    const zone = { t: 'zone', kind: 'way', of: part.id, m: part.m, dk, r: 0 };
    return [{ ...zone, ...openingOf(part) }, { ...zone, ...landing(part, dk > part.dk), land: true }];
  });
}
// The same for the whole structure, walls and doors included. A thing that stands at an angle has its shape in `poly`.
export function zones(layout, m, dk) {
  if (!layout.structure || !layout.structure.length) return [];
  const floors = decksIn(layout);
  return [...layout.structure.filter(isWay).flatMap((p) => zonesOf(p, floors.get(p.m).decks)), ...wallZones(layout)].filter((z) => (m === undefined || z.m === m) && (dk === undefined || z.dk === dk));
}
// Does this thing stand in a way up, in a wall or in front of a door? rect: its place on the floor.
export const inZone = (list, { m, dk }, rect) => list.find((z) => z.m === m && z.dk === dk && overlap(z, rect));

// Ways whose module no longer has a deck above, and walls and doors whose deck is gone.
export const lostParts = (layout) => { const floors = decksIn(layout); return [...(layout.structure || []).filter((p) => isWay(p) && p.dk + 1 >= floors.get(p.m).decks), ...lostWalls(layout)]; };

// Way id → what is wrong with it.
export function wayFaults(layout) {
  const found = new Map(), floors = decksIn(layout), all = zones(layout);
  (layout.structure || []).filter(isWay).forEach((p) => {
    const floor = floors.get(p.m), mine = zonesOf(p, floor.decks);
    if (!mine.length) { found.set(p.id, 'has no deck above it'); return; }
    const why = [mine.some((z) => !z.land && !fits(floor, z)) ? 'does not fit on this floor' : mine.some((z) => !fits(floor, z)) && 'has no room for a person at its foot or head',
      p.t === 'spiral' && !floor.round && 'needs a round deck', !floor.round && blocks(floor, mine[0]) && 'blocks the walkway',
      ...['way', 'wall', 'door'].map((kind) => mine.some((z) => all.some((o) => o.kind === kind && o.of !== p.id && o.m === z.m && o.dk === z.dk && !(o.land && z.land) && overlap(o, z))) && { way: 'stands in another way up', wall: 'stands in a wall', door: 'stands in front of a door' }[kind])].filter(Boolean);
    if (why.length) found.set(p.id, why.join(' and '));
  });
  return found;
}

// The new size and place after a side or corner is dragged by dx, dy: the opposite side stays. item: from asItem.
export function stretchWay(item, grip, dx, dy) {
  const { low, high } = kindOfWay(item.way), odd = item.way.r % 2, limit = (v, k) => { const i = odd ? 1 - k : k; return +Math.max(low[i], Math.min(high[i], v)).toFixed(2); };
  let size = [item.w, item.h].map((v, k) => (grip[k] ? limit(Math.round((v + grip[k] * [dx, dy][k]) * 10) / 10, k) : v));
  if (item.way.t === 'spiral') { const by = grip.map((g, k) => (g ? size[k] : 0)), most = Math.max(...by); size = [most, most]; }
  const [w, h] = size;
  return { ...item, w, h, x: +(item.x + grip[0] * (w - item.w) / 2).toFixed(3), y: +(item.y + grip[1] * (h - item.h) / 2).toFixed(3) };
}

// Which way it should face at this place: towards the walkway, or the middle of a round floor.
export function facing(floor, t, x, y) {
  if (t === 'stair') return 0;
  if (!floor.round) return y > 0 ? 2 : 0;
  return Math.abs(y) >= Math.abs(x) ? (y > 0 ? 2 : 0) : x > 0 ? 1 : 3;
}

// The best place for a new way from deck dk to the next one: { x, y, r, w, h, hits (ids of the items that would have to go) }. free: only a place where nothing has to go. near: { x, y } of the way below, so that two of them stand close together. keep: more zones to keep free. small: 1 or 2 starts with a smaller opening.
export function bestSpot(layout, mod, dk, t, { free, near, small = 0, keep = [] } = {}) {
  const floor = E.floorOf(mod), kind = E.STRUCTURE[t], taken = [...zones(layout, mod.id), ...keep.filter((z) => z.m === mod.id)], items = layout.items.filter((i) => i.m === mod.id && (i.dk === dk || i.dk === dk + 1)).map((i) => ({ item: i, q: rectOf(i) }));
  const sizes = [[kind.w, kind.h], [Math.min(kind.w, Math.max(kind.low[0], 1)), Math.max(kind.low[1], 0.8)], kind.low].map(([w, h]) => ({ w, h: t === 'spiral' ? w : h }));
  let best = null;
  for (const size of sizes.slice(small)) {
    for (let r = 0; r < 4; r += 1) for (let i = Math.round(-floor.L * 5); i <= floor.L * 5; i += 1) for (let j = Math.round(-floor.W * 5); j <= floor.W * 5; j += 1) {
      const part = { t, m: mod.id, dk, x: i / 10, y: j / 10, r, ...size }, open = openingOf(part);
      if (Math.abs(open.x) + open.w / 2 > floor.L / 2 + 0.05 || Math.abs(open.y) + open.h / 2 > floor.W / 2 + 0.05) continue; // quick, before the engine is asked
      const mine = zonesOf(part, floor.decks);
      if ((!floor.round && blocks(floor, mine[0])) || mine.some((z) => !fits(floor, z) || taken.some((o) => o.dk === z.dk && !(o.land && z.land) && overlap(o, z)))) continue;
      const hits = items.filter(({ item, q }) => mine.some((z) => z.dk === item.dk && overlap(z, q)));
      if (free && hits.length) continue;
      const foot = mine[1], cost = hits.reduce((sum, { item, q }) => sum + 6 + 3 * q.w * q.h + (item.t === 'shelter' ? 20 : 0), 0) + (floor.round && small > 1 ? -Math.hypot(open.x + foot.x, open.y + foot.y) / 2 /* against the wall, so that two fit side by side */ : floor.round ? Math.hypot(foot.x, foot.y) - 0.3 * Math.hypot(open.x, open.y) : Math.abs(foot.y) + 0.5 * (Math.abs(open.y) - open.h / 2) + (open.y > 0 ? 0.2 : 0)) + (near ? 0.15 * Math.hypot(part.x - near.x, part.y - near.y) : 0.03 * Math.abs(part.x));
      if (!best || cost < best.cost - 1e-6) best = { x: part.x, y: part.y, r, ...size, cost, hits: hits.map((h) => h.item.id) };
    }
    if (best) break;
  }
  return best;
}
