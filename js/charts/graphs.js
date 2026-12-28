// The six graphs of the Simulate screen: oxygen, water, food, battery, cooling and dose. Large with axes, or small.
import * as E from '../../core/engine.js';
import { h, s } from '../dom.js';
import { sourceTag } from '../source.js';

// Round steps for an axis: 1, 2, 2.5 or 5 times a power of ten.
export const niceStep = (span, n) => {
  const raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), k = raw / p;
  return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 2.5 ? 2.5 : k <= 5 ? 5 : 10) * p;
};

const whole = (v) => E.format.number(Math.round(v));
const short = (v) => (Math.abs(v) < 10 ? v.toFixed(1) : whole(v));
export const axisText = (v) => (Math.round(v * 100) / 100).toLocaleString('en-US');

// What each graph shows, with one plain sentence about it. Only days the crew lived count, and a failed system gives the engine's own reason.
export function graphs({ c, result }) {
  const { series, plan: p, fail, events } = result, last = fail ? fail.day : c.days, mars = c.site === 'mars';
  const lived = (key) => series[key].slice(0, last + 1);
  const lowest = (key) => lived(key).reduce((best, v, day) => (v < best.v ? { v, day } : best), { v: Infinity, day: 0 });
  const o2 = lowest('o2'), water = lowest('water'), batt = lowest('batt'), cool = lowest('cool'), food = series.food[last], dose = series.dose[last];
  const lost = fail ? ', when the crew was lost' : '';
  const make = (o) => {
    const failed = !!fail && fail.fn === o.fn;
    return { limit: 0, limitText: 'empty', ...o, data: series[o.key], days: c.days, lost: fail ? fail.day : null, bad: failed || !!o.bad,
      headline: failed ? `${fail.day ? `Day ${fail.day}: ` : ''}${fail.why}` : o.headline,
      events: events.filter((e) => o.marks[e.id] && !c.off[e.id]).map((e) => ({ day: e.day, label: o.marks[e.id] })) };
  };
  return [
    make({ key: 'o2', fn: 'air', title: 'Oxygen in reserve', unit: 'kg', stroke: '#7FC8C0', marks: { air: 'fault', blight: 'blight' }, bad: c.design.air === 'none',
      headline: c.design.air === 'none' ? 'No air system.' : series.o2[0] <= 0 ? 'No reserve. The racks make oxygen as the crew uses it.'
        : `${fail ? 'Lowest' : 'Never runs out. Lowest'} ${whole(o2.v)} kg, about ${Math.floor(o2.v / series.o2[0] * c.design.airDays + 1e-6)} days for this crew.` }),
    make({ key: 'water', fn: 'water', title: 'Water in the tanks', unit: 'kg', stroke: '#6FA0E0', marks: { water: 'recycler breaks' }, bad: series.water[0] <= 0 && !p.ice,
      headline: series.water[0] > 0 ? `Lowest ${whole(water.v)} kg, on day ${water.day}.` : p.ice ? 'No tank: the ice plant supplies the water.' : 'No water stored.' }),
    make({ key: 'food', fn: 'food', title: 'Packaged food left', unit: 'days', stroke: '#A9D18E', marks: { blight: 'blight' }, bad: series.food[0] <= 0,
      headline: series.food[0] <= 0 ? 'No packaged food.' : fail ? `${whole(food)} days of food left on day ${last}${lost}.` : food < 0.5 ? 'Lasts to the last day, with nothing to spare.' : `${whole(food)} days of food to spare at the end.` }),
    make({ key: 'batt', fn: 'power', title: 'Stored energy at its lowest', unit: 'kWh', stroke: '#FFD45C', limitText: 'flat', top: p.E, marks: { dark: mars ? 'nights' : 'dark', storm: 'dust storm' }, bad: p.E <= 0 && p.fis < p.ess,
      headline: p.E > 0 ? `Lowest ${whole(batt.v)} of ${whole(p.E)} kWh (${Math.round(batt.v / p.E * 100)}%).` : p.fis >= p.ess ? 'No batteries: fission carries the base through the dark.' : 'No stored energy for the dark.' }),
    make({ key: 'cool', fn: 'heat', title: 'Cooling to spare', unit: 'kW', stroke: '#FF8A65', limitText: 'overheats below', marks: { meteor: 'radiator hit' }, bad: cool.v < -0.001,
      headline: cool.v < -0.001 ? `Short by ${(-cool.v).toFixed(1)} kW.` : `${cool.v.toFixed(1)} kW to spare at the tightest point.` }),
    make({ key: 'dose', fn: 'rad', title: 'Radiation dose so far', unit: 'mSv', stroke: '#FF6B8A', limit: 600, limitText: 'career limit 600', marks: { spe: 'solar storm' }, bad: dose > 600, src: mars ? 'rad' : 'gcr', limitSrc: 'limit',
      headline: `${whole(dose)} mSv on the surface${fail ? ` by day ${last}${lost}` : ''}, ${Math.round(dose / 6)}% of the career limit.` })
  ];
}

