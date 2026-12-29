// The soil cover of a module that stays put: sacks of local soil laid in courses round the hull, as thick as the engine's soil cover, with loose soil at their foot.
// They leave the two ends, the way out and every connector free.
import { BufferAttribute, BufferGeometry, Color, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { cutHoles } from './cut.js';
import { finish } from './finish.js';
import { isFine } from './models.js';
import { axisHeight, lengths, topOf } from './shell.js';

const LONG = 1.05, HIGH = 0.36, MOST = 0.44, LEAST = 0.18; // a sack: length, height of a course, how far it bulges (metres)
const DOOR = [1.25, 1.75], JOINT = [1.2, 1.35]; // half the width that stays free, and how far above the module's axis: at the way out, at a connector
const smooth = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const chance = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const lump = (x, z) => 0.5 * Math.sin(x * 1.7 + z * 1.1) + 0.3 * Math.sin(x * 3.7 + z * 3.1) + 0.2 * Math.sin(z * 6.3 + x * 5.7);

// A bent sheet of nu × nv cells. at(u, v) gives [x, y, z]; open(x, y, z) is true where a cell is left out.
function sheet(nu, nv, at, open = () => false) {
  const points = new Float32Array((nu + 1) * (nv + 1) * 3), index = [];
  for (let j = 0; j <= nv; j += 1) for (let i = 0; i <= nu; i += 1) points.set(at(i / nu, j / nv), (j * (nu + 1) + i) * 3);
  for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) if (!open(...at((i + 0.5) / nu, (j + 0.5) / nv))) { const a = j * (nu + 1) + i, b = a + nu + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(points, 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}
const solid = (shape, material) => { const out = new Mesh(shape, material); out.castShadow = out.receiveShadow = true; return out; };

// The outer half of one filled sack, 1 × 1 × 1: x along the course, y up the wall, z outwards.
const sacks = new Map();
function sackShape() {
  const fine = isFine();
  if (sacks.has(fine)) return sacks.get(fine);
  const nu = fine ? 9 : 5, nv = fine ? 5 : 3, uv = [], sack = sheet(nu, nv, (a, b) => {
    const u = a * 2 - 1, v = b * 2 - 1, round = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 9)) * Math.max(0, 1 - Math.abs(v) ** 4) ** 0.5, tied = 1 - 0.1 * Math.abs(u) ** 6;
    uv.push(a * LONG, b * HIGH);
    return [u * 0.54 * (1 - 0.03 * v * v), v * 0.56 * tied, round - 0.5];
  });
  sack.index.array.reverse(); // so that it faces outwards
  sack.computeVertexNormals();
  sack.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  sack.userData.keep = true;
  sacks.set(fine, sack);
  return sack;
}

// The cloth of the sacks: pale, and dusty with the soil of this site.
const cloths = new WeakMap(), PLAIN = 0.78; // PLAIN: darker, as the picture of the cloth would make it
function cloth(soil) {
  if (!cloths.has(soil)) {
    const made = new MeshStandardMaterial({ color: soil.color.clone().lerp(new Color('#D8D0C0'), 0.42).multiplyScalar(PLAIN), roughness: 0.95, envMapIntensity: 0.4 });
    made.userData.keep = true;
    cloths.set(soil, made);
  }
  const material = cloths.get(soil);
  if (!material.map && isFine()) { finish(material, 'sack'); if (material.map) { material.needsUpdate = true; material.color.multiplyScalar(1 / PLAIN); } } // the textures may arrive later
  return material;
}

// places: [{ at, along, out, long, tall, deep }]
function laid(places, soil) {
  const all = new InstancedMesh(sackShape(), cloth(soil), places.length), turn = new Matrix4(), up = new Vector3(), tilt = new Quaternion(), way = new Quaternion();
  places.forEach(({ at, along, out, long, tall, deep }, i) => {
    up.crossVectors(out, along);
    way.setFromRotationMatrix(turn.makeBasis(along, up, out)).multiply(tilt.setFromEuler(new Euler((chance(i, 1) - 0.5) * 0.16, (chance(i, 2) - 0.5) * 0.1, (chance(i, 3) - 0.5) * 0.09)));
    all.setMatrixAt(i, turn.compose(at, way, new Vector3(long * (0.97 + 0.06 * chance(i, 4)), tall * (1 + 0.1 * chance(i, 5)), deep * (0.9 + 0.25 * chance(i, 6)))));
    all.setColorAt(i, new Color().setScalar(0.84 + 0.26 * chance(i, 7)));
  });
  all.castShadow = all.receiveShadow = true;
  return all;
}

