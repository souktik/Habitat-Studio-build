// Walls, doors and windows on the floor plan while they are drawn, dragged or moved by keys. It keeps the parts as they are now (`live`), before the design changes.
import * as E from '../../core/engine.js';
import { onDecks } from '../library/units.js';
import { rectOf } from './sizes.js';
import { endAt, firstWall, gatesOf, heldAt, hostAt, isDoor, isWall, lengthOf, lineOf, longWall, longest, movedWall, onto, partKind, withPart, SHORTEST } from './walls.js';
import { nextTurn } from './walls-edit.js';
import { across, edgeFrame, firstWindow, isWindow, onEdge, sizedWindow, stepped } from './windows.js';
import { zones } from './ways.js';

const snap = (v) => Math.round(v * 10) / 10;
// A place on a wall in whole 0.1 m: of the deck if the wall is straight along or across it, else from the start of the wall.
const snapOn = (wall, at) => { const { x, y, ux, uy } = lineOf(wall), k = Math.abs(ux) > 0.999 ? ux : Math.abs(uy) > 0.999 ? uy : 0, from = Math.abs(ux) > 0.999 ? x : y; return k ? (snap(from + k * at) - from) / k : snap(at); };
// deck: { mod, dk, floor }. fresh: the id of the part in the hand. hand: { t, m, dk } if a wall or a door is being placed, or null.
export function wallPlan({ mod, dk, floor }, layout, fresh, hand) {
  let live = layout.structure, pen = 0; // pen: 1 once the start of a new wall stands
  const gates = gatesOf(layout, mod).filter((g) => g.dk === dk), mine = (p) => p.m === mod.id && (p.link ? gates.some((g) => g.link === p.link) : p.dk === dk), find = (id) => live.find((p) => p.id === id);
  const walls = (but) => live.filter((p) => isWall(p) && mine(p) && p.id !== but), free = () => gates.filter((g) => !live.some((p) => p.m === mod.id && p.link === g.link && p.id !== fresh)), hosts = () => [...walls(), ...free()];
  const drawing = hand && partKind(hand).is === 'wall', glazing = hand && isWindow(hand), around = [...layout.items, ...onDecks(layout).items].filter((i) => i.m === mod.id && i.dk === dk);

  function itemOf(part) {
    const base = { id: part.id, build: true, part, m: mod.id, dk };
    if (isWall(part)) return { ...base, x: (part.x + part.x2) / 2, y: (part.y + part.y2) / 2 };
    if (isWindow(part)) { const host = edgeFrame(mod, part); return { ...base, host, x: host.x, y: host.y }; }
    const gate = part.link && gates.find((g) => g.link === part.link), host = gate || find(part.on);
    if (gate) return { ...base, gate, host, x: gate.x, y: gate.y };
    const line = lineOf(host);
    return { ...base, host, x: line.x + line.ux * part.at, y: line.y + line.uy * part.at };
  }
  // The part in the hand hangs in the nearest wall or doorway.
  function hang(at, r) {
    const hit = hostAt(hosts(), at), { w, h, t } = { ...partKind(hand), t: hand.t };
    if (!hit) return null;
    const door = { id: fresh, t, m: mod.id, w, h: Math.min(h, E.wallHeight(mod)), r };
    return hit.host.link ? { ...door, link: hit.host.link, r: r & 1 } : { ...door, dk, on: hit.host.id, at: heldAt(hit.host, snapOn(hit.host, hit.at), w) };
  }
  // Always from the design, so that a drag to and fro leaves no traces.
  const put = (part) => { live = part.id === fresh ? [...layout.structure, part] : withPart(layout.structure, part); return true; };

  if (drawing) { const first = firstWall(floor, around.map(rectOf), zones(layout, mod.id, dk), hand.t); live = [...live, { id: fresh, ...hand, x: first.x, y: first.y, x2: first.x, y2: first.y, ahead: [first.x2, first.y2] }]; } else if (glazing) live = [...live, { ...firstWindow(layout, mod, dk, hand.t, around), id: fresh }]; else if (hand) { const part = hang([0, 0], 0); if (part) live = [...live, part]; }

  const api = {
    drawing, get live() { return live.map(({ ahead, ...p }) => p); }, get pen() { return pen; },
    itemOf: (id) => { const part = find(id); if (part) return itemOf(part); const gate = free().find((g) => g.id === id); return gate ? { id, build: true, part: null, gate, m: mod.id, dk, x: gate.x, y: gate.y } : null; },
    ids: () => [...live.filter((p) => isWall(p) && mine(p)), ...live.filter((p) => isDoor(p) && mine(p)), ...live.filter((p) => isWindow(p) && mine(p)), ...free()].map((p) => p.id),
    ends: () => walls().flatMap((w) => [[w.x, w.y], [w.x2, w.y2]]),
    // The handles of the chosen part: [name, x, y].
    grips(id) {
      const part = find(id), item = part && itemOf(part);
      if (!item) return [];
      if (isWall(part)) return [[0, part.x, part.y], [1, part.x2, part.y2]];
      const { ux, uy } = isWindow(part) ? item.host : item.gate || lineOf(item.host);
      return [-1, 1].map((k) => [k > 0 ? 1 : 0, item.x + k * ux * part.w / 2, item.y + k * uy * part.w / 2]);
    },
    // A drag of the whole part from where it was: `from` is the part before the drag. Each returns true if something changed; the new part is then in `live`.
    drag(from, dx, dy, [px, py]) {
      if (isWindow(from)) return put(onEdge(mod, from, [px, py]));
      if (isWall(from)) return put(movedWall(floor, from, snap(dx), snap(dy)));
      if (from.link) return false;
      const hit = hostAt(walls(), [px, py]), host = hit && (hit.host.id === from.on || hit.far < 0.5) ? hit.host : find(from.on), line = lineOf(host), at = (px - line.x) * line.ux + (py - line.y) * line.uy;
      return put({ ...from, on: host.id, at: heldAt(host, snapOn(host, at), from.w) });
    },
    // A handle at p.
    pull(from, end, p) {
      if (isWall(from)) {
        const still = end ? [from.x, from.y] : [from.x2, from.y2], [x, y] = endAt(floor, walls(from.id), p, still);
        if (Math.hypot(x - still[0], y - still[1]) < SHORTEST) return false;
        return put(end ? { ...from, x2: x, y2: y } : { ...from, x, y });
      }
      if (isWindow(from)) { const { x, y, ux, uy } = edgeFrame(mod, from), wide = snap(2 * Math.abs((p[0] - x) * ux + (p[1] - y) * uy)); return put(onEdge(mod, sizedWindow(from, wide, from.h), [from.x, from.y], (v) => v)); }
      const { low, high } = partKind(from), item = itemOf(from), { ux, uy } = item.gate || lineOf(item.host), k = end ? 1 : -1, along = ((p[0] - item.x) * ux + (p[1] - item.y) * uy) * k;
      const w = Math.max(low[0], Math.min(high[0], snap(item.gate ? along * 2 : along + from.w / 2)));
      return put(item.gate ? { ...from, w } : { ...from, w, at: heldAt(item.host, from.at + k * (w - from.w) / 2, w) });
    },
    // One step by an arrow key.
    step(id, [i, j], far) {
      const part = find(id);
      if (isWall(part)) return put(movedWall(floor, part, i * far, j * far));
      if (isWindow(part)) { const next = stepped(mod, part, [i, j], far); return next ? put(next) : false; }
      if (!part || part.link) return false;
      const line = lineOf(find(part.on)), way = i * line.ux + j * line.uy;
      if (Math.abs(way) < 0.3) return false;
      return put({ ...part, at: heldAt(find(part.on), part.at + Math.sign(way) * far, part.w) });
    },
    stretch(id, [i, j]) {
      const part = find(id), by = (i + j) * 0.1;
      if (!part) return false;
      if (isWall(part)) return put(longWall(floor, part, Math.min(longest(floor, part), lengthOf(part) + by)));
      if (isWindow(part)) return put(onEdge(mod, sizedWindow(part, part.w + by, part.h), [part.x, part.y], (v) => v));
      const { low, high } = partKind(part), w = Math.max(low[0], Math.min(high[0], +(part.w + by).toFixed(2)));
      return put({ ...part, w, ...(part.link ? {} : { at: heldAt(find(part.on), part.at, w) }) });
    },
    // The part in the hand under the pointer.
    carry(p, fixed) {
      const part = find(fresh);
      if (glazing) return part ? put(onEdge(mod, part, p)) : false;
      if (!drawing) { const next = hang(p, part ? part.r : 0); return next ? put(next) : false; }
      const start = [part.x, part.y], [x, y] = endAt(floor, walls(fresh), p, pen ? start : null);
      put(pen ? { ...part, x2: x, y2: y } : { ...part, x, y, x2: x, y2: y, ahead: null });
      if (fixed && !pen) pen = 1;
      return true;
    },
    // Moves it by an arrow key: a door along its wall, or across to the next wall or doorway.
    nudge([i, j]) {
      const part = find(fresh);
      if (!part) return false;
      if (drawing) { const [x, y] = onto(floor, pen ? [part.x2 + i * 0.1, part.y2 + j * 0.1] : [part.x + i * 0.1, part.y + j * 0.1]); return put(pen ? { ...part, x2: x, y2: y } : { ...part, x, y, x2: x, y2: y, ahead: null }); }
      if (glazing) return api.step(fresh, [i, j], 0.1);
      if (!part.link && api.step(fresh, [i, j], 0.1)) return true;
      const all = hosts(), at = all.findIndex((h) => (part.link ? h.link === part.link : h.id === part.on)), next = all[(at + (i + j > 0 ? 1 : all.length - 1)) % all.length], line = !next.link && lineOf(next);
      return put(hang(line ? [line.x + line.ux * line.len / 2, line.y + line.uy * line.len / 2] : [next.x, next.y], part.r));
    },
    turn() { const part = find(fresh); if (part && glazing) return put(across(mod, part)); return part && !drawing ? put({ ...part, r: nextTurn(part) }) : false; },
    // Enter with a wall in the hand: the first one sets its start, and offers an end. True once it can be placed.
    enter() {
      const part = find(fresh);
      if (!drawing) return !!part;
      if (pen) return lengthOf(part) >= SHORTEST;
      pen = 1;
      const b = part.ahead || onto(floor, [part.x, part.y > 0 ? -99 : 99].map((v, k) => (k && floor.round ? Math.sign(v) * Math.sqrt(Math.max(0, floor.r ** 2 - part.x ** 2)) : v)));
      put({ ...part, ahead: null, x2: b[0], y2: b[1] });
      return false;
    },
    held() { const part = find(fresh); if (!part) return null; const { id, ahead, ...rest } = part; return drawing && (!pen || lengthOf(part) < SHORTEST) ? null : rest; },
    reset() { live = layout.structure; }
  };
  return api;
}
