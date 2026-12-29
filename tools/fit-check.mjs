// Opens every finished screen in Chromium at seven window sizes and fails if the page scrolls, a control is cut off or covered, or the console shows an error.
//   npm install --no-save playwright      (once, if it is not on the computer; for testing only)
//   node tools/fit-check.mjs              add a folder to save a picture of each screen there, or --only=loop to look at one screen, or --size=1280 at one width, while you work on it
// 3D is drawn in software here, so this says nothing about speed. The sample base is drawn with "Detail: high", the others with "light", which is quicker.
import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname } from 'node:path';
import * as E from '../core/engine.js';

// The finished screens: add one here when its stage in PLAN.md is done.
// Each has the states to look at after the first picture: [name, what to press, and what then shows that it worked]. Interior is arranged first, so that it has items.
const CLOSE = '.insphead .iconbtn', BASE = [['module', '[data-leaf=M1]', CLOSE], ['outside', '[data-leaf=radiator]', CLOSE]];
const SCREENS = {
  'start': [['ask', '.what [aria-expanded]', '.popover']],
  'build/systems': [['power', '[data-fn=power]', '.leaf.on[data-fn=power]'], ['air', '[data-fn=air]', '.leaf.on[data-fn=air]']],
  'build/studio-plan': [...BASE, ['part', '[data-leaf=lib-cruiser-1]', CLOSE], ['hidden', '[data-hide=M1]', '.panelfoot .btn'], ['measure', '[data-does=measure]', '[data-does=measure].on'], ['keys', '[data-help]', '.keysheet']],
  'build/studio-interior': [['arranged', '.splitbar [title^=Fills]', '.floor [role=button]'], ['item', '.floor [role=button]:not(.way,.part)', CLOSE], ['resized', '[aria-label="More: Size along"]', '.grip'], ['ladder', '[data-does=ladder]', '[data-does=ladder].on, .panel-right .notice'], ['stair', '[data-does=stair]', '[data-does=stair].on, .panel-right .notice'], ['elevator', '[data-does=lift]', '[data-does=lift].on, .panel-right .notice'], ['keys', '[data-help]', '.keysheet']],
  'build/studio-interior+decks': [['arranged', '.splitbar [title^=Fills]', '.floor .way'], ['way', '.floor .way', CLOSE], ['hand', '[data-does=ladder]', '.way.ghost'], ['stair', '[data-does=stair]', '.way.ghost'], ['placed', '.way.ghost', CLOSE], ['all', '.onpicture button:last-child', '.onpicture button:last-child[aria-pressed=true]'],
    ['wall', '[data-does=wall]', '.part.wall.ghost'], ['door', '[data-does=door]', '.part.door.ghost'], ['away', '[data-does=door]', '[data-does=door]:not(.on)'], ['built', '.part.wall:not(.ghost)', '.panel-right [data-do=doorin]'], ['leaf', '.part.door:not(.gate,.ghost)', '.panel-right [data-do=swing]'], ['open', '[data-do=swing]', '[data-do=swing]'], ['gate', '.part.gate', '.panel-right select[aria-label=Type]'],
    ['window', '[data-does=window]', '.part.window.ghost'], ['glass', '.part.window.ghost', '.part.window:not(.ghost)'], ['checks', CLOSE, '[data-check=private]'], ['fault', '[data-fault] button', CLOSE]],
  'build/studio-view': [BASE[0], ['cut', '[data-does=section]', '.sectionbar'], ['faced', '.sectionbar .btn', '.sectionbar'], ['views', '[data-menu=views]', '[data-view=iso]'], ['inside', '[data-leaf=lib-nors-0]', CLOSE], ['ondeck', '[data-do=deck]', '.floor .ring.on']],
  'build/library': [['part', '[data-part=acls]', '.parttile.on[data-part=acls]'], ['added', '.panelfoot .main', '.notice'], ['tall', '[data-part=hls]', '.parttile.on[data-part=hls]']],
  'build/loop': [['reactor', '[data-box=reactor]', '.loopbox.on[data-box=reactor]']],
  'site/orbit': [['equator', '.option:nth-child(2) button', '.option.on:nth-child(2)']],
  'site/ground': [['mars', '.option:nth-child(3) button', '.option.on:nth-child(3)']],
  'simulate/base': [['ended', '.evtrow:last-child .evt', '.ending'], ['test', '.panel-right .btn', '.testrow']],
  'simulate/graphs': [['ended', '.evtrow:last-child .evt', '.ending']],
  'share': [...['report', 'film', 'mission', 'file', 'code', 'review', 'test'].map((id) => [id, `[data-item=${id}]`, `.leaf.on[data-item=${id}]`]), ['picture', '[data-item=picture]', '.leaf.on[data-item=picture]'], ['made', '.panel-right .part:not([hidden]) .btn.main:enabled', '.savelink'], ['invite', '.savelink', '.invite']],
  'launch': [['first', '[data-flight]', '[data-flight][aria-pressed=true]'], ['tanker', '[data-vehicle=tanker]', '.flightcard .number'], ...[['vehicle', 2, '.facts'], ['checks', 3, '.checkrow'], ['files', 4, '.downloads']].map(([name, n, proof]) => [name, `.paneltop button:nth-child(${n})`, proof])]
};
const SIZES = [[1280, 620], [1366, 650], [1440, 780], [1920, 950]], NARROW = [[1180, 700], [1024, 700], [420, 860]]; // narrow: the panels are drawers; only sideways scrolling is checked at 420
const home = new URL('../', import.meta.url), folder = process.argv.slice(2).find((x) => !x.startsWith('--')), only = (process.argv.find((x) => x.startsWith('--only=')) || '').slice(7), wide = (process.argv.find((x) => x.startsWith('--size=')) || '').slice(7), problems = [];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };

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

