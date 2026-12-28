// Builds the whole base from E.layout and E.outsideItems. The engine's x goes right and its y goes away, so y becomes -Z here.
import * as E from '../../core/engine.js';
import { Box3, BoxGeometry, Group, Vector3 } from 'three';
import { bankOf, footprint } from '../library/units.js';
import { bank, box, model } from './models.js';
import { PAINT, connector, mesh, steps, suit } from './parts.js';
import { KIT, axisHeight, insideHull, shell, topOf } from './shell.js';
import { heap } from './cover.js';
import { insides } from './section.js';
import { WORLD, makeWorld } from './world.js';

const RAD = Math.PI / 180;
// Which function a part belongs to (Systems tab).
const FN = { mast: 'power', fission: 'power', battery: 'power', rfc: 'power', rtg: 'power', radiator: 'heat', comms: 'comms', crop: 'food', isru: 'isru', rover: 'exit' };
// Several of one kind stand in rows: [across, away, in a row]. Length, height and width of the stand-in box come last.
const ROWS = { battery: [1.5, 1.5, 4], rfc: [1.7, 2, 4], rtg: [1.1, 1.1, 4], radiator: [3.6, 0, 99] };
const SIZE = { mast: [2, 11, 3.6], fission: [4.2, 5.4, 4.2], battery: [1.3, 1.2, 1], rfc: [1.5, 2.3, 1.8], rtg: [0.8, 0.9, 0.8], radiator: [3.3, 3.5, 1.4], comms: [2.6, 6, 3.2], crop: [6, 2.4, 4.8], isru: [6, 3, 3.8], rover: [3.3, 2, 1.9], lander: [4.9, 5.2, 4.9], crate: [1.8, 1.2, 1.4] };
const TURN = { rover: 0.5, lander: -1.9 };

const parts = (c) => ({ plan: E.layout(c), outside: E.outsideItems(c) });

// The model files this base uses.
export function needed(c) {
  const { plan, outside } = parts(c), kits = plan.mods.map((m) => KIT[m.type] || KIT.rigid);
  return [...new Set([...kits, ...plan.mods.filter((m) => m.part).map((m) => 'library/' + m.part), ...(plan.hatches.length ? ['airlock'] : []), ...outside.map((e) => (e.part ? 'library/' + e.part : 'out_' + e.kind))])];
}

// Two bases with the same text look the same, so nothing has to be built again.
export function looks(c, soil) {
  const { plan, outside } = parts(c), { exit, cover, mobile } = c.design;
  return JSON.stringify([c.site, soil, exit, cover, mobile, plan.mods, plan.links, plan.hatches, outside]);
}

export const hasSoil = (c) => c.design.cover > 0 && !c.design.mobile && E.layout(c).mods.some((m) => !m.mob && m.type !== 'airlock');

// A part of the component library, at the angle it has on the site plan.
function libraryItem(e) {
  const name = 'library/' + e.part, { w, h, top } = footprint(e.part, e.each), out = new Group().add((e.each > 1 ? bank(name, e.each, bankOf(e.part, e.each)) : model(name)) || box(w, top || 3, h));
  out.rotation.y = (e.a || 0) * RAD;
  return out;
}

function outsideItem(e, site) {
  if (e.part) return libraryItem(e);
  const out = new Group(), [across, away, most] = ROWS[e.kind] || [0, 0, 1], sections = e.kind === 'crop' ? Math.max(1, Math.round(e.n / 6)) : 0;
  const one = () => model('out_' + e.kind) || box(...(SIZE[e.kind] || SIZE.crate));
  if (sections) {
    for (let i = 0; i < sections; i += 1) { const x = one(); x.scale.x = e.n / 6 / sections; x.position.x = (i - (sections - 1) / 2) * e.n / sections; out.add(x); }
  } else if (ROWS[e.kind]) {
    const rows = Math.ceil(e.n / most), wide = Math.min(e.n, most);
    for (let i = 0; i < e.n; i += 1) { const x = one(); x.position.set((i % most - (wide - 1) / 2) * across, 0, ((rows - 1) / 2 - Math.floor(i / most)) * away); out.add(x); }
  } else out.add(one());
  if (e.kind === 'mast') { out.rotation.y = WORLD[site].sun[0] * RAD; if (site === 'mars') out.scale.setScalar(0.48); } // cells face the Sun; shorter in the wind
  else if (e.kind === 'comms') out.rotation.y = WORLD[site].earth[0] * RAD;
  else out.rotation.y = TURN[e.kind] || 0;
  return out;
}

// Directions, in degrees and seen from the module itself, in which its connectors leave.
const linkAngles = (plan, i) => plan.links.filter(([a, b]) => a === i || b === i).map(([a, b]) => {
  const m = plan.mods[i], o = plan.mods[a === i ? b : a];
  return Math.atan2(o.y - m.y, o.x - m.x) / RAD - m.a;
});
const gap = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);

