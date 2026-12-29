// Shapes on a deck seen from above, for things that stand at an angle. Metres.
export const LAND = 0.6; // metres of floor kept free where a person steps on, off or through: room for one person
const SLACK = 0.02; // things may touch

const n = (v) => +v.toFixed(3);

// The four corners of a strip along the unit vector u from the point (x, y): from s0 to s1 along it, from t0 to t1 to its left.
export const patch = ({ x, y, ux, uy }, s0, s1, t0, t1) => [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(([s, t]) => [n(x + ux * s - uy * t), n(y + uy * s + ux * t)]);

// The upright box around some points, as { x, y (its middle), w, h }.
export function around(points) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}

const cornersOf = ({ x, y, w, h }) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * w / 2, y + j * h / 2]);
const apart = (one, other) => one.some((p, i) => {
  const q = one[(i + 1) % one.length], dx = q[0] - p[0], dy = q[1] - p[1], long = Math.hypot(dx, dy) || 1, span = (points) => { const v = points.map((c) => (c[1] * dx - c[0] * dy) / long); return [Math.min(...v), Math.max(...v)]; };
  const [a0, a1] = span(one), [b0, b1] = span(other);
  return Math.min(a1, b1) - Math.max(a0, b0) < SLACK;
});

// Do two things overlap? Each is an upright box { x, y, w, h }, and may have a truer shape in `poly`.
export function overlap(p, q) {
  if (Math.abs(p.x - q.x) >= (p.w + q.w) / 2 - SLACK || Math.abs(p.y - q.y) >= (p.h + q.h) / 2 - SLACK) return false;
  if (!p.poly && !q.poly) return true;
  const a = p.poly || cornersOf(p), b = q.poly || cornersOf(q);
  return !apart(a, b) && !apart(b, a);
}
