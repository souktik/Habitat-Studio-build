// The bat chart of the picture and the PDF: every flight as a line through Earth, orbit and surface lanes. The one on screen is launchchart.js.
import * as E from '../../core/engine.js';

const ROWS = [70, 170, 285, 400]; // the height of each lane: surface, Moon or Mars orbit, low Earth orbit, Earth

// Everything the chart shows, as plain shapes, so that a picture file or a report can draw the same chart (from v2).
// `selected` is a flight id; `offset` is the number of flights before the first one, for a chart cut into pages.
export function batShapes(c, flights, { selected = null, offset = 0 } = {}) {
  const mars = c.site === 'mars', colW = 132, left = 150, W = Math.max(900, left + flights.length * colW + 30), H = 480, cargo = E.cargo(c);
  const names = mars ? ['Mars surface', 'Mars orbit', 'Low Earth orbit', 'Earth'] : ['Moon surface', 'Lunar orbit (NRHO)', 'Low Earth orbit', 'Earth'];
  const bands = names.map((name, i) => ({ name, y: ROWS[i], fill: ['rgba(201,165,122,0.10)', 'rgba(143,193,255,0.07)', 'rgba(111,160,224,0.09)', 'rgba(127,200,192,0.10)'][i], ry: ROWS[i] - 36, rh: 72 }));
  const paths = [], dots = [], texts = [], hits = [], docks = [];
  flights.forEach((f, i) => {
    const v = E.FLEET[f.v], x0 = left + i * colW, n = f.route.length, step = Math.min(24, (colW - 30) / Math.max(1, n)), on = f.id === selected;
    let x = x0, y = ROWS[3], d = 'M' + x + ' ' + y;
    f.route.forEach((stop, k) => {
      const ny = ROWS[E.STOPS[stop][1]], nx = x0 + (k + 1) * step;
      d += ny === y ? 'L' + nx + ' ' + ny : 'C' + (x + step * 0.6) + ' ' + y + ' ' + (x + step * 0.2) + ' ' + ny + ' ' + nx + ' ' + ny;
      x = nx; y = ny;
      if (stop === 'refuel') dots.push({ d: 'M' + x + ' ' + (y - 7) + 'l7 7l-7 7l-7 -7Z', fill: v.color });
      if (stop === 'dock') { dots.push({ d: 'M' + (x - 6) + ' ' + y + 'a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z', fill: '#FFFFFF' }); docks.push({ i, x, y, v: f.v, crew: f.crew }); }
      if (stop === 'land') dots.push({ d: 'M' + (x - 5) + ' ' + (y - 5) + 'h10v10h-10Z', fill: v.color });
      if (stop === 'unload') dots.push({ d: 'M' + (x - 6) + ' ' + (y - 14) + 'h12l-6 8Z', fill: '#A9D18E' });
    });
    paths.push({ d: d, color: v.color, sw: on ? 5 : 2.6, op: on ? 1 : 0.82, dash: v.tank ? '7 5' : 'none' });
    const t = E.flightLoad(f, cargo);
    texts.push({ x: x0 - 4, y: 432, text: (offset + i + 1) + '. ' + v.name, c: on ? '#FFFFFF' : v.color, fs: 12 });
    texts.push({ x: x0 - 4, y: 449, text: v.tank ? '× ' + f.n + ' launches' : [t > 0.0005 ? E.format.tonnes(t) : '', f.crew ? f.crew + ' crew' : ''].filter(Boolean).join(' · ') || 'empty', c: '#C9D3D6', fs: 11.5 });
    hits.push({ id: f.id, x: x0 - 10, w: colW - 4, fill: on ? 'rgba(208,227,255,0.10)' : 'rgba(0,0,0,0)' });
  });
  // Join each Orion docking to the lander waiting in orbit for it.
  const used = {};
  docks.filter((a) => a.v === 'sls').forEach((a) => {
    const b = docks.filter((o) => o.v !== 'sls' && o.crew > 0 && o.i < a.i && !used[o.i]).pop();
    if (b) { used[b.i] = true; paths.push({ d: 'M' + b.x + ' ' + b.y + 'C' + b.x + ' ' + (b.y - 34) + ' ' + a.x + ' ' + (a.y - 34) + ' ' + a.x + ' ' + a.y, color: '#FFFFFF', sw: 1.4, op: 0.8, dash: '3 4' }); }
  });
  return { w: W, h: H, left, bands, paths, dots, texts, hits };
}
