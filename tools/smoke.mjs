// Draws every built screen with the sample base and fails on any error. Run from the habitat folder:
//   npm install --no-save jsdom      (once; for testing only, never shipped)
//   node tools/smoke.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { inspect } from 'node:util';

const home = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', home), 'utf8');
const problems = [];
let where = 'start';
const fail = (what) => problems.push(`${where}: ${what && what.stack ? what.stack : what}`);

let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = await import('jsdom')); } catch {
  console.log('smoke: jsdom is missing. Run: npm install --no-save jsdom');
  process.exit(1);
}

// Find 'three' and the others through the import map, as the browser does.
const map = Object.entries(JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports);
registerHooks({ resolve(name, context, next) {
  const hit = map.find(([key]) => (key.endsWith('/') ? name.startsWith(key) : name === key));
  return hit ? { url: new URL(hit[1] + name.slice(hit[0].length), home).href, shortCircuit: true } : next(name, context);
} });

const quiet = new VirtualConsole();
quiet.on('jsdomError', fail);
const { window } = new JSDOM(html, { url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: quiet });
window.scrollTo = () => {};
window.Element.prototype.scrollIntoView = () => {}; // jsdom has no layout, so nothing to scroll
window.HTMLCanvasElement.prototype.getContext = () => null; // jsdom cannot draw; screens must cope with no WebGL
for (const key of Object.getOwnPropertyNames(window)) {
  if (!(key in globalThis)) Object.defineProperty(globalThis, key, { get: () => window[key], configurable: true });
}
for (const key of ['window', 'document', 'navigator', 'location', 'history', 'localStorage', 'Event', 'CustomEvent', 'EventTarget']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? window : window[key], configurable: true, writable: true });
}
console.error = (...all) => fail(all.map((x) => (typeof x === 'string' ? x : inspect(x))).join(' '));
window.addEventListener('error', (event) => fail(event.error || event.message));
process.on('unhandledRejection', fail);
process.on('uncaughtException', fail);

