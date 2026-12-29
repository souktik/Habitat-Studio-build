// Cuts real openings through meshes: what lies inside the shape of a hole is taken away, triangle by triangle, so that the opening is there for light, shadows, the section cut and measuring too.
import { BufferAttribute, Matrix4, Plane, Vector3 } from 'three';

const SIDES = 32, DEEP = 0.7, HAIR = 1e-6; // sides of a round hole; how far into the module a hole reaches (metres)

// The faces of a hole: a prism along Z, with the planes looking outwards.
function facesOf({ w, h, round, outer }) {
  const n = round ? SIDES : 4, k = round ? Math.cos(Math.PI / n) : 1;
  return [...Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * (i + (round ? 0.5 : 0)) / n, c = Math.cos(a), s = Math.sin(a); return new Plane(new Vector3(c, s, 0), -(round ? w / 2 * k : Math.abs(c) * w / 2 + Math.abs(s) * h / 2)); }), new Plane(new Vector3(0, 0, 1), -(outer + 0.45)), new Plane(new Vector3(0, 0, -1), -DEEP)];
}

// Cuts a polygon by a plane: [what is outside, what is inside]. A corner is { p (in the frame of the hole), v (all its values) }.
function split(poly, plane) {
  const out = [], inner = [], far = poly.map((c) => plane.distanceToPoint(c.p));
  if (far.every((d) => d <= HAIR)) return [null, poly];
  if (far.every((d) => d >= -HAIR)) return [poly, null];
  poly.forEach((c, i) => {
    const j = (i + 1) % poly.length, d = far[i], e = far[j];
    if (d >= 0) out.push(c);
    if (d <= 0) inner.push(c);
    if ((d > 0 && e < 0) || (d < 0 && e > 0)) { const k = d / (d - e), o = poly[j], mid = { p: c.p.clone().lerp(o.p, k), v: c.v.map((x, q) => x + (o.v[q] - x) * k) }; out.push(mid); inner.push(mid); }
  });
  return [out.length > 2 ? out : null, inner.length > 2 ? inner : null];
}

// The mesh with one hole in it: a new geometry, or null if the hole misses it.
function pierced(geometry, toHole, hole) {
  const names = Object.keys(geometry.attributes), list = names.map((k) => geometry.attributes[k]), sizes = list.map((a) => a.itemSize), { index } = geometry, position = geometry.attributes.position, count = index ? index.count : position.count;
  const faces = facesOf(hole), most = new Vector3(hole.w / 2, hole.h / 2, hole.outer + 0.45), id = (i) => (index ? index.getX(i) : i), spots = [new Vector3(), new Vector3(), new Vector3()], kept = [], extra = [];
  let hit = false;
  const values = (i) => list.flatMap((a, k) => Array.from({ length: sizes[k] }, (_, q) => a.getComponent(i, q)));
  for (let i = 0; i < count; i += 3) {
    const ids = [id(i), id(i + 1), id(i + 2)];
    spots.forEach((p, k) => p.fromBufferAttribute(position, ids[k]).applyMatrix4(toHole));
    const beside = ['x', 'y'].some((k) => spots.every((p) => p[k] > most[k]) || spots.every((p) => p[k] < -most[k])) || spots.every((p) => p.z > most.z) || spots.every((p) => p.z < -DEEP);
    if (beside) { kept.push(...ids); continue; }
    let inner = ids.map((v, k) => ({ p: spots[k].clone(), v: values(v) }));
    const pieces = [];
    for (const face of faces) { const [out, rest] = split(inner, face); if (out) pieces.push(out); inner = rest; if (!inner) break; }
    if (!inner) { kept.push(...ids); continue; }
    hit = true;
    pieces.forEach((poly) => { for (let k = 2; k < poly.length; k += 1) extra.push(poly[0].v, poly[k - 1].v, poly[k].v); });
  }
  if (!hit) return null;
  const out = geometry.clone(), from = position.count;
  out.userData = {};
  let start = 0;
  names.forEach((name, k) => {
    const size = sizes[k], data = new Float32Array((from + extra.length) * size);
    for (let i = 0; i < from; i += 1) for (let q = 0; q < size; q += 1) data[i * size + q] = list[k].getComponent(i, q);
    extra.forEach((v, i) => { for (let q = 0; q < size; q += 1) data[(from + i) * size + q] = v[start + q]; });
    out.setAttribute(name, new BufferAttribute(data, size));
    start += size;
  });
  extra.forEach((_, i) => kept.push(from + i));
  out.setIndex(kept);
  out.boundingBox = out.boundingSphere = null;
  return out;
}

// holes: [{ back (from the frame of root to the frame of the hole, whose Z looks outwards), w, h, round, outer }]. Shared geometry is left as it is and replaced by a copy.
export function cutHoles(root, holes) {
  if (!holes.length) return root;
  root.updateMatrixWorld(true);
  const home = root.matrixWorld.clone().invert(), all = [];
  root.traverse((x) => { if (x.isMesh && !x.isInstancedMesh) all.push(x); });
  all.forEach((x) => holes.forEach((hole) => {
    const next = pierced(x.geometry, new Matrix4().multiplyMatrices(hole.back, home).multiply(x.matrixWorld), hole);
    if (!next) return;
    if (!x.geometry.userData.keep) x.geometry.dispose();
    x.geometry = next;
  }));
  return root;
}
