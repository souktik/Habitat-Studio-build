// The build film in 3D: the person's own base goes up part by part. draw(t) sets everything from the time alone, so any frame can be drawn in any order.
import { ACESFilmicToneMapping, Box3, DoubleSide, Group, PCFShadowMap, PerspectiveCamera, Plane, PointLight, Scene, Vector3, WebGLRenderer } from 'three';
import { makeShade } from './ao.js';
import { buildBase, dispose, needed } from './base.js';
import { fitting } from './budget.js';
import { isHigh } from '../detail.js';
import { boxes, fit, glide } from './film-camera.js';
import { dust, flame } from './film-effects.js';
import { filmPlan } from './film-plan.js';
import { buildDeck } from './interior.js';
import { modelOf } from '../library/units.js';
import { axisHeight } from './shell.js';
import { makeWorld } from './world.js';

const FOV = 34, WIDE = 16 / 9, SHADOW = 4096, HIGH = 34, OPEN = 0.06; // HIGH: from where parts come down, out of the picture. OPEN: height of the cut above the floor (the curved hull would cut through the racks)
const part = (t, from, long) => Math.min(1, Math.max(0, (t - from) / long));
const soft = (k) => k * k * (3 - 2 * k), brake = (k) => 1 - (1 - k) ** 3, mix = (a, b, k) => a + (b - a) * k;
const least = (k) => Math.max(0.004, k); // a size of exactly 0 cannot be lit

