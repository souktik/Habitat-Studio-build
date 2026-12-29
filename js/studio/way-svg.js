// The plan symbol of a way between decks: on its lower deck what stands there, on the decks above the opening with its guard rail.
import { s } from '../dom.js';
import { guard, kindOfWay, landing, openingOf, topDeck } from './ways.js';

const n = (v) => +v.toFixed(3);
export const line = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(-y)}`).join('');
export const treadsOf = (part, step) => Math.max(8, Math.round(step / 0.2)); // steps of 0.2 m

// The lines of the thing itself, before it is turned.
export function body({ t, w, h }, steps) {
  const a = w / 2, b = h / 2;
  if (t === 'ladder') { const at = -a + 0.12, half = Math.min(b - 0.08, 0.24); return `M${n(at - 0.06)} ${n(-half)}V${n(half)}M${n(at + 0.06)} ${n(-half)}V${n(half)}` + [-1, -0.5, 0, 0.5, 1].map((k) => `M${n(at - 0.06)} ${n(k * half)}h0.12`).join(''); }
  if (t === 'stair') return Array.from({ length: steps - 1 }, (_, i) => `M${n(-a + w * (i + 1) / steps)} ${n(-b)}v${n(h)}`).join('');
  if (t === 'spiral') return Array.from({ length: steps }, (_, i) => { const k = Math.PI / 2 + 2 * Math.PI * i / steps; return `M${n(Math.cos(k) * 0.1)} ${n(-Math.sin(k) * 0.1)}L${n(Math.cos(k) * a)} ${n(-Math.sin(k) * a)}`; }).join('') + 'M0.1 0a0.1 0.1 0 1 0 -0.2 0a0.1 0.1 0 1 0 0.2 0';
  return `M${n(-a)} ${n(-b)}L${n(a)} ${n(b)}M${n(-a)} ${n(b)}L${n(a)} ${n(-b)}`;
}
export const outline = ({ t, w, h }) => (t === 'spiral' ? { d: `M${n(w / 2)} 0a${n(w / 2)} ${n(w / 2)} 0 1 0 ${n(-w)} 0a${n(w / 2)} ${n(w / 2)} 0 1 0 ${n(w)} 0Z` } : { d: `M${n(-w / 2)} ${n(-h / 2)}h${n(w)}v${n(h)}h${n(-w)}Z` });
// An arrow in the direction of walking: up a stair, or onto the others.
function arrow({ t, w, h }, up) {
  const [from, to] = t === 'stair' ? [[w / 2 - 0.15, 0], [-w / 2 + 0.15, 0]] : [[t === 'ladder' ? -w / 2 + 0.4 : 0, h / 2 + 0.1], [t === 'ladder' ? -w / 2 + 0.4 : 0, 0.12]], [p, q] = up ? [from, to] : [to, from];
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, d = [(q[0] - p[0]) / long * 0.14, (q[1] - p[1]) / long * 0.14];
  return line([p, q]) + line([[q[0] - d[0] - d[1] * 0.7, q[1] - d[1] + d[0] * 0.7], q, [q[0] - d[0] + d[1] * 0.7, q[1] - d[1] - d[0] * 0.7]]);
}

// What it is called on this deck, for the name of the symbol and its tooltip.
export function wayWords(part, dk, decks) {
  const name = kindOfWay(part).name, top = topDeck(part, decks);
  return dk === part.dk ? `${name} up to deck ${top + 1}` : dk === top ? `${name} down to deck ${part.dk + 1}` : `${name}, decks ${part.dk + 1} to ${top + 1}`;
}

// item: from asItem. dk: the deck on show. u: metres in one pixel. Returns { pad, top, ring } like the other things on the floor plan.
export function wayShape(item, { dk, decks, step, chosen, ghost }, u) {
  const part = item.way, above = dk > part.dk, here = topDeck(part, decks), { w, h } = openingOf(part), name = ghost ? `New ${kindOfWay(part).name.toLowerCase()}. Move it with the arrow keys, turn it with R, place it with Enter` : wayWords(part, dk, decks);
  const box = (grow, attrs) => s('rect', { x: n(-w / 2 - grow), y: n(-h / 2 - grow), width: n(w + 2 * grow), height: n(h + 2 * grow), rx: 0.05, ...attrs });
  const free = landing({ ...part, x: 0, y: 0 }, above), size = Math.min(12, (Math.max(free.w, free.h) / u - 4) / 2.6), turned = free.h > free.w;
  const words = part.t === 'lift' && above && dk < here ? '' : above ? 'Down' : 'Up', { rail, gate } = guard(part);
  const text = words && size >= 8 && s('text', { x: n(free.x), y: n(-free.y), dy: n(0.35 * size * u), 'font-size': n(size * u), class: 'name', transform: turned ? `rotate(-90 ${n(free.x)} ${n(-free.y)})` : null }, words);
  const top = s('g', { 'data-key': item.id, class: 'way' + (above ? ' above' : '') + (ghost ? ' ghost' : ''), tabindex: 0, role: 'button', 'aria-label': name, 'aria-pressed': chosen }, s('title', null, name),
    s('rect', { x: n(free.x - free.w / 2), y: n(-free.y - free.h / 2), width: n(free.w), height: n(free.h), class: 'land' }),
    s('g', { transform: `rotate(${-90 * part.r})` }, s('path', { ...outline(part), class: 'body' }), s('path', { d: body(part, treadsOf(part, step)), class: 'steps' }), above && s('path', { d: rail.map(line).join(''), class: 'rail' }), above && gate && s('path', { d: line(gate), class: 'gate' }), part.t !== 'spiral' && s('path', { d: arrow(part, !above), class: 'arrow' })), text);
  const wide = Math.max(w, 44 * u), deep = Math.max(h, 44 * u);
  return { pad: s('rect', { x: n(-wide / 2), y: n(-deep / 2), width: n(wide), height: n(deep), class: 'pad', 'data-key': item.id }), top, ring: s('g', { class: 'ring' }, box(1.5 * u, { class: 'red' }), box(-1.5 * u, { class: 'white' })) };
}
