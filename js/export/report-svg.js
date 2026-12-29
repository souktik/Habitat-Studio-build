// The drawings in the PDF report, as SVG text on white paper: key numbers, the systems and mass table, site plan, floor plans and graphs.
// One unit is one point on the page. Nothing here needs a browser, so tools/smoke-report.mjs can test it in node.
import { kindOf } from '../library/units.js';
import * as E from '../../core/engine.js';
import { axisText, niceStep, placeMarks } from '../charts/graphs.js';
import { shortName, textSize } from '../studio/floor-svg.js';
import { problems } from '../studio/rooms.js';
import { rectOf } from '../studio/sizes.js';
import { partsOf } from './report-parts.js';
import { TINT, cornerRadius, equipment, footLength, overlaps, viewOf, wheels } from '../studio/shapes.js';

export const WIDE = 499; // the width of text on the page
export const INK = '#141A26', SOFT = '#56607A', LINE = '#D5DAE4', PALE = '#F3F5F9', GOOD = '#2E7D32', BAD = '#B4232F';
const JOINT = { tunnel: '#7C8598', node: '#4F5A70', airlock: '#C08A00' };
const STROKE = { o2: '#1F8A80', water: '#2F6DB5', food: '#4C8B2B', batt: '#A87900', cool: '#D4552A', dose: '#C7335A' }; // the graph colours, dark enough for paper

