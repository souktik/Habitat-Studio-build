// One deck of a module with its roof off: the floor, low see-through walls, the int_ models where the plan has them, and one name per kind.
// The engine's x goes right and its y goes away, so y becomes -Z here, and the picture lies the same way round as the floor plan.
import * as E from '../../core/engine.js';
import { Box3, BoxGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight, MeshStandardMaterial, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, model } from './models.js';
import { mesh } from './parts.js';
import { person } from './person.js';
import { plate } from './plate.js';
import { cutHoles } from './cut.js';
import { HULL as THICK, builtNodes, dropNodes, gateWidth } from './walls.js';
import { deckHoles } from './windows.js';
import { guardRail, wayBody } from './ways.js';
import { kindOf, modelOf } from '../library/units.js';
import { isUsual, rectOf, sizeOf } from '../studio/sizes.js';
import { buildStack } from './decks.js';
import { wallZones } from '../studio/walls.js';
import { isWindow } from '../studio/windows.js';
import { asItem, fromItem, landing, openingOf, topDeck } from '../studio/ways.js';
import { reflections } from './world.js';

const WALL = 1.2, TALL = 2.1; // metres. TALL: the most a fitting may measure
const STRETCH = 1.25; // a bed or a rack that is drawn larger than this looks wrong
export const DECK_FRAME = { around: -90, up: 50, least: 5, rise: 0.06, near: 0.1, far: 200, min: 3, max: 45 };

const paint = (color, roughness, more) => { const m = new MeshStandardMaterial({ color, roughness, ...more }); m.userData.keep = true; return m; };
const PAINT = {
  floor: paint('#4A5570', 0.85), line: paint('#66728F', 0.85), aisle: paint('#7F8CAD', 0.8), edge: paint('#D0E3FF', 0.5),
  wall: paint('#B4C4E2', 0.4, { transparent: true, opacity: 0.2, side: DoubleSide, depthWrite: false }),
  // The same for the light screen of Interior. The build film keeps the dark ones above.
  light: { floor: paint('#B9C6D2', 0.9), line: paint('#98A9B8', 0.9), aisle: paint('#8FB4E3', 0.8), edge: paint('#4A5D70', 0.5), wall: paint('#8FA6BC', 0.4, { transparent: true, opacity: 0.18, side: DoubleSide, depthWrite: false }) }
};

// Plain bright room light: one lamp with shadows, and soft light from everywhere.
const ROOM = { sun: [125, 58], light: ['#FFF6E8', 2.6], room: ['#8FA0C4', '#8FA0C4', 5], floor: '#4A5168', earth: [0, 90] };
function makeRoom(renderer) {
  const group = new Group(), lamp = new DirectionalLight(...ROOM.light);
  lamp.castShadow = true;
  lamp.shadow.radius = 3;
  lamp.shadow.bias = -0.0004;
  lamp.shadow.normalBias = 0.02;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.position.set(-0.35, 0.85, 0.4);
  group.add(lamp, lamp.target, new HemisphereLight('#DCE6FF', '#4A5168', 0.9));
  return {
    group, soil: null, fog: null, background: new Color('#DCE6EE'), environment: reflections(renderer, ROOM),
    fit(reach) {
      const half = reach + 1;
      lamp.position.setLength(half * 3);
      Object.assign(lamp.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: half, far: half * 5 });
      lamp.shadow.camera.updateProjectionMatrix();
    }
  };
}

const slab = (w, h, d, x, y, z) => new BoxGeometry(w, h, d).translate(x, y, z);
const plain = (thing) => { thing.castShadow = false; return thing; };

