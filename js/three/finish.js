// The surfaces: which texture lies on which material, and how many metres one picture of it covers. The pictures are made by tools/textures.mjs.
// A material is known by its name in the .sculta files. Textures are only used with "Detail: high".
import { BufferAttribute, Texture, Color, RepeatWrapping, SRGBColorSpace, Vector2 } from 'three';
import { getFile } from './fetch.js';

// size: metres. rough: has a picture of its shine. In ON: [set, metres, relief, false for the relief without the colours].
const SETS = { fabric: { size: 1 }, foil: { size: 1, rough: true }, metal: { size: 0.5, rough: true }, cells: { size: 0.5, rough: true }, regolith: { size: 2 }, panel: { size: 1, rough: true }, paint: { size: 1, rough: true }, sack: { size: 0.8 } };
const PAINTED = 'white case main bed shield dish core red blue pale green oxygen hydrogen rail rails radiator mast', METAL = 'steel trim door deck tubes engine dark';
const ON = {
  hull: ['panel'], cap: ['panel'], fabric: ['fabric'], webbing: ['sack', 0.35, 0.5], cloth: ['sack', 0.3, 0.5, false], seat: ['sack', 0.3, 0.4, false], foil: ['foil'], kapton: ['foil'], cells: ['cells'], sack: ['sack'], soil: ['regolith'],
  ...Object.fromEntries(PAINTED.split(' ').map((name) => [name, ['paint']])), ...Object.fromEntries(METAL.split(' ').map((name) => [name, ['metal']]))
};
// The picture of the cells has its own colours, so its material is nearly white; foil and metal must shine to look like metal.
const CHANGE = { fabric: { color: '#F2F1EC' }, webbing: { color: '#B3AD9F' }, cells: { color: '#3E6FE0', metalness: 0.25, roughness: 0.32 }, foil: { metalness: 0.72, roughness: 0.36 }, kapton: { metalness: 0.6, roughness: 0.4 }, cap: { roughness: 0.6 }, hull: { roughness: 0.6 } };
const DEEP = 0.6; // tools/textures.mjs writes the shine at 0.6 of its value, so that a spot can be rougher than its material

const pictures = new Map(), shared = new Map();
async function picture(name) {
  const image = new Image();
  image.src = URL.createObjectURL(new Blob([await getFile(`img/textures/${name}.webp`)], { type: 'image/webp' }));
  await image.decode();
  URL.revokeObjectURL(image.src);
  return image;
}
const fetched = (name) => { if (!pictures.has(name)) pictures.set(name, picture(name).catch(() => null)); return pictures.get(name); };
const namesOf = (set) => [set + '-colour', set + '-normal', ...(SETS[set].rough ? [set + '-rough'] : [])];

// All pictures, before the first drawing: a material must not change its shader later.
const ready = new Map();
let all = null;
export const loadTextures = () => { all = all || Promise.all(Object.keys(SETS).flatMap(namesOf).map(async (name) => { ready.set(name, await fetched(name)); })); return all; };
export const haveTextures = () => ready.size === Object.keys(SETS).flatMap(namesOf).length;

// One texture for each picture and size.
export function texture(name, size) {
  const key = name + size, image = ready.get(name);
  if (!image) return null;
  if (!shared.has(key)) {
    const made = new Texture(image);
    made.needsUpdate = true;
    made.wrapS = made.wrapT = RepeatWrapping;
    made.repeat.setScalar(1 / size);
    made.anisotropy = 8;
    if (name.endsWith('-colour')) made.colorSpace = SRGBColorSpace;
    shared.set(key, made);
  }
  return shared.get(key);
}

// Lays the texture that belongs to a material on it. Its texture coordinates must be in metres.
export function finish(material, name = material.name) {
  const [set, size = SETS[set] && SETS[set].size, bump = 1, coloured = true] = ON[name] || [];
  if (!set || material.transparent || !texture(set + '-normal', size)) return material;
  const { color, ...rest } = CHANGE[name] || {};
  if (color) material.color = new Color(color);
  Object.assign(material, rest, { normalMap: texture(set + '-normal', size), normalScale: new Vector2(bump, bump), map: coloured ? texture(set + '-colour', size) : null });
  if (SETS[set].rough) { material.roughnessMap = texture(set + '-rough', size); material.roughness /= DEEP; }
  return material;
}

// Texture coordinates in metres for a shape that has none: each triangle is seen from the side it faces.
export function boxMap(shape) {
  const out = shape.index ? shape.toNonIndexed() : shape, at = out.attributes.position, uv = new Float32Array(at.count * 2);
  for (let i = 0; i < at.count; i += 3) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = [0, 1, 2].flatMap((k) => [at.getX(i + k), at.getY(i + k), at.getZ(i + k)]), u = [bx - ax, by - ay, bz - az], v = [cx - ax, cy - ay, cz - az];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]].map(Math.abs), side = n[1] >= n[0] && n[1] >= n[2] ? 1 : n[0] >= n[2] ? 0 : 2;
    for (let k = i; k < i + 3; k += 1) uv.set(side === 1 ? [at.getX(k), at.getZ(k)] : side === 0 ? [at.getZ(k), at.getY(k)] : [at.getX(k), at.getY(k)], k * 2);
  }
  out.setAttribute('uv', new BufferAttribute(uv, 2));
  return out;
}