const PAD = { l: 58, r: 14, b: 40 }, PINK = '#FF8A9E';
const now = (g, day) => `${short(g.data[day])} ${g.unit}`;

// Event names stand above the graph. One that would touch another goes a row higher. 7 px a letter is a safe guess.
export function placeMarks(g, X, w) {
  const all = [...g.events, ...(g.lost === null ? [] : [{ day: g.lost, label: 'crew lost', lost: true }])].sort((a, b) => a.day - b.day), ends = [];
  return all.map((e) => {
    const half = e.label.length * 3.5 + 4, x = Math.max(half, Math.min(w - half, X(e.day)));
    let row = 0;
    while (ends[row] > x - half) row += 1;
    ends[row] = x + half;
    return { ...e, x, row };
  });
}

function drawLarge(g, w, day) {
  const X = (d) => PAD.l + d / g.days * (w - PAD.l - PAD.r), marks = placeMarks(g, X, w);
  const top = 24 + 16 * Math.max(0, ...marks.map((m) => m.row)), high = Math.round(Math.max(210, Math.min(330, w * 0.42))), H = top + high + PAD.b, base = top + high;
  const least = Math.min(0, ...g.data), most = Math.max(...g.data, g.limit, g.top || 0), step = niceStep((most - least) || 1, 4);
  const floor = Math.floor(least / step) * step, roof = Math.max(floor + step, Math.ceil(most * 1.02 / step) * step);
  const Y = (v) => top + (roof - v) / (roof - floor) * high, at = (d, v) => `${X(d).toFixed(1)} ${Y(v).toFixed(1)}`;
  const line = 'M' + g.data.map((v, d) => at(d, v)).join('L'), right = w - PAD.r;
  const rows = Array.from({ length: Math.round((roof - floor) / step) + 1 }, (_, i) => floor + i * step);
  const dayStep = Math.max(1, niceStep(g.days, w < 480 ? 4 : 6)), dayMarks = Array.from({ length: Math.floor(g.days / dayStep) + 1 }, (_, i) => i * dayStep);
  const cursor = s('path', { class: 'cursor' }), dot = s('circle', { r: 5, class: 'dot-now' });
  const svg = s('svg', { viewBox: `0 0 ${w} ${H}`, role: 'img', 'aria-label': `${g.title}. ${g.headline}` },
    g.lost !== null && s('rect', { class: 'lost', x: X(g.lost), y: top, width: Math.max(2, right - X(g.lost)), height: high }),
    rows.map((v) => [s('path', { class: 'gridline', d: `M${PAD.l} ${Y(v)}H${right}` }), s('text', { x: PAD.l - 8, y: Y(v) + 4, 'text-anchor': 'end' }, axisText(v))]),
    dayMarks.map((d) => s('text', { x: X(d), y: base + 18, 'text-anchor': 'middle' }, d)),
    s('text', { x: (PAD.l + right) / 2, y: base + 35, 'text-anchor': 'middle' }, 'day'),
    marks.map((m) => s('g', { class: 'mark' + (m.lost ? ' end' : '') }, s('path', { d: `M${X(m.day)} ${top - 5}V${base}` }), s('text', { x: m.x, y: top - 9 - 16 * m.row, 'text-anchor': 'middle' }, m.label))),
    s('path', { d: `${line}L${right} ${Y(floor)}L${PAD.l} ${Y(floor)}Z`, fill: g.stroke, opacity: 0.14 }),
    s('path', { d: line, fill: 'none', stroke: g.stroke, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }),
    s('path', { d: `M${PAD.l} ${Y(g.limit)}H${right}`, stroke: PINK, 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }),
    s('text', { class: 'limit', x: PAD.l + 8, y: Y(g.limit) - 6 }, g.limitText),
    cursor, dot);
  const setDay = (d) => {
    cursor.setAttribute('d', `M${X(d)} ${top}V${base}`);
    dot.setAttribute('cx', X(d));
    dot.setAttribute('cy', Y(g.data[d]));
  };
  setDay(day);
  return { svg, setDay, dayAt: (x) => (x - PAD.l) / (w - PAD.l - PAD.r) * g.days };
}