let tools = null; // one drawing surface for all films, made at the first one
function surface() {
  if (tools && !tools.renderer.getContext().isContextLost()) return tools;
  const canvas = document.createElement('canvas');
  if (!canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' })) return null;
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.localClippingEnabled = true; // for the roof that opens
  tools = { renderer, worlds: new Map(), render: makeShade(renderer) };
  return tools;
}

// ---------- how each kind of part goes up: k runs from 0 to 1 ----------
const down = (node, home, k) => { node.position.y = home.y + HIGH * (1 - brake(k)); };
const MOVES = {
  down,
  // Comes down packed, then is blown up. Long side X.
  inflate(node, home, k) { const full = soft(part(k, 0.55, 0.45)); down(node, home, part(k, 0, 0.6)); node.scale.set(mix(0.6, 1, full), mix(0.42, 1, full), mix(0.42, 1, full)); },
  slideOut(node, home, k) { down(node, home, part(k, 0, 0.6)); node.scale.x = mix(0.45, 1, soft(part(k, 0.55, 0.45))); },
  slideUp(node, home, k) { down(node, home, part(k, 0, 0.6)); node.scale.y = mix(0.45, 1, soft(part(k, 0.55, 0.45))); },
  rise(node, home, k) { node.scale.y = home.scale.y * least(soft(k)); },
  unfold(node, home, k) { node.scale.x = least(soft(k)); node.scale.y = mix(0.3, 1, soft(k)); },
  swell(node, home, k) { node.scale.set(mix(0.6, 1, soft(k)), least(soft(k)), mix(0.5, 1, soft(k))); },
  reach(node, home, k) { node.scale.x = least(soft(k)); },
  fitOut(node, home, k) { node.scale.z = least(soft(k)); },
  // Drives from `start` to its place, looking where it goes, and turns at the end.
  drive(node, home, k, start) {
    const far = 1 - brake(k), way = Math.atan2(start.z - home.z, home.x - start.x), turn = Math.atan2(Math.sin(home.turn - way), Math.cos(home.turn - way));
    node.position.set(mix(home.x, start.x, far), home.y, mix(home.z, start.z, far));
    if (!node.userData.mod) node.rotation.y = way + turn * soft(part(k, 0.6, 0.4));
  },
  walk(node, home, k, [door, foot]) {
    if (k < 0.4) node.position.lerpVectors(door, foot, k / 0.4); else node.position.lerpVectors(foot, new Vector3(home.x, home.y, home.z), soft(part(k, 0.4, 0.6)));
  }
};
const KINDS = { mast: 'rise', comms: 'rise', radiator: 'unfold', crop: 'swell', rover: 'drive' };

function moveOf({ userData: { step, kind, mod } }) {
  if (mod) return mod.mob ? 'drive' : mod.type === 'inflatable' ? 'inflate' : mod.type === 'telescopic' ? (mod.o === 'standing' ? 'slideUp' : 'slideOut') : 'down';
  if (step.startsWith('link')) return 'reach';
  if (step.startsWith('exit')) return 'fitOut';
  return { cover: 'rise', crew: 'walk' }[step] || KINDS[kind] || 'down';
}

// Everything that moves: { node, home, move, extra, from, takes }.
function cast(group, parts, reach) {
  const found = [], same = {};
  group.traverse((node) => { if (node.userData.step) found.push(node); });
  const lander = found.find((x) => x.userData.step === 'lander');
  return found.map((node) => {
    const { step, mod, way } = node.userData, { position: p, scale, rotation } = node, when = parts[step] || { from: 0, takes: 0.01 }, move = moveOf(node), n = same[step] = (same[step] || 0) + 1;
    const out = new Vector3(p.x + group.position.x, 0, p.z + group.position.z), all = found.filter((x) => x.userData.step === step).length;
    if (out.length() < 1) out.set(0, 0, 1);
    const start = mod || !lander ? p.clone().addScaledVector(out.normalize(), reach + 12) : lander.position.clone().add(new Vector3(-4, 0, 0));
    // Parts of one step (the soil on each module) follow each other a little.
    const wait = when.takes * 0.4 * (all > 1 ? (n - 1) / (all - 1) : 0);
    return { node, step, move, home: { x: p.x, y: p.y, z: p.z, scale: scale.clone(), turn: rotation.y }, extra: way || start, from: when.from + wait, takes: when.takes - (all > 1 ? when.takes * 0.4 : 0) };
  });
}

// ---------- the look inside ----------
// A flat cut through one module sinks from above its roof to just over the deck. Returns { open(k), box }.
function opening(group, inside) {
  const { mod, dk, floor } = inside;
  const place = group.children.find((x) => x.userData.mod === mod || (x.userData.mod && x.userData.mod.id === mod.id)), H = axisHeight(mod), copies = new Map(), cut = new Plane(new Vector3(0, -1, 0), 1e4);
  // Floor heights from v2's deckFloor.
  const y = mod.o === 'standing' ? H - mod.d / 2 + 0.3 + dk * 2.7 : mod.d >= 5.5 ? H - mod.d * 0.36 + dk * mod.d * 0.4 : H - mod.d * 0.34, top = new Box3().setFromObject(place).max.y + 0.2;
  place.traverse((x) => {
    if (!x.isMesh) return;
    if (!copies.has(x.material)) {
      const copy = x.material.clone();
      Object.assign(copy, { clippingPlanes: [cut], clipShadows: true, side: DoubleSide, onBeforeCompile: x.material.onBeforeCompile, userData: {} });
      copies.set(x.material, copy);
    }
    x.material = copies.get(x.material);
  });
  const { group: deck } = buildDeck(inside), lamp = new PointLight('#FFF0DA', 0, 16, 1.6), holder = new Group().add(deck, lamp), long = mod.o === 'standing' ? 0 : floor.L * 0.22;
  lamp.position.set(-long, 3.4, 0.3);
  holder.position.set(place.position.x, y, place.position.z);
  holder.rotation.y = mod.a * Math.PI / 180;
  group.add(holder);
  group.updateMatrixWorld(true);
  return {
    box: new Box3().setFromObject(deck),
    open(k) {
      deck.visible = k > 0;
      cut.constant = k > 0 ? mix(top, y + OPEN, soft(k)) : 1e4;
      lamp.intensity = 55 * soft(part(k, 0.3, 0.7)); // the lamp is always there: another number of lamps would mean new shaders
    }
  };
}

// The views of each scene. all, mods, land, deck: boxes to fit.
function route(scenes, { all, mods, land, deck }, turn) {
  const lens = { fov: FOV, aspect: WIDE }, keys = [], scene = (id) => scenes.find((s) => s.id === id);
  const add = (id, k, view) => { const s = scene(id); if (s) keys.push({ t: s.from + (s.to - s.from) * k, ...view }); };
  const across = [-90, 90, -270].map((a) => a + turn % 180).reduce((a, b) => (Math.abs(b + 88) < Math.abs(a + 88) ? b : a)); // a long side of the module, the one nearest to the last view
  add('site', 0, fit(all, -150, 7, lens, { least: 40, room: 1.12 }));
  add('site', 1, fit(all, -143, 8, lens, { least: 40, room: 1 }));
  add('landing', 0.3, fit(land, -130, 7, lens, { least: 20 }));
  add('landing', 1, fit(land, -124, 8, lens, { least: 18 }));
  add('modules', 0.2, fit(mods, -114, 15, lens, { least: 24, room: 1.12 }));
  add('modules', 1, fit(mods, -100, 17, lens, { least: 24, room: 1.05 }));
  add('joins', 1, fit(mods, -92, 20, lens, { least: 20, room: 0.95 }));
  add('gear', 0.28, fit(all, -98, 17, lens, { least: 30, room: 1.04 }));
  add('gear', 1, fit(all, -78, 19, lens, { least: 30 }));
  add('soil', 0.4, fit(mods, -72, 16, lens, { least: 22 }));
  add('soil', 1, fit(mods, -68, 17, lens, { least: 22 }));
  add('inside', 0.32, fit(deck, across - 14, 56, lens, { least: 8, room: 1.1 }));
  add('inside', 0.88, fit(deck, across, 62, lens, { least: 8 }));
  add('end', 0.32, fit(all, -80, 20, lens, { least: 30, tall: 0.66 }));
  add('end', 1, fit(all, -30, 16, lens, { least: 30, tall: 0.66 }));
  return glide(keys);
}

// name: shown in the first scene. Resolves to { canvas, plan, size(width, height), draw(t), close }, or null if there is no module or no WebGL.
export async function makeFilm(c, name) {
  const plan = filmPlan(c, name), view = plan && surface();
  if (!view) return null;
  const { renderer, worlds, render } = view, world = worlds.get(c.site) || worlds.set(c.site, makeWorld(c.site, renderer)).get(c.site), { scenes, parts, deck } = plan;
  const scene = new Scene(), camera = new PerspectiveCamera(FOV, WIDE, 0.5, 5000), when = (id) => scenes.find((s) => s.id === id);
  let made = null;
  await fitting('film', [...needed(c), ...plan.deck.items.map(modelOf)], () => { if (made) dispose(made.group); made = buildBase(c, true, world.soil); return made.group; });
  const { group, reach } = made;
  Object.assign(scene, { environment: world.environment, fog: world.fog });
  world.fit(reach, SHADOW);
  scene.add(world.group, group);
  const moving = cast(group, parts, reach), lander = moving.find((x) => x.step === 'lander'), modules = moving.filter((x) => x.node.userData.mod), inside = opening(group, deck);
  const grow = (list, y) => list.map((b) => { const more = b.clone(); more.max.y += y; return more; });
  const seen = boxes(moving.filter((x) => x.step !== 'crew').map((x) => x.node)), land = lander ? boxes([lander.node]) : seen;
  const camerasAt = route(scenes, { all: seen, mods: boxes(modules.map((x) => x.node)), land: grow(land, 5), deck: [inside.box] }, deck.mod.a);

  const fire = flame(6), clouds = [];
  const blow = (node, options) => { const cloud = dust(c.site, options); cloud.node.position.copy(node.getWorldPosition(new Vector3())).setY(0); scene.add(cloud.node); clouds.push(cloud); };
  if (lander) {
    lander.node.add(fire.node);
    blow(lander.node, { from: lander.from + lander.takes * 0.45, to: lander.from + lander.takes * 0.98, reach: 26, count: 2600, seed: 11 });
  }
  modules.filter((x) => x.move !== 'drive').forEach((x, i) => { const at = x.from + x.takes * (x.move === 'down' ? 0.72 : 0.42); blow(x.node, { from: at, to: at + 0.35, reach: 9, count: 380, seed: 101 + i * 7 }); });

  let last = '', height = 1080;
  function draw(t) {
    if (renderer.getContext().isContextLost()) throw new Error('The 3D drawing surface was lost');
    const state = [];
    moving.forEach(({ node, step, home, move, extra, from, takes }) => {
      const k = part(t, from, takes);
      state.push(k);
      node.visible = k > 0;
      if (k <= 0) return;
      if (step === 'lander') { node.position.y = home.y + 62 * (1 - k) ** 2.2; fire.set(t, 1 - part(k, 0.94, 0.06)); return; }
      MOVES[move](node, home, k, extra);
    });
    const look = when('inside'), long = look.to - look.from, open = part(t, look.from + long * 0.12, long * 0.25) * (1 - part(t, look.to + 0.1, 1.1));
    inside.open(open);
    state.push(open);
    clouds.forEach((x) => x.set(t, height));
    const { eye, target } = camerasAt(t), low = mix(0.07, 0.15, soft(part(t, when('end').from, 1.2))); // the picture moves up to leave room for the words
    camera.position.copy(eye);
    camera.lookAt(target);
    camera.setViewOffset(WIDE, 1, 0, low, WIDE, 1);
    const now = state.join();
    if (now !== last) renderer.shadowMap.needsUpdate = true; // shadows are drawn again only when something moved
    last = now;
    render(scene, camera, 1.1, isHigh());
  }
  return {
    canvas: renderer.domElement, plan, draw,
    size(width, tall) { height = tall; renderer.setPixelRatio(1); renderer.setSize(width, tall, false); },
    close() {
      dispose(group);
      clouds.forEach((x) => { x.node.geometry.dispose(); x.node.material.dispose(); });
      scene.clear();
      renderer.setSize(2, 2, false); // gives the memory of the large picture back
    }
  };
}
