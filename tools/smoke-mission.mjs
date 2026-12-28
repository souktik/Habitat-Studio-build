// Part of smoke.mjs. The mission downloads: the PDF made in node with grey placeholder pictures, for several missions, its words and sums checked; then the buttons.
//   node tools/smoke-mission.mjs folder    writes the test PDFs and the chart pictures (as SVG) into that folder, to look at
import { mkdirSync, writeFileSync } from 'node:fs';
import * as E from '../core/engine.js';
import { missionBlocks, missionPdf, loadOf } from '../js/export/mission-report.js';
import { chartPicture, chartRows } from '../js/export/mission-svg.js';
import { placeholder } from './smoke-report.mjs';

const plan = (site, crew, days, kind, design = 'good') => {
  const c = { site, crew, days, design: E.presets(site, crew, days)[design], off: {}, flights: [] };
  return { ...c, flights: E.missionTemplate(c, kind) };
};
const long = plan('pole', 8, 365, 'mixed'), heavy = plan('pole', 4, 180, 'artemis'), changed = plan('pole', 4, 180, 'artemis');
long.flights = Array.from({ length: 80 }, (_, i) => ({ ...long.flights[i % long.flights.length], id: i + 1, route: i % 9 ? long.flights[i % long.flights.length].route : Array(12).fill('refuel') }));
heavy.flights = [{ id: 1, v: 'argonaut', route: [], crew: 0, n: 1, cargo: Object.fromEntries(E.cargo(heavy).groups.map((q) => [q.name, q.units.length])) }];
changed.design = E.emptyDesign();
export const missions = [
  ['artemis', plan('pole', 4, 180, 'artemis'), 'Shackleton ridge base', 'Eight weeks of cargo before the crew.'], ['commercial', plan('equator', 2, 30, 'commercial'), 'W'.repeat(40), ''], ['mixed', plan('pole', 8, 500, 'mixed'), 'Škoda 月面基地 < & >', ''],
  ['mars', plan('mars', 8, 500, 'artemis'), 'Ares', ''], ['long', long, 'Eighty flights', ''], ['heavy', heavy, '', ''], ['changed', changed, 'Changed', '']
].map(([file, c, name, note]) => ({ file, app: { c, name, note } }));

export async function mission(fail, folder) {
  if (folder) mkdirSync(folder, { recursive: true });
  for (const { file, app } of missions) {
    const { c } = app, say = (what) => fail(`mission "${file}": ${what}`), blocks = missionBlocks(app), cargo = E.cargo(c), checks = E.missionChecks(c, c.flights);
    const words = blocks.map((b) => (b.img ? b.img.svg : b.s)).join('\n'), picture = chartPicture(app), bad = (words + picture.svg).match(/.{0,40}(undefined|NaN|\[object |Infinity).{0,40}/);
    if (bad) say('bad text: ' + bad[0]);
    for (const part of ['Bat chart', 'Flight table', 'Cargo per flight', `Checks: ${checks.passed} of ${checks.rows.length} met`, 'Sources']) if (!blocks.some((b) => b.t === 'head' && b.s === part)) say(`"${part}" is missing`);
    for (const r of checks.rows) if (!blocks.some((b) => b.s && b.s.includes(r.name))) say(`the check "${r.name}" is missing`);
    if (picture.w * picture.h > 16e6) say('the picture is too large for a phone');
    for (const most of [5, 12]) {
      const rows = chartRows(c, c.flights, most);
      if (rows.flatMap((r) => r.flights).map((f) => f.id).join() !== c.flights.map((f) => f.id).join() || rows.some((r) => !r.flights.length || r.flights.length > most || c.flights[r.offset] !== r.flights[0])) say(`rows of ${most} lose or repeat a flight`);
    }
    c.flights.forEach((f, i) => {
      const load = loadOf(f, cargo).reduce((all, x) => all + x.t, 0), said = words.split(`>Flight ${i + 1}: `).length - 1;
      if (Math.abs(load - E.flightLoad(f, cargo)) > 1e-6) say(`flight ${i + 1}: the cargo adds up to ${load} t, not ${E.flightLoad(f, cargo)} t`);
      if (said !== Number(load > 0)) say(`flight ${i + 1} has ${said} cargo tables`);
    });
    const tables = blocks.filter((b) => b.img && b.img.svg.includes('>Vehicle<')).length, tall = c.flights.reduce((all, f) => all + 20 + 11.5 * Math.ceil(f.route.length / 2), 0);
    if (tables > 2 + tall / 600) say(`the flight table is cut into ${tables} pieces`);
    const sizes = blocks.filter((b) => b.img).map((b) => b.img.h / b.img.w * 499);
    if (Math.max(...sizes) > 740) say('a drawing is taller than a page');
    const pdf = await missionPdf(app, placeholder), text = Array.from(pdf, (x) => String.fromCharCode(x)).join('');
    if (/Td \([^\n]*\?[^\n]*\) Tj/.test(text)) say('a letter the PDF cannot write');
    if (folder) { writeFileSync(`${folder}/${file}.pdf`, pdf); writeFileSync(`${folder}/${file}.svg`, picture.svg); }
  }
}

// The panel on Launch or Share, as it is on screen now. jsdom cannot draw, so the buttons must say that it did not work.
export async function missionButtons({ page, press, app, fail, settle }) {
  const at = (name) => [...page.querySelectorAll('main button')].findIndex((x) => x.textContent === name), names = ['Download mission PDF', 'Download chart picture'], before = app.c.flights;
  const set = async (flights) => { app.update((c) => { c.flights = flights; }); await settle(); };
  await set([]);
  for (const name of names) if (at(name) < 0 || !page.querySelectorAll('main button')[at(name)].disabled) fail(`"${name}" is missing, or can be pressed without a flight`);
  await set(E.missionTemplate(app.c, 'artemis'));
  const error = console.error, warn = console.warn;
  Object.assign(console, { error() {}, warn() {} });
  try {
    for (const name of names) {
      if (page.querySelectorAll('main button')[at(name)].disabled) fail(`"${name}" cannot be pressed`);
      await press('main button', at(name));
      for (let i = 0; i < 100 && /Writing the mission|Making the picture/.test(page.querySelector('.downloads').textContent); i += 1) await settle();
      if (!/could not be made/.test(page.querySelector('.downloads').textContent)) fail(`"${name}" says nothing when it fails`);
    }
  } finally { Object.assign(console, { error, warn }); }
  await set(before);
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:///').href) {
  const wrong = [];
  await mission((x) => { wrong.push(x); console.log('FAIL', x); }, process.argv[2]);
  console.log(wrong.length ? `mission: ${wrong.length} problems` : `mission: all good (${missions.length} missions)`);
  process.exitCode = wrong.length ? 1 : 0;
}
