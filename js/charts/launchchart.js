// The bat chart on the Launch screen: all flights at once, in whatever room there is. Every flight is a line through the lanes Earth, low orbit, Moon or Mars orbit, and surface.
// Tankers stand in a narrow column before the ship they refuel, and tanker flights that follow each other share one column.
import * as E from '../../core/engine.js';
import { h, s } from '../dom.js';
import { spots } from '../launch/order.js';
import { dragFlights } from './dragflights.js';

const MOST = 190, SLIM = 0.55, TOP = 8, LEAST = 340; // px: widest column; share of it for tankers; free space above; lowest chart
const FLAT = 82, UPRIGHT = 30; // px of a full column that names lying flat or standing upright need; below that only numbers fit
const LETTER = 7.2; // px, a safe guess for a letter of 12 px

const load = (f, cargo) => { const t = E.flightLoad(f, cargo); return [t > 0.0005 && E.format.tonnes(t), f.crew && `${f.crew} crew`].filter(Boolean).join(', ') || 'empty'; };

// One entry for each column: { v, tank, flights: [{ f, i }] }.
function columnsOf(flights) {
  const all = [];
  flights.forEach((f, i) => {
    const v = E.FLEET[f.v], last = all[all.length - 1];
    if (v.tank && last && last.flights[0].f.v === f.v && last.flights[0].f.route.join() === f.route.join()) last.flights.push({ f, i });
    else all.push({ v, tank: !!v.tank, flights: [{ f, i }] });
  });
  return all;
}

// Words on at most two lines of `most` letters.
function twoLines(text, most) {
  if (text.length <= most) return [text];
  const cut = text.lastIndexOf(' ', most);
  return cut < 1 ? [text] : [text.slice(0, cut), text.slice(cut + 1)];
}

