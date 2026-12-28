// Runs in the browser for library-pictures.mjs: draws one library model on its own, or beside a person 1.8 m tall. No perspective, so the two can be compared.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), loader = new GLTFLoader();
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;

// What metal and glass mirror: a pale room with three bright panels.
function studio() {
  const all = new T.Scene(), glow = (colour, power, w, h, ...at) => { const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(colour).multiplyScalar(power), side: T.DoubleSide })); mesh.position.set(...at); mesh.lookAt(0, 0, 0); all.add(mesh); };
  all.add(new T.Mesh(new T.SphereGeometry(20, 24, 12), new T.MeshBasicMaterial({ color: '#8E9BA8', side: T.BackSide })));
  glow('#ffffff', 9, 12, 7, -6, 11, 7);
  glow('#ffffff', 5, 5, 12, -14, 3, 3);
  glow('#dfeaff', 4, 5, 12, 13, 4, 5);
  glow('#39434d', 1, 40, 40, 0, -8, 0);
  return all;
}
const room = new T.PMREMGenerator(renderer).fromScene(studio(), 0.03).texture;

// A plain figure, 1.8 m from the ground to the top of the head.
function person() {
  const all = new T.Group(), skin = new T.MeshStandardMaterial({ color: '#2F6FC4', roughness: 0.75 });
  // A soft limb through rings: [x, y, z, width, depth] from one end to the other.
  const body = (rings, round = 18) => {
    const n = 60, at = [], index = [], spine = new T.CatmullRomCurve3(rings.map(([x, y, z]) => new T.Vector3(x, y, z))), girth = new T.CatmullRomCurve3(rings.map(([, , , w, d], i) => new T.Vector3(w, d, i * 0.05)));
    for (let i = 0; i <= n; i++) { const p = spine.getPoint(i / n), g = girth.getPoint(i / n); for (let j = 0; j < round; j++) { const a = j / round * 2 * Math.PI; at.push(p.x + Math.cos(a) * g.x / 2, p.y, p.z + Math.sin(a) * g.y / 2); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < round; j++) { const a = i * round + j, b = i * round + (j + 1) % round; index.push(a, a + round, b, b, a + round, b + round); }
    const shape = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3));
    shape.setIndex(index);
    shape.computeVertexNormals();
    skin.side = T.DoubleSide;
    all.add(new T.Mesh(shape, skin));
  };
  body([[0, 1.8, 0, 0.01, 0.01], [0, 1.775, 0, 0.11, 0.13], [0, 1.71, 0.005, 0.155, 0.195], [0, 1.63, 0.01, 0.14, 0.175], [0, 1.565, 0.012, 0.1, 0.12], [0, 1.5, 0, 0.115, 0.115], [0, 1.45, 0, 0.3, 0.16], [0, 1.4, 0, 0.4, 0.2], [0, 1.28, 0, 0.36, 0.225], [0, 1.12, 0, 0.29, 0.19], [0, 0.98, 0, 0.34, 0.22], [0, 0.88, 0, 0.33, 0.21], [0, 0.82, 0, 0.2, 0.12]], 24);
  [-1, 1].forEach((s) => {
    body([[s * 0.165, 1.45, 0, 0.02, 0.02], [s * 0.19, 1.42, 0, 0.1, 0.11], [s * 0.225, 1.3, 0, 0.095, 0.1], [s * 0.25, 1.12, 0, 0.078, 0.082], [s * 0.262, 0.98, 0.015, 0.068, 0.072], [s * 0.268, 0.85, 0.035, 0.05, 0.062], [s * 0.268, 0.77, 0.045, 0.045, 0.085], [s * 0.266, 0.68, 0.05, 0.02, 0.03]]);
    body([[s * 0.085, 0.92, 0, 0.15, 0.18], [s * 0.09, 0.78, 0, 0.165, 0.18], [s * 0.095, 0.52, 0.005, 0.115, 0.125], [s * 0.098, 0.38, -0.01, 0.11, 0.125], [s * 0.1, 0.12, -0.01, 0.07, 0.08], [s * 0.1, 0.08, 0.02, 0.085, 0.16], [s * 0.103, 0.03, 0.05, 0.1, 0.25], [s * 0.103, 0, 0.05, 0.1, 0.25]]);
  });
  return all;
}