// Bases to look at: none, the sample, and a large one with faults and library parts, saved as before those had places.
const withParts = (design, kit, structure = []) => { const layout = structuredClone(E.editableLayout({ site: 'pole', crew: 4, days: 180, design })); layout.links = layout.links.map(([a, b, t]) => ({ a: layout.mods[a].id, b: layout.mods[b].id, t })); return { ...design, design: { ...layout, kit, structure } }; };
const base = (kind, more, plan, kit, structure) => { const plain = { ...E.presets('pole', 4, 180)[kind], ...more }, design = kit ? withParts(plain, kit, structure) : plain; return JSON.stringify({ file: E.saveData({ site: 'pole', crew: 4, days: 180, design, off: {}, flights: plan ? E.missionTemplate({ site: 'pole', crew: 4, days: 180, design, off: {}, flights: [] }, plan) : [] }, '', ''), off: {} }); };
const BASES = { empty: base('empty'), sample: base('good', { extra: 2 }, 'artemis'), large: base('flawed', { extra: 8, pattern: 'racetrack', masts: 12, fission: 2, exit2: true }, 'mixed', [{ id: 'cruiser', n: 2 }, { id: 'nors', n: 4 }, { id: 'lion', n: 1 }, { id: 'vsatxl', n: 1 }]) };

// Only for Launch in a window with drawers: 15 flights, with the inspector open.
{
  const c = { site: 'pole', crew: 4, days: 180, design: E.presets('pole', 4, 180).good, off: {}, flights: [] }, cycle = ['tanker', 'starship', 'gtank', 'bm2', 'argonaut'];
  for (let i = 0; i < 15; i += 1) c.flights = E.addFlight(c, c.flights, cycle[i % cycle.length]);
  BASES.fifteen = JSON.stringify({ file: E.saveData(c, '', ''), off: {} });
}
// Only for Interior: modules with two decks, a wall with two doors and a hatch at the connector.
BASES.decks = base('good', { orient: 'lying', dia: 6, len: 8, extra: 1 }, null, [], [{ id: 'S1', t: 'panel', m: 'M1', dk: 0, x: 0.9, y: 2.58, x2: 0.9, y2: -2.58 }, { t: 'hinged', on: 'S1', at: 2.58 }, { t: 'curtain', on: 'S1', at: 1 }, { t: 'hatch', m: 'M1', link: 'M2' }, { t: 'pane', x: 2.4, y: -2.6, up: 1.5 }]);
const wanted = (kind, [w], screen) => (kind === 'decks') === screen.endsWith('+decks') && (kind !== 'fifteen' || (w > 860 && w < 1280 && screen === 'launch'));

