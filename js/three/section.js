// The section cut through the base in 3D: a flat cut, the cut edges as strong lines, and the decks and fittings that then come into sight.
import * as E from '../../core/engine.js';
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Plane, Vector3, Vector4 } from 'three';
import { fittings, modelOf } from '../library/units.js';
import { buildDeck } from './interior.js';
import { allReady, load } from './models.js';
import { mesh } from './parts.js';
import { plate } from './plate.js';
import { axisHeight, lengths } from './shell.js';
import { gatesOf } from '../studio/walls.js';
import { isWay, openingOf, reaches } from '../studio/ways.js';

const WIDE = 0.07, SLAB = 0.12, INK = new MeshBasicMaterial({ color: '#1F5FBF', side: DoubleSide, toneMapped: false, fog: false }), DECK = new MeshStandardMaterial({ color: '#C9D3DC', roughness: 0.8 }); // metres
const SMALL = /^(webbing|rail|steel|rubber|door|glass|lining)$/; // parts of a hull that are too thin for a cut edge of their own
INK.userData.keep = DECK.userData.keep = true;

// What stands inside the modules. Without items of your own it is the engine's arrangement, as in the build film.
export function insides(c) {
  const layout = E.layout(c), { mods, structure } = layout, { items } = fittings(c), gates = mods.flatMap((m) => gatesOf(layout, m));
  return { key: JSON.stringify([mods, items, structure, gates]), items, structure, gates, models: [...new Set(items.map(modelOf))].map((name) => (/^library/.test(name) ? name : 'light/' + name)) };
}

// Height of a deck's floor above the ground, as in the build film (from v2).
const floorAt = (m, dk) => { const H = axisHeight(m); return m.o === 'standing' ? H - m.d / 2 + 0.3 + dk * 2.7 : m.d >= 5.5 ? H - m.d * 0.36 + dk * m.d * 0.4 : H - m.d * 0.34; };

// The decks of one module, in the module's own directions, with the openings between them.
function decksOf(m, items, structure, gates) {
  const out = new Group(), floor = E.floorOf(m), H = axisHeight(m), r = m.d / 2 * 0.97;
  for (let dk = 0; dk < floor.decks; dk += 1) {
    const y = floorAt(m, dk), doorways = gates.filter((g) => g.m === m.id && g.dk === dk), ways = structure.filter((p) => p.m === m.id && reaches(p, dk, floor.decks)), { group } = buildDeck({ mod: m, dk, floor, ways, gates: doorways, built: structure.filter((p) => !isWay(p) && p.m === m.id && (p.link ? doorways.some((g) => g.link === p.link) : p.dk === dk)), items: items.filter((i) => i.m === m.id && i.dk === dk), bare: true }), low = Math.max(Math.abs(y - H), Math.abs(y - SLAB - H));
    const holes = ways.filter((p) => p.dk < dk).map((p) => ({ ...openingOf(p), round: p.t === 'spiral' })), slab = mesh(plate(floor.round ? { w: floor.r * 2, round: true } : { w: floor.L, h: 2 * Math.sqrt(Math.max(0.1, r * r - low * low)) }, holes, y - SLAB, y), DECK);
    group.position.y = y;
    group.userData.fittings = true;
    out.add(slab, group);
  }
  return out;
}

