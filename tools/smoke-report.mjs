// Part of smoke.mjs. The PDF report: made in node with grey placeholder pictures, for several bases, and its words checked.
//   node tools/smoke-report.mjs folder    writes the test PDFs into that folder, to look at
import { mkdirSync, writeFileSync } from 'node:fs';
import * as E from '../core/engine.js';
import { reportBlocks, reportPdf } from '../js/export/report.js';

// A plain grey JPEG of any size: every 8 × 8 block is "no change", 6 bits long.
export function placeholder({ w, h }) {
  const table = (id, code) => [0xff, 0xc4, 0, 20, id, 1, ...Array(15).fill(0), code], word = (v) => [v >> 8, v & 255];
  const blocks = Math.ceil(w / 8) * Math.ceil(h / 8) * 3, bits = '0'.repeat(blocks * 2), body = Array(Math.ceil(bits.length / 8)).fill(0);
  if (bits.length % 8) body[body.length - 1] = 0xff >> bits.length % 8;
  const bytes = [0xff, 0xd8, 0xff, 0xdb, 0, 67, 0, ...Array(64).fill(16), 0xff, 0xc0, 0, 17, 8, ...word(h), ...word(w), 3, 1, 0x11, 0, 2, 0x11, 0, 3, 0x11, 0,
    ...table(0, 0), ...table(0x10, 0), 0xff, 0xda, 0, 12, 3, 1, 0, 2, 0, 3, 0, 0, 63, 0].concat(body, [0xff, 0xd9]);
  return { w, h, data: bytes.map((x) => String.fromCharCode(x)).join('') };
}

const base = (site, crew, days, kind) => ({ site, crew, days, design: E.presets(site, crew, days)[kind], off: {}, flights: [] });
function fitted(site, crew, days) {
  const c = base(site, crew, days, 'good'), own = E.editableLayout(c);
  own.links = own.links.map(([a, b, t]) => ({ a: own.mods[a].id, b: own.mods[b].id, t }));
  own.items = E.autoArrange(c).items;
  own.kit = [{ id: 'acls', n: 1 }, { id: 'wpa', n: 1 }];
  return { ...c, design: { ...c.design, design: own } };
}
const crowded = fitted('pole', 4, 180);
crowded.design.design.items.forEach((item) => { if (item.t === 'galley') { item.x = 0; item.y = 0; } });
export const samples = [
  ['fitted', fitted('pole', 4, 180), 'Shackleton ridge base', 'Water walls around the bunks, soil on the roof, and one long note that needs a second line on the cover.'], ['mars', fitted('mars', 8, 500), 'Ünder “Mars”', ''], ['crowded', crowded, 'W'.repeat(40), 'NO SPACES'.replace(' ', '-').repeat(15)],
  ['automatic', base('equator', 2, 30, 'good'), 'SHACKLETON RIDGE LUNAR SURFACE HABITAT', ''], ['flawed', { ...base('pole', 6, 365, 'flawed'), off: { fire: true } }, 'Škoda 月面基地 🚀', 'Příliš 日本 < & >'], ['empty', base('pole', 4, 180, 'empty'), 'Nothing yet', '']
].map(([file, c, name, note]) => ({ file, app: { c, name, note, result: () => E.simulate(c) } }));

export async function report(fail, folder) {
  const cover = placeholder({ w: 1497, h: 1123 });
  if (folder) mkdirSync(folder, { recursive: true });
  for (const { file, app } of samples) {
    const say = (what) => fail(`report "${file}": ${what}`), blocks = reportBlocks(app, cover), heads = blocks.filter((b) => b.t === 'head').map((b) => b.s).join(' | ');
    const words = blocks.map((b) => (b.img ? b.img.svg || '' : b.s)).join('\n'), bad = words.match(/.{0,40}(undefined|NaN|\[object |Infinity).{0,40}/);
    if (bad) say('bad text: ' + bad[0]);
    for (const part of ['Design review', 'Systems and mass', 'Layout score', 'day by day', 'Failure test', 'Sources', ...(E.layout(app.c).mods.length ? ['Site plan', 'Floor plans'] : [])]) if (!heads.includes(part)) say(`"${part}" is missing`);
    const plans = blocks.filter((b) => b.img && b.img.svg).map((b) => (b.img.svg.match(/M\d+(, deck \d of \d)?, \d+\.\d × /g) || []).length).reduce((a, b) => a + b, 0), decks = E.layout(app.c).mods.reduce((sum, m) => sum + E.floorOf(m).decks, 0);
    if (plans !== decks) say(`${plans} floor plans for ${decks} decks`);
    const pdf = await reportPdf(app, cover, placeholder), text = Array.from(pdf, (x) => String.fromCharCode(x)).join('');
    const lines = [...text.matchAll(/^BT .* Td \((.*)\) Tj ET$/gm)].map((m) => m[1]), sent = blocks.filter((b) => b.s).map((b) => b.s).join('');
    if (lines.join('').split('?').length > sent.split('?').length) say('a letter the PDF cannot write: ' + lines.find((x) => x.includes('?')));
    if (folder) writeFileSync(`${folder}/${file}.pdf`, pdf);
  }
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:///').href) {
  const wrong = [];
  await report((x) => { wrong.push(x); console.log('FAIL', x); }, process.argv[2]);
  console.log(wrong.length ? `report: ${wrong.length} problems` : `report: all good (${samples.length} bases)`);
  process.exitCode = wrong.length ? 1 : 0;
}
