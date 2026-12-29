// A crew member, 1.75 m tall, so that the size of everything is clear: standing, or on a ladder or a stair. Looks towards -X, feet at the origin.
import { CapsuleGeometry, Group, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three';
import { mesh, reach } from './parts.js';

const paint = (color, roughness) => { const m = new MeshStandardMaterial({ color, roughness }); m.userData.keep = true; return m; };
const PAINT = { shirt: paint('#5F86C9', 0.85), trousers: paint('#2B3550', 0.9), skin: paint('#B98A6B', 0.7), hair: paint('#2A211D', 0.9) };

export function person() {
  const out = new Group(), limb = (r, long, x, y, z, material) => out.add(mesh(new CapsuleGeometry(r, long, 4, 12), material, x, y, z));
  [-1, 1].forEach((s) => { limb(0.08, 0.68, 0, 0.42, s * 0.1, PAINT.trousers); limb(0.05, 0.5, 0, 1.12, s * 0.25, PAINT.shirt); });
  return body(out);
}
function body(out) {
  out.add(mesh(new CapsuleGeometry(0.155, 0.32, 4, 12), PAINT.shirt, 0, 1.12, 0), mesh(new SphereGeometry(0.115, 20, 14), PAINT.skin, 0, 1.62), mesh(new SphereGeometry(0.12, 20, 14), PAINT.hair, 0.025, 1.65));
  return out;
}

// One limb through three points: [x, y] of its ends and its bend, at z.
function bent(out, r, material, z, points) {
  points.slice(1).forEach(([x, y], i) => {
    const a = new Vector3(points[i][0], points[i][1], z), b = new Vector3(x, y, z), one = mesh(new CapsuleGeometry(r, Math.max(0.01, a.distanceTo(b)), 4, 12), material);
    reach(one, a, b);
    one.scale.set(1, 1, 1);
    out.add(one);
  });
}

// ladder: hands and feet on rungs 0.38 m in front. Otherwise in the middle of a step, going up.
export function climber(ladder) {
  const out = new Group();
  if (ladder) {
    bent(out, 0.08, PAINT.trousers, 0.1, [[0, 0.86], [-0.26, 0.72], [-0.24, 0.34]]);
    bent(out, 0.08, PAINT.trousers, -0.1, [[0, 0.86], [-0.12, 0.46], [-0.22, 0.08]]);
    bent(out, 0.05, PAINT.shirt, 0.22, [[0, 1.36], [-0.12, 1.2], [-0.36, 1.5]]);
    bent(out, 0.05, PAINT.shirt, -0.22, [[0, 1.36], [-0.14, 1.16], [-0.36, 1.22]]);
  } else {
    bent(out, 0.08, PAINT.trousers, 0.1, [[0, 0.86], [-0.24, 0.66], [-0.2, 0.28]]);
    bent(out, 0.08, PAINT.trousers, -0.1, [[0, 0.86], [0.02, 0.46], [0.06, 0.08]]);
    [-1, 1].forEach((s) => bent(out, 0.05, PAINT.shirt, s * 0.24, [[0, 1.36], [0.06, 1.1], [-0.12, 0.92]]));
  }
  return body(out);
}
