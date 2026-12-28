// The measuring tool in 3D: which point of the picture is meant, and the line between two points, on the page and in a saved picture.
import { Matrix4, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { s, clear } from '../dom.js';
import { cad, lengthOf } from '../studio/cad.js';

const NEAR = 12, FLOOR = new Plane(new Vector3(0, 1, 0), 0), INK = '#1F5FBF'; // pixels
const n = (v) => v.toFixed(1);
const shown = (x) => { for (let up = x; up; up = up.parent) if (!up.visible) return false; return true; };

// Where a place in the world lies in the picture, in pixels.
const toScreen = (point, camera, width, height) => { const p = point.clone().project(camera); return [(p.x + 1) / 2 * width, (1 - p.y) / 2 * height, p.z]; };

// What is under a point of the picture: the nearest part that is not hidden or cut away, or null. x and y in pixels.
export function rayTo(group, camera, { width, height }, [x, y], cutAway) {
  const ray = new Raycaster();
  ray.setFromCamera(new Vector2(x / width * 2 - 1, 1 - y / height * 2), camera);
  return { ray: ray.ray, hit: ray.intersectObject(group, true).find((h) => shown(h.object) && !cutAway(h.point)) || null };
}

// The point meant by a press: a corner of the part under it if one is near, else the place on the part or on the ground. Points are [east, north, up] in metres, as on the site plan. Null: the sky.
export function pointAt(group, camera, size, press, cutAway) {
  const { ray, hit } = rayTo(group, camera, size, press, cutAway), ground = new Vector3();
  let at = hit ? hit.point.clone() : ray.intersectPlane(FLOOR, ground), caught = false, least = NEAR;
  if (!at) return null;
  if (hit && hit.face) {
    const { position } = hit.object.geometry.attributes, one = new Matrix4();
    if (hit.object.isInstancedMesh) hit.object.getMatrixAt(hit.instanceId, one);
    [hit.face.a, hit.face.b, hit.face.c].forEach((i) => {
      const corner = new Vector3().fromBufferAttribute(position, i).applyMatrix4(one).applyMatrix4(hit.object.matrixWorld), [x, y] = toScreen(corner, camera, size.width, size.height), far = Math.hypot(x - press[0], y - press[1]);
      if (far < least && !cutAway(corner)) { least = far; at = corner; caught = true; }
    });
  }
  const p = group.worldToLocal(at.clone());
  return { point: [p.x, -p.z, p.y].map((v) => +v.toFixed(3)), caught };
}

// The line in pixels: { ends, words }, or null. over: the point under the pointer, for the line that is being drawn.
function lineOf(marks, over, group, camera, { width, height }) {
  const all = marks.length === 1 && over ? [marks[0], over.point] : marks, ends = all.map(([x, y, z]) => toScreen(group.localToWorld(new Vector3(x, z, -y)), camera, width, height)).filter(([, , z]) => z < 1);
  return ends.length ? { ends, words: ends.length === 2 ? lengthOf(all).toFixed(2) + ' m' : '' } : null;
}

// Draws the measurement over the names. Call it after each drawing of the picture.
export function showRuler(layer, name, over, group, camera, size) {
  const line = lineOf(cad.marks[name], over, group, camera, size), caught = over && over.caught && lineOf([over.point], null, group, camera, size), out = s('svg', { class: 'ruler', width: size.width, height: size.height });
  if (line) {
    const { ends: [a, b], words } = line, d = b && `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`, w = words.length * 7 + 14;
    if (b) out.append(s('path', { d, class: 'under' }), s('path', { d }));
    line.ends.forEach(([x, y]) => out.append(s('circle', { cx: n(x), cy: n(y), r: 3.5, class: 'end' })));
    if (b) { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; out.append(s('rect', { x: n(x - w / 2), y: n(y - 10), width: w, height: 20, rx: 4 }), s('text', { x: n(x), y: n(y + 4.5), 'font-size': 13 }, words)); }
  }
  if (caught) { const [x, y] = caught.ends[0] || [-99, -99]; out.append(s('rect', { x: n(x - 5), y: n(y - 5), width: 10, height: 10, class: 'caught' })); }
  layer.querySelectorAll('.ruler').forEach((x) => clear(x).remove());
  if (out.childNodes.length) layer.append(out);
}

// The same on a 2D canvas that is `scale` times as large as the page.
export function paintRuler(ctx, name, group, camera, size, scale) {
  const line = lineOf(cad.marks[name], null, group, camera, size);
  if (!line || line.ends.length < 2) return;
  const { ends: [a, b], words } = line, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
  ctx.save();
  ctx.scale(scale, scale);
  [['#fff', 4.5], [INK, 2]].forEach(([colour, wide]) => { ctx.strokeStyle = colour; ctx.lineWidth = wide; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
  ctx.font = '600 13px "IBM Plex Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(words).width + 14;
  ctx.fillStyle = INK;
  ctx.fillRect(x - w / 2, y - 10, w, 20);
  ctx.fillStyle = '#fff';
  ctx.fillText(words, x, y + 0.5);
  ctx.restore();
}