// Decks and fittings are as large as the engine's floor, which is a little wider and longer than a round hull lying on its side: what would stand out through the hull is left out.
const HULL = (shader, m, place) => {
  const { fore, aft, body, middle } = lengths(m);
  shader.uniforms.uHull = { value: new Matrix4().copy(place.matrixWorld).invert() };
  shader.uniforms.uRound = { value: new Vector3(axisHeight(m), m.d / 2 * 0.98, m.type === 'telescopic' ? m.len * 0.16 : 1e4) };
  shader.uniforms.uEnd = { value: new Vector4(middle, body / 2, fore, aft) };
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHull; uniform mat4 uHull;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHull=(uHull*modelMatrix*vec4(position,1.0)).xyz;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHull; uniform vec3 uRound; uniform vec4 uEnd;')
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nfloat hullX=vHull.x-uEnd.x, hullEnd=max(0.0,abs(hullX)-uEnd.y)/(hullX>0.0?uEnd.z:uEnd.w); if(length(vec2(vHull.y-uRound.x,vHull.z))>uRound.y*(abs(vHull.x)>uRound.z?0.89:1.0)*sqrt(max(0.0,1.0-hullEnd*hullEnd))) discard;`);
};

// Where the cut goes through the surfaces, as flat bands that lie in it.
function edges(group, plane) {
  const points = [], inverse = new Matrix4(), local = new Plane(), v = [new Vector3(), new Vector3(), new Vector3()], along = new Vector3(), side = new Vector3();
  const band = (a, b) => {
    along.subVectors(b, a);
    if (along.length() < 0.004) return;
    along.setLength(WIDE / 2);
    side.crossVectors(along, plane.normal);
    const lift = plane.normal.clone().multiplyScalar(-0.012), at = (p, s, t) => p.clone().addScaledVector(along, s).addScaledVector(side, t).add(lift), [p, q, r, u] = [at(a, -1, 1), at(a, -1, -1), at(b, 1, 1), at(b, 1, -1)];
    [p, q, r, r, q, u].forEach((x) => points.push(x.x, x.y, x.z));
  };
  const visit = (x) => {
    if (!x.visible || x.userData.fittings) return;
    if (x.isMesh && !x.isInstancedMesh && !SMALL.test(x.material.name)) { // sacks have no line of their own: the fill behind them has
      const { index, attributes: { position } } = x.geometry, count = index ? index.count : position.count, id = (i) => (index ? index.getX(i) : i);
      local.copy(plane).applyMatrix4(inverse.copy(x.matrixWorld).invert());
      if (!x.geometry.boundingBox) x.geometry.computeBoundingBox();
      if (local.intersectsBox(x.geometry.boundingBox)) for (let i = 0; i < count; i += 3) {
        const far = v.map((p, k) => local.distanceToPoint(p.fromBufferAttribute(position, id(i + k))));
        if (far.every((d) => d >= 0) || far.every((d) => d < 0)) continue;
        const ends = [[0, 1], [1, 2], [2, 0]].filter(([a, b]) => (far[a] >= 0) !== (far[b] >= 0)).map(([a, b]) => v[a].clone().lerp(v[b], far[a] / (far[a] - far[b])).applyMatrix4(x.matrixWorld));
        band(...ends);
      }
    }
    x.children.forEach(visit);
  };
  group.children.filter(({ userData: { mod, step } }) => mod || /^link/.test(step)).forEach(visit);
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  return new Mesh(shape, INK);
}

// One for the viewer. changed() is called when something arrives later: the models of the fittings.
export function makeSection(changed) {
  const plane = new Plane();
  let base = null, on = false, lines = null, decks = [], inner = '', old = [], copies = new Map();

  function copyOf(material, m, place) {
    const key = material.uuid + (m ? m.id : '');
    if (!copies.has(key)) {
      const copy = material.clone();
      Object.assign(copy, { clippingPlanes: [plane], clipShadows: true, side: DoubleSide, onBeforeCompile: m ? (shader) => HULL(shader, m, place) : material.onBeforeCompile, userData: {} });
      if (m) copy.customProgramCacheKey = () => 'inside a hull';
      if (copy.emissive && (m || material === DECK)) copy.emissive.copy(copy.color).multiplyScalar(0.3); // a little lamp light in there
      copies.set(key, copy);
    }
    return copies.get(key);
  }
  const dress = (root, m, place) => root.traverse((x) => { if (x.isMesh) { old.push([x, x.material]); x.material = copyOf(x.material, m, place); } });

  function dropLines() { if (lines) { lines.removeFromParent(); lines.geometry.dispose(); lines = null; } }
  function dropDecks() {
    decks.forEach((x) => { x.removeFromParent(); x.traverse((y) => { if (y.isMesh && !y.geometry.userData.keep) y.geometry.dispose(); }); });
    decks = [];
    inner = '';
  }
  function off() {
    dropLines();
    old.forEach(([x, material]) => { x.material = material; });
    copies.forEach((x) => x.dispose());
    copies = new Map();
    old = [];
    dropDecks();
    on = false;
  }
  function draw() {
    dropLines();
    lines = edges(base.group, plane);
    lines.raycast = () => {};
    lines.position.copy(base.group.position).negate(); // its points are places in the world
    base.group.add(lines);
  }
  function furnish({ items, structure, gates }) {
    base.group.children.filter((x) => x.userData.mod).forEach((place) => {
      const m = place.userData.mod, room = decksOf(m, items, structure, gates);
      room.rotation.y = m.a * Math.PI / 180 - place.rotation.y; // a standing module is turned so that its door faces the right way
      place.add(room);
      place.updateMatrixWorld(true);
      room.children.forEach((x) => dress(x, m.o !== 'standing' ? m : null, place));
      decks.push(room);
    });
  }

  return {
    // now: the picture's base. cut: { axis, at (metres, as on the site plan or above the ground), flip } or null. inside: from insides(), or null.
    show(now, cut, inside) {
      if (now !== base) { if (on) { lines = null; decks = []; inner = ''; old = []; copies = new Map(); on = false; } base = now; }
      if (!cut || !inside) { if (on) off(); return; }
      const { x, z } = base.group.position, way = cut.flip ? -1 : 1;
      if (cut.axis === 'top') plane.set(new Vector3(0, -way, 0), way * cut.at);
      else if (cut.axis === 'side') plane.set(new Vector3(-way, 0, 0), way * (cut.at + x));
      else plane.set(new Vector3(0, 0, -way), way * (z - cut.at));
      if (!on) { dress(base.group); on = true; }
      if (inner !== inside.key) {
        dropDecks();
        inner = inside.key;
        const add = () => { if (!on || base !== now || inner !== inside.key) return false; furnish(inside); return true; };
        if (allReady(inside.models)) add(); else load(inside.models).then(() => { if (add()) { draw(); changed(); } });
      }
      draw();
    },
    cutAway: (point) => on && plane.distanceToPoint(point) < -0.001
  };
}
