// Every change to walls, doors and windows. Each one goes through edit(), so Undo works.
import * as E from '../../core/engine.js';
import { edit } from './edit.js';
import { heldAt, isWall, longWall, partKind, swings, turnedWall, withPart } from './walls.js';
import { across, isWindow, onEdge, settledIn, sizedWindow } from './windows.js';
import { MOST_PARTS, freshId } from './ways-edit.js';

const modOf = (layout, part) => layout.mods.find((m) => m.id === part.m);
const limit = (v, low, high) => +Math.max(low, Math.min(high, v)).toFixed(2);

// part: everything but its id. A door has `on` and `at`, or `link`. before(id) is called before the screen is drawn again. No room in the list: before(null).
export function addPart(app, { id: _, ...part }, before = () => {}) {
  edit(app, (layout) => {
    const full = layout.structure.length >= MOST_PARTS, id = full ? null : freshId(layout.structure);
    if (id) layout.structure.push({ id, ...part });
    before(id);
  });
}

const change = (app, id, fn) => edit(app, (layout) => { layout.structure = withPart(layout.structure, fn(layout.structure.find((p) => p.id === id), layout)); });

export const setPart = (app, part) => change(app, part.id, () => part);
// Another kind of wall in the same place, or another kind of door with its own usual size.
export const changeType = (app, id, t) => change(app, id, (p, layout) => (isWindow(p) ? settledIn(modOf(layout, p), { ...p, t, w: E.STRUCTURE[t].w, h: E.STRUCTURE[t].h }) : isWall(p) ? { ...p, t } : sized(layout, { ...p, t }, E.STRUCTURE[t].w, E.STRUCTURE[t].h)));

// A door never gets wider than its wall or taller than the deck.
export const tallest = (mod, t) => Math.min(E.STRUCTURE[t].high[1], E.wallHeight(mod));
function sized(layout, door, w, h) {
  const { low, high } = partKind(door), wall = layout.structure.find((p) => p.id === door.on), next = { ...door, w: limit(w, low[0], high[0]), h: limit(h, low[1], tallest(modOf(layout, door), door.t)) };
  return wall ? { ...next, at: heldAt(wall, door.at, next.w) } : next;
}
export const sizeDoor = (app, id, w, h) => change(app, id, (p, layout) => sized(layout, p, w, h));
export const placeDoor = (app, id, at) => change(app, id, (p, layout) => ({ ...p, at: heldAt(layout.structure.find((w) => w.id === p.on), at, p.w) }));
export const lengthen = (app, id, len) => change(app, id, (p, layout) => longWall(E.floorOf(modOf(layout, p)), p, len));

export const sizeWindow = (app, id, w, h) => change(app, id, (p, layout) => settledIn(modOf(layout, p), sizedWindow(p, w, h)));
// at: [x, y] on the floor plan. up: height of its middle above the floor, or nothing if it stays.
export const placeWindow = (app, id, at, up) => change(app, id, (p, layout) => ({ ...onEdge(modOf(layout, p), p, at, (v) => v), ...(up === undefined ? {} : { up: limit(up, 0.3, 2.4) }) }));

// A window goes to the other side of the module. A wall turns by a quarter. A door that swings goes through its four ways to open, a sliding one changes its side, and the others have only one way.
export const nextTurn = (door) => (swings(door) ? (door.link ? (door.r & 1) ^ 1 : (door.r + 1) % 4) : door.t === 'sliding' ? door.r ^ 1 : door.r);
export const turnPart = (app, id) => change(app, id, (p, layout) => (isWindow(p) ? across(modOf(layout, p), p) : isWall(p) ? turnedWall(E.floorOf(modOf(layout, p)), p) : { ...p, r: nextTurn(p) }));

// The kind of door at a connector: a key of E.STRUCTURE, or '' for an open doorway. before(id or null) as above.
export function setGate(app, m, link, t, before = () => {}) {
  edit(app, (layout) => {
    const old = layout.structure.find((p) => p.m === m && p.link === link);
    if (!t) { layout.structure = layout.structure.filter((p) => p !== old); before(null); return; }
    const kind = E.STRUCTURE[t], door = sized(layout, { id: old ? old.id : freshId(layout.structure), t, m, link, r: old ? old.r : 0 }, kind.w, kind.h);
    if (!old && layout.structure.length >= MOST_PARTS) { before(null); return; }
    layout.structure = old ? withPart(layout.structure, door) : [...layout.structure, door];
    before(door.id);
  });
}
export const gateDoor = (layout, m, link) => layout.structure.find((p) => p.m === m && p.link === link) || null;
