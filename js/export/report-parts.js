// The parts of the structure in the floor plans of the PDF report, as SVG text: ways between decks, walls, doors, windows and the way out. The shapes are those of the floor plan on the screen.
import { patch } from '../studio/polys.js';
import { doorLines, shapeOf, turnOf } from '../studio/wall-svg.js';
import { frameOf, isDoor, isWall, lineOf } from '../studio/walls.js';
import { body, line, outline, treadsOf } from '../studio/way-svg.js';
import { guard, isWay } from '../studio/ways.js';
import { edgeFrame, isWindow } from '../studio/windows.js';
import { BAD, INK, MIDDLE, el, n, write } from './report-svg.js';

const ORIGIN = { x: 0, y: 0 }, GLASS = '#4A90C2', WALLS = { fabric: '#E6D9BF', waterwall: '#9CCBEE' }, AMBER = '#C08A00';

function way(part, dk, step, u, color) {
  const above = dk > part.dk, thin = n(0.7 * u), { rail, gate } = guard(part), path = (d, attrs) => el('path', { d, fill: 'none', stroke: color, 'stroke-width': thin, ...attrs });
  return el('g', { transform: `translate(${n(part.x)} ${n(-part.y)}) rotate(${-90 * part.r})` }, path(outline(part).d, { fill: above ? '#C3D0DB' : '#FFFFFF', 'stroke-dasharray': above ? null : `${n(3 * u)} ${n(2 * u)}` }), path(body(part, treadsOf(part, step))),
    above && path(rail.map(line).join(''), { 'stroke-width': n(2 * u) }), above && gate && path(line(gate), { stroke: AMBER, 'stroke-width': n(2 * u) }));
}

const jamb = (w, half) => `M${n(-w / 2)} ${n(-half)}V${n(half)}M${n(w / 2)} ${n(-half)}V${n(half)}`;
function door(part, at, u, color, paper) {
  const half = Math.max(at.thick / 2, 0.035), w = part ? part.w : 0.9;
  return [el('path', { d: shapeOf(patch(at, -w / 2, w / 2, -half - 0.02, half + 0.02), ORIGIN), fill: paper }), el('g', { transform: `translate(${n(at.x)} ${n(-at.y)}) ${turnOf(at)}` },
    [['jamb', jamb(w, half + 0.02)], ...(part ? doorLines(part, half) : [])].map(([kind, d]) => el('path', { d, fill: 'none', stroke: color, 'stroke-width': n((/leaf|frame/.test(kind) ? 1.6 : 0.8) * u) })))];
}
function pane(win, mod, u, color) {
  const at = edgeFrame(mod, win);
  return el('path', { d: shapeOf(patch(at, -win.w / 2, win.w / 2, -0.08, 0.08), ORIGIN), fill: '#BFE3FA', stroke: color, 'stroke-width': n(u) });
}

// The way out: a red line on the hull, with its name on the inside.
function wayOut({ x, y, ux, uy }, u) {
  const tx = x - uy * 8 * u, ty = -y - ux * 8 * u;
  return [el('path', { d: `M${n(x - ux * 0.5)} ${n(-y + uy * 0.5)}L${n(x + ux * 0.5)} ${n(-y - uy * 0.5)}`, stroke: '#D9533B', 'stroke-width': n(3 * u) }), write(tx, ty + 2.5 * u, 7 * u, 'Way out', { ...MIDDLE, transform: Math.abs(ux) < 0.5 ? `rotate(-90 ${n(tx)} ${n(ty)})` : null })];
}

// deck: { mod, dk, step, parts (what stands on this deck), gates, out (the way out, or null) }. u: metres in one point. Returns { under, over }: below and above the items.
export function partsOf({ mod, dk, step, parts = [], gates = [], out }, wrong, u, paper) {
  const color = (p, usual = INK) => (wrong.has(p.id) ? BAD : usual), walls = parts.filter(isWall), inWalls = parts.filter((p) => isDoor(p) && !p.link);
  return {
    under: parts.filter(isWay).map((p) => way(p, dk, step, u, color(p))),
    over: [walls.map((p) => { const at = lineOf(p); return el('path', { d: shapeOf(patch(at, 0, at.len, -at.thick / 2, at.thick / 2), ORIGIN), fill: WALLS[p.t] || INK, stroke: color(p), 'stroke-width': n(0.7 * u) }); }),
      inWalls.map((p) => { const host = walls.find((w) => w.id === p.on); return host && door(p, frameOf(p, host), u, color(p), paper); }),
      gates.map((g) => { const p = parts.find((x) => x.link === g.link); return door(p, { ...g, thick: 0.1 }, u, p ? color(p) : INK, paper); }),
      out && wayOut(out, u), parts.filter(isWindow).map((p) => pane(p, mod, u, color(p, GLASS)))]
  };
}
