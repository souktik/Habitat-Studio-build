// The drawings of the mission downloads, as SVG text: the bat chart (dark for the PNG, on white for the PDF), the flight table and the cargo of one flight.
// Nothing here needs a browser, so tools/smoke-mission.mjs can test it in node.
import * as E from '../../core/engine.js';
import { NAME, SIGNED } from '../brand.js';
import { batShapes } from '../charts/batchart.js';
import { BAD, BOLD, END, INK, LINE, SOFT, WIDE, drawing, el, fitting, n, widthOf, wrap, write } from './report-svg.js';

const { tonnes } = E.format;
const TOP = 28, TALL = 430; // the part of the chart that is not empty
const COLUMN = 132, FIRST = 150; // width of one flight, and where the first one starts, in batShapes
const PIXELS = 16e6; // Safari on a phone makes no larger picture
export const LEGEND = 'Diamond: refuel. White dot: docking. Square: landing. Triangle: unloading. Dashed: tankers.';

// A vehicle's colour, dark enough for white paper.
const deep = (color) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * 0.58).toString(16).padStart(2, '0')).join('');
const PAPER = { ink: (color) => (color === '#FFFFFF' ? INK : deep(color)), soft: SOFT, name: INK, line: '#B9C0CF', band: (fill) => fill.replace(/[\d.]+\)$/, '0.22)'), size: 14 };
const DARK = { ink: (color) => color, soft: '#C9D3D6', name: '#D0E3FF', line: 'rgba(208,227,255,.25)', band: (fill) => fill, size: 13 };

// Cuts the flights into rows of at most `most`. An Orion and the lander it docks with stay in one row where they fit, so the line between them is kept.
export function chartRows(c, flights, most) {
  const at = (x) => Math.floor((x - FIRST) / COLUMN);
  const pairs = batShapes(c, flights).paths.filter((p) => p.dash === '3 4').map((p) => { const all = p.d.match(/-?[\d.]+/g).map(Number); return [at(all[0]), at(all[all.length - 2])]; });
  const rows = [];
  for (let from = 0; from < flights.length;) {
    let to = Math.min(from + most, flights.length);
    for (let cut = true; cut;) {
      const split = pairs.find(([a, b]) => a > from && a < to && b >= to && b - a < most);
      cut = Boolean(split);
      if (cut) [to] = split;
    }
    rows.push({ offset: from, flights: flights.slice(from, to) });
    from = to;
  }
  return rows;
}

function chart(c, { flights, offset }, look, width) {
  const sh = batShapes(c, flights, { offset });
  return [sh.bands.map((b) => [el('rect', { x: 0, y: b.ry, width, height: b.rh, fill: look.band(b.fill) }), el('path', { d: `M${FIRST - 16} ${b.y}H${width}`, stroke: look.line }), write(10, b.y + 4, 13, b.name, { ...BOLD, fill: look.name })]),
    sh.paths.map((p) => el('path', { d: p.d, fill: 'none', stroke: look.ink(p.color), 'stroke-width': p.sw, 'stroke-dasharray': p.dash === 'none' ? null : p.dash, opacity: p.op, 'stroke-linecap': 'round' })),
    sh.dots.map((d) => (d.fill === '#FFFFFF' ? el('path', { d: d.d, fill: '#FFFFFF', stroke: look === PAPER ? INK : null, 'stroke-width': 1.6 }) : el('path', { d: d.d, fill: look.ink(d.fill) }))),
    sh.texts.map((t, i) => write(t.x, t.y, fitting(t.text, COLUMN - 6, look.size), t.text, i % 2 ? { fill: look.soft } : { 'font-weight': 700, fill: look.ink(t.c) }))];
}

const wideAs = (rows) => Math.max(900, ...rows.map((r) => FIRST + r.flights.length * COLUMN + 30));

// The chart on white, as wide as the text of the PDF: one drawing for every five flights.
export function paperCharts(c, flights) {
  const rows = chartRows(c, flights, 5), width = wideAs(rows), k = WIDE / width;
  return rows.map((row) => drawing(TALL * k, el('g', { transform: `scale(${n(k)}) translate(0 ${-TOP})` }, chart(c, row, PAPER, width))));
}

