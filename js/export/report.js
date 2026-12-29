// The PDF report of the base. Page logic from v2 (reference/v2-src/ui_report.js); E.makePdf writes the pages.
import { kindOf, onDecks, standing } from '../library/units.js';
import * as E from '../../core/engine.js';
import { NAME, SIGNED } from '../brand.js';
import { reviewLimit } from '../source.js';
import { lostItems, problems } from '../studio/rooms.js';
import { outsideDoor } from '../studio/hull.js';
import { LIMITS, living } from '../studio/living.js';
import { partList } from '../studio/part-list.js';
import { deckOf, gatesOf } from '../studio/walls.js';
import { isWay, reaches } from '../studio/ways.js';
import { WEAK } from '../studio/windows.js';
import * as sizes from '../studio/sizes.js';
import { eventsOff, withoutEvents } from './post-picture.js';
import { SHARP, jpegOf, pages, pdfBytes } from './pdf-pages.js';
import { figureLines, libraryLines, sourceList } from './report-sources.js';
import { WIDE, deckPlans, graphPage, keyNumbers, siteDrawing, systemsTable } from './report-svg.js';
import { graphs } from '../charts/graphs.js';

const { tonnes, number } = E.format;

// cover: { w, h, data } (JPEG bytes as text) or null. Returns blocks for E.makePdf; the drawings still hold their SVG text.
export function reportBlocks(app, cover) {
  const { c } = app, result = app.result(), { plan: p, fail } = result, spec = E.moduleSpec(c), layout = E.layout(c), { mods, links, items } = layout, mass = E.mass(c);
  const { tag, used } = sourceList(), calc = tag('calculated', 'calc'), off = eventsOff(c, result), mars = c.site === 'mars';
  const { blocks, add, show, room, newPage, head, own, sources } = pages();

  // Cover
  own('title', app.name || 'My habitat', 20, true);
  add('sub', `Habitat concept report: ${E.SITES[c.site].name}, crew of ${c.crew}, ${c.days} days`);
  add('note', `${NAME}. ${SIGNED}.`);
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

  const review = sizes.review(c, result);
  head(`Design review: ${review.filter((r) => r.ok).length} of ${review.length} met`);
  review.forEach((r) => { const limit = reviewLimit(r.name, c.days); add('text', `${r.ok ? 'Met' : 'Missed'}. ${r.name}: ${r.detail}${/[.!?]$/.test(r.detail) ? '' : '.'}${limit ? ` Limit: ${tag(...limit)}.` : ''}`); });

  const known = E.FUNCTIONS.map((f) => {
    const now = E.status(f.id, c, result);
    return { name: f.name, color: f.color, sum: now.sum.replaceAll(' · ', ', ') || (now.k === 'opt' ? 'Not used' : 'Nothing chosen'), state: now.label, why: now.why && `Partly covered: ${now.why}`, look: { ok: 'good', short: 'bad', miss: 'bad', part: 'bad' }[now.k] || '', t: mass.by[f.id] || 0 };
  });
  const table = systemsTable(known, mass.total);
  head('Systems and mass', table.h);
  show(table);
  add('note', `Status and mass are ${calc}.`);
  known.filter((x) => x.why).forEach((x) => add('text', `${x.name}. ${x.why}.`));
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
    inside(c, { add, head, tag });
  }

  const score = sizes.layoutScore(c);
  head(`Layout score: ${score.score} of 100`, 14 * score.rows.length);
  if (!none && !items.length) add('text', 'Nothing has been placed inside yet.');
  score.rows.forEach((r) => add('text', `${r.pts} of ${r.max} points: ${r.text}`, 10));
  add('note', `The score is ${calc}.`);

  const days = graphPage(graphs({ c, result }));
  head('The mission, day by day', days.h + 14);
  show(days);
  add('note', `All six graphs are ${calc}. Career limit: ${tag('published', 'limit')}. Dose: ${tag('calculated', mars ? 'rad' : 'gcr')}.`);

  const test = E.failureTest(c);
  head(`Failure test: ${test.passed} of ${test.rows.length} survived`);
  add('note', `Takes one thing away at a time and flies the mission again. The results are ${calc}.`);
  if (test.base.fail) add('text', 'The base already loses the crew without any extra failure. Fix that first.');
  test.rows.forEach((r) => add('text', `${r.ok ? 'Passed' : 'Failed'}: ${r.name}. ${r.ok && r.result === 'Survived.' ? '' : r.result}`));

  const figures = figureLines(c, result, tag);
  if (figures.length) head('Figures behind each system');
  figures.forEach(({ name, line }) => {
    if (room() < 45) newPage(10);
    add('text', name);
    add('note', line);
  });
  sources(used);
  head('How to read these figures', 40);
  add('note', 'A concept study tool, not a certified analysis. Published: from a paper or an agency. Maker claim: not independently checked. Reported: from news or a reference page. Estimate: a rounded guess made for this tool. Calculated: worked out from the others. Check every figure before using it in a design.');
  return blocks;
}