// Along the wall of a lying module, from the ground on one side over the top to the ground on the other. R: radius, H: height of the axis. Gives [across, up, direction outwards].
function arch(s, R, H) {
  const bow = Math.PI * R;
  if (s < H) return [-R, s, Math.PI];
  if (s > H + bow) return [R, H - (s - H - bow), 0];
  const a = Math.PI - (s - H) / R;
  return [Math.cos(a) * R, H + Math.sin(a) * R, a];
}

// clear(place): false for a sack that would cover a window.
function lyingCover(m, thick, gaps, soil, clear) {
  const H = axisHeight(m), { body, middle } = lengths(m), r = m.d / 2, R = r + Math.max(thick, LEAST), deep = Math.min(MOST, Math.max(LEAST, thick)), x0 = middle - body / 2 + 0.12, long = body - 0.24, out = new Group(), places = [];
  // Where a way out or a connector goes through the side: [place along the module, side, half width, top].
  const holes = gaps.map(({ angle, door, x }) => {
    const side = Math.sin(angle) > 0 ? -1 : 1, [half, above] = door ? DOOR : JOINT;
    return { x: door ? x : Math.cos(angle) / Math.max(0.05, Math.abs(Math.sin(angle))) * R, side, half: half / Math.max(0.5, Math.abs(Math.sin(angle))), top: H + above };
  }).filter((hole) => Math.abs(hole.x - middle) < body / 2 + hole.half);
  const isFree = (x, y, z, more = 0) => !holes.some((hole) => Math.sign(z) === hole.side && Math.abs(x - hole.x) < hole.half + more && y < hole.top + more * 0.4);
  const mid = R - deep / 2, path = H * 2 + Math.PI * mid, courses = Math.max(2, Math.round(path / HIGH)), tall = path / courses;
  for (let j = 0; j < courses; j += 1) {
    const [z, y, a] = arch((j + 0.5) * tall, mid, H), joints = [0]; // no two courses have their joints in the same places
    for (let at = LONG * (j % 2 ? 0.5 : 1) * (0.85 + 0.3 * chance(j, 11)), i = 0; at < long - LONG * 0.45; i += 1) { joints.push(at); at += LONG * (0.8 + 0.4 * chance(i, j + 20)); }
    joints.push(long);
    for (let i = 1; i < joints.length; i += 1) {
      const wide = joints[i] - joints[i - 1], x = x0 + joints[i] - wide / 2;
      if (isFree(x, y, z, wide * 0.4)) places.push({ at: new Vector3(x, y, z), along: new Vector3(1, 0, 0), out: new Vector3(0, Math.sin(a), Math.cos(a)), long: wide, tall, deep });
    }
  }
  out.add(laid(places.filter(clear), soil));
  // The fill behind the sacks: an outer and an inner skin and the two ends.
  const outer = R - deep * 0.32, inner = r + 0.02, full = (q) => H * 2 + Math.PI * q, open = (x, y, z) => !isFree(x, y, z), skin = (q, back) => (u, v) => { const [z, y] = arch((back ? 1 - v : v) * full(q), q, H); return [x0 + u * long, y, z]; };
  const end = (x, back) => (u, v) => { const [z, y] = arch((back ? 1 - v : v) * full(outer + (inner - outer) * u), outer + (inner - outer) * u, H); return [x, y, z]; };
  const nu = Math.max(8, Math.round(long / 0.35));
  [sheet(nu, 64, skin(outer, true), open), sheet(nu, 64, skin(inner, false), open), sheet(1, 48, end(x0, false)), sheet(1, 48, end(x0 + long, true))].forEach((shape) => out.add(solid(shape, soil)));
  // Loose soil at the foot of both walls, with a dip at each opening.
  [-1, 1].forEach((side) => out.add(solid(sheet(56, 8, (u, v) => {
    const x = x0 - 0.7 + u * (long + 1.4), ends = smooth(Math.min(u, 1 - u) * (long + 1.4) / 1.1), near = holes.filter((hole) => hole.side === side).reduce((k, hole) => k * smooth((Math.abs(x - hole.x) - hole.half + 0.1) / 0.9), 1), size = ends * near * (0.85 + 0.25 * lump(x, side * 5));
    const t = side > 0 ? v : 1 - v, wide2 = 1.25 * size + 0.02, high = 0.62 * size;
    return [x, Math.max(-0.04, high * (1 - t) ** 1.5 + 0.05 * lump(x * 2, t * 6) * size * (1 - t)) - 0.04, side * (R - 0.3 + t * (wide2 + 0.3))];
  }), soil)));
  return out;
}

