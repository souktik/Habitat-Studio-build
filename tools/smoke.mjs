// Draws every built screen with the sample base and fails on any error. Run from the habitat folder:
//   npm install --no-save jsdom      (once; for testing only, never shipped)
//   node tools/smoke.mjs
import { placing } from './smoke-place.mjs';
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
const { buildScreens } = await import(new URL('tools/smoke-build.mjs', home));
const { cadTools, sections } = await import(new URL('tools/smoke-cad.mjs', home));
const { framed } = await import(new URL('tools/smoke-frame.mjs', home));
const { landing } = await import(new URL('tools/smoke-start.mjs', home));
const { audit } = await import(new URL('tools/smoke-audit.mjs', home));
const { film } = await import(new URL('tools/smoke-film.mjs', home));
const { ways, wayTools } = await import(new URL('tools/smoke-ways.mjs', home));
const { walls, wallTools } = await import(new URL('tools/smoke-walls.mjs', home));
const { windows, windowTools } = await import(new URL('tools/smoke-windows.mjs', home));
const { checkModels } = await import(new URL('tools/smoke-models.mjs', home));
const { checkScene } = await import(new URL('tools/smoke-scene.mjs', home));
const { app } = await import(new URL('js/state.js', home));
const sample = (site, crew, days, kind) => ({ site, crew, days, design: E.presets(site, crew, days)[kind], off: {}, flights: [] });
const bases = [['pole', 4, 180, 'good'], ['equator', 2, 30, 'good'], ['mars', 8, 500, 'good'], ['pole', 4, 180, 'empty']];
const files = readdirSync(new URL('js/screens/', home)).filter((x) => x.endsWith('.js'));
const build = buildScreens({ app, E, fail, settle, window, sample, bases });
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

// Simulate: run to the end, switch every event, tap a graph, and see a base that fails.
async function simulate(page, press) {
  const slider = () => page.querySelector('main input[type=range]'), named = (name) => [...page.querySelectorAll('main button')].findIndex((x) => x.textContent === name);
  const move = (day) => { slider().value = day; slider().dispatchEvent(new window.Event('input')); };
  window.matchMedia = () => ({ matches: true }); // reduced motion: Run goes straight to the end
  await press('main button', named('Run mission'));
  if (!page.querySelector('.ok') || Number(slider().value) !== app.c.days) fail('Run did not end with a crew that survived');
  const switches = page.querySelectorAll('[role=switch]').length;
  for (let i = 0; i < switches; i += 1) { // the two dark spells at the pole share one switch
    if (page.querySelectorAll('[role=switch]')[i].getAttribute('aria-checked') === 'true') await press('[role=switch]', i);
  }
  if (!switches || !Object.values(app.c.off).some(Boolean)) fail('no event was switched off');
  await press('main button', named('Start test'));
  await press('[data-tab=graphs]', 0);
  if (page.querySelectorAll('.chart svg').length !== 6) fail('there are not six large graphs');
  if (page.querySelector('.mark')) fail('a switched off event is still marked on a graph');
  page.querySelectorAll('.chart svg')[1].dispatchEvent(new window.MouseEvent('click', { clientX: 46 + (560 - 46 - 12) / 2, bubbles: true })); // half way along the 560 px graph
  if (Math.abs(Number(slider().value) - app.c.days / 2) > 1) fail(`tapping a graph went to day ${slider().value}`);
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

// Library parts: where they stand, moving them, and the design file.
where = 'library parts in the base';
try { await placing({ app, E, fail, sample, bases }); } catch (error) { fail(error); }

where = '3D section';
try { await sections({ E, fail, sample, bases }); } catch (error) { fail(error); }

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

where = 'ways between decks';
try { await ways({ E, fail, sample, bases }); } catch (error) { fail(error); }
where = 'walls and doors';
try { await walls({ E, fail, sample, bases }); } catch (error) { fail(error); }
try { await windows({ E, fail, sample, bases }); } catch (error) { fail(error); }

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
  await landing({ page, press, app, E, fail, settle, window, html, sample, bases });
  await audit({ page, app, E, fail, settle, window, sample, bases });
  const steps = page.querySelectorAll('[data-step]').length;
  if (steps !== 5) fail(`the top bar has ${steps} steps, not 5`);
  let panels = 0;
  for (let i = 0; i < steps; i += 1) {
    await press('[data-step]', i);
    if (page.querySelector('.evt')) await simulate(page, press);
    if (page.querySelector('.review')) await share({ page, press, app, E, fail, settle, window, sample, bases });
    if (page.querySelector('[data-vehicle]')) await launch({ page, press, app, E, fail, settle, window, sample, bases });
    if (page.querySelector('.downloads')) { await missionButtons({ page, press, app, fail, settle }); panels += 1; }
    if (page.querySelectorAll('.gauge').length !== 6) fail('the status bar does not have six parts');
    for (const tab of ['orbit', 'ground', 'base', 'graphs']) if (page.querySelector(`[data-tab=${tab}]`)) await press(`[data-tab=${tab}]`, 0);
    if (!page.querySelector('[data-tab=systems]')) continue;
    for (const tab of ['systems', 'studio-plan', 'studio-interior', 'studio-view', 'library', 'loop']) {
      await press(`[data-tab=${tab}]`, 0);
      if (app.tab !== tab) fail(`the button of ${tab} opened ${app.tab}`);
      if (page.querySelector('.workspace')) await framed({ page, press, app, E, fail, settle, window, look });
      if (/^studio-(plan|view)$/.test(tab)) await cadTools({ page, press, app, E, fail, window });
      if (page.querySelector('[data-fn]')) await build.systems(page, press);
      if (page.querySelector('.floor')) { const was = JSON.stringify(app.c); await wayTools({ page, app, E, fail, settle, window, sample, bases }); await wallTools({ page, app, E, fail, settle, window, sample, bases }); await windowTools({ page, app, E, fail, settle, window, sample, bases }); app.update((c) => Object.assign(c, JSON.parse(was))); await settle(); await build.interior(page, press); }
      if (page.querySelector('[data-part]')) await build.library(page, press);
      if (page.querySelector('[data-box]')) await build.loop(page, press);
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

// 5. The files of the library models.
where = 'library models';
try { checkModels(fail); } catch (error) { fail(error); }
where = 'scene models';
try { await checkScene(fail); } catch (error) { fail(error); }

problems.slice(0, 20).forEach((x) => console.log('FAIL', x));
console.log(problems.length ? `smoke: ${problems.length} problems` : `smoke: all good (${files.length} screens, ${drawn} drawings, and the whole app)`);
process.exit(problems.length ? 1 : 0);