// The PNG: { w, h, svg }, w × h in pixels. fonts: @font-face rules with the fonts inside, because a picture cannot use those of the page.
export function chartPicture(app, fonts = '') {
  const { c } = app, { flights } = c, checks = E.missionChecks(c, flights), rows = chartRows(c, flights, 12), W = wideAs(rows), head = 104, gap = 18, foot = 44;
  const H = head + rows.length * (TALL + gap) - gap + foot, scale = Math.min(3, Math.sqrt(PIXELS / (W * H))), w = Math.floor(W * scale), h = Math.floor(H * scale);
  const name = app.name || 'My habitat', right = { ...END, 'font-weight': 600 };
  return { w, h, svg: el('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: `0 0 ${W} ${H}`, width: w, height: h, 'font-family': 'Raleway, Arial, sans-serif' },
    `<style>${fonts}text{font-variant-numeric:lining-nums}</style>`, el('rect', { width: W, height: H, fill: '#0D1322' }),
    write(20, 32, 15, NAME, { fill: '#F6F6F6', 'font-family': 'Michroma, Arial, sans-serif' }),
    write(W - 20, 32, 14, SIGNED, { ...END, fill: '#C9D3D6' }),
    write(20, 64, Math.min(24, (W - 420) / widthOf(name, 1)), name, { ...BOLD, fill: '#F6F6F6' }),
    write(20, 87, 14, `Mission bat chart, ${E.SITES[c.site].name}, crew of ${c.crew}, ${c.days} days`, { fill: '#C9D3D6' }),
    write(W - 20, 64, 16, `${checks.launches} ${checks.launches === 1 ? 'launch' : 'launches'}, ${checks.passed} of ${checks.rows.length} checks met`, { ...right, fill: checks.passed === checks.rows.length ? '#A9D18E' : '#FFB86B' }),
    write(W - 20, 87, 14, `${tonnes(checks.landed)} of ${tonnes(checks.total)} on the surface`, { ...END, fill: '#C9D3D6' }),
    rows.map((row, i) => el('g', { transform: `translate(0 ${head + i * (TALL + gap) - TOP})` }, chart(c, row, DARK, W))),
    write(20, H - 16, 12, `${LEGEND} Tanker counts are estimates. Concept study.`, { fill: '#C9D3D6' })) };
}

// The flight table. rows: { no, name, color, launches, stops, crew, cargo, over }. total is the last line, or null when the table goes on.
const X = { name: 22, launches: 172, stops: 184, crew: 400, cargo: WIDE }, STOPS_WIDE = 215, LINE_TALL = 11.5;
const stopLines = (row) => wrap(row.stops, STOPS_WIDE, 8.5);
export const rowTall = (row) => stopLines(row).length * LINE_TALL + 8;
export const TABLE_EDGE = 46; // the head and the total line together

export function flightTable(rows, total) {
  const head = { ...BOLD, fill: SOFT }, rule = (y, color = LINE) => el('path', { d: `M0 ${n(y)}H${WIDE}`, stroke: color, 'stroke-width': 0.7 });
  let y = 22;
  const body = rows.map((r) => {
    const base = y + 13, lines = stopLines(r);
    y += rowTall(r);
    return [el('rect', { x: 0, y: base - 7.5, width: 8, height: 8, rx: 2, fill: r.color, stroke: SOFT, 'stroke-width': 0.3 }), write(12, base, fitting(r.no, 14, 9), r.no, { fill: SOFT }), write(X.name + 6, base, fitting(r.name, 112, 9.5), r.name, BOLD),
      write(X.launches, base, 9.5, r.launches, END), lines.map((words, i) => write(X.stops, base + i * LINE_TALL, 8.5, words)), write(X.crew, base, 9.5, r.crew, END),
      write(X.cargo, base, 9.5, r.cargo, { ...END, ...(r.over && { ...BOLD, fill: BAD }) }), rule(y)];
  });
  return drawing(y + 24, write(X.name + 6, 14, 8.5, 'Vehicle', head), write(X.launches, 14, 8.5, 'Launches', { ...head, ...END }), write(X.stops, 14, 8.5, 'Stops', head), write(X.crew, 14, 8.5, 'Crew', { ...head, ...END }), write(X.cargo, 14, 8.5, 'Cargo', { ...head, ...END }), rule(22, SOFT), body,
    total && [write(X.name + 6, y + 16, 10, 'In all', BOLD), write(X.launches, y + 16, 10, total.launches, { ...BOLD, ...END }), write(X.cargo, y + 16, 10, total.cargo, { ...BOLD, ...END })]);
}

// What one flight carries, in two columns. rows: { name, count, t }.
export function cargoTable({ title, color, load, over, rows }) {
  const half = Math.ceil(rows.length / 2), gap = 21, w = (WIDE - gap) / 2, row = 14, top = 22;
  return drawing(top + half * row + 10, el('rect', { x: 0, y: 5, width: 8, height: 8, rx: 2, fill: color, stroke: SOFT, 'stroke-width': 0.3 }), write(14, 13, 10.5, title, BOLD), write(WIDE, 13, 9.5, load, { ...END, ...BOLD, fill: over ? BAD : INK }), el('path', { d: `M0 ${top - 3}H${WIDE}`, stroke: SOFT, 'stroke-width': 0.7 }),
    rows.map((r, i) => {
      const x = i < half ? 0 : w + gap, base = top + (i % half) * row + 10;
      return [write(x, base, fitting(r.name, w - 92, 9), r.name), write(x + w - 48, base, 9, r.count, { ...END, fill: SOFT }), write(x + w, base, 9, tonnes(r.t), END), el('path', { d: `M${n(x)} ${n(base + 4)}h${n(w)}`, stroke: LINE, 'stroke-width': 0.5 })];
    }));
}
