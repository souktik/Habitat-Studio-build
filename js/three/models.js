// Loads the GLB models once each and hands out copies. A model that is missing or broken gives null, and the caller draws a box.
import { Box3, Group, Mesh, MeshStandardMaterial, BoxGeometry, Vector3 } from 'three';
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
function flatten(scene) {
  const byMaterial = new Map(), out = new Group();
  scene.updateMatrixWorld(true);
  scene.traverse((x) => {
    if (!x.isMesh) return;
    const list = byMaterial.get(x.material) || [];
    list.push(x.geometry.clone().applyMatrix4(x.matrixWorld));
    byMaterial.set(x.material, list);
  });
  byMaterial.forEach((list, material) => out.add(new Mesh(list.length > 1 ? mergeGeometries(list) : list[0], material)));
  return out;
}

function fetchModel(name) {
  if (!loading.has(name)) {
    loading.set(name, loader.loadAsync(new URL(`../../models/${name}.glb`, import.meta.url).href).then(({ scene }) => {
      const model = /^(out|int)_/.test(name) ? flatten(scene) : scene;
      model.traverse((x) => { if (x.isMesh) dress(x); });
      ready.set(name, model);
    }).catch(() => { ready.set(name, null); }));
  }
  return loading.get(name);
}

// load(['out_mast', …]) resolves when all of them are here (or known to be missing).
export const load = (names) => Promise.all([...new Set(names)].map(fetchModel));
export const allReady = (names) => names.every((name) => ready.has(name));

// A copy of a whole model, or null.
export const model = (name) => { const got = ready.get(name); return got ? got.clone() : null; };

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