// Floor, walkway, lines every metre and walls. The walkway is the one on the floor plan. holes: openings to the deck below. gaps: doorways in the walls, as { x, y, ux, w }. windows: from deckHoles; the low wall goes up round each of them.
function room(floor, paint, holes, gaps, windows) {
  const out = shellOf(floor, paint, holes, gaps);
  if (!windows.length) return out;
  windows.filter((o) => o.top > WALL - 0.1).forEach((o) => {
    const top = o.top + 0.15, wide = o.w + 0.4, piece = floor.round ? new CylinderGeometry(floor.r + THICK / 2, floor.r + THICK / 2, top - WALL, 24, 1, true, Math.atan2(o.x, -o.y) - wide / floor.r / 2, wide / floor.r) : slab(wide, top - WALL, THICK, 0, 0, 0);
    out.add(plain(mesh(piece, paint.wall, floor.round ? 0 : o.x, (WALL + top) / 2, floor.round ? 0 : -o.y + Math.sign(-o.y) * THICK / 2)));
  });
  return cutHoles(out, windows);
}
function shellOf({ round, r, L, W }, PAINT, holes, gaps) {
  const out = new Group();
  if (round) {
    const at = r + THICK / 2, turn = (thing) => { thing.rotation.x = Math.PI / 2; return thing; }, arcs = arcsOf(gaps.map((g) => [Math.atan2(-g.y, g.x), g.w / at]));
    out.add(plain(mesh(plate({ w: 2 * (r + THICK), round }, holes, -0.14, 0), PAINT.floor)), plain(mesh(plate({ w: 0.8, round }, holes, 0, 0.01), PAINT.aisle)),
      plain(mesh(mergeGeometries(arcs.map(([from, long]) => new CylinderGeometry(at, at, WALL, 72, 1, true, Math.PI / 2 - from - long, long))), PAINT.wall, 0, WALL / 2)), turn(plain(mesh(mergeGeometries(arcs.map(([from, long]) => new TorusGeometry(at, 0.025, 8, 96, long).rotateZ(from))), PAINT.edge, 0, WALL))));
    return out;
  }
  const lines = [], strip = (x, z, w, d) => { // a line stops at an opening
    const along = w > d, [from, to] = along ? [x - w / 2, x + w / 2] : [z - d / 2, z + d / 2], cuts = holes.filter((o) => (along ? Math.abs(-o.y - z) < o.h / 2 : Math.abs(o.x - x) < o.w / 2)).map((o) => (along ? [o.x - o.w / 2, o.x + o.w / 2] : [-o.y - o.h / 2, -o.y + o.h / 2])).sort((a, b) => a[0] - b[0]);
    let at = from;
    [...cuts, [to, to]].forEach(([a, b]) => { const end = Math.min(a, to); if (end - at > 0.02) lines.push(along ? slab(end - at, 0.006, d, (at + end) / 2, 0.003, z) : slab(w, 0.006, end - at, x, 0.003, (at + end) / 2)); at = Math.max(at, b); });
  };
  for (let k = 0; k < L / 2; k += 1) [...new Set([k, -k])].forEach((v) => strip(v, 0, 0.02, W));
  for (let k = 0; k < W / 2; k += 1) [...new Set([k, -k])].forEach((v) => strip(0, v, L, 0.02));
  const x = L / 2 + THICK / 2, z = W / 2 + THICK / 2, long = L + THICK * 2;
  const cut = (most, mine, put) => { let at = -most / 2; [...mine.sort((a, b) => a[0] - b[0]), [most / 2, most / 2]].forEach(([a, b]) => { if (a - at > 0.01) put(a - at, (a + at) / 2); at = Math.max(at, b); }); };
  const sides = (tall, y, wide) => {
    const list = [];
    for (const k of [1, -1]) {
      cut(long, gaps.filter((g) => Math.abs(g.ux) > 0.5 && g.y * k < 0).map((g) => [g.x - g.w / 2, g.x + g.w / 2]), (size, at) => list.push(slab(size, tall, wide, at, y, k * z)));
      cut(W, gaps.filter((g) => Math.abs(g.ux) < 0.5 && g.x * k > 0).map((g) => [-g.y - g.w / 2, -g.y + g.w / 2]), (size, at) => list.push(slab(wide, tall, size, k * x, y, at)));
    }
    return mergeGeometries(list);
  };
  out.add(plain(mesh(plate({ w: long, h: W + THICK * 2 }, holes, -0.14, 0), PAINT.floor)), plain(mesh(mergeGeometries(lines), PAINT.line)),
    plain(mesh(sides(WALL, WALL / 2, THICK), PAINT.wall)), plain(mesh(sides(0.04, WALL, THICK), PAINT.edge)));
  if (W >= 3) out.add(plain(mesh(plate({ w: L, h: 0.8 }, holes, 0, 0.01), PAINT.aisle)));
  return out;
}

