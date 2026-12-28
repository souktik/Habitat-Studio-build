// The PDF report of the base. Page logic from v2 (reference/v2-src/ui_report.js); E.makePdf writes the pages.
import * as E from '../../core/engine.js';
import { reviewLimit } from '../source.js';
import { lostItems, problems } from '../studio/rooms.js';
import { eventsOff, withoutEvents } from './post-picture.js';
import { figureLines, libraryLines, sourceList } from './report-sources.js';
import { WIDE, deckPlans, graphPage, keyNumbers, lettering, siteDrawing, systemsTable, widthOf } from './report-svg.js';
import { graphs } from '../charts/graphs.js';

const { tonnes, number } = E.format;
const SHARP = 3; // pixels in one point of a drawing
const HEAD = 48; // points a heading and the space around it need
const OTHER = { '…': '...', '•': '·', '≥': 'at least ', '≤': 'at most ', '₄': '4', '‑': '-', '\u2009': ' ', '\u202f': ' ' };

// The PDF's own font knows only western European letters. What it lacks becomes the nearest thing it has.
const plain = (text) => String(text).replace(/[…•≥≤₄‑\u2009\u202f]/g, (x) => OTHER[x]).replace(/\s+/g, ' ')
  .replace(/[^\x20-\xff]/g, (x) => { const base = x.normalize('NFD')[0]; return base <= 'ÿ' ? base : x; });
const unwritable = (text) => /[^\x20-\x7e\xa0-\xff₂→−–—’‘“”≈✓✗]/u.test(plain(text));

