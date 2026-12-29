// Walls inside a deck, their doors and the doorways of connectors, in 3D. Each one is a group with the key of its part. A door has userData.swing(k), which opens it: 0 is closed, 1 is open.
// Along a wall is +X here, its left side is -Z. Up to the height of the hull's low wall it is solid, and above that see-through, so that the deck can be looked into.
import * as E from '../../core/engine.js';
import { BoxGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, MeshStandardMaterial, PlaneGeometry, Shape, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAINT, mesh } from './parts.js';
import { deckHoles, deckWindow } from './windows.js';
import { isWindow } from '../studio/windows.js';
import { frameOf, hingeOf, isDoor, isWall, lineOf, sideOf } from '../studio/walls.js';

export const HULL = 0.08; // metres: thickness of the hull in the picture of a deck
const LOW = 1.2, MOST = 2.1, OPEN = 100 * Math.PI / 180; // metres: solid up to here, and the highest that a wall is drawn with the roof off
const paint = (color, roughness, more) => { const m = new MeshStandardMaterial({ color, roughness, side: DoubleSide, ...more }); m.userData.keep = true; return m; };
const glass = (color, opacity) => paint(color, 0.5, { transparent: true, opacity, depthWrite: false });
const LOOK = {
  panel: { low: paint('#EDEFF1', 0.6), high: glass('#DDE4EA', 0.35), seam: PAINT.steel },
  fabric: { low: paint('#CDB99A', 0.95), high: glass('#CDB99A', 0.4), seam: paint('#8E7A5C', 0.9) },
  waterwall: { low: paint('#4E9BD6', 0.15, { transparent: true, opacity: 0.72 }), high: glass('#6DB4E8', 0.42), seam: PAINT.white }
};
const DOOR = { metal: paint('#8FA3B8', 0.45, { metalness: 0.35 }), slide: paint('#6E8FB5', 0.5), hatch: paint('#D7DBDF', 0.4, { metalness: 0.3 }), cloth: paint('#C7A98A', 0.95), curtain: paint('#7E9C8C', 0.95), zip: paint('#3B4250', 0.6), glass: glass('#BFE0F5', 0.55) };

const slab = (w, h, d, x, y, z) => new BoxGeometry(w, h, d).translate(x, y, z);
function join(out, parts, material) {
  const real = parts.filter(Boolean);
  if (!real.length) return null;
  const one = mesh(mergeGeometries(real.map((g) => (g.index ? g.toNonIndexed() : g))), material);
  real.forEach((g) => g.dispose());
  if (material.transparent) one.castShadow = false;
  out.add(one);
  return one;
}
// Cloth with folds, from x0 to x1 and from y0 to y1.
function folds(x0, x1, y0, y1, deep, every = 0.16) {
  const w = x1 - x0, n = Math.max(6, Math.round(w / every) * 6), g = new PlaneGeometry(w, y1 - y0, n, 1).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) p.setZ(i, Math.sin((p.getX(i) - x0) / every * 2 * Math.PI) * deep);
  g.computeVertexNormals();
  return g;
}

const placed = (node, x, y, ux, uy) => { node.position.set(x, 0, -y); node.rotation.y = Math.atan2(uy, ux); return node; };

// doors: the ones in this wall. tall: how high it is drawn. whole: solid all the way up, for the section cut.
function wall(part, doors, tall, whole) {
  const out = new Group(), { x, y, ux, uy, len, thick } = lineOf(part), look = LOOK[part.t], low = [], high = [], seams = [], split = whole ? tall : Math.min(LOW, tall);
  const cuts = doors.map((d) => [Math.max(0, d.at - d.w / 2), Math.min(len, d.at + d.w / 2), Math.min(d.h, tall)]).sort((a, b) => a[0] - b[0]);
  const block = (a, b, from, to, list) => { if (b - a < 0.01 || to - from < 0.01) return; list.push(part.t === 'fabric' ? folds(a, b, from, to, 0.02) : slab(b - a, to - from, thick, (a + b) / 2, (from + to) / 2, 0)); };
  const run = (a, b, from) => { if (from < split) block(a, b, from, split, low); block(a, b, Math.max(from, split), tall, high); };
  const post = (at, from = 0, to = tall) => seams.push(slab(0.035, to - from, thick + 0.025, Math.max(0.018, Math.min(len - 0.018, at)), (from + to) / 2, 0));
  let at = 0;
  const stretch = (a, b) => { run(a, b, 0); const n = Math.max(1, Math.round((b - a) / (part.t === 'fabric' ? 1.6 : 0.8))); if (b - a > 0.05) for (let i = 0; i <= n; i += 1) post(a + (b - a) * i / n); };
  cuts.forEach(([a, b, top]) => { stretch(at, a); run(a, b, top); at = Math.max(at, b); });
  stretch(at, len);
  seams.push(slab(len, 0.04, thick + 0.03, len / 2, tall - 0.02, 0));
  if (part.t === 'waterwall') { let from = 0; [...cuts, [len, len]].forEach(([a, b]) => { if (a - from > 0.05) for (let k = 0.4; k < tall - 0.1; k += 0.4) seams.push(slab(a - from, 0.02, thick + 0.012, (from + a) / 2, k, 0)); from = Math.max(from, b); }); }
  join(out, low, look.low);
  join(out, high, whole ? look.low : look.high);
  join(out, seams, look.seam);
  return placed(out, x, y, ux, uy);
}