const settle = () => new Promise((done) => setTimeout(done, 30));
function look(root) {
  if (!root.children.length) return fail('nothing was drawn');
  const bad = root.textContent.match(/.{0,30}(undefined|NaN|\[object |Infinity).{0,30}/);
  if (bad) fail('bad text on screen: ' + bad[0]);
}

const E = await import(new URL('core/engine.js', home));
const { share } = await import(new URL('tools/smoke-share.mjs', home));
const { report } = await import(new URL('tools/smoke-report.mjs', home));
const { launch } = await import(new URL('tools/smoke-launch.mjs', home));
const { mission, missionButtons } = await import(new URL('tools/smoke-mission.mjs', home));
const { framed } = await import(new URL('tools/smoke-frame.mjs', home));
const { film } = await import(new URL('tools/smoke-film.mjs', home));
const { app } = await import(new URL('js/state.js', home));
const sample = (site, crew, days, kind) => ({ site, crew, days, design: E.presets(site, crew, days)[kind], off: {}, flights: [] });
const bases = [['pole', 4, 180, 'good'], ['equator', 2, 30, 'good'], ['mars', 8, 500, 'good'], ['pole', 4, 180, 'empty']];
const files = readdirSync(new URL('js/screens/', home)).filter((x) => x.endsWith('.js'));
let drawn = 0;

// 1. Each screen on its own, with each base.
for (const file of files) {
  where = file;
  let screen;
  try { screen = await import(new URL('js/screens/' + file, home)); } catch (error) { fail(error); continue; }
  for (const base of bases) {
    where = `${file} with ${base.join(' ')}`;
    const root = document.body.appendChild(document.createElement('main'));
    try {
      app.update((c) => Object.assign(c, sample(...base)));
      const end = screen.render(root, app);
      await settle();
      look(root);
      if (typeof end === 'function') end();
      drawn += 1;
    } catch (error) { fail(error); }
    root.remove();
  }
}

// Interior: add one of each item, turn and remove one, export, arrange, and clear.
async function interior(page, press) {
  const named = async (name) => {
    const all = [...page.querySelectorAll('main button')], i = all.findIndex((x) => x.textContent === name);
    if (i < 0) return fail(`no button "${name}"`);
    return press('main button', i);
  };
  const items = () => E.layout(app.c).items.length, start = items(), kinds = page.querySelectorAll('[data-item]').length;
  for (let k = 0; k < kinds; k += 1) await press('[data-item]', k);
  if (items() !== start + kinds) fail(`${items() - start} items were added, not ${kinds}`);
  await named('Turn');
  await named('Remove');
  if (items() !== start + kinds - 1) fail('Remove did not remove one item');
  let file = null;
  URL.createObjectURL = (blob) => { file = blob; return 'blob:test'; };
  window.HTMLAnchorElement.prototype.click = () => {};
  await named('Export schedule');
  if (!file || (await file.text()).split('\r\n').length < items() + 3) fail('the room schedule is missing or too short');
  await named('Arrange all for me');
  if (!items() || page.querySelector('.ring.bad')) fail('the automatic arrangement is empty or has red outlines');
  await named('Clear deck');
}

// Library: every filter; then make each technology bigger, add it, and check the mass, the design file, Undo and Remove.
async function library(page, press) {
  app.update((c) => Object.assign(c, sample(...bases[0]))); // few modules, so that all parts fit under the limit of 30
  await settle();
  const all = E.LIBRARY.tech, one = (selector, want) => [...page.querySelectorAll(selector)].findIndex(want), text = (name) => (x) => x.textContent === name;
  for (let i = E.LIBRARY.categories.length; i >= 0; i -= 1) { // ends on All
    await press('[data-cat]', i);
    const cat = page.querySelectorAll('[data-cat]')[i].dataset.cat, want = all.filter((t) => cat === 'all' || t.cats.includes(cat)).length;
    if (page.querySelectorAll('[data-part]').length !== want) fail(`the filter does not show ${want} cards`);
  }
  let added = 0;
  for (const part of all) {
    await press('[data-part]', one('[data-part]', (x) => x.dataset.part === part.id));
    if (page.querySelectorAll('.partcard .tag').length !== page.querySelectorAll('.partcard .fig').length) fail(`${part.name}: a figure has no tag`);
    const more = [...page.querySelectorAll('.partcard .pm')].findIndex((x) => x.textContent === '+' && !x.disabled && (part.kind === 'airlock' || !/How many/.test(x.getAttribute('aria-label')))), before = E.mass(app.c).total, add = one('.partcard .cta', text('Add to my base'));
    if (more >= 0) await press('.partcard .pm', more);
    if (E.mass(app.c).total !== before) fail(`${part.name}: a new size changed the base before it was added`);
    if (/lander/.test(part.kind)) { if (add >= 0) fail(`${part.name}: a lander can be added`); continue; }
    await press('.partcard .cta', one('.partcard .cta', text('Add to my base')));
    if (!(E.mass(app.c).total > before)) fail(`${part.name}: adding it did not add mass`);
    if (!page.querySelector('.lcard.on .good')) fail(`${part.name}: its card does not show that it is in the base`);
    added += 1;
  }
  const { mods, kit } = app.c.design.design, saved = E.openData(JSON.parse(JSON.stringify(app.save()))), full = E.mass(app.c).total;
  if (!saved || Math.abs(E.mass({ ...app.c, design: saved.design }).total - full) > 1e-6) fail('the design file loses library parts');
  if (new Set([...mods, ...kit].map((x) => x.part || x.id)).size < added) fail('some parts are not in the design');
  const undo = one('.partcard .link', text('Undo'));
  if (undo < 0) fail('there is no Undo after adding a part'); else await press('.partcard .link', undo);
  while (page.querySelector('[aria-label^="Remove "]')) await press('[aria-label^="Remove "]', 0);
  if (page.querySelector('.lcard .good')) fail('a removed part is still marked on its card');
}

// Air and water loop: every kind of air, water and local supply; every box says two lines, and every figure has a tag.
async function loop(page, press) {
  const airs = [{ air: 'none' }, { air: 'stored' }, ...['none', 'sabatier', 'bosch'].map((reduce) => ({ air: 'regen', capture: 'sieve', reduce })), { air: 'regen', capture: 'amine', reduce: 'sabatier' }];
  for (const air of airs) for (const rec of ['none', 'r93', 'r98']) for (const more of [{}, { ice: true, o2isru: true }, { crop: 'full' }]) {
    app.update((c) => { Object.assign(c, sample(...bases[0])); Object.assign(c.design, air, { rec, ...more }); });
    await settle();
    const about = JSON.stringify({ ...air, rec, ...more }), boxes = page.querySelectorAll('[data-box]').length;
    if (boxes !== 9) fail(`${about}: ${boxes} boxes, not 9`);
    for (let i = 0; i < boxes; i += 1) {
      const box = page.querySelectorAll('[data-box]')[i];
      box.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
      const lines = [...page.querySelectorAll('.loopsays p')].map((x) => x.textContent);
      if (lines.length !== 2 || lines.some((x) => !x || x.length > 100) || /\s(of|gives back|catch|needs|makes)\s*[.:]|  /.test(lines.join('|'))) fail(`${about}: ${box.dataset.box} says "${lines.join(' / ')}"`);
      if (!box.classList.contains('on')) fail(`${about}: a tapped box is not marked`);
    }
    look(page.querySelector('main'));
    if (page.querySelectorAll('aside .fig').length !== page.querySelectorAll('aside .fig .tag').length) fail(`${about}: a figure has no tag`);
    for (const x of E.lifeSupportLoop(app.c, app.result()).out) if (!page.querySelector('aside').textContent.includes(x.v)) fail(`${about}: "${x.k}" is missing`);
  }
  await press('.loopsays .link', 0);
  if (app.tab !== 'systems') fail('the link does not open Systems');
  app.update((c) => Object.assign(c, sample(...bases[0])));
  await settle();
}

// Simulate: run to the end, switch every event, tap a graph, and see a base that fails.
async function simulate(page, press) {
  const slider = () => page.querySelector('main input[type=range]'), named = (name) => [...page.querySelectorAll('main button')].findIndex((x) => x.textContent === name);
  const move = (day) => { slider().value = day; slider().dispatchEvent(new window.Event('input')); };
  window.matchMedia = () => ({ matches: true }); // reduced motion: Run goes straight to the end
  await press('main button', named('Run mission'));
  if (!page.querySelector('.ok') || Number(slider().value) !== app.c.days) fail('Run did not end with a crew that survived');
  const switches = page.querySelectorAll('[role=switch]').length;
  for (let i = 0; i < switches; i += 1) { // the two dark spells at the pole share one switch
    if (page.querySelectorAll('[role=switch]')[i].textContent === 'On') await press('[role=switch]', i);
  }
  if (!switches || !Object.values(app.c.off).some(Boolean)) fail('no event was switched off');
  await press('main button', named('Start test'));
  await press('main button', named('Graphs'));
  if (page.querySelectorAll('.chart svg').length !== 6) fail('there are not six large graphs');
  if (page.querySelector('.mark')) fail('a switched off event is still marked on a graph');
  page.querySelectorAll('.chart svg')[1].dispatchEvent(new window.MouseEvent('click', { clientX: 302, bubbles: true })); // half way along the 560 px graph
  if (Number(slider().value) !== app.c.days / 2) fail(`tapping a graph went to day ${slider().value}`);
  app.update((c) => Object.assign(c, sample('pole', 4, 180, 'flawed')));
  await settle();
  const { day, why, fix } = app.result().fail;
  move(day - 1);
  if (page.querySelector('.why')) fail('the crew is lost a day early');
  move(day);
  const said = page.querySelector('.why');
  if (!said || ![`Day ${day}`, why, fix].every((x) => said.textContent.includes(x))) fail('the day, reason or fix is missing');
  if (page.querySelectorAll('.chart .lost').length !== 6) fail('the time after the loss is not shaded');
  app.update((c) => Object.assign(c, sample(...bases[0])));
  delete window.matchMedia;
  await settle();
}

// 3D: jsdom cannot draw, but the base can be put together. No model is loaded here, so every part is its stand-in box.
where = '3D base';
try {
  const { buildBase, looks } = await import(new URL('js/three/base.js', home));
  const { Box3, MeshBasicMaterial } = await import('three');
  const kinds = [{}, { extra: 3, pattern: 'raft' }, { orient: 'standing', shell: 'telescopic', exit: 'airlock', link: 'node' }, { mobile: true, shell: 'rigid', extra: 2, link: 'airlock' }];
  for (const [base, kind] of bases.flatMap((b) => kinds.map((k) => [b, k]))) {
    where = `3D base with ${base.join(' ')} ${JSON.stringify(kind)}`;
    const c = sample(...base);
    Object.assign(c.design, base[3] === 'empty' ? {} : kind);
    const { group, labels, reach } = buildBase(c, true, new MeshBasicMaterial()), size = new Box3().setFromObject(group);
    if (E.layout(c).mods.length && ![...size.min, ...size.max, reach].every(Number.isFinite)) fail('a part has no place or size');
    if (labels.filter((l) => l.main).length !== E.layout(c).mods.length) fail('not every module has a name');
    if (E.layout(c).mods.length && base[3] !== 'empty' && !c.design.mobile && looks(c, true) === looks(c, false)) fail('the soil switch changes nothing');
  }
} catch (error) { fail(error); }

// One deck in 3D: every item is there and has its group's name, and a dragged item moves.
where = '3D deck';
try {
  const { buildDeck } = await import(new URL('js/three/interior.js', home));
  for (const [base, orient] of bases.slice(0, 3).flatMap((b) => ['lying', 'standing'].map((o) => [b, o]))) {
    const c = sample(...base);
    c.design.orient = orient;
    const all = E.autoArrange(c).items;
    for (const mod of E.layout(c).mods) {
      for (let dk = 0; dk < E.floorOf(mod).decks; dk += 1) {
        where = `3D deck, ${base.join(' ')} ${orient} ${mod.id} deck ${dk + 1}`;
        const items = all.filter((i) => i.m === mod.id && i.dk === dk), deck = buildDeck({ mod, dk, floor: E.floorOf(mod), items });
        const named = deck.labels.reduce((sum, l) => sum + Number((l.text.match(/ × (\d+)$/) || [0, 1])[1]), 0);
        if (named !== items.length || deck.labels.length !== new Set(items.map((i) => i.t)).size) fail(`the names count ${named} items, not ${items.length}`);
        if (items.length && !deck.move(items[0].id, 0.3, -0.2)) fail('a dragged item does not move');
        if (deck.move('nobody', 0, 0)) fail('an item of another deck moves');
      }
    }
  }
} catch (error) { fail(error); }

// 2. The whole app: open every step and tab by pressing its button.
where = 'app';
try {
  app.update((c) => Object.assign(c, sample(...bases[0])));
  await import(new URL('js/app.js', home));
  await settle();
  const page = document.getElementById('app');
  const press = async (selector, i) => {
    const button = page.querySelectorAll(selector)[i];
    where = 'app, ' + button.textContent;
    button.click();
    await settle();
    look(page.querySelector('main'));
  };
  const steps = page.querySelectorAll('[data-step]').length;
  if (steps !== 5) fail(`the top bar has ${steps} steps, not 5`);
  let panels = 0;
  for (let i = 0; i < steps; i += 1) {
    await press('[data-step]', i);
    if (page.querySelector('.evt')) await simulate(page, press);
    if (page.querySelector('.review')) await share({ page, press, app, E, fail, settle, window, sample, bases });
    if (page.querySelector('.batwrap')) await launch({ page, press, app, E, fail, settle, window, sample, bases });
    if (page.querySelector('.downloads')) { await missionButtons({ page, press, app, fail, settle }); panels += 1; }
    for (let f = 0; f < page.querySelectorAll('.fnb').length; f += 1) { // Systems: the panel of each function
      await press('.fnb', f);
      await press('aside .seg', 1);
    }
    if (!page.querySelector('[data-tab]')) continue;
    for (const tab of ['systems', 'studio-plan', 'studio-interior', 'studio-view', 'library', 'loop']) {
      await press(`[data-tab=${tab}]`, 0);
      if (app.tab !== tab) fail(`the button of ${tab} opened ${app.tab}`);
      if (page.querySelector('.workspace')) await framed({ page, press, app, E, fail, settle, window, look });
      if (page.querySelector('[data-item]')) await interior(page, press);
      if (page.querySelector('[data-part]')) await library(page, press);
      if (page.querySelector('[data-box]')) await loop(page, press);
    }
  }
  if (panels !== 2) fail(`the mission downloads are on ${panels} steps, not 2`);
} catch (error) { fail(error); }

// 3. The PDF report of several bases.
where = 'report';
try { await report(fail); } catch (error) { fail(error); }

// The mission downloads of several missions.
where = 'mission';
try { await mission(fail); } catch (error) { fail(error); }

// 4. The timetable of the build film.
where = 'film';
try { await film({ E, fail, sample, bases }); } catch (error) { fail(error); }

problems.slice(0, 20).forEach((x) => console.log('FAIL', x));
console.log(problems.length ? `smoke: ${problems.length} problems` : `smoke: all good (${files.length} screens, ${drawn} drawings, and the whole app)`);
process.exit(problems.length ? 1 : 0);
