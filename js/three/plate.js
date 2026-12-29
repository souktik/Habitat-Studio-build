// A flat floor with real openings in it. It is cut into thin strips, so openings may touch, overlap or reach over the edge.
import { BufferGeometry, Float32BufferAttribute } from 'three';

const FINE = 72, HAIR = 1e-4; // strips across a round floor or a round opening; less than this is nothing (metres)
const reachOf = ({ x = 0, w, h, round }, at) => (round ? Math.sqrt(Math.max(0, w * w / 4 - (at - x) ** 2)) : h / 2);

// The parts of these stretches [from, to] that no stretch of the others covers.
function without(stretches, others) {
  return others.reduce((left, [a, b]) => left.flatMap(([from, to]) => [[from, Math.min(to, a)], [Math.max(from, b), to]].filter(([p, q]) => q - p > HAIR)), stretches);
}

// floor: { w, h, round } in metres, middle at 0, 0. holes: [{ x, y, w, h, round }], y going away. It lies between the heights low and top.
export function plate(floor, holes, low, top) {
  const at = new Set(), points = [], half = floor.w / 2;
  [floor, ...holes].forEach(({ x = 0, w, round }) => { const n = round ? FINE : 1; for (let i = 0; i <= n; i += 1) at.add(+(x - Math.cos(Math.PI * i / n) * w / 2).toFixed(4)); });
  const xs = [...at].filter((x) => x > -half - HAIR && x < half + HAIR).sort((a, b) => a - b).filter((x, i, all) => !i || x - all[i - 1] > HAIR);
  const face = (a, b, c, d) => points.push(...a, ...b, ...c, ...a, ...c, ...d), up = (x, y) => [x, top, -y], down = (x, y) => [x, low, -y];
  let before = []; // what the strip on the left covers at the line between the two
  for (let i = 1; i < xs.length; i += 1) {
    const [p, q] = [xs[i - 1], xs[i]], mid = (p + q) / 2;
    const edge = (shape, side) => [p, q].map((x) => (shape.y || 0) + side * reachOf(shape, x)), end = edge(floor, 1), pieces = [];
    let from = edge(floor, -1);
    const piece = (a, b) => { if (b[0] - a[0] > HAIR || b[1] - a[1] > HAIR) pieces.push([a, b]); };
    holes.filter((o) => Math.abs(mid - o.x) < o.w / 2).map((o) => [edge(o, -1), edge(o, 1)]).sort((a, b) => a[0][0] - b[0][0]).forEach(([a, b]) => { piece(from, a.map((v, k) => Math.min(v, end[k]))); from = b.map((v, k) => Math.max(v, from[k])); });
    piece(from, end);
    pieces.forEach(([a, b]) => {
      face(up(p, a[0]), up(q, a[1]), up(q, b[1]), up(p, b[0]));
      face(down(p, b[0]), down(q, b[1]), down(q, a[1]), down(p, a[0]));
      face(down(p, a[0]), down(q, a[1]), up(q, a[1]), up(p, a[0]));
      face(down(q, b[1]), down(p, b[0]), up(p, b[0]), up(q, b[1]));
    });
    const here = pieces.map(([a, b]) => [a[0], b[0]]);
    side(p, before, here);
    before = pieces.map(([a, b]) => [a[1], b[1]]);
  }
  side(xs[xs.length - 1], before, []);
  // The upright faces along a line across the floor, only where one side of it is open.
  function side(x, left, right) {
    without(left, right).forEach(([a, b]) => face(down(x, a), down(x, b), up(x, b), up(x, a)));
    without(right, left).forEach(([a, b]) => face(down(x, b), down(x, a), up(x, a), up(x, b)));
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new Float32BufferAttribute(points, 3));
  out.computeVertexNormals();
  return out;
}
