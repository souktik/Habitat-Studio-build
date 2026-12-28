// The camera of the build film: finds from where a set of parts just fits the picture, and glides from one such view to the next.
import { Box3, MathUtils, Vector3 } from 'three';


export function toward(around, up) { // the same angles as in viewer.js: degrees on the site plan, and above the horizon
  const a = around * MathUtils.DEG2RAD, e = up * MathUtils.DEG2RAD;
  return new Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e));
}

export const boxes = (nodes) => nodes.map((x) => new Box3().setFromObject(x)).filter((b) => !b.isEmpty());

// The view { target, dist, around, up } in which all boxes just fit. From viewer.js, home(). least: nearest distance; tall: the part of the picture's height for the base, as the words are below it.
export function fit(all, around, up, { fov, aspect }, { least = 10, room = 1, tall = 0.8 } = {}) {
  const back = toward(around, up), right = new Vector3(0, 1, 0).cross(back).normalize(), over = back.clone().cross(right);
  const tanY = Math.tan(fov * MathUtils.DEG2RAD / 2), tanX = tanY * aspect, points = [], target = new Vector3(0, 2, 0);
  all.forEach(({ min, max }) => [min.x, max.x].forEach((x) => [min.y, max.y].forEach((y) => [min.z, max.z].forEach((z) => points.push(new Vector3(x, y, z))))));
  let dist = least;
  for (let i = 0; i < 8 && points.length; i += 1) {
    const seen = points.map((p) => { const v = p.clone().sub(target); return [v.dot(right), v.dot(over), v.dot(back)]; });
    dist = Math.max(least, ...seen.map(([x, y, z]) => Math.max(Math.abs(x) / (tanX * 0.92), Math.abs(y) / (tanY * tall)) + z));
    const middle = (k) => { const s = seen.map((p) => p[k] / (dist - p[2])); return (Math.min(...s) + Math.max(...s)) / 2 * dist; };
    target.addScaledVector(right, middle(0)).addScaledVector(over, middle(1));
  }
  return { target, dist: dist * room, around, up };
}

// keys: [{ t, target, dist, around, up }] in order of time. Returns a function: seconds → { eye, target }.
// Each value runs smoothly through all keys and never beyond two neighbours (monotone cubic curves).
export function glide(keys) {
  const rows = keys.map((k) => [k.around, k.up, Math.log(k.dist), k.target.x, k.target.y, k.target.z]), n = keys.length;
  const slope = (i, v) => (rows[i + 1][v] - rows[i][v]) / (keys[i + 1].t - keys[i].t);
  const tangents = rows.map((row, i) => row.map((_, v) => {
    if (i === 0 || i === n - 1) return 0; // the film starts and ends at rest
    const a = slope(i - 1, v), b = slope(i, v);
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  }));
  return (t) => {
    const time = Math.min(keys[n - 1].t, Math.max(keys[0].t, t)), i = Math.min(n - 2, Math.max(0, keys.findIndex((k) => k.t > time) - 1 + (time >= keys[n - 1].t ? n : 0)));
    const long = keys[i + 1].t - keys[i].t, u = (time - keys[i].t) / long, u2 = u * u, u3 = u2 * u;
    const [around, up, far, x, y, z] = rows[i].map((p, v) => (2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * long * tangents[i][v] + (3 * u2 - 2 * u3) * rows[i + 1][v] + (u3 - u2) * long * tangents[i + 1][v]);
    const target = new Vector3(x, y, z), eye = target.clone().addScaledVector(toward(around, up), Math.exp(far));
    eye.y = Math.max(1.6, eye.y);
    return { eye, target };
  };
}