export const n = (v) => +v.toFixed(3);
const safe = (text) => String(text).replace(/[\x00-\x1f]/g, ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const el = (name, attrs, ...inside) => `<${name}${Object.entries(attrs).filter(([, v]) => v !== null && v !== undefined).map(([k, v]) => ` ${k}="${safe(v)}"`).join('')}>${inside.flat(9).filter(Boolean).join('')}</${name}>`;
export const write = (x, y, size, words, props) => el('text', { x: n(x), y: n(y), 'font-size': n(size), fill: INK, ...props }, safe(words));
export const BOLD = { 'font-weight': 700 }, END = { 'text-anchor': 'end' }, MIDDLE = { 'text-anchor': 'middle' };
export const drawing = (h, ...inside) => ({ w: WIDE, h: Math.ceil(h), svg: el('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: `0 0 ${WIDE} ${Math.ceil(h)}`, width: WIDE, height: Math.ceil(h), 'font-family': 'Helvetica, Arial, sans-serif' }, inside) });

// Letters are about half as wide as they are tall. The largest size, up to `most`, at which the words fit.
export const fitting = (words, room, most) => Math.min(most, room / (String(words).length * 0.54));
export function wrap(words, room, size) {
  const most = Math.floor(room / (size * 0.52)), lines = [''];
  String(words).split(' ').forEach((word) => {
    const last = lines.length - 1;
    if (lines[last] && `${lines[last]} ${word}`.length > most) lines.push(word); else lines[last] = lines[last] ? `${lines[last]} ${word}` : word;
  });
  return lines;
}

// A careful guess at how wide words are: capitals and other scripts are wider than small letters.
export const widthOf = (words, size) => [...words].reduce((sum, x) => sum + (/[MWmw@%]/.test(x) ? 0.95 : /[A-Z0-9]/.test(x) ? 0.7 : x === ' ' ? 0.28 : x <= 'ÿ' ? 0.52 : 1.05), 0) * size;

// A name or note that the PDF's own text cannot hold: other scripts, or wide capitals.
export function lettering(words, most, bold) {
  const parts = words.trim().split(/\s+/), size = Math.max(3, Math.min(most, ...parts.map((x) => WIDE / widthOf(x, 1)))), lines = [];
  parts.forEach((x) => {
    const longer = `${lines[lines.length - 1]} ${x}`;
    if (lines.length && widthOf(longer, size) <= WIDE) lines[lines.length - 1] = longer; else lines.push(x);
  });
  return drawing(lines.length * size * 1.35 + 2, lines.map((line, i) => write(0, (i + 1) * size * 1.35 - 4, size, line, bold && BOLD)));
}

// tiles: { name, value, tag, bad }, three in a row.
export function keyNumbers(tiles) {
  const gap = 8, w = (WIDE - 2 * gap) / 3, h = 56;
  return drawing(Math.ceil(tiles.length / 3) * (h + gap) - gap, tiles.map((t, i) => {
    const x = (i % 3) * (w + gap), y = Math.floor(i / 3) * (h + gap);
    return [el('rect', { x: n(x), y, width: n(w), height: h, rx: 7, fill: PALE }), write(x + 10, y + 15, 8.5, t.name, { fill: SOFT }),
      write(x + 10, y + 34, fitting(t.value, w - 20, 16), t.value, { ...BOLD, fill: t.bad ? BAD : INK }), write(x + 10, y + 48, 7.5, t.tag, { fill: SOFT })];
  }));
}

// rows: { name, color, sum, state, look ('good', 'bad' or ''), t (tonnes) }.
export function systemsTable(rows, total) {
  const row = 19, top = 22, most = Math.max(0.001, ...rows.map((r) => r.t)), X = { sum: 150, state: 306, mass: 412, bar: 422 }, room = WIDE - X.bar;
  const line = (y, color = LINE) => el('path', { d: `M0 ${y}H${WIDE}`, stroke: color, 'stroke-width': 0.7 });
  const end = top + rows.length * row, head = { ...BOLD, fill: SOFT };
  return drawing(end + 24, write(14, 14, 8.5, 'System', head), write(X.sum, 14, 8.5, 'What you chose', head), write(X.state, 14, 8.5, 'Status', head), write(X.mass, 14, 8.5, 'Mass', { ...head, ...END }), line(top, SOFT),
    rows.map((r, i) => {
      const y = top + i * row, base = y + 13;
      return [el('rect', { x: 0, y: y + 5.5, width: 8, height: 8, rx: 2, fill: r.color }), write(14, base, 9.5, r.name, BOLD), write(X.sum, base, fitting(r.sum, X.state - X.sum - 8, 9.5), r.sum),
        write(X.state, base, 9.5, r.state, { ...(r.look && BOLD), fill: { good: GOOD, bad: BAD }[r.look] || SOFT }), write(X.mass, base, 9.5, E.format.tonnes(r.t), END),
        r.t > 0 && el('rect', { x: X.bar, y: y + 5.5, width: n(Math.max(1, r.t / most * room)), height: 8, rx: 2, fill: r.color, stroke: SOFT, 'stroke-width': 0.3 }), line(y + row)];
    }), write(14, end + 16, 10, 'Total to land', BOLD), write(X.mass, end + 16, 10, E.format.tonnes(total), { ...BOLD, ...END }));
}

export function siteDrawing(c) {
  const H = 330, { mods, links, hatches } = E.layout(c), outside = E.outsideItems(c), { x, y, w, h, u } = viewOf(mods, outside, WIDE, H), hit = overlaps(mods);
  const name = (item, below, size, words, props) => write(item.x, -item.y + below, size * u, words, { ...MIDDLE, ...props });
  let grid = '';
  for (let gx = Math.ceil(x / 5) * 5; gx < x + w; gx += 5) grid += `M${gx} ${n(y)}v${n(h)}`;
  for (let gy = Math.ceil(y / 5) * 5; gy < y + h; gy += 5) grid += `M${n(x)} ${gy}h${n(w)}`;
  return drawing(H, el('svg', { viewBox: [x, y, w, h].map(n).join(' '), width: WIDE, height: H },
    el('rect', { x: n(x), y: n(y), width: n(w), height: n(h), fill: PALE }), el('path', { d: grid, stroke: '#DDE2EB', 'stroke-width': n(0.6 * u), fill: 'none' }),
    links.map(([a, b, t]) => el('path', { d: `M${mods[a].x} ${-mods[a].y}L${mods[b].x} ${-mods[b].y}`, stroke: JOINT[t] || JOINT.tunnel, 'stroke-width': 1.6 })),
    outside.map((e) => el('path', { d: equipment(e).d, transform: `translate(${n(e.x)} ${n(-e.y)})${e.a ? ` rotate(${n(-e.a)})` : ''}`, fill: equipment(e).fill, stroke: SOFT, 'stroke-width': n(0.5 * u) })),
    mods.map((m, i) => {
      const L = footLength(m);
      return el('g', { transform: `translate(${n(m.x)} ${n(-m.y)}) rotate(${n(-m.a)})` }, m.mob && wheels(m).map((q) => el('rect', { x: q.x, y: q.y, width: 1.4, height: 0.7, rx: 0.3, fill: '#5A647C' })),
        el('rect', { x: n(-L / 2), y: n(-m.d / 2), width: n(L), height: n(m.d), rx: cornerRadius(m), fill: TINT[m.type] || TINT.rigid, stroke: hit.has(m.id) ? BAD : INK, 'stroke-width': n((hit.has(m.id) ? 2 : 0.9) * u) }),
        hatches.includes(i) && el('rect', { x: n(L / 2 - 0.25), y: -0.9, width: 0.7, height: 1.8, fill: '#D9533B' }));
    }),
    outside.map((e) => e.label && name(e, (equipment(e).far || [0, equipment(e).h])[1] / 2 + 9 * u, 7.5, e.label, { fill: SOFT })), mods.map((m) => name(m, 3.5 * u, 10, m.id, BOLD))));
}

function floorPlan(deck, wrong, room, tall) {
  const { floor, items } = deck, { L, W, r, round } = floor, k = Math.min(room / L, tall / W), u = 1 / k, thin = n(0.7 * u); // k: points in a metre
  let grid = '';
  for (let x = Math.ceil(-L / 2); x < L / 2; x += 1) grid += `M${x} ${n(-W / 2)}v${n(W)}`;
  for (let y = Math.ceil(-W / 2); y < W / 2; y += 1) grid += `M${n(-L / 2)} ${y}h${n(L)}`;
  const ground = round ? [el('circle', { r: n(r), fill: PALE, stroke: INK, 'stroke-width': n(1.2 * u) }), el('circle', { r: 0.4, fill: '#DCE6F5' })]
    : [el('rect', { x: n(-L / 2), y: n(-W / 2), width: n(L), height: n(W), rx: 0.2, fill: PALE, stroke: INK, 'stroke-width': n(1.2 * u) }), W >= 3 && el('rect', { x: n(-L / 2), y: -0.4, width: n(L), height: 0.8, fill: '#DCE6F5' }), el('path', { d: grid, stroke: '#DDE2EB', 'stroke-width': thin })];
  // The shelter goes below the berths it covers.
  const things = [...items].sort((a, b) => (b.t === 'shelter') - (a.t === 'shelter')).map((item) => {
    const kind = kindOf(item), { w, h } = rectOf(item), shelter = item.t === 'shelter', words = kind.short || shortName(kind.name), bad = wrong.has(item.id), turned = !shelter && h > w * 1.3;
    const size = Math.min(9.5, shelter ? textSize(words, w * k, 20) : textSize(words, (turned ? h : w) * k, (turned ? w : h) * k));
    const at = shelter ? (item.y > 0 ? h / 2 - 0.32 * size * u - 3 * u : -h / 2 + 0.95 * size * u + 3 * u) : 0.35 * size * u;
    return el('g', { transform: `translate(${n(item.x)} ${n(-item.y)})` },
      el('rect', { x: n(-w / 2), y: n(-h / 2), width: n(w), height: n(h), rx: 0.08, fill: kind.color, 'fill-opacity': shelter ? 0.25 : 1, stroke: bad ? BAD : INK, 'stroke-width': n((bad ? 2.2 : 0.7) * u) }),
      size > 0 && write(0, at, size * u, words, { ...MIDDLE, transform: turned ? 'rotate(-90)' : null }));
  });
  const built = partsOf(deck, wrong, u, PALE);
  return el('svg', { viewBox: [-L / 2 - 2 * u, -W / 2 - 2 * u, L + 4 * u, W + 4 * u].map(n).join(' '), width: n(L * k + 4), height: n(W * k + 4) }, ground, built.under, things, built.over,
    !items.length && !(deck.parts || []).length && write(0, -0.7, 9 * u, 'Empty deck', { ...MIDDLE, fill: SOFT }));
}

// One or two decks side by side: { title, floor, items, mod, dk, step, parts, gates, out (see report-parts.js) }. Squares are 1 m.
export function deckPlans(c, decks) {
  const gap = 15, room = decks.length > 1 ? (WIDE - gap) / 2 : WIDE, tall = decks.length > 1 ? 130 : 250, wrong = problems(c);
  const high = Math.max(...decks.map(({ floor }) => floor.W * Math.min((room - 4) / floor.L, tall / floor.W)));
  return drawing(18 + high + 4, decks.map((deck, i) => [write(i * (room + gap), 11, 10, deck.title, BOLD), el('g', { transform: `translate(${i * (room + gap)} 17)` }, floorPlan(deck, wrong, room - 4, tall))]));
}

// One graph, w × h units, 12-unit letters; the same picture as drawLarge in graphs.js, for paper.
function graph(g, w, h) {
  const l = 52, right = w - 12, X = (d) => l + d / g.days * (right - l), marks = placeMarks(g, X, w), color = STROKE[g.key], says = wrap(g.headline, w - 12, 12);
  const top = 26 + says.length * 15 + 16 * Math.max(0, ...marks.map((m) => m.row)) + 20, base = h - 40;
  const least = Math.min(0, ...g.data), most = Math.max(...g.data, g.limit, g.top || 0), step = niceStep((most - least) || 1, 4);
  const floor = Math.floor(least / step) * step, roof = Math.max(floor + step, Math.ceil(most * 1.02 / step) * step), Y = (v) => top + (roof - v) / (roof - floor) * (base - top);
  const line = 'M' + g.data.map((v, d) => `${X(d).toFixed(1)} ${Y(v).toFixed(1)}`).join('L'), days = Math.max(1, niceStep(g.days, 5)), soft = { fill: SOFT };
  return [write(6, 14, 15, `${g.title} (${g.unit})`, BOLD), says.map((words, i) => write(6, 31 + i * 15, 12, words, { fill: g.bad ? BAD : GOOD })),
    g.lost !== null && el('rect', { x: n(X(g.lost)), y: top, width: n(Math.max(2, right - X(g.lost))), height: n(base - top), fill: BAD, 'fill-opacity': 0.1 }),
    Array.from({ length: Math.round((roof - floor) / step) + 1 }, (_, i) => floor + i * step).map((v) => [el('path', { d: `M${l} ${n(Y(v))}H${right}`, stroke: LINE }), write(l - 7, Y(v) + 4, 12, axisText(v), { ...END, ...soft })]),
    Array.from({ length: Math.floor(g.days / days) + 1 }, (_, i) => i * days).map((d) => write(X(d), base + 17, 12, d, { ...MIDDLE, ...soft })), write((l + right) / 2, base + 33, 12, 'day', { ...MIDDLE, ...soft }),
    marks.map((m) => [el('path', { d: `M${n(X(m.day))} ${top - 4}V${base}`, stroke: m.lost ? BAD : SOFT, 'stroke-dasharray': '2 4' }), write(m.x, top - 8 - 16 * m.row, 12, m.label, { ...MIDDLE, fill: m.lost ? BAD : SOFT })]),
    el('path', { d: `${line}L${n(right)} ${n(Y(floor))}L${l} ${n(Y(floor))}Z`, fill: color, 'fill-opacity': 0.12 }), el('path', { d: line, fill: 'none', stroke: color, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }),
    el('path', { d: `M${l} ${n(Y(g.limit))}H${n(right)}`, stroke: BAD, 'stroke-width': 1.4, 'stroke-dasharray': '6 4' }), write(l + 8, Y(g.limit) - 5, 12, g.limitText, { fill: BAD })];
}

// All six graphs on one page, two in a row.
export function graphPage(list) {
  const scale = 0.6, w = 244 / scale, h = 215 / scale;
  return drawing(Math.ceil(list.length / 2) * 222 - 7, list.map((g, i) => el('g', { transform: `translate(${(i % 2) * 255} ${Math.floor(i / 2) * 222}) scale(${scale})` }, graph(g, w, h))));
}
