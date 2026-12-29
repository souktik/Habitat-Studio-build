// The plan symbols of walls, of the doors in them, of windows in the hull, and of the doorways where connectors arrive.
import { s } from '../dom.js';
import { patch } from './polys.js';
import { isWindow } from './windows.js';
import { doorZone, frameOf, hingeOf, isWall, lengthOf, lineOf, partKind, sideOf } from './walls.js';

const n = (v) => +v.toFixed(3), TOUCH = 44;
export const shapeOf = (points, { x, y }) => points.map(([a, b], i) => `${i ? 'L' : 'M'}${n(a - x)} ${n(y - b)}`).join('') + 'Z';
// From along the wall and to its left into the drawing, whose y goes down.
export const turnOf = ({ ux, uy }) => `matrix(${n(ux)} ${n(-uy)} ${n(-uy)} ${n(-ux)} 0 0)`;

const wave = (w, k) => { const step = w / k; return `M${n(-w / 2)} 0` + Array.from({ length: k }, (_, i) => `q${n(step / 2)} ${i % 2 ? -0.13 : 0.13} ${n(step)} 0`).join(''); };
const teeth = (w, k) => { const step = w / k; return `M${n(-w / 2)} 0` + Array.from({ length: k }, (_, i) => `L${n(-w / 2 + (i + 0.5) * step)} ${i % 2 ? -0.07 : 0.07}`).join('') + `L${n(w / 2)} 0`; };

// The lines of a door, along the wall (first) and across it (second). half: half the wall.
export function doorLines({ t, w, ...door }, half) {
  const k = hingeOf({ t, ...door }), q = sideOf({ t, ...door }), at = k * w / 2, edge = q * half, tip = q * (half + w), arc = `M${n(at)} ${n(tip)}A${n(w)} ${n(w)} 0 0 ${k * q > 0 ? 1 : 0} ${n(-at)} ${n(edge)}`;
  if (t === 'hinged') return [['leaf', `M${n(at)} ${n(edge)}V${n(tip)}`], ['swing', arc]];
  if (t === 'hatch') { const mid = q * (half + w / 2); return [['leaf', `M${n(at)} ${n(edge)}V${n(tip)}M${n(at - k * 0.1)} ${n(edge)}V${n(tip)}h${n(k * 0.1)}`], ['leaf', `M${n(at - k * 0.1)} ${n(mid)}h${n(-k * 0.08)}m0 ${n(-0.12)}v0.24`], ['swing', arc], ['frame', `M${n(-w / 2)} ${n(-half - 0.07)}V${n(half + 0.07)}M${n(w / 2)} ${n(-half - 0.07)}V${n(half + 0.07)}`]]; }
  if (t === 'sliding') { const y = q * (half + 0.05), tipAt = k * w * 0.42; return [['leaf', `M${n(-w / 2)} ${n(y)}H${n(w / 2)}`], ['swing', `M${n(at)} ${n(y)}h${n(k * w)}`], ['arrow', `M${n(-k * w * 0.2)} ${n(y + q * 0.12)}H${n(tipAt)}m${n(-k * 0.09)} -0.06l${n(k * 0.09)} 0.06l${n(-k * 0.09)} 0.06`]]; }
  if (t === 'zip') return [['leaf thin', teeth(w, 10)]];
  if (t === 'curtain') return [['leaf thin', wave(w, 6)]];
  return [['swing', `M${n(-w / 2)} 0H${n(w / 2)}`]];
}

export function partWords(part, { gate } = {}) {
  if (!part) return `Open doorway to ${gate.link}`;
  const { name } = partKind(part);
  if (isWindow(part)) return `${name}, ${part.t === 'round' ? `${part.w} m` : `${part.w} × ${part.h} m`}`;
  return isWall(part) ? `${name}, ${lengthOf(part).toFixed(1)} m long` : part.link ? `${name} to ${part.link}` : name;
}

// item: { id, part (or null for an open doorway), host (of a door), gate, x, y }. Returns { pad, top, ring } like the other things on the floor plan, drawn round x, y.
export function partShape(item, { chosen, ghost, dk }, u) {
  const { part, gate } = item, wall = isWall(part), glass = isWindow(part), name = ghost ? (glass ? 'New window. The arrow keys move it, R takes it to the other side, Enter places it' : wall ? 'New wall. The arrow keys move its end, Enter sets it' : 'New door. The arrow keys move it, R turns it, Enter places it') : partWords(part, item);
  const line = wall ? lineOf(part) : glass ? item.host : part ? frameOf(part, item.host) : { ...gate, thick: 0.1 }, half = Math.max(line.thick / 2, 0.035), w = wall ? 0 : part ? part.w : 0.9, span = wall ? [0, line.len] : [-w / 2, w / 2];
  const strip = (grow, wide = grow) => shapeOf(patch(line, span[0] - grow, span[1] + grow, -half - wide, half + wide), item), wide = Math.max(0, TOUCH * u / 2 - half);
  const top = s('g', { 'data-key': item.id, class: `part ${wall ? 'wall' : glass ? 'window' : 'door'}${gate ? ' gate' : ''}${ghost ? ' ghost' : ''}`, tabindex: 0, role: 'button', 'aria-label': name, 'aria-pressed': chosen }, s('title', null, name));
  if (wall) top.append(s('path', { d: strip(0), class: 'mass ' + part.t }), part.t === 'waterwall' && line.len > 0.3 ? s('path', { d: wave(line.len, Math.max(2, Math.round(line.len / 0.25))), transform: `${turnOf(line)} translate(${n(line.len / 2 - Math.hypot(item.x - line.x, item.y - line.y))} 0) scale(1 .4)`, class: 'ripple' }) : '');
  else if (glass) top.append(s('path', { d: strip(0), class: 'pane' }), s('g', { transform: turnOf(line) }, s('path', { d: `M${n(-w / 2)} ${n(-half)}V${n(half)}M${n(w / 2)} ${n(-half)}V${n(half)}M${n(-w / 2)} 0H${n(w / 2)}`, class: 'jamb' })));
  else {
    const zone = part && (chosen || ghost) && doorZone(part, line, dk);
    top.append(zone ? s('path', { d: shapeOf(zone.poly, item), class: 'land' }) : '', s('path', { d: strip(0, 0.015), class: 'gap' }),
      s('g', { transform: turnOf(line) }, s('path', { d: `M${n(-w / 2)} ${n(-half - 0.02)}V${n(half + 0.02)}M${n(w / 2)} ${n(-half - 0.02)}V${n(half + 0.02)}`, class: 'jamb' }), doorLines(part || { t: 'open', w, r: 0 }, half).map(([kind, d]) => s('path', { d, class: kind }))));
    if (gate) { const up = Math.abs(line.ux) < 0.5, x = line.uy * 0.23, y = line.ux * 0.23; top.append(s('text', { x: n(x), y: n(y), dy: n(4 * u), 'font-size': n(11 * u), class: 'name to', transform: up ? `rotate(-90 ${n(x)} ${n(y)})` : null }, gate.link)); }
  }
  return { pad: s('path', { d: strip(0, wide), class: 'pad', 'data-key': item.id }), top, ring: s('g', { class: 'ring' }, s('path', { d: strip(3 * u), class: 'red' }), s('path', { d: strip(2 * u), class: 'white' })) };
}
