// One pressure module, put together from its shell kit (SPEC, "3D models"). Stands on the ground at the origin, long side along X.
import { BufferAttribute, Group, Quaternion, Vector3 } from 'three';
import { MODELS } from '../library/model-table.js';
import { addWindows, holesAt } from './windows.js';
import { axisOf, box, flatten, model, part } from './models.js';
import { PAINT, reach, strut, undercarriage } from './parts.js';

export const KIT = { rigid: 'shell_rigid', inflatable: 'shell_inflatable', telescopic: 'shell_telescopic', airlock: 'airlock' };
const BAY = 0.5; // length of a bay in the model
const kitOf = (m) => KIT[m.type] || KIT.rigid;

// The model of a module from the component library, or null: { axis (height of its middle line), make(bare) (bare: without its own stand) }. One that is made to stand upright has no model for lying down.
const isUpright = (m) => !!MODELS[m.part].size[2] && m.type !== 'airlock';
function own(m) {
  if (!m.part || !MODELS[m.part] || (isUpright(m) && m.o !== 'standing')) return null;
  const name = 'library/' + m.part, axis = axisOf(name), [w, h, tall] = MODELS[m.part].size;
  if (!axis) return null;
  const scale = isUpright(m) ? [m.d / w, m.len / tall, m.d / h] : [m.len / w, m.d / h, m.d / h];
  return { axis: axis * scale[1], make(bare) { const node = model(name, bare); node.scale.set(...scale); return node; } };
}
// Free height under the hull, from v2. The chamber on the side of a module hangs higher; a library module lies on its own stand.
function lift(m) {
  if (m.lift || m.mob || m.o === 'standing') return m.lift || (m.mob ? 1.35 : 0.75);
  const mine = own(m);
  return mine ? mine.axis - m.d / 2 : 0.75;
}

// Height of the axis of a lying module. Connectors use it for standing modules too.
export const axisHeight = (m) => m.d / 2 + lift(m);
export const foot = (m) => lift(m) + 0.1; // underside of a standing module
export const topOf = (m) => (m.o === 'standing' ? foot(m) + m.len : axisHeight(m) + m.d / 2);

// Lengths of the two end caps and of the body between them.
export function lengths(m) {
  const depth = (name) => { const got = part(kitOf(m), name); return Math.min((got ? got.size.x : 0.22) * m.d, m.len * 0.3); };
  const fore = depth('cap_fore'), aft = depth('cap_aft');
  return { fore, aft, body: m.len - fore - aft, middle: (aft - fore) / 2 };
}

// True if a point is inside the hull seen from above. u: along the module, w: across, from its centre.
export function insideHull(m, u, w) {
  if (m.o === 'standing') return Math.hypot(u, w) < m.d / 2;
  const { body, fore, aft, middle } = lengths(m), past = Math.abs(u - middle) - body / 2, cap = u > middle ? fore : aft;
  return past <= 0 ? Math.abs(w) < m.d / 2 : (past / cap) ** 2 + (w / (m.d / 2)) ** 2 < 1;
}

// The telescoping shell gets narrower towards its ends. x: place on the body, from -0.5 to 0.5.
const radiusAt = (m, x) => m.d * (m.type !== 'telescopic' ? 0.5 : x > 0.18 ? 0.44 : x < -0.18 ? 0.47 : 0.5);

// The kits are one metre wide, so their texture coordinates grow with the part. Each size is made once.
const fitted = new WeakMap();
function fitTexture(node, k) {
  node.traverse((x) => {
    if (!x.isMesh || !x.geometry.attributes.uv) return;
    if (!fitted.has(x.geometry)) fitted.set(x.geometry, new Map());
    const sizes = fitted.get(x.geometry), size = Math.round(k * 4) / 4 || 0.25;
    if (!sizes.has(size)) { const { array } = x.geometry.attributes.uv, made = x.geometry.clone(); made.setAttribute('uv', new BufferAttribute(array.map((v) => v * size), 2)); sizes.set(size, made); }
    x.geometry = sizes.get(size);
  });
}