// Runs in the page. Returns what is wrong with it.
function inspect(strict) {
  const wrong = [], W = window.innerWidth, H = window.innerHeight, page = document.documentElement;
  if (page.scrollWidth > W) wrong.push(`the page scrolls sideways (${page.scrollWidth} px)`);
  document.querySelectorAll('.panel-left,.panel-right').forEach((panel) => { if (!strict && !panel.checkVisibility()) wrong.push(`the panel "${panel.getAttribute('aria-label')}" cannot be seen or opened`); }); // a phone has no buttons for drawers
  if (!strict) return wrong;
  if (page.scrollHeight > H) wrong.push(`the page scrolls (${page.scrollHeight} px)`);
  const frame = document.getElementById('app');
  if (frame.scrollHeight > frame.clientHeight + 1) wrong.push(`the frame is too tall (${frame.scrollHeight} px)`);
  for (const el of document.querySelectorAll('button,a,input,select,summary,.loopbox,.flight')) {
    const style = getComputedStyle(el), box = el.getBoundingClientRect(), name = (el.getAttribute('aria-label') || el.textContent).slice(0, 50);
    if (style.visibility === 'hidden' || !box.width || !box.height || !el.checkVisibility()) continue; // the last: inside a closed fold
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
    if (hit && hit.closest('.popover')) continue; // a box that opens on request may cover the rest
    if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) wrong.push(`"${name}" is covered by ${hit.tagName.toLowerCase()}.${hit.getAttribute('class')}`);
  }
  // No panel lies over what the view shows, not even over an edge of it. The 3D picture and the site plan run on under the panels on purpose; they keep the base in the free part.
  const panels = [...document.querySelectorAll('.view>.panel-left,.view>.panel-right')].filter((x) => x.checkVisibility()).map((x) => [x, x.getBoundingClientRect()]);
  document.querySelectorAll('.view :is(button,input,select,.flight,.loopbox,.loop,.chartbox,.chart,.timeline,.sectionbar,.pane,.parts,.photo,.empty,.viewnote,.splitbar)').forEach((el) => {
    if (el.closest('.panel-left,.panel-right') || !el.checkVisibility()) return;
    const a = el.getBoundingClientRect(), over = a.width > 0 && panels.find(([, b]) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1);
    if (over) wrong.push(`the panel "${over[0].getAttribute('aria-label')}" covers part of ${el.tagName.toLowerCase()}.${el.getAttribute('class')}`);
  });
  if (panels.length > 1 && W < 1280) wrong.push('both drawers are open');
  return wrong;
}

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let looked = 0;
// One window size with one base: every screen, first as it opens and then in its other states.
async function visit([width, height], kind, saved) {
  const strict = width > 860;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: folder ? 2 : 1 }), page = await context.newPage();
  page.setDefaultTimeout(180000); // a detailed base takes seconds to draw without a graphics card
  let where = '';
  const fail = (what) => problems.push(`${where}: ${what}`);
  page.on('console', (m) => { if (m.type() === 'error') fail('console: ' + m.text()); });
  page.on('pageerror', (error) => fail(error.stack || error));
  await page.addInitScript(([text, detail]) => { if (localStorage.length) return; localStorage.setItem('lasar-habitat-studio', text); localStorage.setItem('lasar-detail', detail); }, [saved, kind === 'sample' ? 'high' : 'light']);
  for (const [screen, states] of Object.entries(SCREENS).filter(([name]) => name.includes(only) && wanted(kind, [width], name))) {
    where = `${screen} ${width}x${height} ${kind}`;
    const three = /systems|studio-(view|interior)|site|simulate.base|share/.test(screen), name = `${screen.replace('/', '-')}-${kind}-${width}x${height}`;
    const look = async (state) => {
      where = `${screen} ${width}x${height} ${kind}${state}`;
      await page.evaluate(() => Promise.all([...document.querySelectorAll('.moving')].flatMap((x) => x.getAnimations()).map((x) => x.finished.catch(() => {})))); // a drawer slides in
      await page.evaluate(() => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); })); // charts take the size of their box one frame later
      (await page.evaluate(inspect, strict)).forEach(fail);
      looked += 1;
      if (folder) { mkdirSync(folder, { recursive: true }); await page.screenshot({ path: `${folder}/${name}${state.replace(', ', '-')}.jpg`, type: 'jpeg', quality: 88 }); }
    };
    await page.evaluate(() => [...document.querySelectorAll('main > *')].forEach((x) => x.setAttribute('data-old', '')));
    await page.goto(address + '#' + screen.split('+')[0]);
    await page.waitForSelector('main > :not([data-old])', { state: 'attached' }); // a screen is fetched when it is first opened; until then the last one is still there
    if (screen === 'start') await page.waitForFunction(() => { const image = document.querySelector('.startpicture'); return image && image.complete && image.naturalWidth > 0; }); // the landing page has no frame, but a picture
    else await page.waitForSelector('.statusbar .gauge', { state: 'attached' });
    await page.evaluate(() => document.fonts.ready);
    const ready = () => three && page.waitForFunction(() => !document.querySelector('.stagenote'), null, { timeout: 180000 });
    await ready();
    await look('');
    // The text of an empty screen may send people to a panel by its name, so that panel has to be in sight.
    (await page.evaluate(() => [...document.querySelectorAll('.view>.panel-left,.view>.panel-right')].filter((x) => !x.checkVisibility() && [...document.querySelectorAll('.empty p')].some((p) => p.textContent.includes(x.getAttribute('aria-label')))).map((x) => `the text names the panel "${x.getAttribute('aria-label')}", which is closed`))).forEach(fail);
    // Each drawer in turn, on every screen.
    if (strict && width < 1280 && screen !== 'start') for (const side of ['left', 'right']) {
      const opened = await page.evaluate((which) => { const button = document.querySelector(`[data-panel=${which}]`); if (button.hidden) return false; if (button.getAttribute('aria-pressed') !== 'true') button.click(); return true; }, side);
      if (opened) await look(`, ${side} drawer`);
    }
    if (kind === 'empty' && /studio/.test(screen)) continue;
    for (const [state, pick, proof] of states) {
      if (kind !== 'large' && ['part', 'inside', 'ondeck'].includes(state) && screen !== 'build/library') continue; // only that base has library parts
      if (kind === 'empty' && ['ask', 'made', 'invite', 'first'].includes(state)) continue; // no design to replace, nothing to make a picture of, no flight to press
      // A press by code, so that something inside a closed drawer can be chosen too. Items of the floor plan listen to keys and to the pointer, not to clicks.
      await page.evaluate((selector) => { const el = document.querySelector(selector); el.dispatchEvent(el.closest('.floor') ? new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }) : new MouseEvent('click', { bubbles: true })); }, pick);
      await page.waitForSelector(proof, { state: 'attached' });
      await ready();
      if (three) await page.waitForTimeout(400);
      await look(', ' + state);
    }
    await page.evaluate((selector) => { const button = document.querySelector(selector); if (button) button.click(); }, CLOSE);
    for (let i = 0; i < 3; i += 1) await page.keyboard.press('Escape'); // the next screen starts without a tool or a choice
  }
  await context.close();
}
const jobs = [...SIZES, ...NARROW].filter(([w]) => String(w).startsWith(wide)).flatMap((size) => Object.entries(BASES).filter(([kind]) => Object.keys(SCREENS).some((name) => name.includes(only) && wanted(kind, size, name))).map(([kind, saved]) => () => visit(size, kind, saved)));
await Promise.all([1, 2, 3, 4].map(async () => { while (jobs.length) await jobs.shift()(); })); // four at a time

await browser.close();
server.close();
[...new Set(problems)].slice(0, 40).forEach((x) => console.log('FAIL', x));
console.log(problems.length ? `fit-check: ${problems.length} problems` : `fit-check: all good (${looked} pictures of ${Object.keys(SCREENS).length} screens)`);
process.exit(problems.length ? 1 : 0);
