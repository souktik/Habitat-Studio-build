// Loads the GLB models once each and hands out copies. A model that is missing or broken gives null, and the caller draws a box.
import { Box3, BoxGeometry, BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getFile } from './fetch.js';
import { boxMap, finish, haveTextures, loadTextures } from './finish.js';

const loader = new GLTFLoader(), ready = new Map(), loading = new Map();

// Which of the two sets of scene models is used: { shells, things }, each true for the detailed ones. The simple ones are in models/light/; the library has one set.
export const LEVELS = [{ shells: true, things: true }, { shells: false, things: true }, { shells: false, things: false }];
let level = LEVELS[0];
export const useLevel = (next) => { level = next; };
export const isFine = () => level.shells; // false: the modules and what lies on them are kept simple
const pathOf = (name, by = level) => (/^(library|light)\//.test(name) || (/^(out|int)_/.test(name) ? by.things : by.shells) ? name : 'light/' + name);
const found = (name) => ready.get(pathOf(name)) || ready.get('light/' + name) || ready.get(name);

// Shared shapes and materials are marked, so that throwing a base away does not throw them away too.
const keep = (mesh) => { mesh.geometry.userData.keep = true; mesh.material.userData.keep = true; };

function dress(mesh) {
  const glass = mesh.material.transparent;
  mesh.castShadow = !glass;
  mesh.receiveShadow = true;
  if (glass) mesh.material.depthWrite = false;
  keep(mesh);
}

// The files hold small whole numbers (tools/build-scene.mjs). Here they become metres, and each part stands at 0 without a scale.
function metres(scene) {
  const changed = new Set();
  scene.updateMatrixWorld(true);
  scene.traverse((x) => {
    if (!x.isMesh || x.geometry.attributes.position.array instanceof Float32Array) return;
    let k = 0;
    for (let up = x; up; up = up.parent) { changed.add(up); k = k || up.userData.uv || 0; }
    k = k || 1;
    ['position', 'normal', 'uv'].forEach((name) => {
      const from = x.geometry.attributes[name], size = from.itemSize, out = new Float32Array(from.count * size);
      for (let i = 0; i < from.count; i += 1) for (let c = 0; c < size; c += 1) out[i * size + c] = from.getComponent(i, c) * (name === 'uv' ? k : 1);
      x.geometry.setAttribute(name, new BufferAttribute(out, size));
    });
    x.geometry.applyMatrix4(x.matrixWorld);
  });
  changed.forEach((x) => { x.position.set(0, 0, 0); x.scale.set(1, 1, 1); });
  scene.updateMatrixWorld(true);
}

// All parts with one material become one mesh: far fewer things to draw. Outside items and interior fittings are never taken apart; a module is joined when it has been put together (shell.js).
export function flatten(scene, leaveOut) {
  const byMaterial = new Map(), out = new Group();
  scene.updateMatrixWorld(true);
  const back = scene.matrixWorld.clone().invert();
  scene.traverse((x) => {
    if (!x.isMesh || (leaveOut && leaveOut.test(x.name))) return;
    const list = byMaterial.get(x.material) || [];
    list.push(x.geometry.clone().applyMatrix4(new Matrix4().multiplyMatrices(back, x.matrixWorld)));
    byMaterial.set(x.material, list);
  });
  byMaterial.forEach((all, material) => {
    const plain = all.some((g) => !g.index), bare = all.some((g) => !g.attributes.uv), list = all.map((g) => (plain && g.index ? g.toNonIndexed() : g));
    if (bare) list.forEach((g) => g.deleteAttribute('uv'));
    const mesh = new Mesh(list.length > 1 ? mergeGeometries(list) : list[0], material);
    mesh.geometry.userData = {};
    mesh.castShadow = !material.transparent;
    mesh.receiveShadow = true;
    out.add(mesh);
  });
  return out;
}

// A library module stands on a stand of its own. BARE is the same without it, for wheels or for standing on its end. `axis`: height of its middle line.
const scenes = new Map(), BARE = '#bare', STAND = /^(stand|knees|legs|wheels)$/;
function library(name, scene) {
  let axis = 0;
  scene.traverse((x) => { if (!x.isMesh && x.position.y) axis = x.position.y; });
  const whole = flatten(scene);
  whole.userData.axis = axis || new Box3().setFromObject(whole).max.y / 2;
  scenes.set(name, scene);
  return whole;
}

// Library models have no texture coordinates of their own.
const papered = (model) => model.traverse((x) => { if (x.isMesh && !x.geometry.attributes.uv) x.geometry = boxMap(x.geometry); });

function fetchModel(name) {
  if (!loading.has(name)) {
    loading.set(name, getFile(`models/${name}.glb`).then((data) => loader.parseAsync(data, '')).then(({ scene }) => {
      metres(scene);
      if (/^library\//.test(name)) papered(scene);
      const model = /^library\//.test(name) ? library(name, scene) : /(^|\/)(out|int)_/.test(name) ? flatten(scene) : scene;
      model.traverse((x) => { if (x.isMesh) dress(x); });
      ready.set(name, model);
    }).catch(() => { ready.set(name, null); }));
  }
  return loading.get(name);
}

const plan = (names, by) => [...new Set(names.map((name) => pathOf(name, by)))];
// Textures only lie on detailed models, so "light" does without them. Once they are there, every model gets them.
const papers = (by) => by.things;
const dressed = new Set();
function paper() {
  if (!haveTextures()) return;
  ready.forEach((model, name) => {
    if (!model || dressed.has(name) || name.startsWith('light/')) return;
    dressed.add(name);
    (scenes.get(name) || model).traverse((x) => { if (x.isMesh && !x.material.userData.done) { x.material.userData.done = true; finish(x.material); x.material.needsUpdate = true; } });
  });
}

// load(['out_mast', …]) resolves when all of them are here (or known to be missing).
export async function load(names, by = level) {
  await Promise.all([...plan(names, by).map(fetchModel), ...(papers(by) ? [loadTextures()] : [])]);
  // The detailed one did not arrive: the simple one is better than a box.
  await Promise.all(plan(names, by).filter((name) => ready.get(name) === null && !/^(library|light)\//.test(name)).map((name) => fetchModel('light/' + name)));
  if (papers(by)) paper();
}
export const allReady = (names, by = level) => plan(names, by).every((name) => ready.get(name) || (ready.has(name) && (/\//.test(name) || ready.has('light/' + name)))) && (!papers(by) || haveTextures());

export const axisOf = (name) => (found(name) ? found(name).userData.axis : null); // null: missing

// A copy of a whole model, or null. bare: a library module without its stand.
export function model(name, bare) {
  if (bare && scenes.has(name) && !ready.has(name + BARE)) {
    const made = flatten(scenes.get(name), STAND);
    made.traverse((x) => { if (x.isMesh) dress(x); });
    ready.set(name + BARE, made);
  }
  const got = found(name + (bare ? BARE : ''));
  return got ? got.clone() : null;
}

// Many of one model in rows, drawn in one go: far fewer things to draw. [in a row, rows, step along, step across]; null if the model is missing.
export function bank(name, count, [wide, rows, dx, dy]) {
  const got = found(name), out = new Group(), at = new Matrix4();
  if (!got) return null;
  got.children.forEach((part) => {
    const all = new InstancedMesh(part.geometry, part.material, count);
    for (let i = 0; i < count; i += 1) all.setMatrixAt(i, at.makeTranslation((i % wide - (wide - 1) / 2) * dx, 0, (Math.floor(i / wide) - (rows - 1) / 2) * dy));
    all.castShadow = part.castShadow;
    all.receiveShadow = true;
    out.add(all);
  });
  return out;
}

// A copy of one named part of a shell kit, and its size at scale 1; or null.
export function part(name, partName) {
  const got = found(name), piece = got && got.getObjectByName(partName);
  if (!piece) return null;
  const node = piece.clone(), size = new Box3().setFromObject(node).getSize(new Vector3());
  return { node, size };
}

// The stand-in for a missing model: length × height × width, standing on the ground.
export function box(x, y, z, colour = '#8FA0C0') {
  const mesh = new Mesh(new BoxGeometry(x, y, z), new MeshStandardMaterial({ color: colour, roughness: 0.7 }));
  mesh.position.y = y / 2;
  mesh.castShadow = mesh.receiveShadow = true;
  return new Group().add(mesh);
}