// Round a module on its end: a round wall up to the top of the body, then rings over the cap. The way out is at +X.
function standingCover(m, thick, gaps, soil, clear) {
  const r = m.d / 2, R = r + Math.max(thick, LEAST), deep = Math.min(MOST, Math.max(LEAST, thick)), mid = R - deep / 2, { fore } = lengths(m), wall = topOf(m) - fore, H = axisHeight(m), places = [], out = new Group();
  const holes = gaps.map(({ angle, door }) => { const [half, above] = door ? DOOR : JOINT; return { a: angle, half: Math.asin(Math.min(0.9, half / R)), top: H + above }; });
  const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), isFree = (a, y, more = 0) => !holes.some((hole) => off(a, hole.a) < hole.half + more && y < hole.top + more * 2);
  const ring = (y, q, lean, tall, n, shift) => { for (let i = 0; i < n; i += 1) { const a = (i + shift) / n * Math.PI * 2; if (isFree(a, y, 0.36 / R)) places.push({ at: new Vector3(Math.cos(a) * q, y, -Math.sin(a) * q), along: new Vector3(-Math.sin(a), 0, -Math.cos(a)), out: new Vector3(Math.cos(a) * Math.cos(lean), Math.sin(lean), -Math.sin(a) * Math.cos(lean)), long: Math.PI * 2 * q / n, tall, deep }); } };
  const courses = Math.max(2, Math.round(wall / HIGH)), tall = wall / courses, round = Math.max(8, Math.round(Math.PI * 2 * mid / LONG));
  for (let j = 0; j < courses; j += 1) ring((j + 0.5) * tall, mid, 0, tall, round, j % 2 / 2 + chance(j, 11) * 0.3);
  const high = fore + Math.max(thick, LEAST) - deep / 2, rings = Math.max(3, Math.round((mid + high) * 0.8 / HIGH));
  for (let j = 0; j < rings; j += 1) { // over the cap; the last ring closes it
    const a = (j + 0.5) / rings * Math.PI / 2, q = mid * Math.cos(a), lean = Math.atan2(Math.sin(a) / high, Math.cos(a) / mid);
    ring(wall + high * Math.sin(a), q, lean, HIGH * 1.12, Math.max(3, Math.round(Math.PI * 2 * q / LONG)), j % 2 / 2);
  }
  out.add(laid(places.filter(clear), soil));
  const q = R - deep * 0.32, dome = fore + Math.max(thick, LEAST) - deep * 0.5, turned = (u) => u * Math.PI * 2, open = (x, y, z) => !isFree(Math.atan2(-z, x), y);
  out.add(solid(sheet(72, 30, (u, v) => { const a = turned(u); return [Math.cos(a) * q, (1 - v) * wall, -Math.sin(a) * q]; }, open), soil));
  out.add(solid(sheet(72, 12, (u, v) => { const a = turned(u), b = (1 - v) * Math.PI / 2; return [Math.cos(a) * Math.cos(b) * q, wall + dome * Math.sin(b), -Math.sin(a) * Math.cos(b) * q]; }), soil));
  out.add(solid(sheet(120, 8, (u, v) => {
    const a = turned(u), near = holes.reduce((k, hole) => k * smooth((off(a, hole.a) - hole.half + 0.03) / (0.9 / R)), 1), size = near * (0.85 + 0.25 * lump(Math.cos(a) * 5, Math.sin(a) * 5)), far = R - 0.3 + v * (1.5 * size + 0.32);
    return [Math.cos(a) * far, 0.7 * size * (1 - v) ** 1.5 - 0.04, -Math.sin(a) * far];
  }), soil));
  return out;
}

// Is a sack in the way of a window? spot: { at, long, tall }. hole: from windows.js, holesOf.
const shades = ({ at, long, tall }, hole) => { const p = at.clone().applyMatrix4(hole.back); return p.z > -0.3 && Math.abs(p.x) < hole.w / 2 + long * 0.42 && Math.abs(p.y) < hole.h / 2 + tall * 0.42; };

// cm: thickness. gaps: [{ angle (radians, on the plan, seen from the module), door, x (place of a way out along the module) }]. soil: the material of the ground. holes: windows, which stay clear.
export function heap(m, cm, gaps, soil, holes = []) {
  const out = (m.o === 'standing' ? standingCover : lyingCover)(m, cm / 100, gaps, soil, (place) => !holes.some((hole) => shades(place, hole)));
  cutHoles(out, holes); // the fill behind the sacks
  return out;
}
