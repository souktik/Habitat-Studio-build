// Small things that have no GLB model: connectors, wheels, struts, steps and space suits. Metres, Y up.
import { BoxGeometry, CapsuleGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';

const paint = (color, roughness, metalness = 0) => { const m = new MeshStandardMaterial({ color, roughness, metalness }); m.userData.keep = true; return m; };
export const PAINT = {
  white: paint('#E6E7E4', 0.65), soft: paint('#B9B4A4', 0.9), steel: paint('#9AA3B4', 0.4, 0.6), dark: paint('#3B4250', 0.55, 0.4), tyre: paint('#23262D', 0.95),
  rail: paint('#F0B632', 0.5), visor: paint('#E8A02C', 0.12, 0.85), suit: paint('#ECEBE6', 0.85), pack: paint('#C3C8D2', 0.6)
};

export function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const out = new Mesh(geometry, material);
  out.position.set(x, y, z);
  out.castShadow = out.receiveShadow = true;
  return out;
}

const UP = new Vector3(0, 1, 0);
// Turns and stretches an object that is 1 m tall so that it reaches from a to b. thick: its scale across.
export function reach(object, a, b, thick = 1) {
  const way = new Vector3().subVectors(b, a), long = way.length();
  object.position.addVectors(a, b).multiplyScalar(0.5);
  object.quaternion.copy(new Quaternion().setFromUnitVectors(UP, way.normalize()));
  object.scale.set(thick, long, thick);
  return object;
}
export const strut = (a, b, width, material = PAINT.dark) => reach(mesh(new CylinderGeometry(width / 2, width / 2, 1, 10), material), a, b);

// A turned shape along the X axis. points: [[x, radius], …]
export function turned(points, material, sides = 40) {
  const out = mesh(new LatheGeometry(points.map(([x, r]) => new Vector2(r, x)), sides), material);
  out.geometry.rotateZ(-Math.PI / 2);
  return out;
}

// A connector along X from x0 to x1, with a collar where it meets each hull (c0 and c1). kind: tunnel, node or airlock.
export function connector(kind, x0, x1, c0, c1) {
  const out = new Group(), long = x1 - x0, mid = (c0 + c1) / 2;
  if (kind === 'tunnel') {
    const folds = Math.max(4, Math.round(long / 0.36)), points = [];
    for (let i = 0; i <= folds * 4; i += 1) points.push([x0 + long * i / (folds * 4), 0.86 + 0.09 * Math.cos(i * Math.PI / 2)]);
    out.add(turned(points, PAINT.soft));
  } else {
    out.add(turned([[x0, 0.82], [x1, 0.82]], PAINT.white));
    out.add(mesh(new SphereGeometry(1.35, 40, 24), PAINT.white, mid));
    out.add(turned([[mid - 0.09, 1.3], [mid - 0.09, 1.42], [mid + 0.09, 1.42], [mid + 0.09, 1.3]], kind === 'airlock' ? PAINT.rail : PAINT.dark));
    [1, -1].forEach((side) => { // a round door on each side of the node
      const ring = mesh(new TorusGeometry(0.66, 0.08, 10, 36), kind === 'airlock' ? PAINT.rail : PAINT.dark, mid, 0, side * 1.17);
      const door = mesh(new CylinderGeometry(0.62, 0.62, 0.1, 32), PAINT.steel, mid, 0, side * 1.17);
      door.rotation.x = Math.PI / 2;
      out.add(ring, door);
    });
  }
  [c0, c1].forEach((x) => out.add(turned([[x - 0.14, 0.8], [x - 0.14, 1.04], [x + 0.14, 1.04], [x + 0.14, 0.8]], PAINT.dark)));
  return out;
}

