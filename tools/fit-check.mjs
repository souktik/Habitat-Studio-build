// Opens every finished screen in Chromium at four window sizes and fails if the page scrolls, a control is cut off or covered, or the console shows an error.
//   npm install --no-save playwright      (once, if it is not on the computer; for testing only)
//   node tools/fit-check.mjs              add a folder to save a picture of each screen there
// 3D is drawn in software here, so this says nothing about speed.
import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname } from 'node:path';
import * as E from '../core/engine.js';

// The finished screens: add one here when its stage in PLAN.md is done.
const SCREENS = ['build/studio-plan', 'build/studio-view'];
const SIZES = [[1280, 620], [1366, 650], [1440, 780], [1920, 950]], NARROW = [[1024, 700], [420, 860]]; // narrow: only sideways scrolling is checked at 420
const home = new URL('../', import.meta.url), folder = process.argv[2], problems = [];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('fit-check: playwright is missing. Run: npm install --no-save playwright'); process.exit(1); }

const server = createServer((request, reply) => {
  const path = decodeURIComponent(new URL(request.url, 'http://x').pathname).slice(1) || 'index.html';
  try {
    if (path.includes('..')) throw new Error('outside');
    const body = readFileSync(new URL(path, home));
    reply.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }).end(body);
  } catch { reply.writeHead(404).end(); }
});
await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
const address = `http://127.0.0.1:${server.address().port}/`;

// Bases to look at: none, the sample, and a large one with faults.
const base = (kind, more) => { const design = { ...E.presets('pole', 4, 180)[kind], ...more }; return JSON.stringify({ file: E.saveData({ site: 'pole', crew: 4, days: 180, design, off: {}, flights: [] }, '', ''), off: {} }); };
const BASES = { empty: base('empty'), sample: base('good', { extra: 2 }), large: base('flawed', { extra: 8, pattern: 'racetrack', masts: 12, fission: 2, exit2: true }) };

// Runs in the page. Returns what is wrong with it.
function inspect(strict) {
  const wrong = [], W = window.innerWidth, H = window.innerHeight, page = document.documentElement;
  if (page.scrollWidth > W) wrong.push(`the page scrolls sideways (${page.scrollWidth} px)`);
  if (!strict) return wrong;
  if (page.scrollHeight > H) wrong.push(`the page scrolls (${page.scrollHeight} px)`);
  const frame = document.getElementById('app');
  if (frame.scrollHeight > frame.clientHeight + 1) wrong.push(`the frame is too tall (${frame.scrollHeight} px)`);
  for (const el of document.querySelectorAll('button,a,input,select,summary')) {
    const style = getComputedStyle(el), box = el.getBoundingClientRect(), name = (el.getAttribute('aria-label') || el.textContent).slice(0, 50);
    if (style.visibility === 'hidden' || !box.width || !box.height) continue;
    if (el.scrollWidth > el.clientWidth + 1 && !el.matches('.iconbtn,input') && style.display !== 'inline') wrong.push(`the words of "${name}" are cut off`);
    let area = { left: 0, top: 0, right: W, bottom: H }, scrolls = false;
    for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(up);
      if (overflowX === 'visible' && overflowY === 'visible') continue;
      const edge = up.getBoundingClientRect();
      if (/auto|scroll/.test(overflowY) && up.scrollHeight > up.clientHeight) scrolls = true; // a list may scroll up and down inside its panel
      area = { left: Math.max(area.left, edge.left), right: Math.min(area.right, edge.right), top: scrolls ? -1e6 : Math.max(area.top, edge.top), bottom: scrolls ? 1e6 : Math.min(area.bottom, edge.bottom) };
      if (scrolls && (edge.top < -1 || edge.bottom > H + 1)) wrong.push(`the list around "${name}" is cut off`);
    }
    if (box.left < area.left - 1 || box.right > area.right + 1 || box.top < area.top - 1 || box.bottom > area.bottom + 1) { wrong.push(`"${name}" is cut off`); continue; }
    if (scrolls) continue;
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) wrong.push(`"${name}" is covered by ${hit.tagName.toLowerCase()}.${hit.getAttribute('class')}`);
  }
  return wrong;
}

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let looked = 0;
// One window size with one base: every screen, with nothing chosen, a module and something outside.
async function visit([width, height], kind, saved) {
  const strict = width > 860;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: folder ? 2 : 1 }), page = await context.newPage();
  let where = '';
  const fail = (what) => problems.push(`${where}: ${what}`);
  page.on('console', (m) => { if (m.type() === 'error') fail('console: ' + m.text()); });
  page.on('pageerror', (error) => fail(error.stack || error));
  await page.addInitScript((text) => { if (!localStorage.length) localStorage.setItem('lasar-habitat-studio', text); }, saved);
  for (const screen of SCREENS) {
    where = `${screen} ${width}x${height} ${kind}`;
    const three = screen === 'build/studio-view', name = `${screen.replace('/', '-')}-${kind}-${width}x${height}`;
    const look = async (state) => {
      where = `${screen} ${width}x${height} ${kind}${state}`;
      (await page.evaluate(inspect, strict)).forEach(fail);
      looked += 1;
      if (folder) { mkdirSync(folder, { recursive: true }); await page.screenshot({ path: `${folder}/${name}${state.replace(', ', '-')}.jpg`, type: 'jpeg', quality: 88 }); }
    };
    await page.goto(address + '#' + screen);
    await page.waitForSelector('.statusbar .gauge', { state: 'attached' });
    await page.evaluate(() => document.fonts.ready);
    if (three) await page.waitForFunction(() => !document.querySelector('.stagenote'), null, { timeout: 180000 });
    await look('');
    if (kind === 'empty') continue;
    for (const [state, pick] of [[', module', '[data-leaf=M1]'], [', outside', '[data-leaf=radiator]']]) {
      if (three && state === ', outside') continue;
      await page.evaluate((selector) => document.querySelector(selector).click(), pick);
      await page.waitForSelector('.insphead .iconbtn', { state: 'attached' });
      if (three) await page.waitForTimeout(400);
      await look(state);
    }
    await page.evaluate(() => document.querySelector('.insphead .iconbtn').click());
  }
  await context.close();
}
const jobs = [...SIZES, ...NARROW].flatMap((size) => Object.entries(BASES).map(([kind, saved]) => () => visit(size, kind, saved)));
await Promise.all([1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()(); })); // three at a time

await browser.close();
server.close();
[...new Set(problems)].slice(0, 40).forEach((x) => console.log('FAIL', x));
console.log(problems.length ? `fit-check: ${problems.length} problems` : `fit-check: all good (${looked} pictures of ${SCREENS.length} screens)`);
process.exit(problems.length ? 1 : 0);