const inside = (g, day) => Math.max(0, Math.min(g.days, Math.round(day)));

// A large graph in its own panel. onPick(day) runs when it is tapped. Drawn at its real size, so the words stay readable on a phone.
export function largeGraph(g, day, onPick) {
  const value = h('span', { class: 'small' }), box = h('div', { class: 'draw' });
  let at = day, width = 0, drawn = null;
  const draw = (w) => {
    if (w === width) return;
    width = w;
    drawn = drawLarge(g, w, at);
    drawn.svg.addEventListener('click', (event) => {
      const rect = drawn.svg.getBoundingClientRect();
      onPick(inside(g, drawn.dayAt((event.clientX - rect.left) * (rect.width ? width / rect.width : 1))));
    });
    box.replaceChildren(drawn.svg);
  };
  const setDay = (d) => { at = d; drawn.setDay(d); value.textContent = `Day ${d}: ${now(g, d)}`; };
  draw(560);
  setDay(day);
  const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(([entry]) => { const w = Math.round(entry.contentRect.width); if (w > 0) draw(w); }) : null;
  if (watch) watch.observe(box);
  const el = h('section', { class: 'panel chart', 'aria-label': g.title },
    h('div', { class: 'row' }, h('h2', null, g.title, ' ', h('span', { class: 'small muted' }, `(${g.unit})`)), value),
    h('div', { class: 'row says' }, h('strong', { class: g.bad ? 'short' : 'good' }, g.headline),
      h('span', { class: 'wrap' }, sourceTag('calculated', g.src || 'calc', g.title), g.limitSrc && sourceTag('published', g.limitSrc, 'Career limit'))),
    box);
  return { el, setDay, stop() { if (watch) watch.disconnect(); } };
}

// A small graph: name, value on this day, the line and its limit.
export function smallGraph(g, day, onPick) {
  const W = 300, least = Math.min(0, ...g.data), most = Math.max(1, ...g.data, g.limit * 1.08, g.top || 0);
  const X = (d) => d / g.days * W, Y = (v) => 40 - (v - least) / (most - least) * 36;
  const value = h('strong', { class: g.bad ? 'short' : null }), cursor = s('path', { class: 'cursor' });
  const svg = s('svg', { viewBox: `0 0 ${W} 44`, preserveAspectRatio: 'none', role: 'img', 'aria-label': `${g.title}. ${g.headline}`, onClick: (event) => {
    const rect = svg.getBoundingClientRect();
    onPick(inside(g, (event.clientX - rect.left) / (rect.width || W) * g.days));
  } },
    g.lost !== null && s('rect', { class: 'lost', x: X(g.lost), y: 2, width: Math.max(1, W - X(g.lost)), height: 40 }),
    s('path', { d: `M0 ${Y(g.limit)}H${W}`, stroke: '#FFB86B', 'stroke-dasharray': '4 4' }),
    s('path', { d: 'M' + g.data.map((v, d) => `${X(d).toFixed(1)} ${Y(v).toFixed(1)}`).join('L'), fill: 'none', stroke: g.stroke, 'stroke-width': 2 }), cursor);
  const setDay = (d) => { cursor.setAttribute('d', `M${X(d)} 2V42`); value.textContent = now(g, d); };
  setDay(day);
  return { el: h('div', { class: 'spark' }, h('div', { class: 'row small' }, h('strong', null, g.title), value), svg), setDay, stop() {} };
}
