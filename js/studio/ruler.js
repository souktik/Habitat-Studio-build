// The measuring tool on a plan: two points with a line, its length, and a square that shows which corner or centre attracts the pointer.
import { s, clear } from '../dom.js';
import { addMark, cad, lengthOf } from './cad.js';
import { snap } from './shapes.js';

const NEAR = 12; // pixels
const n = (v) => +v.toFixed(3);

// Corners, middles of the sides and the centre of a box of w × h metres that is turned by a degrees. round: a circle has no corners.
export function spotsOf({ x, y, w, h, a = 0, round }) {
  const t = a * Math.PI / 180, c = Math.cos(t), d = Math.sin(t), list = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], ...(round ? [] : [[1, 1], [1, -1], [-1, 1], [-1, -1]])];
  return list.map(([i, j]) => [x + c * i * w / 2 - d * j * h / 2, y + d * i * w / 2 + c * j * h / 2]);
}

// name: which measurement in cad.marks. see.point(event) gives the place under the pointer in metres, see.u() the metres in one pixel, see.spots() the places that attract, see.step() the grid or 0. changed() is called for each new point.
export function ruler(name, see, changed) {
  const layer = s('g', { class: 'ruler', 'aria-hidden': true });
  let over = null; // { at, caught }

  function find(event) {
    const at = see.point(event), reach = NEAR * see.u(), far = (p) => Math.hypot(p[0] - at[0], p[1] - at[1]), step = see.step();
    const best = see.spots().reduce((near, p) => (far(p) < (near ? far(near) : reach) ? p : near), null);
    return best ? { at: best, caught: true } : { at: step ? at.map((v) => snap(v, step)) : at, caught: false };
  }

  function draw() {
    const u = see.u(), marks = cad.marks[name], live = marks.length === 1 && over ? [marks[0], over.at] : marks, dot = ([x, y]) => s('circle', { cx: n(x), cy: n(-y), r: n(3.5 * u), class: 'end' });
    clear(layer);
    if (live.length === 2) {
      const [[ax, ay], [bx, by]] = live, words = lengthOf(live).toFixed(2) + ' m', w = (words.length * 7 + 14) * u, h = 20 * u, x = (ax + bx) / 2, y = -(ay + by) / 2;
      layer.append(s('path', { d: `M${n(ax)} ${n(-ay)}L${n(bx)} ${n(-by)}`, class: 'under' }), s('path', { d: `M${n(ax)} ${n(-ay)}L${n(bx)} ${n(-by)}` }), ...live.map(dot),
        s('rect', { x: n(x - w / 2), y: n(y - h / 2), width: n(w), height: n(h), rx: n(4 * u) }), s('text', { x: n(x), y: n(y + 4.5 * u), 'font-size': n(13 * u) }, words));
    } else layer.append(...marks.map(dot));
    if (over && over.caught) layer.append(s('rect', { x: n(over.at[0] - 5 * u), y: n(-over.at[1] - 5 * u), width: n(10 * u), height: n(10 * u), class: 'caught' }));
  }

  const add = (point) => { addMark(name, point.map((v) => +v.toFixed(3))); over = null; draw(); changed(); };
  return { layer, draw, add, press: (event) => add(find(event).at), hover(event) { over = find(event); draw(); }, leave() { over = null; draw(); } };
}
