// The outer hull of a module as a shape: where its surface is, where the way out leaves it, and where connectors do. Only sums, so that the plans, the checks and the 3D picture agree. Drawn by js/three/shell.js.
// Metres, seen from the middle of the hull: x along the module (of a standing one: to its right), y to the left, z up. Angles as on the plan.
import * as E from '../../core/engine.js';

const RAD = Math.PI / 180;
const CAPS = { rigid: 0.225, inflatable: 0.33, telescopic: 0.2, airlock: 0.19 }; // depth of an end cap for each metre of diameter, as in the shell kits
export const capOf = (m) => Math.min((CAPS[m.type] || CAPS.rigid) * m.d, m.len * 0.3);
const lift = (m) => (m.mob ? 1.35 : 0.75);
// Height of the floor of a deck above the middle of the hull, as in the engine.
export const floorLevel = (m, dk) => (m.o === 'standing' ? 0.2 + dk * 2.7 - m.len / 2 : m.d >= 5.5 ? (dk * 0.4 - 0.36) * m.d : -0.34 * m.d);
// Height of the middle line of the connector to module o. Without o: of the way out.
const jointLevel = (m, o = m) => { const axis = (x) => x.d / 2 + lift(x); return Math.min(axis(m), axis(o)) - (m.o === 'standing' ? lift(m) + 0.1 + m.len / 2 : axis(m)); };

// Radius of the hull at a place on its axis, and the direction of its surface there: [radius, outwards from the axis, along the axis].
function profile(m, s) {
  const cap = capOf(m), body = m.len - 2 * cap, past = Math.abs(s) - body / 2, r = m.d / 2 * (m.type !== 'telescopic' ? 1 : s / body > 0.18 ? 0.88 : s / body < -0.18 ? 0.94 : 1); // the telescoping shell gets narrower
  if (past <= 0) return [r, 1, 0];
  if (past >= cap * 0.98) return null;
  const q = r * Math.sqrt(1 - (past / cap) ** 2), a = q / r ** 2, b = past / cap ** 2, long = Math.hypot(a, b);
  return [q, a / long, Math.sign(s) * b / long];
}
export const radiusAt = (m, s) => (profile(m, s) || [0])[0];
// Where a window sits: { at: [x, y, z], out: [x, y, z] (length 1) }, or null if the hull is not there. win: { dk, up, x, y } with x, y on the edge of the floor.
export function hullSpot(m, win) {
  const z = floorLevel(m, win.dk) + win.up, upright = m.o === 'standing', now = profile(m, upright ? z : win.x);
  if (!now) return null;
  const [r, side, along] = now;
  if (upright) { const a = Math.atan2(win.y, win.x), c = Math.cos(a), s = Math.sin(a); return { at: [r * c, r * s, z], out: [side * c, side * s, along] }; }
  if (Math.abs(z) > r * 0.92) return null;
  const y = (win.y < 0 ? -1 : 1) * Math.sqrt(r * r - z * z);
  return { at: [win.x, y, z], out: [along, side * y / r, side * z / r] };
}

// Directions, in degrees and seen from the module itself, in which its connectors leave. i: its place in layout.mods. links: [place, place, kind].
export const linkAngles = ({ mods, links }, i) => links.filter(([a, b]) => a === i || b === i).map(([a, b]) => {
  const m = mods[i], o = mods[a === i ? b : a];
  return Math.atan2(o.y - m.y, o.x - m.x) / RAD - m.a;
});
const gap = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
// Which way a module's way out points (degrees, seen from the module): away from connectors, and to the sunny front if it can.
export function doorAngle(layout, i) {
  const m = layout.mods[i], busy = linkAngles(layout, i), choices = m.o === 'standing' ? [0, 90, 180, 270] : m.type === 'airlock' ? [0, 180] : [90, 270];
  const cost = (a) => (busy.some((b) => gap(a, b) < 50) ? 10 : 0) + gap(a + m.a, 270) / 180;
  return choices.reduce((best, a) => (cost(a) < cost(best) - 1e-6 ? a : best));
}
export const OUT_AT = 0.3; // of its length: where the way out leaves a lying module

// The engine gives connectors as places in the list; a design under change has module ids.
const byPlace = (layout) => { const at = (id) => layout.mods.findIndex((m) => m.id === id); return { mods: layout.mods, links: layout.links.map((l) => (Array.isArray(l) ? l : [at(l.a), at(l.b), l.t])) }; };
const exitsOf = (layout) => layout.hatches || layout.mods.map((m, i) => (m.hatch ? i : -1)).filter((i) => i >= 0);

// The doorway to the way out, in the shape of a connector's doorway (walls.js, gatesOf): { id: 'out', m, dk, x, y, ux, uy }, or null.
export function outsideDoor(layout, mod) {
  const floor = E.floorOf(mod), plain = byPlace(layout), i = plain.mods.findIndex((m) => m.id === mod.id);
  if (!floor.decks || !exitsOf(layout).includes(i)) return null;
  const a = doorAngle(plain, i) * RAD, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), level = jointLevel(mod) - 0.8;
  let dk = 0;
  while (dk + 1 < floor.decks && floorLevel(mod, dk + 1) <= level) dk += 1;
  const at = floor.round ? { x: c * floor.r, y: s * floor.r } : { x: +Math.min(mod.len * OUT_AT, floor.L / 2 - 0.55).toFixed(2), y: s * floor.W / 2 };
  return { id: 'out', m: mod.id, dk, ...at, ux: -s, uy: c };
}

// The round openings in the side of a hull: [{ kind: 'link' or 'out', from: [x, y, z], way: [x, y] (level), r }].
export function openingsIn(layout, mod) {
  const plain = byPlace(layout), i = plain.mods.findIndex((m) => m.id === mod.id), list = plain.links.filter(([a, b]) => a === i || b === i).map(([a, b]) => {
    const o = plain.mods[a === i ? b : a], t = Math.atan2(o.y - mod.y, o.x - mod.x) - mod.a * RAD;
    return { kind: 'link', from: [0, 0, jointLevel(mod, o)], way: [Math.cos(t), Math.sin(t)], r: 1.1 };
  });
  if (exitsOf(layout).includes(i) && mod.type !== 'airlock') { const t = doorAngle(plain, i) * RAD; list.push({ kind: 'out', from: [mod.o === 'standing' ? 0 : mod.len * OUT_AT, 0, jointLevel(mod)], way: [Math.cos(t), Math.sin(t)], r: 1.3 }); }
  return list;
}
