// One pressure module, put together from its shell kit (SPEC, "3D models"). Stands on the ground at the origin, long side along X.
import { Group, Quaternion, Vector3 } from 'three';
import { box, part } from './models.js';
import { PAINT, reach, strut, undercarriage } from './parts.js';

export const KIT = { rigid: 'shell_rigid', inflatable: 'shell_inflatable', telescopic: 'shell_telescopic', airlock: 'airlock' };
const kitOf = (m) => KIT[m.type] || KIT.rigid;
const lift = (m) => m.lift || (m.mob ? 1.35 : 0.75); // free height under the hull, from v2. The chamber on the side of a module hangs higher.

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

function put(group, kit, name, position, scale, turn) {
  const got = part(kit, name);
  if (!got) return null;
  const holder = new Group().add(got.node);
  holder.position.set(...position);
  holder.scale.set(...scale);
  if (turn) holder.rotation.set(...turn);
  group.add(holder);
  return holder;
}

// The closed hull along X, centred on the origin.
function hull(m) {
  const out = new Group(), kit = kitOf(m), { d, len } = m, { fore, aft, body, middle } = lengths(m), door = Math.min(d, 4.5);
  put(out, kit, 'body', [middle, 0, 0], [body, d, d]);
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

// keepClear: the side (1 or -1 in Z) that has a way out, where no window goes.
function lying(m, keepClear) {
  const out = new Group(), inner = hull(m), H = axisHeight(m), r = m.d / 2, { body, middle } = lengths(m), kit = kitOf(m);
  inner.position.y = H;
  out.add(inner);
  const places = m.type === 'telescopic' ? [0] : [[0], [-0.2, 0.2], [-0.4, 0, 0.4]][Math.max(1, Math.min(3, Math.floor(m.len / 3.6))) - 1];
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

function standing(m) {
  const out = new Group(), inner = hull(m), z0 = foot(m), r = m.d / 2, { aft, body } = lengths(m), kit = kitOf(m), door = Math.min(m.d, 4.5), size = Math.min(m.d, 4.2);
  inner.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), new Vector3(0, 1, 0)));
  inner.position.y = z0 + m.len / 2;
  out.add(inner);
  const radius = (y) => radiusAt(m, (y - z0 - aft) / body - 0.5), low = z0 + aft, high = low + body;
  const hatchAt = Math.min(high - 0.3, Math.max(axisHeight(m) - 0.25, low + 0.17 * door));
  put(out, kit, 'hatch', [radius(hatchAt), hatchAt, 0], [door, door, door]);
  for (let y = z0 + 1.7; y < z0 + m.len - 0.8; y += 2.7) {
    if (y < low + 0.3 || y > high - 0.3) continue;
    [0.8, 2.3, 3.98, 5.5].forEach((a) => put(out, kit, 'window', [Math.cos(a) * radius(y), y, Math.sin(a) * radius(y)], [size, size, size], [0, Math.PI / 2 - a, 0]));
  }
  if (m.mob) out.add(undercarriage(m.d, m.d, z0));
  else legs(out, m, [0, 1, 2, 3].map((i) => { const a = Math.PI / 4 + i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return [new Vector3(c * r * 0.94, z0 + aft * 0.9 + 0.2, s * r * 0.94), new Vector3(c * (r + 1), 0.06, s * (r + 1))]; }));
  return out;
}

export function shell(m, keepClear = 0) {
  if (!part(kitOf(m), 'body')) { // no kit: a plain box of the right size
    const long = m.o === 'standing' ? m.d : m.len, out = box(long, topOf(m) - lift(m), m.d, '#DEE2E9');
    out.position.y = lift(m);
    return m.mob ? new Group().add(out, undercarriage(long, m.d, lift(m))) : out;
  }
  return m.o === 'standing' ? standing(m) : lying(m, keepClear);
}