// What is left of a circle: [from, length] of each stretch, in radians. gaps: [middle, width].
function arcsOf(gaps) {
  const full = 2 * Math.PI, list = gaps.map(([middle, wide]) => [((middle - wide / 2) % full + full) % full, wide]).sort((a, b) => a[0] - b[0]);
  if (!list.length) return [[0, full]];
  return list.map(([from, wide], i) => { const next = i + 1 < list.length ? list[i + 1][0] : list[0][0] + full; return [from + wide, next - from - wide]; }).filter(([, long]) => long > 0.01);
}

// A free place in the walkway for that person, or null.
function standAt({ round, L }, items) {
  const free = ([x, y]) => items.every((i) => { const q = rectOf(i); return Math.abs(q.x - x) > q.w / 2 + 0.3 || Math.abs(q.y - y) > q.h / 2 + 0.3; });
  const far = L / 2 - 0.9, places = round ? [[0, 0]] : [far, far / 2, 0, -far / 2, -far].map((x) => [x, 0]);
  return places.find(free) || null;
}

function fitting(item, simple) {
  const { t } = item, kind = kindOf(item), name = modelOf(item), unit = model((simple && !/^library/.test(name) ? 'light/' : '') + name) || box(kind.w, t === 'fire' ? 1.2 : 1.8, kind.h, kind.color), node = new Group().add(unit);
  return { node, unit, mat: null, top: new Box3().setFromObject(node).max.y };
}

// An area with a size of its own: the fitting grows a little and stays at the back, and a coloured mat shows all the floor it has. The shelter is a room, so it grows as a whole.
function resize(thing, item) {
  if (item.part) return; // a library part keeps the size of its model
  const { w, h } = sizeOf(item), kind = E.INTERIOR[thing.t], most = thing.t === 'shelter' ? Infinity : STRETCH, x = Math.min(most, w / kind.w), z = Math.min(most, h / kind.h);
  thing.unit.scale.set(x, 1, z);
  thing.unit.position.z = (kind.h * z - h) / 2;
  if (!thing.mat && !isUsual(item)) {
    thing.mat = new Group().add(plain(mesh(new BoxGeometry(1, 0.02, 1), new MeshStandardMaterial({ color: kind.color, roughness: 0.9, transparent: true, opacity: 0.45 }), 0, 0.02)));
    thing.node.add(thing.mat);
  }
  if (thing.mat) thing.mat.scale.set(w, 1, h);
}

// The back of a fitting (-Z in its model) goes to the nearest wall.
function stand(thing, x, y) {
  Object.assign(thing, { x, y });
  thing.node.position.set(x, 0, -y);
  thing.node.rotation.y = thing.r ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : (y < 0 ? Math.PI : 0);
}

// One name for each kind, over the one nearest to the middle of its group.
function nameGroups(things, labels) {
  const groups = new Map();
  things.forEach((thing) => groups.set(thing.kind.id, [...(groups.get(thing.kind.id) || []), thing]));
  labels.length = 0;
  groups.forEach((all) => {
    const middle = (key) => all.reduce((sum, thing) => sum + thing[key], 0) / all.length, cx = middle('x'), cy = middle('y');
    const off = (thing) => Math.hypot(thing.x - cx, thing.y - cy), one = all.reduce((best, thing) => (off(thing) < off(best) - 1e-6 ? thing : best));
    labels.push({ at: new Vector3(one.x, one.top + 0.1, -one.y), text: one.kind.name + (all.length > 1 ? ` × ${all.length}` : '') });
  });
}

const holeOf = (part) => ({ ...openingOf(part), round: part.t === 'spiral' });
// The ways of one deck: { node (its key is the way's), hole (in this floor), label }. alone: the deck is shown without the ones below it, so the way comes up out of the opening.
function wayOnDeck(part, { floor, mod, dk, alone, rider }) {
  const node = new Group(), above = dk > part.dk, step = E.deckStep(mod), rise = step * (topDeck(part, floor.decks) - part.dk), free = landing(part, above);
  if (!above || alone) {
    const body = wayBody(part, rise, rider && !above);
    body.position.y = -step * (dk - part.dk);
    node.add(body);
  }
  if (above) node.add(guardRail(part));
  node.userData.key = part.id;
  return { part, node, hole: above && holeOf(part), label: { at: new Vector3(free.x, 1.5, -free.y), text: `${E.STRUCTURE[part.t].name} ${above ? 'down' : 'up'}` } };
}

