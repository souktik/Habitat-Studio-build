// Ladder, stair and elevator in 3D, and the guard rail round their openings. Metres; the origin is the middle of the opening on the floor that they start from.
import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAINT, mesh, reach } from './parts.js';
import { climber, person } from './person.js';
import { RAIL, guard } from '../studio/ways.js';

const TREAD = 0.2, RUNG = 0.28, OVER = 0.95; // height of a step, from rung to rung, and how far rails reach over the upper floor
const slab = (w, h, d, x, y, z) => new BoxGeometry(w, h, d).translate(x, y, z);
const rod = (a, b, r = 0.025) => { const one = reach(mesh(new CylinderGeometry(r, r, 1, 10), PAINT.steel), new Vector3(...a), new Vector3(...b)); one.updateMatrix(); return one.geometry.applyMatrix4(one.matrix); };
const steps = (rise) => Math.max(8, Math.round(rise / TREAD));

// Several shapes in one paint are one thing to draw.
function joined(out, parts, material) {
  if (!parts.length) return;
  out.add(mesh(mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g))), material));
  parts.forEach((g) => g.dispose());
}

function ladder({ w, h }, rise) {
  const at = -w / 2 + 0.12, half = Math.min(h / 2 - 0.08, 0.24), steel = [-1, 1].map((k) => slab(0.06, rise + OVER, 0.04, at, (rise + OVER) / 2, k * half));
  for (let y = RUNG; y < rise + 0.05; y += RUNG) steel.push(slab(0.07, 0.03, 2 * half, at, y, 0));
  return { steel };
}

function stair({ w, h }, rise) {
  const n = steps(rise), steel = [], white = [], rail = [], side = h / 2 - 0.05, go = w / n;
  for (let i = 0; i < n; i += 1) white.push(slab(go + 0.03, 0.04, 2 * side - 0.04, w / 2 - (i + 0.5) * go, (i + 1) * rise / n - 0.02, 0));
  [-1, 1].forEach((k) => {
    const z = k * side, foot = w / 2 - go * 0.5, head = -w / 2 + 0.05, up = (x) => rise * (w / 2 - x) / w;
    for (const drop of [0.04, 0.16]) steel.push(rod([w / 2, 0.02, z], [head, up(head) - drop, z], 0.03));
    rail.push(rod([foot, up(foot) + 0.9, z], [head, up(head) + 0.9, z]), ...[foot, (foot + head) / 2, head].map((x) => rod([x, up(x) - 0.05, z], [x, up(x) + 0.9, z], 0.018)));
  });
  return { steel, white, rail };
}

// It starts and arrives on the side y > 0 (-Z here), once round.
function spiral({ w }, rise) {
  const n = steps(rise), r = w / 2 - 0.05, steel = [rod([0, 0, 0], [0, rise + OVER, 0], 0.07)], white = [], at = (k) => Math.PI / 2 + 2 * Math.PI * k, line = [];
  for (let i = 0; i < n; i += 1) {
    const a = at((i + 0.5) / n), y = (i + 1) * rise / n - 0.02, wide = 2 * r * Math.tan(Math.PI / n);
    white.push(slab(r * 0.52, 0.04, wide, r * 0.74, 0, 0).rotateY(a).translate(0, y, 0), slab(r * 0.46, 0.04, wide * 0.5, r * 0.26, 0, 0).rotateY(a).translate(0, y, 0));
    if (i > 0 && i < n - 1) { const p = [Math.cos(a) * r, y, -Math.sin(a) * r], q = [p[0], y + 0.9, p[2]]; line.push(new Vector3(...q)); if (i % 2) steel.push(rod(p, q, 0.015)); }
  }
  return { steel, white, rail: [new TubeGeometry(new CatmullRomCurve3(line), 64, 0.025, 8)] };
}

