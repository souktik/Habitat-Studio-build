// The soil heaped over a module that stays put. Same place and thickness as the engine's soil cover; made with the ground's own material.
import { BufferAttribute, BufferGeometry, Mesh } from 'three';
import { axisHeight, foot, lengths, topOf } from './shell.js';

const SLOPE = 25 * Math.PI / 180, LEAN = Math.tan(SLOPE); // the sides lean in by this much
const smooth = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const mix = (a, b, t) => a + (b - a) * t;
const lump = (x, y, z) => 0.5 * Math.sin(x * 1.7 + z * 1.1) * Math.cos(y * 1.9 - x * 0.6) + 0.3 * Math.sin(x * 3.7 - y * 2.9 + z * 3.1) + 0.2 * Math.sin(z * 6.3 + y * 5.1 + x * 5.7);

// A bent sheet of nu × nv cells. at(u, v) gives [x, y, z].
function sheet(nu, nv, material, at) {
  const points = new Float32Array((nu + 1) * (nv + 1) * 3), index = [];
  for (let j = 0; j <= nv; j += 1) for (let i = 0; i <= nu; i += 1) points.set(at(i / nu, j / nv), (j * (nu + 1) + i) * 3);
  for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) { const a = j * (nu + 1) + i, b = a + nu + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(points, 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  const out = new Mesh(shape, material);
  out.castShadow = out.receiveShadow = true;
  return out;
}

// Half outline of the heap from the top (t = 0) to the ground (t = 1): [across, up].
function outline(t, H, R, lean) {
  const bend = 0.62, end = Math.PI / 2 - (lean ? SLOPE : 0);
  if (t < bend) { const a = t / bend * end; return [Math.sin(a) * R, H + Math.cos(a) * R]; }
  const k = (t - bend) / (1 - bend), x = Math.sin(end) * R, y = H + Math.cos(end) * R;
  return [x + (lean ? LEAN : 0) * y * k, y * (1 - k) - 0.05 * k];
}

// clear: how far along +X the soil may go, so that a way out in the side wall stays open.
function lyingHeap(m, thick, clear, material) {
  const H = axisHeight(m), { body, middle } = lengths(m), x0 = middle - body * 0.47, x1 = Math.min(middle + body * 0.47, clear), long = x1 - x0, slope = Math.min(1.5, long * 0.3);
  if (long < 1) return null;
  return sheet(48, 64, material, (u, v) => {
    const x = x0 + u * long, side = v < 0.5 ? -1 : 1, t = Math.abs(v - 0.5) * 2, full = Math.sin(Math.min(1, Math.min(x - x0, x1 - x) / slope) * Math.PI / 2);
    const a = outline(t, H, m.d / 2 + thick, true), b = outline(t, H, m.d * 0.44, false), rough = full * (0.05 + 0.16 * t);
    const across = mix(b[0], a[0], full) + lump(x, a[1], side * 3) * rough, up = mix(b[1], a[1], full) + (t < 0.6 ? lump(x, 1, a[0] * side) * full * 0.05 : 0);
    // the foot of the heap also spreads a little along the module
    const spread = (u - 0.5) * 2 * smooth(t * 1.6 - 0.6) * 0.7;
    return [x + spread, up, side * across];
  });
}

// A round bank with a gap at the hatch (+X), and a layer on the top cap.
function standingHeap(m, thick, material) {
  const r = m.d / 2, { fore } = lengths(m), wall = foot(m) + (m.len - fore) * 0.6, top = topOf(m);
  const narrow = m.type === 'telescopic' ? 0.88 : 1;
  const bank = sheet(96, 24, material, (u, v) => {
    const a = u * Math.PI * 2, open = smooth((Math.min(a, Math.PI * 2 - a) - 0.45) / 0.4), crest = Math.min(1, v / 0.25), down = Math.max(0, (v - 0.25) / 0.75);
    const height = wall * mix(0.05, 1, open), out = (thick + 0.5) * crest + LEAN * height * down, y = height * (1 - down) - 0.05 * down;
    const R = r * (m.type === 'telescopic' ? 0.94 : 0.98) + out * open + lump(Math.cos(a) * 4, y, Math.sin(a) * 4) * 0.2 * open * crest;
    return [Math.cos(a) * R, y, -Math.sin(a) * R];
  });
  const cap = sheet(64, 14, material, (u, v) => {
    const a = u * Math.PI * 2, t = v * 1.25, edge = 1 - smooth((v - 0.75) / 0.25), R = (r * narrow * 0.98 + thick * edge) * Math.sin(t);
    return [Math.cos(a) * R, top - fore + (fore + thick * edge) * Math.cos(t) + lump(Math.cos(a) * R, 1, Math.sin(a) * R) * 0.06 * edge, -Math.sin(a) * R];
  });
  return [bank, cap];
}

export function heap(m, cm, clear, material) {
  const made = m.o === 'standing' ? standingHeap(m, cm / 100, material) : [lyingHeap(m, cm / 100, clear, material)];
  return made.filter(Boolean);
}