// Which way a module's way out points (degrees, seen from the module): away from connectors, and to the sunny front if it can.
function doorAngle(plan, i) {
  const m = plan.mods[i], busy = linkAngles(plan, i), choices = m.o === 'standing' ? [0, 90, 180, 270] : m.type === 'airlock' ? [0, 180] : [90, 270];
  const cost = (a) => (busy.some((b) => gap(a, b) < 50) ? 10 : 0) + gap(a + m.a, 270) / 180;
  return choices.reduce((best, a) => (cost(a) < cost(best) - 1e-6 ? a : best));
}

// The way out, going along +Z from the hull at the origin. H: height of the module's axis.
function wayOut(kind, H, bare) {
  const out = new Group();
  if (kind === 'suitport' && !bare) {
    const floor = H - 1.05;
    [-0.62, 0.62].forEach((x) => {
      const s = suit();
      s.position.set(x, floor, 0.5);
      s.rotation.y = -Math.PI / 2;
      out.add(s, mesh(new BoxGeometry(0.86, 1.5, 0.3), PAINT.rail, x, floor + 1.15, -0.04), mesh(new BoxGeometry(0.66, 1.3, 0.1), PAINT.dark, x, floor + 1.15, 0.13));
    });
    const stairs = steps(floor - 0.08);
    stairs.position.z = 1.3;
    out.add(mesh(new BoxGeometry(2.6, 0.08, 1.3), PAINT.steel, 0, floor - 0.08, 0.65), stairs);
    [[-1.2, 1.2], [1.2, 1.2]].forEach(([x, z]) => out.add(mesh(new BoxGeometry(0.1, floor - 0.1, 0.1), PAINT.dark, x, (floor - 0.1) / 2, z)));
    return { node: out, long: 1.3 };
  }
  const long = bare ? 0 : 2.4, floor = H - (bare ? 0.75 : 1.1), stairs = steps(floor);
  if (!bare) {
    const chamber = shell({ type: 'airlock', o: 'lying', d: 2.3, len: 3.2, lift: H - 0.2 - 1.15 });
    chamber.rotation.y = -Math.PI / 2;
    chamber.position.z = long - 1.6;
    out.add(chamber);
  }
  stairs.position.z = long + 0.05;
  out.add(stairs);
  return { node: out, long };
}

function addLink(group, plan, [i, j, kind], k) {
  const a = plan.mods[i], b = plan.mods[j], way = Math.atan2(b.y - a.y, b.x - a.x), far = Math.hypot(b.x - a.x, b.y - a.y);
  const surface = (m, dir) => { const t = dir - m.a * RAD; let r = 0.2; while (r < 20 && insideHull(m, Math.cos(t) * r, Math.sin(t) * r)) r += 0.05; return r; };
  const from = surface(a, way), to = far - surface(b, way + Math.PI);
  if (to - from < 0.1) return; // the modules touch or overlap
  const link = connector(kind, from - 0.7, to + 0.7, from, to), holder = new Group().add(link);
  holder.position.set(a.x, Math.min(axisHeight(a), axisHeight(b)), -a.y);
  holder.rotation.y = way;
  Object.assign(holder.userData, { fn: 'shell', step: 'link' + k, key: `${a.id}-${b.id}` });
  group.add(holder);
}