const picture = ({ w, h, svg }) => ({ t: 'image', img: { w: w * SHARP, h: h * SHARP, svg } });
// Free height left on the page, in points: makePdf is asked where its last line went.
function room(blocks) {
  const spots = [...E.makePdf(blocks.map((b) => (b.img ? { ...b, img: { ...b.img, data: '' } } : b))).matchAll(/(?:48|\d+) (\d+\.\d) (?:Td \(|cm \/Im)/g)];
  return spots.length ? spots[spots.length - 1][1] - 48 : 0;
}

// cover: { w, h, data } (JPEG bytes as text) or null. Returns blocks for E.makePdf; the drawings still hold their SVG text.
export function reportBlocks(app, cover) {
  const { c } = app, result = app.result(), { plan: p, fail } = result, spec = E.moduleSpec(c), layout = E.layout(c), { mods, links, items } = layout, mass = E.mass(c);
  const { tag, used } = sourceList(), blocks = [], calc = tag('calculated', 'calc'), off = eventsOff(c, result), mars = c.site === 'mars';
  const add = (t, s, i) => blocks.push({ t, s: plain(s), i }), show = (drawn) => blocks.push(picture(drawn));
  // makePdf starts a page when less than `least` points are left: 90 for a heading, 10 for text. Until then this adds empty lines.
  const newPage = (least = 90) => { while (room(blocks) >= least) blocks.push({ t: 'text', s: '\xa0' }); };
  // need: height of what must stay on one page with the heading.
  const head = (s, need = 0) => { if (room(blocks) < need + HEAD) newPage(); add('head', s); };
  const own = (t, s, size, bold) => (unwritable(s) || (widthOf(s, size) > WIDE && widthOf(s, 1) > 0.56 * s.length) ? show(lettering(s, size, bold)) : add(t, s));

  // Cover
  own('title', app.name || 'My habitat', 20, true);
  add('sub', `LASAR LAB habitat concept report · ${E.SITES[c.site].name} · crew of ${c.crew} · ${c.days} days`);
  if (app.note) own('text', app.note, 10);
  if (cover) blocks.push({ t: 'image', img: cover });
  const none = !mods.length, tile = (name, value, tagged, bad) => ({ name, value, tag: tagged, bad });
  show(keyNumbers([
    tile('Mass to land', tonnes(mass.total), calc), tile('Power needed / made', `${p.total.toFixed(1)} / ${p.supply.toFixed(0)} kW`, calc, p.total > p.supply + 0.001), tile('Heat / cooling', `${p.Q.toFixed(1)} / ${p.cap.toFixed(1)} kW`, calc, p.Q > p.cap + 0.001),
    tile(`Surface dose in ${c.days} days`, `${number(result.dose)} mSv`, tag('calculated', mars ? 'rad' : 'gcr'), result.dose > 600), tile('Room per person', none ? 'No modules' : `${spec.per.toFixed(0)} m³`, none ? '' : tag('calculated', 'bvad'), !none && spec.per < 28.5), tile('Stored energy', `${number(p.E)} kWh`, calc)
  ]));
  add('text', (fail ? (fail.day ? `Crew lost on day ${fail.day}. ` : 'Cannot launch yet. ') + fail.why : `The crew survives all ${c.days} days.`) + (off ? ` Simulated ${withoutEvents(off)}.` : ''));
  const flight = mars && E.MARS_FLIGHTS.find((f) => f.id === c.days);
  if (flight) add('text', `Flight path: ${flight.name}. Out ${flight.out} days, ${c.days} days on Mars, back ${flight.back} days. About ${number(E.marsFlightDose(c.days))} mSv in flight, ${tag('calculated', 'rad')}, not counted above.`);
  add('note', 'A number in brackets, such as [1], is the source of that figure. The sources are listed at the end.');
  newPage();

  const review = E.review(c, result);
  head(`Design review: ${review.filter((r) => r.ok).length} of ${review.length} met`);
  review.forEach((r) => { const limit = reviewLimit(r.name, c.days); add('text', `${r.ok ? 'MET' : 'MISSED'} · ${r.name}: ${r.detail}${/[.!?]$/.test(r.detail) ? '' : '.'}${limit ? ` Limit: ${tag(...limit)}.` : ''}`); });

  const known = E.FUNCTIONS.map((f) => {
    const now = E.status(f.id, c, result);
    return { name: f.name, color: f.color, sum: now.sum || (now.k === 'opt' ? 'Not used' : 'Nothing chosen'), state: now.label, look: { ok: 'good', short: 'bad', miss: 'bad' }[now.k] || '', t: mass.by[f.id] || 0 };
  });
  const table = systemsTable(known, mass.total);
  head('Systems and mass', table.h);
  show(table);
  add('note', `Status and mass are ${calc}.`);
  const parts = libraryLines(c, tag);
  if (parts.length) {
    head('Equipment from the component library');
    add('note', 'Already counted in the table above.');
    parts.forEach((line) => add('text', line, 10));
  }

  head('Modules');
  if (none) add('text', 'No pressure shell chosen.');
  mods.forEach((m, i) => {
    const one = spec.all[i];
    add('text', `${m.id}: ${m.name || `${E.SHELL_TYPES[m.type][0]} module`}, ${m.o}, ${m.d} m across, ${m.len} m long, ${tonnes(one.hull + one.chassis)}, ${one.vol.toFixed(0)} m³${m.mob ? ', on wheels' : ''}. ${one.fits.length ? `Fits ${one.fits.join(', ')}` : 'Fits no listed lander'}.`);
  });
  if (links.length) add('text', `Connectors: ${links.map(([a, b, t]) => `${mods[a].id} to ${mods[b].id}, ${E.CONNECTORS[t][0].toLowerCase()}`).join('; ')}.`);
  if (!none) {
    add('text', `${E.exits(c).why} ${c.design.mobile ? 'Mobile base: no soil cover.' : c.design.cover ? `${c.design.cover} cm of soil cover.` : 'No soil cover.'}`);
    const site = siteDrawing(c);
    head('Site plan (squares are 5 m)', site.h);
    show(site);
    decks(c, layout, { add, show, head });
  }

  const score = E.layoutScore(c);
  head(`Layout score: ${score.score} of 100`, 14 * score.rows.length);
  if (!none && !items.length) add('text', 'Nothing has been placed inside yet.');
  score.rows.forEach((r) => add('text', `${r.pts} of ${r.max} points · ${r.text}`, 10));
  add('note', `The score is ${calc}.`);

  const days = graphPage(graphs({ c, result }));
  head('The mission, day by day', days.h + 14);
  show(days);
  add('note', `All six graphs are ${calc}. Career limit: ${tag('published', 'limit')}. Dose: ${tag('calculated', mars ? 'rad' : 'gcr')}.`);

  const test = E.failureTest(c);
  head(`Failure test: ${test.passed} of ${test.rows.length} survived`);
  add('note', `Takes one thing away at a time and flies the mission again. The results are ${calc}.`);
  if (test.base.fail) add('text', 'The base already loses the crew without any extra failure. Fix that first.');
  test.rows.forEach((r) => add('text', `${r.ok ? 'PASS' : 'FAIL'} · ${r.name}. ${r.ok && r.result === 'Survived.' ? '' : r.result}`));

  const figures = figureLines(c, result, tag);
  if (figures.length) head('Figures behind each system');
  figures.forEach(({ name, line }) => {
    if (room(blocks) < 45) newPage(10);
    add('text', name);
    add('note', line);
  });
  head('Sources');
  used.forEach((x, i) => {
    if (room(blocks) < 60) newPage(10);
    add('text', `[${i + 1}] ${x.title}`);
    add('note', x.says);
    if (x.url) add('note', x.url);
  });
  head('How to read these figures', 40);
  add('note', 'A concept study tool, not a certified analysis. Published: from a paper or an agency. Maker claim: not independently checked. Reported: from news or a reference page. Estimate: a rounded guess made for this tool. Calculated: worked out from the others. Check every figure before using it in a design.');
  return blocks;
}

// The floor plan of every deck: one across the page if something stands on it, empty ones in pairs.
function decks(c, { mods, items }, { add, show, head }) {
  const wrong = problems(c), rows = [];
  mods.forEach((m) => {
    const floor = E.floorOf(m);
    for (let dk = 0; dk < floor.decks; dk += 1) {
      const deck = { title: `${m.id}${floor.decks > 1 ? `, deck ${dk + 1} of ${floor.decks}` : ''} · ${floor.L.toFixed(1)} × ${floor.W.toFixed(1)} m`, floor, items: items.filter((i) => i.m === m.id && i.dk === dk) };
      const last = rows[rows.length - 1];
      if (!deck.items.length && last && last.length === 1 && !last[0].items.length) last.push(deck); else rows.push([deck]);
    }
  });
  rows.forEach((row, i) => {
    const plan = deckPlans(c, row), here = row[0].items, names = here.map((x) => E.INTERIOR[x.t].name);
    if (!i) head('Floor plans (squares are 1 m)', plan.h + 40);
    show(plan);
    if (here.length) add('text', `On this deck: ${[...new Set(names)].map((x) => { const many = names.filter((y) => y === x).length; return (many > 1 ? `${many} × ` : '') + x; }).join(', ')}.`);
    const bad = here.filter((x) => wrong.has(x.id)).map((x) => `${E.INTERIOR[x.t].name} ${wrong.get(x.id)}`);
    if (bad.length) add('text', `Outlined in red: ${bad.join('; ')}.`);
  });
  if (!items.length) add('note', 'To fill the decks, press Arrange all in Build > Design studio > Interior.');
  const lost = lostItems({ mods, items }).length;
  if (lost) add('text', `${lost} ${lost === 1 ? 'item stands' : 'items stand'} on a deck that is no longer there.`);
}

// SVG drawing → JPEG, by the browser.
async function rasterJpeg({ svg, w, h }) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), image = new Image();
  try {
    image.src = url;
    await image.decode();
    return jpegOf(image, w, h);
  } finally { URL.revokeObjectURL(url); }
}

function jpegOf(image, w, h) {
  const canvas = document.createElement('canvas'), ctx = Object.assign(canvas, { width: w, height: h }).getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(image, 0, 0, w, h);
  return { w, h, data: atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]) };
}

// The 3D picture for the cover, as it stands on the screen; at this size its names can be read on paper. viewer: the 3D viewer that shows this base.
export async function coverPicture(viewer) {
  const image = await createImageBitmap(await viewer.picture({ width: 800, height: 600 })), w = WIDE * SHARP;
  try { return jpegOf(image, w, Math.round(w * 0.75)); } finally { image.close(); }
}

// The whole PDF, as bytes. raster turns a drawing { svg, w, h } into { w, h, data }; a test in node brings its own.
export async function reportPdf(app, cover, raster = rasterJpeg) {
  const blocks = reportBlocks(app, cover);
  for (const block of blocks) if (block.img && block.img.svg) block.img = await raster(block.img);
  return Uint8Array.from(E.makePdf(blocks), (x) => x.charCodeAt(0));
}
