// Loads the GLB models once each and hands out copies. A model that is missing or broken gives null, and the caller draws a box.
import { Box3, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, BoxGeometry, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const loader = new GLTFLoader(), ready = new Map(), loading = new Map();

// Shared shapes and materials are marked, so that throwing a base away does not throw them away too.
const keep = (mesh) => { mesh.geometry.userData.keep = true; mesh.material.userData.keep = true; };

function dress(mesh) {
  const glass = mesh.material.transparent;
  mesh.castShadow = !glass;
  mesh.receiveShadow = true;
  if (glass) mesh.material.depthWrite = false;
  keep(mesh);
}

// Outside items and interior fittings are never taken apart, so all parts with one material become one mesh: far fewer things to draw.
function flatten(scene, leaveOut) {
  const byMaterial = new Map(), out = new Group();
  scene.updateMatrixWorld(true);
  scene.traverse((x) => {
    if (!x.isMesh || (leaveOut && leaveOut.test(x.name))) return;
    const list = byMaterial.get(x.material) || [];
    list.push(x.geometry.clone().applyMatrix4(x.matrixWorld));
    byMaterial.set(x.material, list);
  });
  byMaterial.forEach((list, material) => out.add(new Mesh(list.length > 1 ? mergeGeometries(list) : list[0], material)));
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

function fetchModel(name) {
  if (!loading.has(name)) {
    loading.set(name, loader.loadAsync(new URL(`../../models/${name}.glb`, import.meta.url).href).then(({ scene }) => {
      const model = /^library\//.test(name) ? library(name, scene) : /^(out|int)_/.test(name) ? flatten(scene) : scene;
      model.traverse((x) => { if (x.isMesh) dress(x); });
      ready.set(name, model);
    }).catch(() => { ready.set(name, null); }));
  }
  return loading.get(name);
}

// load(['out_mast', …]) resolves when all of them are here (or known to be missing).
export const load = (names) => Promise.all([...new Set(names)].map(fetchModel));
export const allReady = (names) => names.every((name) => ready.has(name));

export const axisOf = (name) => (ready.get(name) ? ready.get(name).userData.axis : null); // null: missing

// A copy of a whole model, or null. bare: a library module without its stand.
export function model(name, bare) {
  if (bare && scenes.has(name) && !ready.has(name + BARE)) {
    const made = flatten(scenes.get(name), STAND);
    made.traverse((x) => { if (x.isMesh) dress(x); });
    ready.set(name + BARE, made);
  }
  const got = ready.get(name + (bare ? BARE : ''));
  return got ? got.clone() : null;
}

// Many of one model in rows, drawn in one go: far fewer things to draw. [in a row, rows, step along, step across]; null if the model is missing.
export function bank(name, count, [wide, rows, dx, dy]) {
  const got = ready.get(name), out = new Group(), at = new Matrix4();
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
  const got = ready.get(name), found = got && got.getObjectByName(partName);
  if (!found) return null;
  const node = found.clone(), size = new Box3().setFromObject(node).getSize(new Vector3());
  return { node, size };
}

// The stand-in for a missing model: length × height × width, standing on the ground.
export function box(x, y, z, colour = '#8FA0C0') {
  const mesh = new Mesh(new BoxGeometry(x, y, z), new MeshStandardMaterial({ color: colour, roughness: 0.7 }));
  mesh.position.y = y / 2;
  mesh.castShadow = mesh.receiveShadow = true;
  return new Group().add(mesh);
}
