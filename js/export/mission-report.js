// The mission PDF: bat chart, flight table, cargo of each flight, checks and sources. Page logic from v2's missionBlocks (reference/v2-src/ui_report.js).
// It loads in node. chartPng at the end needs a browser.
import * as E from '../../core/engine.js';
import { NAME, SIGNED } from '../brand.js';
import { withoutLeftovers } from '../launch/flights.js';
import { CHECK_SOURCES, cargoSource } from '../launch/sources.js';
import { LEGEND, TABLE_EDGE, cargoTable, chartPicture, flightTable, paperCharts, rowTall } from './mission-svg.js';
import { drawSvg, pages, pdfBytes } from './pdf-pages.js';
import { sourceList } from './report-sources.js';
import { keyNumbers } from './report-svg.js';

const { tonnes } = E.format;
const PAGE = 740; // points of height on an empty page
const MOST = 80; // kinds of cargo in one table; more go into a second one, so that a table always fits on a page
const sum = (units) => units.reduce((all, t) => all + t, 0);
const list = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0]);

// What is on a flight: { name, count, t }. Water, food and other loose cargo has a mass but no count.
export const loadOf = (flight, cargo) => cargo.groups.map((q) => ({ q, here: Math.min(flight.cargo[q.name] || 0, q.units.length) })).filter((x) => x.here > 0)
  .map(({ q, here }) => ({ name: q.name, count: q.bulk ? '' : `${here} ×`, t: sum(q.units.slice(0, here)) }));

export function missionBlocks(app) {
  const { c } = app, { flights } = c, cargo = E.cargo(c), checks = E.missionChecks(c, flights), { tag, used } = sourceList(), calc = tag('calculated', 'calc');
  const { blocks, add, show, room, newPage, head, own, sources } = pages(), all = checks.rows.length;
  own('title', app.name || 'My habitat', 20, true);
  add('sub', `Mission plan: ${E.SITES[c.site].name}, crew of ${c.crew}, ${c.days} days`);
  add('note', `${NAME}. ${SIGNED}.`);
  if (app.note) own('text', app.note, 10);
  show(keyNumbers([
    { name: `Launches, for ${flights.length} ${flights.length === 1 ? 'flight' : 'flights'}`, value: String(checks.launches), tag: calc },
    { name: 'On the surface / to land', value: `${tonnes(checks.landed)} / ${tonnes(checks.total)}`, tag: calc, bad: checks.landed < checks.total - 0.001 },
    { name: 'Mission checks met', value: `${checks.passed} of ${all}`, tag: calc, bad: checks.passed < all }
  ]));
  add('note', 'A number in brackets, such as [1], is the source of that figure. The sources are listed at the end.');

  paperCharts(c, flights).forEach((drawn, i) => {
    if (!i) head('Bat chart', drawn.h);
    show(drawn);
  });
  add('note', LEGEND);

  // Flight table, cut where a page ends.
  const rows = flights.map((f, i) => {
    const v = E.FLEET[f.v], most = v.tank ? 0 : E.capacity(f.v, c.site), load = E.flightLoad(f, cargo), over = load > most + 0.0005;
    return { f, no: `${i + 1}`, name: v.name, color: v.color, launches: String(v.tank ? f.n : 1), stops: f.route.map((x) => E.STOPS[x][0]).join(' › ') || 'None yet', crew: f.crew ? String(f.crew) : '–', cargo: most > 0 || load > 0 ? `${tonnes(load)} of ${tonnes(most)}` : '–', over };
  });
  head('Flight table', TABLE_EDGE + rowTall(rows[0]));
  for (let from = 0, space = room(); from < rows.length; space = PAGE) {
    let to = from, tall = TABLE_EDGE + 12;
    while (to < rows.length && (to === from || tall + rowTall(rows[to]) <= space)) { tall += rowTall(rows[to]); to += 1; }
    show(flightTable(rows.slice(from, to), to === rows.length && { launches: String(checks.launches), cargo: `${tonnes(checks.landed)} landed` }));
    from = to;
    if (from < rows.length) newPage(10);
  }
  const landers = [...new Set(flights.map((f) => f.v))].filter((v) => !E.FLEET[v].tank && E.capacity(v, c.site) > 0);
  if (landers.length) add('note', `Most cargo each can land: ${landers.map((v) => `${E.FLEET[v].name} ${tonnes(E.capacity(v, c.site))}, ${tag(...cargoSource(E.FLEET[v].info, c.site))}`).join('; ')}.`);
  if (flights.some((f) => E.FLEET[f.v].tank)) add('note', `Tanker launches needed: ${tag('estimate', 'est')}.`);

  // Cargo
  const loads = rows.map((r) => ({ ...r, items: loadOf(r.f, cargo) })), bare = loads.filter((r) => !r.items.length).map((r) => r.no);
  const tables = loads.filter((r) => r.items.length).flatMap((r) => Array.from({ length: Math.ceil(r.items.length / MOST) }, (_, i) => cargoTable({
    title: `Flight ${r.no}: ${r.name}${i ? ', continued' : ''}`, color: r.color, load: r.cargo, over: r.over, rows: r.items.slice(i * MOST, (i + 1) * MOST) })));
  head('Cargo per flight', tables.length ? tables[0].h + 14 : 0);
  add('note', `Masses are ${calc}. Cargo without a count, such as water and food, can be split between flights.`);
  tables.forEach(show);
  if (bare.length) add('text', `No cargo on ${bare.length === 1 ? 'flight' : 'flights'} ${list(bare)}.`);
  const left = E.stillWaiting(flights, cargo), waiting = cargo.groups.filter((q) => left[q.name] > 0).map((q) => `${q.bulk ? '' : `${left[q.name]} × `}${q.name} (${tonnes(sum(q.units.slice(q.units.length - left[q.name])))})`);
  add('text', waiting.length ? `Not on any flight yet: ${waiting.join(', ')}.` : 'Every part of the base is on a flight.');
  if (withoutLeftovers(flights, cargo)) add('text', 'Some flights carry cargo that the base no longer has, or that is already on another flight. The Launch screen can take it off.');

  head(`Checks: ${checks.passed} of ${all} met`);
  checks.rows.forEach((r) => add('text', `${r.ok ? 'MET' : 'MISSED'} · ${r.name}: ${r.detail}${/[.!?]$/.test(r.detail) ? '' : '.'}${CHECK_SOURCES[r.name] ? ` Based on: ${tag(...CHECK_SOURCES[r.name])}.` : ''}`));
  add('note', `The checks are ${calc}.`);
  sources(used);
  head('How to read these figures', 40);
  add('note', 'A concept study tool, not a certified mission analysis. Published: from a paper or an agency. Maker claim: not independently checked. Estimate: a rounded guess made for this tool. Calculated: worked out from the others. Check every figure before using it in a plan.');
  return blocks;
}