// The floor plan of every deck: one across the page if something stands on it, empty ones in pairs.
function decks(c, layout, { add, show, head }) {
  const { mods, structure, items: own } = layout, items = standing(layout), wrong = problems(c), rows = [], bare = (deck) => !deck.items.length && !deck.parts.length;
  mods.forEach((m) => {
    const floor = E.floorOf(m);
    for (let dk = 0; dk < floor.decks; dk += 1) {
      const on = (p) => p.m === m.id && (isWay(p) ? reaches(p, dk, floor.decks) : deckOf(layout, p) === dk), out = outsideDoor(layout, m);
      const deck = { mod: m, dk, step: E.deckStep(m), parts: structure.filter(on), gates: gatesOf(layout, m).filter((g) => g.dk === dk), out: out && out.dk === dk ? out : null, title: `${m.id}${floor.decks > 1 ? `, deck ${dk + 1} of ${floor.decks}` : ''}, ${floor.L.toFixed(1)} × ${floor.W.toFixed(1)} m`, floor, items: items.filter((i) => i.m === m.id && i.dk === dk) };
      const last = rows[rows.length - 1];
      if (bare(deck) && last && last.length === 1 && bare(last[0])) last.push(deck); else rows.push([deck]);
    }
  });
  rows.forEach((row, i) => {
    const plan = deckPlans(c, row), here = row[0].items, names = here.map((x) => kindOf(x).name);
    if (!i) head('Floor plans (squares are 1 m)', plan.h + 40);
    show(plan);
    if (here.length) add('text', `On this deck: ${[...new Set(names)].map((x) => { const many = names.filter((y) => y === x).length; return (many > 1 ? `${many} × ` : '') + x; }).join(', ')}.`);
    const bad = [...here, ...row[0].parts].filter((x) => wrong.has(x.id)).map((x) => `${(E.STRUCTURE[x.t] || kindOf(x)).name} ${wrong.get(x.id)}`);
    if (bad.length) add('text', `Outlined in red: ${bad.join('; ')}.`);
  });
  if (!own.length) add('note', 'To fill the decks, press Arrange all in Build > Interior.');
  const lost = lostItems({ mods, items: own }).length, unplaced = onDecks(layout).lost.length;
  if (lost) add('text', `${lost} ${lost === 1 ? 'item stands' : 'items stand'} on a deck that is no longer there.`);
  if (unplaced) add('text', `${unplaced} library ${unplaced === 1 ? 'part stands' : 'parts stand'} on no deck yet.`);
}

// The parts that divide the decks and join them, and whether people can live there.
function inside(c, { add, head, tag }) {
  const { doors, walls } = partList(c), checks = living(c).filter((r) => r.ok !== null);
  const text = (r) => `${r.id}: ${r.name}, ${r.m}${r.deck ? `, deck ${r.deck}` : ''}${r.where ? `, ${r.where}` : ''}. ${r.t === 'round' ? `${r.w} m across` : `${r.w} × ${r.h} m`}, ${tag(...r.tag)}${r.open ? `, ${r.holds ? 'holds' : 'does not hold'} pressure` : ''}, ${E.format.number(r.kg)} kg, ${tag('estimate', 'est')}.${r.check === 'ok' ? '' : ` It ${r.check}.`}`;
  if (doors.length) head(`Doors and windows: ${doors.length}`);
  doors.forEach((r) => add('text', text(r), 10));
  if (doors.some((r) => /window/i.test(r.name))) add('note', WEAK);
  if (walls.length) { head(`Walls and ways between decks: ${walls.length}`); add('note', 'Walls: length × height. Ways: the opening in the floor above.'); }
  walls.forEach((r) => add('text', text(r), 10));
  if (!checks.length) return;
  head(`Can people live in it? ${checks.filter((r) => r.ok).length} of ${checks.length} met`);
  checks.forEach((r) => add('text', `${r.ok ? 'Met' : 'Missed'}. ${r.name}.${r.ok ? '' : ` ${r.bad}: ${r.faults.map((f) => f.text).join('; ')}.`}`));
  add('note', `${LIMITS} These limits are ${tag('estimate', 'est')}.`);
}

// The 3D picture for the cover, as it stands on the screen; at this size its names can be read on paper. viewer: the 3D viewer that shows this base.
export async function coverPicture(viewer) {
  const image = await createImageBitmap(await viewer.picture({ width: 800, height: 600 })), w = WIDE * SHARP;
  try { return jpegOf(image, w, Math.round(w * 0.75)); } finally { image.close(); }
}

// The whole PDF, as bytes. raster: see pdfBytes.
export const reportPdf = (app, cover, raster) => pdfBytes(reportBlocks(app, cover), raster);