const PLATFORM = 0.12;
function lift({ w, h }, rise, at) {
  const x = -w / 2 + 0.08, steel = [-1, 1].map((k) => slab(0.09, rise + 1.6, 0.09, x, (rise + 1.6) / 2, k * (h / 2 - 0.12))), rail = [];
  steel.push(slab(0.1, 0.1, h - 0.24, x, rise + 1.55, 0));
  const a = w / 2 - 0.08, b = h / 2 - 0.08, y = at + PLATFORM;
  [[-a + 0.1, b], [a, b], [a, -b], [-a + 0.1, -b]].forEach(([px, pz]) => rail.push(rod([px, y, pz], [px, y + 1, pz], 0.02)));
  for (const up of [0.5, 1]) rail.push(rod([a, y + up, b], [a, y + up, -b], 0.02), rod([-a + 0.1, y + up, b], [a, y + up, b], 0.02));
  return { steel, white: [slab(w - 0.06, PLATFORM, h - 0.06, 0, at + PLATFORM / 2, 0), slab(0.12, 0.5, h - 0.3, x + 0.08, at + 0.3, 0)], rail };
}

// The way itself, from its lower floor (y = 0) up through `rise` metres. rider: with a person on it, half way up.
export function wayBody(part, rise, rider) {
  const out = new Group(), at = rider ? rise * 0.42 : 0, made = { ladder, stair, spiral, lift }[part.t](part, rise, at);
  joined(out, made.steel, PAINT.steel);
  joined(out, made.white || [], PAINT.white);
  joined(out, made.rail || [], PAINT.rail);
  if (rider) out.add(riding(part, rise, at));
  return turned(out, part);
}
function riding({ t, w, h }, rise, at) {
  const someone = t === 'lift' ? person() : climber(t === 'ladder');
  if (t === 'ladder') { someone.position.set(-w / 2 + 0.5, Math.floor(at / RUNG) * RUNG - 0.02, 0); return someone; }
  if (t === 'lift') { someone.position.set(0.1, at + PLATFORM, 0); someone.rotation.y = Math.PI / 2; return someone; }
  const n = steps(rise), i = Math.floor(n * 0.4);
  if (t === 'stair') { someone.position.set(w / 2 - (i + 0.35) * w / n, (i + 1) * rise / n, 0); return someone; }
  const a = Math.PI / 2 + 2 * Math.PI * (i + 0.35) / n, far = w / 2 * 0.62;
  someone.position.set(Math.cos(a) * far, (i + 1) * rise / n, -Math.sin(a) * far);
  someone.rotation.y = a - Math.PI / 2; // along the steps
  return someone;
}
const turned = (node, { x, y, r }) => { node.position.set(x, 0, -y); node.rotation.y = r * Math.PI / 2; return node; };

// The guard rail on an upper floor. The gate is drawn in another colour.
export function guardRail(part) {
  const out = new Group(), { rail, gate } = guard(part), white = [], yellow = [];
  const fence = (points, into, r) => points.slice(1).forEach(([x, y], i) => {
    const [px, py] = points[i], long = Math.hypot(x - px, y - py);
    if (long < 0.02) return;
    for (const up of [RAIL, RAIL * 0.55]) into.push(rod([px, up, -py], [x, up, -y], r));
    into.push(slab(long, 0.1, 0.02, 0, 0, 0).rotateY(Math.atan2(y - py, x - px)).translate((x + px) / 2, 0.05, -(y + py) / 2)); // a board, so that nothing rolls into the opening
    const n = Math.max(1, Math.round(long / 0.8));
    for (let k = 0; k <= n; k += 1) { const at = [px + (x - px) * k / n, py + (y - py) * k / n]; if (part.t !== 'spiral' || i % 4 === 0) into.push(rod([at[0], 0, -at[1]], [at[0], RAIL, -at[1]], 0.02)); }
  });
  rail.forEach((points) => fence(points, white, 0.024));
  if (gate) fence(gate, yellow, 0.024);
  joined(out, white, PAINT.dark);
  joined(out, yellow, PAINT.rail);
  return turned(out, part);
}
