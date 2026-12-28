// Name labels: finds where each one goes, keeps them from covering each other, and draws them on the page or in a saved picture.
import { Ray, Vector3 } from 'three';
import { h } from '../dom.js';

// The two looks of a name: the first one, and the ice frame. The words are measured here, so css/view.css has to use the same fonts.
const DARK = { font: '600 12px Raleway, sans-serif', big: '700 13px Raleway, sans-serif', back: 'rgba(5,8,15,.78)', words: '#C9D3D6', main: '#F6F6F6' };
const ICE = { font: '500 12px "IBM Plex Sans", sans-serif', big: '600 13px "IBM Plex Sans", sans-serif', back: 'rgba(255,255,255,.92)', words: '#12202E', main: '#12202E' };
const look = () => (document.documentElement.dataset.look === 'ice' ? ICE : DARK), TALL = 22, PAD = 8, GAP = 3;
let pen = null;
function widthOf({ text, main }) {
  if (!pen) pen = document.createElement('canvas').getContext('2d');
  pen.font = main ? look().big : look().font;
  return Math.ceil(pen.measureText(text).width) + PAD * 2;
}

// labels: [{ at: Vector3, text, main }]. Returns the ones that fit in width × height: { text, main, x, y, w, px, py }.
// x, y: top left corner; px, py: the point it names. Module names are placed first, then the nearest things.
// crowded: many names in a small picture, so a name may also go higher and stand a little to one side.
// solids: the modules, as { inverse (matrix), box }. The name of something behind a module is left out.
export function place(labels, camera, width, height, keepOut = [], solids = [], crowded = false) {
  const spot = new Vector3(), taken = [...keepOut], out = [];
  const eyes = solids.map(({ inverse }) => camera.position.clone().applyMatrix4(inverse)), hit = new Vector3();
  const hidden = ({ at, main }) => !main && solids.some(({ inverse, box }, i) => {
    const way = at.clone().applyMatrix4(inverse).sub(eyes[i]), far = way.length();
    return new Ray(eyes[i], way.normalize()).intersectBox(box, hit) !== null && hit.distanceTo(eyes[i]) < far - 0.5;
  });
  const seen = labels.filter((label) => !hidden(label)).map((label) => { spot.copy(label.at).project(camera); return { ...label, px: (spot.x + 1) / 2 * width, py: (1 - spot.y) / 2 * height, z: spot.z }; })
    .filter((l) => l.z < 1 && l.z > -1 && l.px > 0 && l.px < width && l.py > 0 && l.py < height + TALL)
    .sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0) || a.z - b.z);
  const free = (x, y, w) => y >= 2 && !taken.some((t) => x < t.x + t.w + GAP && x + w + GAP > t.x && y < t.y + t.h + GAP && y + TALL + GAP > t.y);
  for (const label of seen) {
    const w = widthOf(label), sides = crowded ? [0, 0.4, -0.4] : [0];
    for (let k = 0; k < (crowded ? 10 : 4) * sides.length; k += 1) { // step upwards until there is room; a name with no room is left out
      const x = Math.min(width - w - 4, Math.max(4, label.px - w * (0.5 + sides[k % sides.length]))), y = Math.max(4, label.py - TALL) - Math.floor(k / sides.length) * (TALL + GAP);
      if (!free(x, y, w)) continue;
      taken.push({ x, y, w, h: TALL });
      out.push({ key: label.key, text: label.text, main: label.main, px: label.px, py: label.py, x, y, w });
      break;
    }
  }
  return out;
}

// chosen: the key of the part whose name is marked.
export function show(layer, placed, chosen) {
  layer.replaceChildren(...placed.map((l) => [
    l.py - TALL - l.y > 4 && h('i', { style: `left:${l.px.toFixed(1)}px;top:${(l.y + TALL).toFixed(1)}px;height:${(l.py - TALL - l.y).toFixed(1)}px` }),
    h('span', { class: [l.main && 'main', l.key && l.key === chosen && 'on'].filter(Boolean).join(' '), style: `width:${l.w}px;transform:translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px)` }, l.text)
  ]).flat().filter(Boolean));
}

// The same labels on a 2D canvas that is `scale` times as large as the page.
export function paint(ctx, placed, scale) {
  const { font, big, back, words, main } = look();
  ctx.save();
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  placed.forEach((l) => {
    if (l.py - TALL - l.y > 4) { ctx.fillStyle = 'rgba(246,246,246,.6)'; ctx.fillRect(l.px - 0.5, l.y + TALL, 1, l.py - TALL - l.y); }
    ctx.fillStyle = back;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(l.x, l.y, l.w, TALL, 6); else ctx.rect(l.x, l.y, l.w, TALL);
    ctx.fill();
    ctx.fillStyle = l.main ? main : words;
    ctx.font = l.main ? big : font;
    ctx.fillText(l.text, l.x + l.w / 2, l.y + TALL / 2 + 0.5);
  });
  ctx.restore();
}