// A box with rounded corners, standing: w wide, h high, d deep, its lower middle at the origin.
function rounded(w, h, d, r) {
  const s = new Shape(), a = w / 2;
  s.moveTo(-a + r, 0).lineTo(a - r, 0).quadraticCurveTo(a, 0, a, r).lineTo(a, h - r).quadraticCurveTo(a, h, a - r, h).lineTo(-a + r, h).quadraticCurveTo(-a, h, -a, h - r).lineTo(-a, r).quadraticCurveTo(-a, 0, -a + r, 0);
  return new ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -d / 2);
}

function surround(out, w, h, deep, material, wide = 0.06) { join(out, [-1, 1].map((k) => slab(wide, h + wide, deep, k * (w / 2 + wide / 2 - 0.01), (h + wide) / 2, 0)).concat(slab(w, wide, deep, 0, h + wide / 2, 0)), material); }

// The leaves: each makes its door in `out` and returns what swing(k) does. k: the side of the hinge along the wall, q: the side it opens to (1 is left, so -Z).
const LEAVES = {
  hinged(out, { w, h }, half, k, q) {
    const leaf = new Group(), body = new Group();
    leaf.position.set(k * w / 2, 0, -q * half);
    body.position.x = -k * w / 2;
    join(body, [slab(w - 0.03, h - 0.03, 0.045, 0, h / 2, 0)], DOOR.metal);
    join(body, [-1, 1].flatMap((s) => [slab(0.12, 0.025, 0.03, -k * (w / 2 - 0.14), h * 0.5, s * 0.06), slab(0.03, 0.03, 0.05, -k * (w / 2 - 0.09), h * 0.5, s * 0.04)]).concat([0.2, 0.8].map((v) => slab(0.05, 0.12, 0.07, k * (w / 2 - 0.02), h * v, 0))), PAINT.dark);
    join(body, [slab(w * 0.32, h * 0.2, 0.05, 0, h * 0.76, 0)], DOOR.glass);
    leaf.add(body);
    out.add(leaf);
    surround(out, w, h, 2 * half + 0.03, PAINT.steel);
    return (v) => { leaf.rotation.y = -q * k * v * OPEN; };
  },
  hatch(out, { w, h }, half, k, q) {
    const leaf = new Group(), body = new Group(), side = -q * 0.07;
    leaf.position.set(k * w / 2, 0, -q * (half + 0.02));
    body.position.x = -k * w / 2;
    join(body, [rounded(w - 0.02, h - 0.04, 0.09, 0.16).translate(0, 0.02, 0)], DOOR.hatch);
    join(body, [-1, 1].flatMap((s) => [slab(0.05, h * 0.7, 0.03, s * w * 0.28, h / 2, side * 0.8)]).concat([0.25, 0.75].map((v) => slab(0.14, 0.1, 0.12, k * (w / 2 - 0.05), h * v, 0))), PAINT.dark);
    join(body, [new TorusGeometry(0.16, 0.018, 8, 28).translate(0, h / 2, side * 1.9), ...[0, 1, 2].map((i) => slab(0.31, 0.02, 0.02, 0, 0, 0).rotateZ(i * Math.PI / 3).translate(0, h / 2, side * 1.9)), new CylinderGeometry(0.025, 0.025, 0.12, 10).rotateX(Math.PI / 2).translate(0, h / 2, side * 1.3)], PAINT.rail);
    leaf.add(body);
    out.add(leaf);
    surround(out, w, h, 2 * half + 0.12, PAINT.dark, 0.09);
    return (v) => { leaf.rotation.y = -q * k * v * OPEN; };
  },
  sliding(out, { w, h }, half, k, q) {
    const leaf = new Group(), z = -q * (half + 0.045);
    join(leaf, [slab(w + 0.06, h, 0.04, 0, h / 2 + 0.01, 0)], DOOR.slide);
    join(leaf, [-1, 1].map((s) => slab(0.03, 0.35, 0.03, -k * (w / 2 - 0.1), h * 0.5, s * 0.03)), PAINT.dark);
    join(leaf, [slab(w * 0.4, h * 0.16, 0.045, 0, h * 0.78, 0)], DOOR.glass);
    leaf.position.z = z;
    out.add(leaf);
    join(out, [slab(2 * w + 0.08, 0.06, 0.07, k * w / 2, h + 0.05, z), slab(2 * w + 0.08, 0.012, 0.05, k * w / 2, 0.012, z)], PAINT.dark);
    surround(out, w, h, 2 * half + 0.02, PAINT.steel, 0.04);
    return (v) => { leaf.position.x = k * v * w * 0.96; };
  },
  zip(out, { w, h }, half) {
    const sides = [-1, 1].map((s) => {
      const one = new Group(), a = s > 0 ? -w / 2 : 0;
      one.position.x = s * w / 2;
      join(one, [folds(a, a + w / 2, 0.03, h, 0.012, 0.22)], DOOR.cloth);
      join(one, [slab(0.02, h - 0.03, 0.035, -s * (w / 2 - 0.01), h / 2, 0)], DOOR.zip);
      out.add(one);
      return one;
    }), pull = mesh(new BoxGeometry(0.05, 0.08, 0.06), PAINT.rail, 0, 0.12, 0);
    out.add(pull);
    surround(out, w, h, 2 * half + 0.03, DOOR.cloth, 0.05);
    return (v) => { sides.forEach((one) => { one.scale.x = 1 - v * 0.82; }); pull.position.set(-v * w * 0.41, 0.12 + (h - 0.3) * Math.min(1, v * 2), 0); };
  },
  curtain(out, { w, h }, half, k) {
    const cloth = new Group();
    cloth.position.x = k * w / 2;
    join(cloth, [folds(k > 0 ? -w : 0, k > 0 ? 0 : w, 0.05, h - 0.04, 0.035, 0.13)], DOOR.curtain);
    out.add(cloth);
    join(out, [new CylinderGeometry(0.016, 0.016, w + 0.1, 10).rotateZ(Math.PI / 2).translate(0, h - 0.03, 0)], PAINT.steel);
    surround(out, w, h, 2 * half + 0.02, PAINT.steel, 0.03);
    return (v) => { cloth.scale.x = 1 - v * 0.78; };
  }
};