const WHEEL = 0.62;
function wheel() {
  const out = new Group(), tyre = turned([[-0.23, 0.36], [-0.23, 0.54], [-0.15, WHEEL], [0.15, WHEEL], [0.23, 0.54], [0.23, 0.36]], PAINT.tyre, 28);
  out.add(tyre, turned([[-0.2, 0], [-0.2, 0.38], [0.2, 0.38], [0.2, 0]], PAINT.steel, 24), turned([[-0.26, 0], [-0.26, 0.12], [0.26, 0.12], [0.26, 0]], PAINT.dark, 12));
  const cleat = new BoxGeometry(0.44, 0.05, 0.07);
  for (let i = 0; i < 18; i += 1) {
    const a = i / 18 * Math.PI * 2, bar = mesh(cleat, PAINT.dark, 0, Math.cos(a) * WHEEL, Math.sin(a) * WHEEL);
    bar.rotation.x = a;
    out.add(bar);
  }
  out.rotation.y = Math.PI / 2; // the axle runs across the module
  return out;
}

// Frame and wheels under a module, its long side along X. belly: height of the lowest point of the hull.
export function undercarriage(length, width, belly) {
  const out = new Group(), long = length * 0.8, axles = Math.max(2, Math.round(length / 3.2)), y = belly - 0.02, side = width * 0.3, first = wheel();
  [-side, side].forEach((z) => out.add(mesh(new BoxGeometry(long, 0.26, 0.24), PAINT.dark, 0, y, z)));
  for (let i = 0; i < axles; i += 1) {
    const x = (i / (axles - 1) - 0.5) * length * 0.72;
    out.add(mesh(new BoxGeometry(0.24, 0.2, side * 2), PAINT.dark, x, y, 0));
    [-1, 1].forEach((s) => {
      const w = first.clone(), z = s * (width * 0.46);
      w.position.set(x, WHEEL, z);
      out.add(w, strut(new Vector3(x, WHEEL, z - s * 0.3), new Vector3(x, y, s * side), 0.18, PAINT.steel));
      // cradle that carries the round hull
      out.add(strut(new Vector3(x, y, s * side), new Vector3(x, belly + width * 0.17, s * width * 0.385), 0.16, PAINT.steel));
    });
  }
  return out;
}

// Steps down to the ground, going out along +Z from the origin at the given height.
export function steps(height) {
  const out = new Group(), count = Math.max(2, Math.round(height / 0.34)), tread = new BoxGeometry(1.1, 0.05, 0.3), run = count * 0.3;
  for (let i = 0; i < count; i += 1) out.add(mesh(tread, PAINT.steel, 0, height * (1 - i / count), 0.15 + i * 0.3));
  [-0.58, 0.58].forEach((x) => {
    out.add(strut(new Vector3(x, height, 0), new Vector3(x, 0.05, run), 0.08));
    out.add(strut(new Vector3(x, height + 0.95, 0), new Vector3(x, 1, run), 0.05, PAINT.rail));
    [[height, 0], [0.05, run]].forEach(([y, z]) => out.add(strut(new Vector3(x, y, z), new Vector3(x, y + 0.95, z), 0.05, PAINT.rail)));
  });
  return out;
}

// A person in a space suit, 1.9 m tall, facing +X. swing: how far the arms and legs are in a step.
export function suit(swing = 0) {
  const out = new Group(), limb = (r, long, x, y, z, turn, material = PAINT.suit) => { const m = mesh(new CapsuleGeometry(r, long, 4, 12), material, x, y, z); m.rotation.z = turn; out.add(m); };
  [-1, 1].forEach((s) => {
    limb(0.12, 0.58, s * swing * 0.42, 0.52, s * 0.15, s * swing);
    limb(0.095, 0.46, 0.04 - s * swing * 0.3, 1.18, s * 0.34, -s * swing + 0.12);
    out.add(mesh(new BoxGeometry(0.36, 0.14, 0.2), PAINT.pack, 0.05 + s * swing * 0.8, 0.07, s * 0.15));
  });
  const chest = mesh(new CapsuleGeometry(0.24, 0.3, 6, 16), PAINT.suit, 0, 1.18);
  chest.scale.set(0.85, 1, 1.1);
  out.add(chest, mesh(new BoxGeometry(0.24, 0.68, 0.46), PAINT.pack, -0.27, 1.26), mesh(new SphereGeometry(0.2, 24, 16), PAINT.suit, 0, 1.68));
  const visor = mesh(new SphereGeometry(0.175, 24, 16), PAINT.visor, 0.06, 1.69);
  visor.scale.set(1, 0.85, 1);
  out.add(visor);
  return out;
}