const DOTS = { refuel: (r) => `M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z`, dock: (r) => `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, land: (r) => `M${-r + 1} ${-r + 1}h${2 * r - 2}v${2 * r - 2}h${2 - 2 * r}Z`, unload: (r) => `M${-r} ${-2.4 * r}h${2 * r}l${-r} ${1.4 * r}Z` };
const mark = (stop, r, x, y) => s('path', { class: 'stop ' + stop, d: DOTS[stop](r), transform: `translate(${x} ${y})` });

// What the marks mean, for under the chart.
export const legend = () => h('ul', { class: 'legend' }, [['refuel', 'Refuel'], ['dock', 'Dock'], ['land', 'Land'], ['unload', 'Unload']].map(([stop, name]) => h('li', null, s('svg', { width: 14, height: 14, viewBox: '-7 -7 14 14', 'aria-hidden': true }, mark(stop, 5, 0, stop === 'unload' ? 7 : 0)), name)),
  h('li', null, s('svg', { width: 22, height: 14, 'aria-hidden': true }, s('path', { class: 'route tank', d: 'M0 7H22' })), 'Tankers'),
  h('li', { class: 'howto' }, h('span', { class: 'plainly' }, 'Drag a flight to move it. A lander takes its tankers along.'), h('span', { class: 'byhand' }, 'Hold a flight, then drag it. A lander takes its tankers along.')));

function drawChart(c, selected, pick, W, H) {
  const { flights } = c, cargo = E.cargo(c), columns = columnsOf(flights), G = W < 560 ? 76 : 96, units = columns.reduce((all, x) => all + (x.tank ? SLIM : 1), 0) || 1;
  const wide = Math.min(MOST, (W - G - 12) / units), look = wide >= FLAT ? 'flat' : wide >= UPRIGHT ? 'upright' : 'numbers', foot = { flat: 70, upright: 124, numbers: 26 }[look];
  const lane = (H - TOP - foot) / 4, rows = [0, 1, 2, 3].map((k) => TOP + lane * (k + 0.5)), names = c.site === 'mars' ? ['Mars surface', 'Mars orbit', 'Low Earth orbit', 'Earth'] : ['Moon surface', 'Lunar orbit', 'Low Earth orbit', 'Earth'];
  const base = H - foot, docks = [], every = Math.max(1, Math.ceil(22 / wide));
  let x0 = G;
  const drawn = columns.map(({ v, tank, flights: here }) => {
    const w = wide * (tank ? SLIM : 1), left = x0, [{ f, i }] = here, last = here[here.length - 1].i, on = here.some((x) => x.f.id === selected), n = f.route.length, step = w * 0.8 / Math.max(1, n), r = Math.max(2.5, Math.min(6, w * 0.065));
    x0 += w;
    let x = left + w * 0.1, y = rows[3], d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    const stops = f.route.map((stop) => {
      const ny = rows[E.STOPS[stop][1]], nx = x + step;
      d += ny === y ? `H${nx.toFixed(1)}` : `C${(x + step * 0.6).toFixed(1)} ${y.toFixed(1)} ${(x + step * 0.2).toFixed(1)} ${ny.toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)}`;
      x = nx; y = ny;
      if (stop === 'dock') docks.push({ i, x, y, v: f.v, crew: f.crew });
      return DOTS[stop] && mark(stop, r, +x.toFixed(1), +y.toFixed(1));
    });
    const number = last > i ? `${i + 1}–${last + 1}` : `${i + 1}`, sum = here.reduce((all, q) => all + q.f.n, 0), name = tank ? 'Tankers' : v.name, says = tank ? `${sum} ×` : load(f, cargo), over = !tank && E.flightLoad(f, cargo) > E.capacity(f.v, c.site) + 0.0005;
    const say = { class: over ? 'load over' : 'load' }, mid = left + w / 2;
    let words;
    if (look === 'flat') {
      const lines = twoLines(name, Math.floor(w / LETTER));
      words = [s('text', { class: 'no', x: mid, y: base + 16 }, number), lines.map((line, k) => s('text', { class: 'name', x: mid, y: base + 32 + k * 15 }, line)), s('text', { ...say, x: mid, y: base + 33 + lines.length * 15 }, says)];
    } else if (look === 'upright') {
      const stand = (dx) => ({ transform: `translate(${(mid + dx).toFixed(1)} ${base + 24}) rotate(90)` }), two = w >= UPRIGHT;
      words = [s('text', { class: 'no', x: mid, y: base + 16 }, number), s('g', { class: 'upright' }, s('text', { ...stand(two ? 3 : -4), class: 'name' }, two ? name : `${says} tankers`), two && s('text', { ...stand(-12), ...say }, says))];
    } else words = i % every === 0 && s('text', { class: 'no', x: mid, y: base + 17 }, i + 1);
    // Every flight is a button of its own, also when it shares a column.
    const slice = (w - 2) / here.length, buttons = here.map(({ f: q, i: at }, k) => {
      const route = q.route.map((stop) => E.STOPS[stop][0]).join(', ') || 'none yet', full = `Flight ${at + 1}: ${v.name}, ${tank ? `${q.n} launches` : load(q, cargo)}. Route: ${route}`;
      return s('g', { class: 'flight', role: 'button', tabindex: 0, 'data-flight': q.id, 'aria-pressed': q.id === selected, 'aria-label': full, onClick: () => pick(q.id),
        onKeydown: (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pick(q.id); } } }, s('title', null, full), s('rect', { x: left + 1 + slice * k, y: 3, width: Math.max(1, slice), height: H - 6, rx: Math.min(6, slice / 2) }));
    });
    return { buttons, ink: s('g', { class: 'ink' + (on ? ' on' : ''), 'data-of': here.map((q) => q.f.id).join(' '), style: { '--tint': v.color } }, s('path', { class: 'route' + (tank ? ' tank' : ''), d }), stops, words) };
  });
  // Join each Orion docking to the lander waiting in orbit for it, as batShapes does.
  const used = {}, joins = docks.filter((a) => a.v === 'sls').map((a) => {
    const b = docks.filter((o) => o.v !== 'sls' && o.crew > 0 && o.i < a.i && !used[o.i]).pop();
    if (!b) return null;
    used[b.i] = true;
    return s('path', { class: 'join', d: `M${b.x} ${b.y}C${b.x} ${b.y - lane * 0.45} ${a.x} ${a.y - lane * 0.45} ${a.x} ${a.y}` });
  });
  return s('svg', { class: 'launchchart', viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'group', 'aria-label': 'Every flight between Earth and the base' },
    names.map((name, k) => [s('rect', { class: `lane lane${k}`, x: 0, y: TOP + lane * k, width: W, height: lane }), s('path', { class: 'laneline', d: `M${G} ${rows[k]}H${W}` })]),
    drawn.map((x) => x.buttons), names.map((name, k) => twoLines(name, G < 80 ? 9 : 12).map((line, j, all) => s('text', { class: 'lanename', x: 10, y: rows[k] + 4 + (j - (all.length - 1) / 2) * 15 }, line))),
    joins, drawn.map((x) => x.ink));
}

// move(id, to) puts a flight at another place; without it the flights cannot be dragged. Returns { el, focus(), stop }. The chart is drawn again whenever its box changes size, so its words keep theirs.
export function launchChart(c, selected, pick, move) {
  const el = h('div', { class: 'chartbox' }), drag = move && dragFlights(el, (id) => spots(c.flights, c.site, id), move);
  let size = '';
  const draw = (w, tall) => {
    const W = Math.max(w, window.innerWidth <= 860 ? 60 + c.flights.length * 26 : 0), H = Math.max(LEAST, tall); // on a phone it may scroll sideways
    if (size === `${W} ${H}`) return;
    size = `${W} ${H}`;
    const held = el.contains(document.activeElement);
    if (drag) drag.cancel();
    el.classList.toggle('scrolls', W > w);
    el.replaceChildren(drawChart(c, selected, pick, W, H));
    if (held) focus();
  };
  const focus = () => { const on = el.querySelector('[aria-pressed=true]'); if (on) on.focus({ preventScroll: true }); };
  draw(760, 440);
  const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(([entry]) => { const { width, height } = entry.contentRect; if (width > 0 && height > 0) draw(Math.round(width), Math.round(height)); }) : null;
  if (watch) watch.observe(el);
  return { el, focus, stop() { if (watch) watch.disconnect(); if (drag) drag.stop(); } };
}