// door: null for an open doorway. frame: { x, y, ux, uy, thick }.
function doorway(door, frame, isOpen) {
  const out = new Group(), half = Math.max(0.03, frame.thick / 2);
  if (door) {
    const swing = LEAVES[door.t](out, door, half, hingeOf(door), sideOf(door));
    swing(isOpen ? 1 : 0);
    out.userData.swing = swing;
  } else surround(out, 0.9, 2, 0.12, PAINT.steel);
  return placed(out, frame.x, frame.y, frame.ux, frame.uy);
}
export const gateWidth = (gate, built) => (built.find((p) => p.link === gate.link) || { w: 0.9 }).w;

// gates: the doorways of connectors on this deck. built: its walls, doors and windows. open: ids of the doors that stand open. whole: for the section cut. Returns the groups.
export function builtNodes({ mod, gates = [], built = [], open }, whole) {
  const high = E.wallHeight(mod), tall = whole ? high : Math.min(high, MOST), isOpen = (id) => !!open && open.has(id), named = (node, key) => { Object.assign(node.userData, { key, built: true }); return node; };
  return [
    ...built.filter(isWall).map((w) => named(wall(w, built.filter((d) => d.on === w.id), tall, whole), w.id)),
    ...built.filter((d) => isDoor(d) && !d.link).map((d) => { const host = built.find((w) => w.id === d.on); return host && named(doorway(d, frameOf(d, host), isOpen(d.id)), d.id); }).filter(Boolean),
    ...gates.map((g) => { const door = built.find((p) => p.link === g.link) || null; return named(doorway(door, { ...g, thick: 0.1 }, door && isOpen(door.id)), door ? door.id : g.id); }),
    ...(whole ? [] : deckHoles(mod, built.filter(isWindow), HULL).map((hole) => named(deckWindow(hole, HULL), hole.win.id))) // in the section cut the hull itself has them
  ];
}
export function dropNodes(nodes) {
  nodes.forEach((node) => { node.traverse((x) => { if (x.isMesh && !x.geometry.userData.keep) x.geometry.dispose(); }); node.removeFromParent(); });
}
