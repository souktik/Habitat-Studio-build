// One deck of a module with its roof off: the floor, low see-through walls, the int_ models where the plan has them, and one name per kind.
// The engine's x goes right and its y goes away, so y becomes -Z here, and the picture lies the same way round as the floor plan.
import * as E from '../../core/engine.js';
import { Box3, BoxGeometry, CapsuleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, model } from './models.js';
import { mesh } from './parts.js';
import { kindOf, modelOf } from '../library/units.js';
import { isUsual, rectOf, sizeOf } from '../studio/sizes.js';
import { reflections } from './world.js';

const WALL = 1.2, THICK = 0.08, TALL = 2.1; // metres. TALL: the most a fitting may measure
const STRETCH = 1.25; // a bed or a rack that is drawn larger than this looks wrong
export const DECK_FRAME = { around: -90, up: 50, least: 5, rise: 0.06, near: 0.1, far: 200, min: 3, max: 45 };

const paint = (color, roughness, more) => { const m = new MeshStandardMaterial({ color, roughness, ...more }); m.userData.keep = true; return m; };
const PAINT = {
  floor: paint('#4A5570', 0.85), line: paint('#66728F', 0.85), aisle: paint('#7F8CAD', 0.8), edge: paint('#D0E3FF', 0.5),
  wall: paint('#B4C4E2', 0.4, { transparent: true, opacity: 0.2, side: DoubleSide, depthWrite: false }),
  // The same for the light screen of Interior. The build film keeps the dark ones above.
  light: { floor: paint('#B9C6D2', 0.9), line: paint('#98A9B8', 0.9), aisle: paint('#8FB4E3', 0.8), edge: paint('#4A5D70', 0.5), wall: paint('#8FA6BC', 0.4, { transparent: true, opacity: 0.18, side: DoubleSide, depthWrite: false }) },
  shirt: paint('#5F86C9', 0.85), trousers: paint('#2B3550', 0.9), skin: paint('#B98A6B', 0.7), hair: paint('#2A211D', 0.9)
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

// Floor, walkway, lines every metre and walls. The walkway is the one on the floor plan.
function room({ round, r, L, W }, PAINT) {
  const out = new Group();
  if (round) {
    const at = r + THICK / 2, turn = (thing) => { thing.rotation.x = Math.PI / 2; return thing; };
    out.add(plain(mesh(new CylinderGeometry(r + THICK, r + THICK, 0.14, 72), PAINT.floor, 0, -0.07)), plain(mesh(new CylinderGeometry(0.4, 0.4, 0.01, 40), PAINT.aisle, 0, 0.005)),
      plain(mesh(new CylinderGeometry(at, at, WALL, 72, 1, true), PAINT.wall, 0, WALL / 2)), turn(plain(mesh(new TorusGeometry(at, 0.025, 8, 96), PAINT.edge, 0, WALL))));
    return out;
  }
  const lines = [], x = L / 2 + THICK / 2, z = W / 2 + THICK / 2, long = L + THICK * 2;
  for (let k = 0; k < L / 2; k += 1) [...new Set([k, -k])].forEach((v) => lines.push(slab(0.02, 0.006, W, v, 0.003, 0)));
  for (let k = 0; k < W / 2; k += 1) [...new Set([k, -k])].forEach((v) => lines.push(slab(L, 0.006, 0.02, 0, 0.003, v)));
  const sides = (tall, y, wide) => mergeGeometries([slab(long, tall, wide, 0, y, z), slab(long, tall, wide, 0, y, -z), slab(wide, tall, W, x, y, 0), slab(wide, tall, W, -x, y, 0)]);
  out.add(plain(mesh(slab(long, 0.14, W + THICK * 2, 0, -0.07, 0), PAINT.floor)), plain(mesh(mergeGeometries(lines), PAINT.line)),
    plain(mesh(sides(WALL, WALL / 2, THICK), PAINT.wall)), plain(mesh(sides(0.04, WALL, THICK), PAINT.edge)));
  if (W >= 3) out.add(plain(mesh(slab(L, 0.01, 0.8, 0, 0.005, 0), PAINT.aisle)));
  return out;
}

// A crew member, 1.75 m tall, so the size of everything is clear.
function person() {
  const out = new Group(), limb = (r, long, x, y, z, material) => out.add(mesh(new CapsuleGeometry(r, long, 4, 12), material, x, y, z));
  [-1, 1].forEach((s) => { limb(0.08, 0.68, 0, 0.42, s * 0.1, PAINT.trousers); limb(0.05, 0.5, 0, 1.12, s * 0.25, PAINT.shirt); });
  limb(0.155, 0.32, 0, 1.12, 0, PAINT.shirt);
  out.add(mesh(new SphereGeometry(0.115, 20, 14), PAINT.skin, 0, 1.62), mesh(new SphereGeometry(0.12, 20, 14), PAINT.hair, 0.025, 1.65));
  return out;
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

// light: for a light screen. bare: only the fittings, as simple models, for the section cut. Returns { group, labels, solids, crowded, extent, reach, move }. move(id, x, y, size) moves one fitting, and resizes it if there is a size; false if it is not on this deck.
export function buildDeck({ floor, items, bare }, light) {
  const group = new Group(), labels = [], things = new Map(), spot = !bare && standAt(floor, items);
  if (!bare) group.add(room(floor, light ? PAINT.light : PAINT));
  items.forEach((item) => {
    const thing = { t: item.t, kind: kindOf(item), r: item.r, ...fitting(item, bare) };
    thing.node.userData.key = item.id;
    resize(thing, item);
    stand(thing, item.x, item.y);
    group.add(thing.node);
    things.set(item.id, thing);
  });
  if (spot) {
    const someone = person();
    someone.position.set(spot[0], 0, -spot[1]);
    group.add(someone);
  }
  nameGroups(things, labels);
  return {
    group, labels, solids: [], crowded: true, reach: Math.hypot(floor.L, floor.W) / 2,
    extent: new Box3(new Vector3(-floor.L / 2, 0, -floor.W / 2), new Vector3(floor.L / 2, TALL, floor.W / 2)), // the camera keeps still when fittings move
    move(id, x, y, size) {
      const thing = things.get(id);
      if (!thing) return false;
      if (size) resize(thing, { t: thing.t, ...size });
      stand(thing, x, y);
      nameGroups(things, labels);
      return true;
    }
  };
}

// What the viewer needs to show one deck (see viewer.js, set).
export function deckPicture(deck) {
  const { mod, dk, floor, items } = deck, of = `deck ${mod.id} ${dk}`;
  return { of, place: 'deck', makeWorld: makeRoom, models: [...new Set(items.map(modelOf))], looks: JSON.stringify([of, floor, items]), build: () => buildDeck(deck, true) };
}