// userData.key: what the site plan and the model tree call the part.
// Parts that go up in one of the engine's build steps carry its key in userData.step, for the build film.
// Returns { group, labels: [{ at, text, main }], solids (where the modules are), reach (radius of the used ground) }.
export function buildBase(c, soil, ground) {
  const { plan, outside } = parts(c), { mods, hatches } = plan, { design, site } = c, group = new Group(), labels = [], solids = [], used = mods.length ? mods : outside;
  const middle = (key) => (used.length ? (Math.min(...used.map((m) => m[key])) + Math.max(...used.map((m) => m[key]))) / 2 : 0), cx = middle('x'), cy = middle('y');
  const thick = soil && hasSoil(c) ? design.cover : 0;
  const label = (x, height, y, text, main, key, of = key) => labels.push({ at: new Vector3(x - cx, height, cy - y), text, main, key, of }); // of: the part it goes away with
  let far = 14, crew = null;

  mods.forEach((m, i) => {
    const open = hatches.includes(i), angle = open ? doorAngle(plan, i) : 0, upright = m.o === 'standing', side = angle === 270 ? 1 : -1; // 270 is the module's +Z side
    const place = new Group(), H = axisHeight(m), sacks = thick && !m.mob && m.type !== 'airlock', body = shell(m, open && !upright ? side : 0, !!sacks);
    place.position.set(m.x, 0, -m.y);
    place.rotation.y = (m.a + (upright ? angle : 0)) * RAD;
    body.userData.fn = 'shell';
    Object.assign(place.userData, { step: 'mod' + i, mod: m, key: m.id });
    place.add(body);
    if (sacks) {
      const gaps = linkAngles(plan, i).map((a) => ({ angle: (a - (upright ? angle : 0)) * RAD })), cover = heap(m, thick, open ? [...gaps, { door: true, angle: upright ? 0 : angle * RAD, x: m.len * 0.3 }] : gaps, ground);
      Object.assign(cover.userData, { fn: 'rad', step: 'cover' });
      place.add(cover);
    }
    if (open) {
      const bare = m.type === 'airlock', { node, long } = wayOut(design.exit, H, bare), at = new Vector3();
      if (upright) at.set(m.d / 2, 0, 0); else if (bare) at.set((angle ? -1 : 1) * m.len / 2, 0, 0); else at.set(m.len * 0.3, 0, side * m.d / 2);
      node.position.copy(at);
      node.rotation.y = upright ? Math.PI / 2 : bare ? (angle ? -Math.PI / 2 : Math.PI / 2) : side > 0 ? 0 : Math.PI;
      Object.assign(node.userData, { fn: 'exit', step: hatches.indexOf(i) ? 'exit1' : 'exit0' });
      place.add(node);
      place.updateMatrixWorld(true);
      const spot = node.localToWorld(new Vector3(0, H + 0.4, long * 0.7));
      if (!bare) label(spot.x, spot.y, -spot.z, design.exit === 'suitport' ? 'Suitport' : 'Airlock', false, undefined, m.id);
      if (!crew) crew = [[4.1, 1.6, 0.4, 2.7], [6, 2.4, 0, -2.2]].map(([x, out, swing, turn]) => ({ of: m.id, at: node.localToWorld(new Vector3(x, 0, long + out)), swing, turn, way: [node.localToWorld(new Vector3(0, H - 1.1, 0)), node.localToWorld(new Vector3(0, 0, long + 2.8))] }));
    }
    group.add(place);
    const long = (upright ? m.d : m.len) * 0.42, wide = m.d * 0.42, low = H - m.d * 0.42; // a bit smaller than the hull
    solids.push({ place, box: new Box3(new Vector3(-long, low, -wide), new Vector3(long, topOf(m) - m.d * 0.08, wide)) });
    label(m.x, topOf(m) + thick / 100 + 0.5, m.y, `${m.id} ${m.name || E.SHELL_TYPES[m.type][0]}`, true, m.id);
    far = Math.max(far, Math.hypot(m.x - cx, m.y - cy) + Math.max(m.len, m.d) / 2 + 3);
  });
  plan.links.forEach((link, k) => addLink(group, plan, link, k));
  (crew || []).forEach(({ of, at, swing, turn, way }) => { // two people outside, so the size of everything is clear
    const person = suit(swing);
    person.position.set(at.x, 0, at.z);
    person.rotation.y = turn;
    Object.assign(person.userData, { fn: 'exit', step: 'crew', way, of }); // way: how they walk out
    group.add(person);
  });
  outside.forEach((e) => {
    const item = outsideItem(e, site);
    item.position.set(e.x, 0, -e.y);
    Object.assign(item.userData, { fn: FN[e.kind] || null, step: e.step || e.key, kind: e.kind, key: e.key });
    group.add(item);
    const part = e.part && footprint(e.part, e.each);
    if (e.label) label(e.x, (part ? new Box3().setFromObject(item).max.y + 0.5 : e.top) || 3.4, e.y, e.label, false, e.key);
    far = Math.max(far, Math.hypot(e.x - cx, e.y - cy) + (part ? Math.max(part.w, part.h) / 2 : e.kind === 'radiator' ? e.n * 1.8 : e.kind === 'crop' ? e.n / 2 : 3) + 2);
  });
  group.position.set(-cx, 0, cy);
  group.updateMatrixWorld(true);
  solids.forEach((x) => { x.inverse = x.place.matrixWorld.clone().invert(); });
  return { group, labels, solids, reach: far };
}

// What the viewer needs to show the whole base (see viewer.js, set).
export const basePicture = (c, soil) => ({ of: 'base', place: c.site, makeWorld: (renderer) => makeWorld(c.site, renderer), models: needed(c), looks: looks(c, soil), inside: () => insides(c), build: (ground) => buildBase(c, soil, ground) });

// Frees what was made for this picture only. Models and paints are shared, so they stay.
export function dispose(group) {
  group.traverse((x) => {
    if (!x.isMesh) return;
    if (x.isInstancedMesh) x.dispose();
    if (!x.geometry.userData.keep) x.geometry.dispose();
    if (!x.material.userData.keep) x.material.dispose();
  });
}
