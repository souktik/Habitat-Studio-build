// Shapes on the site plan, seen from above, in metres. Copied from v2 (reference/v2-src/ui_studio.js), then split into functions.
import { colourOf, footprint, signOf } from '../library/units.js';

export const TINT = { rigid: '#DEE2E9', inflatable: '#E0D4BA', telescopic: '#B9C8DF', airlock: '#F0BE3C' };
const SIZE = { mast: [2.4, 2.4, '#3F63B8'], fission: [4.4, 4.4, '#FFC45C'], battery: [6, 2.4, '#59688A'], rfc: [6, 3, '#D6DBE6'], rtg: [4, 2, '#8A90A0'], radiator: [0, 1.4, '#F0F3F8'], comms: [3.2, 3.2, '#C3B5FF'], crop: [0, 4.8, '#5FB85A'], isru: [6, 4, '#C9A57A'], lander: [6.6, 6.6, '#C6A05C'], rover: [3.4, 1.9, '#E8EBF0'], crate: [1.8, 1.4, '#8FA0C0'] };
const n = (v) => +v.toFixed(2);

export const snap = (v, k) => +(Math.round(v / k) * k).toFixed(2);

export const footLength = (m) => (m.o === 'standing' ? m.d : m.len);

// Four corners of a module's footprint, for overlap checks.
export const corners = (m, shrink) => {
  const a = m.a * Math.PI / 180, L = (m.o === 'standing' ? m.d * 0.9 : m.len) / 2 - (shrink || 0), W = m.d / 2 - (shrink || 0), c = Math.cos(a), s = Math.sin(a);
  return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map((k) => [m.x + c * L * k[0] - s * W * k[1], m.y + s * L * k[0] + c * W * k[1]]);
};

export const crosses = (p, q) => [p, q].every((poly) => [0, 1].every((i) => {
  const e = [poly[i + 1][0] - poly[i][0], poly[i + 1][1] - poly[i][1]], n = [-e[1], e[0]];
  const span = (pts) => { const v = pts.map((t) => t[0] * n[0] + t[1] * n[1]); return [Math.min(...v), Math.max(...v)]; };
  const a = span(p), b = span(q);
  return a[1] > b[0] && b[1] > a[0];
}));

// Outside equipment: its size, colour and outline, drawn around its own centre.
export function equipment(e) {
  if (e.part) return libraryShape(e);
  const k = SIZE[e.kind] || SIZE.crate, w = e.kind === 'radiator' ? e.n * 3.6 : e.kind === 'crop' ? e.n : k[0], h = k[1], x = 0, y = 0;
  const round = e.kind === 'fission' || e.kind === 'comms' || e.kind === 'lander';
  return { w, h, round, fill: k[2], d: round ? 'M' + n(x - w / 2) + ' ' + n(y) + 'a' + n(w / 2) + ' ' + n(w / 2) + ' 0 1 0 ' + n(w) + ' 0a' + n(w / 2) + ' ' + n(w / 2) + ' 0 1 0 ' + n(-w) + ' 0Z'
        : e.kind === 'mast' ? 'M' + n(x) + ' ' + n(y - h / 2) + 'L' + n(x + w / 2) + ' ' + n(y) + 'L' + n(x) + ' ' + n(y + h / 2) + 'L' + n(x - w / 2) + ' ' + n(y) + 'Z'
          : 'M' + n(x - w / 2) + ' ' + n(y - h / 2) + 'h' + n(w) + 'v' + n(h) + 'h' + n(-w) + 'Z' };
}

// A library part, landers as a circle like the cargo lander, with a mark on its front (south until it is turned). far: how far it reaches [along x, along y] when turned.
function libraryShape(e) {
  const { w: wide, h: deep } = footprint(e.part, e.each), round = signOf(e.part) === 'rocket', w = round ? Math.max(wide, deep) : wide, h = round ? w : deep, a = (e.a || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), tick = Math.min(w, h) * 0.3;
  const outline = round ? `M${n(-w / 2)} 0a${n(w / 2)} ${n(w / 2)} 0 1 0 ${n(w)} 0a${n(w / 2)} ${n(w / 2)} 0 1 0 ${n(-w)} 0Z` : `M${n(-w / 2)} ${n(-h / 2)}h${n(w)}v${n(h)}h${n(-w)}Z`;
  return { w, h, round, far: round ? [w, w] : [w * c + h * s, w * s + h * c], fill: colourOf(e.part), d: `${outline}M${n(-tick / 2)} ${n(h / 2)}L0 ${n(h / 2 - tick / 2)}L${n(tick / 2)} ${n(h / 2)}` };
}

// Corner of each wheel under a module.
export function wheels(m) {
  const L = footLength(m);
  return [-0.3, 0.3].reduce((t, k) => t.concat([-1, 1].map((side) => ({ x: n(k * L - 0.7), y: n(side * (m.d / 2) - 0.35) }))), []);
}

export const cornerRadius = (m) => n(m.o === 'standing' ? m.d / 2 : m.type === 'inflatable' ? m.d * 0.42 : m.d * 0.18);

// Ids of the modules that overlap another one.
export function overlaps(mods) {
  const hit = new Set();
  mods.forEach((m, i) => mods.slice(i + 1).forEach((o) => { if (crosses(corners(m, 0.05), corners(o, 0.05))) { hit.add(m.id); hit.add(o.id); } }));
  return hit;
}

// Open ground between two modules, along the line between their centres.
export function gapBetween(p, q) {
  const dx = q.x - p.x, dy = q.y - p.y, angle = Math.atan2(dy, dx);
  const half = (m) => {
    const turn = angle - m.a * Math.PI / 180;
    return m.o === 'standing' ? m.d / 2 : Math.min(m.len / 2 / Math.max(1e-6, Math.abs(Math.cos(turn))), m.d / 2 / Math.max(1e-6, Math.abs(Math.sin(turn))));
  };
  return Math.hypot(dx, dy) - half(p) - half(q);
}

// The part of the site to show in a box of width × height pixels. Returns x, y, w, h (y down) and u, the metres in one pixel.
export function viewOf(mods, outside, width, height) {
  const LABEL = 48; // pixels kept free on each side of an outside item for half its name
  let box = null, u = 0;
  for (let pass = 0; pass < 4; pass += 1) { // names keep their size on screen, so the room they need grows with u
    box = [Infinity, Infinity, -Infinity, -Infinity];
    const add = (x, y, r, t) => { box = [Math.min(box[0], x - r), Math.min(box[1], y - t), Math.max(box[2], x + r), Math.max(box[3], y + t)]; };
    mods.forEach((m) => corners(m).forEach(([x, y]) => add(x, y, 3, 3)));
    outside.forEach((e) => { const shape = equipment(e), [w, h] = shape.far || [shape.w, shape.h]; add(e.x, e.y, Math.max(8, w / 2 + 2, LABEL * u), h / 2 + 5); });
    if (!Number.isFinite(box[0])) add(0, 0, 25, 16);
    u = Math.max((box[2] - box[0]) / width, (box[3] - box[1]) / height, 50 / Math.max(width, height));
  }
  return { x: (box[0] + box[2] - width * u) / 2, y: (-box[1] - box[3] - height * u) / 2, w: width * u, h: height * u, u };
}