// light: for a light screen. bare: only the fittings, as simple models, and the ways, for the section cut. mod, dk and ways: this deck's place in its module, and the ways that it has. stacked: other decks stand above and below. rider: with a person on each way that starts here.
// gates, built and open: walls and doors, see walls.js.
// Returns { group, labels, solids, crowded, extent, reach, move, rebuild }. rebuild(structure) draws the walls and doors again while one is dragged. move(id, x, y, size) moves one fitting or way, and resizes it if there is a size; false if it is not on this deck.
export function buildDeck({ mod, dk, floor, items, ways = [], gates = [], built = [], open, bare, stacked, rider }, light) {
  const group = new Group(), labels = [], things = new Map(), alone = !bare && !stacked, paint = light ? PAINT.light : PAINT;
  let joins = ways.map((p) => wayOnDeck(p, { floor, mod, dk, alone, rider })), ground = null, parts = built;
  const spot = alone && standAt(floor, [...items, ...ways.map((p) => ({ t: 'zone', r: 0, ...openingOf(p) })), ...wallZones({ structure: built.filter((p) => !p.link) })]);
  const lay = () => { if (bare) return; if (ground) { ground.removeFromParent(); ground.traverse((x) => { if (x.isMesh) x.geometry.dispose(); }); } ground = room(floor, paint, joins.map((j) => j.hole).filter(Boolean), gates.map((g) => ({ ...g, w: gateWidth(g, built) })), deckHoles(mod, parts.filter(isWindow), THICK)); group.add(ground); };
  lay();
  let walls = builtNodes({ mod, gates, built, open }, bare);
  walls.forEach((node) => group.add(node));
  items.forEach((item) => {
    const thing = { t: item.t, kind: kindOf(item), r: item.r, ...fitting(item, bare) };
    thing.node.userData.key = item.id;
    resize(thing, item);
    stand(thing, item.x, item.y);
    group.add(thing.node);
    things.set(item.id, thing);
  });
  joins.forEach((j) => group.add(j.node));
  if (spot) {
    const someone = person();
    someone.position.set(spot[0], 0, -spot[1]);
    group.add(someone);
  }
  const name = () => { nameGroups(things, labels); labels.push(...joins.map((j) => j.label)); };
  name();
  return {
    group, labels, solids: [], crowded: true, reach: Math.hypot(floor.L, floor.W) / 2,
    extent: new Box3(new Vector3(-floor.L / 2, 0, -floor.W / 2), new Vector3(floor.L / 2, TALL, floor.W / 2)), // the camera keeps still when fittings move
    rebuild(structure) {
      const now = new Map(structure.map((p) => [p.id, p]));
      parts = built.map((p) => now.get(p.id) || p);
      if (parts.some(isWindow)) lay();
      dropNodes(walls);
      walls = builtNodes({ mod, gates, built: parts, open }, bare);
      walls.forEach((node) => group.add(node));
    },
    move(id, x, y, size) {
      const thing = things.get(id), join = joins.find((j) => j.part.id === id);
      if (join) {
        const now = asItem(join.part), next = wayOnDeck(fromItem({ ...now, ...size, x, y }), { floor, mod, dk, alone, rider });
        join.node.traverse((q) => { if (q.isMesh) q.geometry.dispose(); });
        join.node.removeFromParent();
        group.add(next.node);
        joins = joins.map((j) => (j === join ? next : j));
        if (next.hole) lay();
        name();
        return true;
      }
      if (!thing) return false;
      if (size) resize(thing, { t: thing.t, ...size });
      stand(thing, x, y);
      name();
      return true;
    }
  };
}

// What the viewer needs to show one deck, or all decks of a module (see viewer.js, set).
export function deckPicture(deck) {
  const { mod, dk, floor, items, ways = [], gates = [], built = [], all } = deck, of = all ? `decks ${mod.id}` : `deck ${mod.id} ${dk}`;
  return { of, place: 'deck', makeWorld: makeRoom, models: [...new Set(items.map(modelOf))], looks: JSON.stringify([of, floor, E.deckStep(mod), items, ways, gates, built]), build: () => (all ? buildStack(deck, true) : buildDeck(deck, true)) };
}