function put(group, kit, name, position, scale, turn) {
  const got = part(kit, name);
  if (!got) return null;
  fitTexture(got.node, scale[1]);
  const holder = new Group().add(got.node);
  holder.position.set(...position);
  holder.scale.set(...scale);
  if (turn) holder.rotation.set(...turn);
  group.add(holder);
  return holder;
}

// Nobody climbs on a hull that lies under soil.
function noRails(node) {
  const rails = [];
  node.traverse((x) => { if (x.isMesh && x.material.name === 'rail') rails.push(x); });
  rails.forEach((x) => x.removeFromParent());
}

// The closed hull along X, centred on the origin.
function hull(m, covered) {
  const out = new Group(), kit = kitOf(m), { d, len } = m, { fore, aft, body, middle } = lengths(m), door = Math.min(d, 4.5);
  // A detailed hull is a row of equal bays, about half as long as they are wide, so that nothing on them is stretched.
  const bays = part(kit, 'bay') ? Math.max(1, Math.round(body / d / BAY)) : 0;
  for (let i = 0; i < bays; i += 1) {
    const bay = put(out, kit, 'bay', [middle + ((i + 0.5) / bays - 0.5) * body, 0, 0], [body / bays / BAY, d, d]);
    if (covered) noRails(bay);
  }
  const whole = put(out, kit, 'body', [middle, 0, 0], [body, d, d]);
  if (covered && whole) noRails(whole);
  [['cap_fore', 1, fore], ['cap_aft', -1, aft]].forEach(([name, side, depth]) => {
    const got = part(kit, name);
    if (!got) return;
    const x = middle + side * body / 2, wide = d * Math.min(1, Math.max(got.size.y, got.size.z));
    put(out, kit, name, [x, 0, 0], [depth / got.size.x, d, d]);
    put(out, kit, 'ring', [x, 0, 0], [Math.min(d, 6), wide, wide]);
    if (m.o !== 'standing') put(out, kit, 'hatch', [side * (len / 2 - 0.01 * door), 0, 0], [door, door, door]);
  });
  return out;
}

function legs(out, m, tops) {
  const kit = kitOf(m), thick = Math.min(m.d, 6);
  tops.forEach(([from, to]) => {
    const got = part(kit, 'leg');
    out.add(got ? reach(new Group().add(got.node), from, to, thick) : strut(from, to, 0.2, PAINT.dark));
    put(out, kit, 'pad', [to.x, 0.01 * thick, to.z], [thick, thick, thick]);
  });
}

// keepClear: the side (1 or -1 in Z) that has a way out, where no window goes. bare: without the usual windows, because the module has windows of its own.
function lying(m, keepClear, covered, bare) {
  const out = new Group(), inner = hull(m, covered), H = axisHeight(m), r = m.d / 2, { body, middle } = lengths(m), kit = kitOf(m);
  inner.position.y = H;
  out.add(inner);
  const places = bare ? [] : m.type === 'telescopic' ? [0] : [[0], [-0.2, 0.2], [-0.4, 0, 0.4]][Math.max(1, Math.min(3, Math.floor(m.len / 3.6))) - 1];
  const size = Math.min(m.d, 4.2), tilt = 0.25;
  places.forEach((x) => [1, -1].forEach((side) => {
    if (side === keepClear && x > -0.1) return;
    put(out, kit, 'window', [middle + x * body, H + Math.sin(tilt) * r, side * Math.cos(tilt) * r], [size, size, size], [side > 0 ? -tilt : Math.PI + tilt, 0, 0]);
  }));
  if (m.mob) out.add(undercarriage(m.len, m.d, H - r));
  else {
    const rows = m.len > 12 ? [-0.36, 0, 0.36] : [-0.36, 0.36], tops = [];
    rows.forEach((k) => [-1, 1].forEach((side) => tops.push([new Vector3(middle + k * body, H - r * 0.72, side * r * 0.66), new Vector3(middle + k * body, 0.06, side * r * 1.02)])));
    legs(out, m, tops);
  }
  return out;
}

