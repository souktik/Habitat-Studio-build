// Windows that were placed under Interior, in 3D: the opening through the hull and the soil on it, its lining, frame and glass. The same window stands in the picture of a deck.
import { BackSide, Euler, ExtrudeGeometry, Group, Matrix4, MeshStandardMaterial, Path, Quaternion, Shape, ShapeGeometry, Vector3 } from 'three';
import { cutHoles } from './cut.js';
import { PAINT, mesh, turned } from './parts.js';
import { hullSpot, radiusAt } from '../studio/hull.js';
import { edgeFrame, settledIn } from '../studio/windows.js';

const paint = (more) => { const m = new MeshStandardMaterial(more); m.userData.keep = true; return m; };
const GLASS = paint({ name: 'glass', color: '#A9D3F0', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.3, depthWrite: false });
const LINING = paint({ name: 'lining', color: '#E9E4DA', roughness: 0.9, side: BackSide, emissive: '#FFE3B8', emissiveIntensity: 0.35 }); // the wall inside, in lamp light
const IN = 0.965; // radius of that wall beside the hull

// The outline of a window, `more` metres larger all round.
function outline(Kind, { w, h, round }, more = 0) {
  const s = new Kind(), a = w / 2 + more, b = h / 2 + more, r = Math.min(a, b) * 0.25;
  if (round) { s.absarc(0, 0, a, 0, 2 * Math.PI, false); return s; }
  s.moveTo(-a + r, -b).lineTo(a - r, -b).quadraticCurveTo(a, -b, a, -b + r).lineTo(a, b - r).quadraticCurveTo(a, b, a - r, b).lineTo(-a + r, b).quadraticCurveTo(-a, b, -a, b - r).lineTo(-a, -b + r).quadraticCurveTo(-a, -b, -a + r, -b);
  return s;
}
// A ring round the window from z0 to z1. out and inner: how much larger than the window its two edges are.
function ring(size, inner, out, z0, z1, material) {
  const s = outline(Shape, size, out);
  s.holes.push(outline(Path, size, inner));
  return mesh(new ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 32 }), material, 0, 0, z0);
}

// One window: X along the wall, Y up, Z outwards, the hull at 0. inner and outer: how far its lining reaches into the room and out.
export function windowNode({ t, w, h }, inner, outer) {
  const size = { w, h, round: t === 'round' }, out = new Group(), rim = size.round ? 0.012 : 0.03; // corners of a rectangular one are cut square and hidden by the frame
  out.add(ring(size, -0.035, rim, -inner, outer, PAINT.steel), ring(size, -0.035, 0.07, outer - 0.05, outer, PAINT.white), ring(size, -0.035, 0.055, -inner, 0.035 - inner, PAINT.white));
  [-0.02, 0.03].forEach((z) => { const pane = mesh(new ShapeGeometry(outline(Shape, size, -0.03), 32), GLASS, 0, 0, z); pane.castShadow = false; out.add(pane); });
  return out;
}

// How far it is from the hull to the outside of the soil in the direction of the window.
function through(m, { at, out }, soil) {
  const R = m.d / 2 + Math.max(soil, 0.18), side = m.o === 'standing' ? Math.hypot(at[0], at[1]) : Math.abs(at[1]), way = m.o === 'standing' ? Math.hypot(out[0], out[1]) : Math.abs(out[1]);
  if (m.o !== 'standing' && at[2] > 0) return R - Math.hypot(at[1], at[2]);
  return Math.min(1.6, (R - side) / Math.max(0.3, way));
}

// The windows of a module as holes: { win, matrix (from the hole to the module, as the shell stands), back, w, h, round, inner, outer }. wins: { list, turn (radians that the shell is turned against the plan), soil (metres on it, or 0) }. middle: height of the middle of the hull.
export function holesAt(m, { list, turn, soil }, middle) {
  const home = new Matrix4().makeRotationFromEuler(new Euler(0, -turn, 0)).setPosition(0, middle, 0);
  return list.map((win) => {
    const spot = hullSpot(m, settledIn(m, win));
    if (!spot) return null;
    const [x, y, z] = spot.at, z3 = new Vector3(spot.out[0], spot.out[2], -spot.out[1]), x3 = new Vector3(0, 1, 0).cross(z3).normalize(), y3 = z3.clone().cross(x3), wide = win.w, r = m.d / 2, bow = (v) => v * v / 8 / r;
    const matrix = home.clone().multiply(new Matrix4().makeBasis(x3, y3, z3).setPosition(x, z, -y));
    return { win, matrix, back: matrix.clone().invert(), w: wide, h: win.h, round: win.t === 'round', inner: r * (1 - IN) + 0.06 + bow(m.o === 'standing' ? wide : win.h), outer: 0.04 + 0.012 * m.d + (soil ? through(m, spot, soil) : 0) };
  }).filter(Boolean);
}

// The hull with its windows: cut through, with the wall of the room behind it.
export function addWindows(shell, m, holes, middle) {
  const n = 40, points = Array.from({ length: n + 1 }, (_, i) => { const s = (i / n - 0.5) * m.len * 0.985; return [s, Math.max(0.01, radiusAt(m, s) * IN)]; }), room = turned(points, LINING, 64), out = new Group().add(...[...shell.children]);
  room.castShadow = room.receiveShadow = false;
  if (m.o === 'standing') room.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), new Vector3(0, 1, 0)));
  room.position.y = middle;
  out.add(room);
  cutHoles(out, holes);
  holes.forEach((hole) => { const node = windowNode(hole.win, hole.inner, hole.outer); node.applyMatrix4(hole.matrix); out.add(node); });
  return out;
}

// The windows of one deck, for a picture of it with its roof off: straight walls, so each one stands upright in the wall. mod, list: the module and the windows of this deck. thick: of that wall.
export function deckHoles(mod, list, thick) {
  return list.map((win) => {
    const { x, y, ux, uy } = edgeFrame(mod, win), z3 = new Vector3(uy, 0, ux), matrix = new Matrix4().makeBasis(new Vector3(-ux, 0, uy), new Vector3(0, 1, 0), z3).setPosition(x + uy * thick / 2, win.up, -(y - ux * thick / 2));
    return { win, matrix, back: matrix.clone().invert(), w: win.w, h: win.h, round: win.t === 'round', outer: thick, x, y, ux, uy, top: win.up + win.h / 2 };
  });
}
export function deckWindow(hole, thick) { const out = new Group().add(windowNode(hole.win, thick / 2 + 0.05, thick / 2 + 0.06)); out.applyMatrix4(hole.matrix); return out; }