// The PDF as bytes. raster: see pdfBytes.
export const missionPdf = (app, raster) => pdfBytes(missionBlocks(app), raster);

// The app's own fonts as CSS with the files inside. Without them the picture is still made, in Arial.
let fonts = null;
const FONTS = [['Raleway', 400, 'raleway-latin-400-normal'], ['Raleway', 600, 'raleway-latin-600-normal'], ['Raleway', 700, 'raleway-latin-700-normal'], ['Michroma', 400, 'michroma-latin-400-normal']];
async function fontRules() {
  const rules = await Promise.all(FONTS.map(async ([family, weight, file]) => {
    const got = await fetch(new URL(`../../vendor/fonts/${file}.woff2`, import.meta.url));
    if (!got.ok) throw new Error(`${file} did not load`);
    const bytes = new Uint8Array(await got.arrayBuffer());
    return `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${btoa(Array.from(bytes, (x) => String.fromCharCode(x)).join(''))}) format("woff2")}`;
  }));
  return rules.join('');
}

// The bat chart as a PNG blob. The plan is read before the first wait, so a later edit does not change it.
export async function chartPng(app) {
  const plan = { name: app.name, c: { ...app.c } };
  if (!fonts) fonts = await fontRules().catch((error) => { console.warn(error); return null; });
  const canvas = await drawSvg(chartPicture(plan, fonts || ''), '#0D1322');
  return new Promise((done, stop) => { canvas.toBlob((blob) => (blob ? done(blob) : stop(new Error('The picture could not be made'))), 'image/png'); });
}