const loaded = new Map();
const load = async (id) => { if (!loaded.has(id)) loaded.set(id, (await loader.loadAsync(`/models/library/${id}.glb`)).scene); return loaded.get(id).clone(); };

// How far the points of an object reach in the camera's own directions: { right: [least, most], up: … }.
function reach(objects, right, up) {
  const v = new T.Vector3(), out = { right: [Infinity, -Infinity], up: [Infinity, -Infinity] };
  const add = (list, n) => { list[0] = Math.min(list[0], n); list[1] = Math.max(list[1], n); };
  objects.forEach((o) => { o.updateMatrixWorld(true); o.traverse((x) => { if (!x.isMesh) return; const p = x.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(x.matrixWorld); add(out.right, v.dot(right)); add(out.up, v.dot(up)); } }); });
  return out;
}

// shot: { id, w, h, person, turn (degrees round), rise (degrees above the ground), type, quality } → base64
export async function draw({ id, w, h, beside, turn = 32, rise = 14, pad = 0.05, quality = 0.86 }) {
  const scene = new T.Scene(), thing = await load(id), a = turn * Math.PI / 180, b = rise * Math.PI / 180;
  const toEye = new T.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)), right = new T.Vector3(Math.cos(a), 0, -Math.sin(a)), up = new T.Vector3().crossVectors(toEye, right);
  scene.environment = room;
  scene.environmentIntensity = 0.55;
  thing.traverse((x) => { if (x.isMesh) { x.castShadow = x.receiveShadow = true; } });
  scene.add(thing);
  const shown = [thing];
  if (beside) {
    const who = person(), edge = reach([thing], right, up).right[0], size = new T.Box3().setFromObject(thing).getSize(new T.Vector3());
    who.position.copy(right).multiplyScalar(edge - Math.max(0.5, Math.min(1.1, size.length() * 0.06)));
    who.traverse((x) => { x.castShadow = true; });
    scene.add(who);
    shown.push(who);
  }
  const r = reach(shown, right, up), wide = r.right[1] - r.right[0], tall = r.up[1] - r.up[0], k = Math.max(wide / w, tall / h) * (1 + 2 * pad), far = Math.max(wide, tall) * 4 + 10;
  const camera = new T.OrthographicCamera(-w * k / 2, w * k / 2, h * k / 2, -h * k / 2, 0.01, far * 2);
  camera.position.copy(right).multiplyScalar((r.right[0] + r.right[1]) / 2).addScaledVector(up, beside ? r.up[0] - pad * h * k + h * k / 2 : (r.up[0] + r.up[1]) / 2).addScaledVector(toEye, far);
  camera.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right, up, toEye));

  const R = Math.max(wide, tall), sun = new T.DirectionalLight('#ffffff', 2.6), fill = new T.DirectionalLight('#dfeaff', 0.7);
  sun.position.copy(toEye).multiplyScalar(0.62).addScaledVector(right, -0.42).add(new T.Vector3(0, 1.7, 0)).multiplyScalar(R * 1.6);
  fill.position.copy(toEye).addScaledVector(right, 1.4).multiplyScalar(R);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 0.01, far: R * 5 });
  sun.shadow.normalBias = R * 0.0012;
  sun.shadow.bias = -0.0004;
  const floor = new T.Mesh(new T.PlaneGeometry(R * 8, R * 8).rotateX(-Math.PI / 2), new T.ShadowMaterial({ color: '#12202E', opacity: 0.22 }));
  floor.receiveShadow = true;
  scene.add(sun, fill, floor);
  renderer.setSize(w, h, false);
  renderer.render(scene, camera);
  sun.shadow.dispose();
  return { data: renderer.domElement.toDataURL('image/webp', quality).split(',')[1], metres: wide };
}