// Four legs under a module on its end.
function standOn(out, m) {
  const z0 = foot(m), r = m.d / 2, { aft } = lengths(m);
  legs(out, m, [0, 1, 2, 3].map((i) => { const a = Math.PI / 4 + i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return [new Vector3(c * r * 0.94, z0 + aft * 0.9 + 0.2, s * r * 0.94), new Vector3(c * (r + 1), 0.06, s * (r + 1))]; }));
}

function standing(m, covered, bare) {
  const out = new Group(), inner = hull(m, covered), z0 = foot(m), r = m.d / 2, { aft, body } = lengths(m), kit = kitOf(m), door = Math.min(m.d, 4.5), size = Math.min(m.d, 4.2);
  inner.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), new Vector3(0, 1, 0)));
  inner.position.y = z0 + m.len / 2;
  out.add(inner);
  const radius = (y) => radiusAt(m, (y - z0 - aft) / body - 0.5), low = z0 + aft, high = low + body;
  const hatchAt = Math.min(high - 0.3, Math.max(axisHeight(m) - 0.25, low + 0.17 * door));
  put(out, kit, 'hatch', [radius(hatchAt), hatchAt, 0], [door, door, door]);
  for (let y = z0 + 1.7; !bare && y < z0 + m.len - 0.8; y += 2.7) {
    if (y < low + 0.3 || y > high - 0.3) continue;
    [0.8, 2.3, 3.98, 5.5].forEach((a) => put(out, kit, 'window', [Math.cos(a) * radius(y), y, Math.sin(a) * radius(y)], [size, size, size], [0, Math.PI / 2 - a, 0]));
  }
  if (m.mob) out.add(undercarriage(m.d, m.d, z0));
  else standOn(out, m);
  return out;
}

// A library module as it is: on its own stand, on wheels, or on its end on the legs of the kit.
function ownShell(m) {
  const mine = own(m), out = new Group();
  if (!mine) return null;
  const asBuilt = !m.mob && (m.o !== 'standing' || isUpright(m)), node = mine.make(!asBuilt), { axis } = mine;
  out.add(node);
  if (asBuilt) return out;
  if (m.o === 'standing' && !isUpright(m)) {
    const turn = new Group();
    node.position.y = -axis;
    turn.add(node);
    turn.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), new Vector3(0, 1, 0));
    turn.position.y = foot(m) + m.len / 2;
    out.add(turn);
    if (!m.mob) standOn(out, m);
  } else node.position.y = isUpright(m) ? foot(m) - 0.2 : axisHeight(m) - axis;
  if (m.mob) out.add(undercarriage(m.o === 'standing' ? m.d : m.len, m.d, m.o === 'standing' ? foot(m) : axisHeight(m) - m.d / 2));
  return out;
}

const isKit = (kit) => !!(part(kit, 'body') || part(kit, 'bay'));

// keepClear: see lying(). covered: soil will lie on it. wins: { list (the windows that were placed in it), turn, soil }, see windows.js.
export function shell(m, keepClear = 0, covered = false, wins = null) {
  const own = !!wins && wins.list.length > 0, out = plain(m, keepClear, covered, own);
  return own ? addWindows(out, m, holesOf(m, wins), middleOf(m)) : out;
}
// Height of the middle of the hull, and the windows that were placed in it as holes (windows.js).
const middleOf = (m) => (m.o === 'standing' ? foot(m) + m.len / 2 : axisHeight(m));
export const holesOf = (m, wins) => holesAt(m, wins, middleOf(m));
function plain(m, keepClear, covered, own) {
  const mine = m.part && ownShell(m);
  if (mine) return mine;
  if (!isKit(kitOf(m))) { // no kit: a plain box of the right size
    const long = m.o === 'standing' ? m.d : m.len, out = box(long, topOf(m) - lift(m), m.d, '#DEE2E9');
    out.position.y = lift(m);
    return m.mob ? new Group().add(out, undercarriage(long, m.d, lift(m))) : out;
  }
  return flatten(m.o === 'standing' ? standing(m, covered, own) : lying(m, keepClear, covered, own));
}
