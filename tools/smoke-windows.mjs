// Part of tools/smoke.mjs. Windows in the hull, the checks "Can people live in it?", and both in the report, the schedule and the film.
import { readFileSync } from 'node:fs';
const setup = (sample, bases, orient, dia, len, extra = 1) => { const c = sample(...bases[0]); Object.assign(c.design, { orient, dia, len, extra, design: null }); return c; };
const own = (E, c, change) => { const layout = structuredClone(E.editableLayout(c)), ids = layout.mods.map((m) => m.id); layout.links = layout.links.map(([a, b, t]) => ({ a: ids[a], b: ids[b], t })); change(layout); return { ...c, design: { ...c.design, design: layout } }; };

export async function windows({ E, fail, sample, bases }) {
  const { problems } = await import('../js/studio/rooms.js'), { arrangeBase } = await import('../js/studio/arrange.js'), { living, livingWarnings } = await import('../js/studio/living.js'), { check } = await import('../js/studio/checks.js'), { changesIn } = await import('../js/opened.js');
  const { buildBase } = await import('../js/three/base.js'), { buildDeck } = await import('../js/three/interior.js'), { filmPlan } = await import('../js/three/film-plan.js'), { scheduleCsv } = await import('../js/studio/schedule.js'), { reportBlocks } = await import('../js/export/report.js');
  const { MeshBasicMaterial, Raycaster, Vector3 } = await import('three'), { firstWindow } = await import('../js/studio/windows.js'), { hullSpot } = await import('../js/studio/hull.js');
  const pane = { id: 'S1', t: 'pane', m: 'M1', dk: 0, x: 0, y: -2.6, up: 1.5, w: 0.9, h: 0.6 };
  for (const size of [['lying', 6, 8], ['standing', 6, 10]]) {
    const c = setup(sample, bases, ...size), what = size.join(' '), said = (...list) => problems(own(E, c, (l) => { l.structure = list; }));
    const layout = E.layout(own(E, c, () => {})), good = firstWindow(layout, layout.mods[0], 1, 'pane', []), win = { ...good, id: 'S1' };
    if (said(win).size) fail(`${what}: the first idea for a window is wrong: ${said(win).get('S1')}`);
    if (!/overlaps/.test(said(win, { ...win, id: 'S2' }).get('S2'))) fail(`${what}: two windows in one place`);
    if (!/ceiling/.test(said({ ...win, up: 2.4, h: 1.4 }).get('S1'))) fail(`${what}: a window through the ceiling`);
    // A ray from outside to the middle of the window meets glass, but no hull and no soil in front of it.
    c.design.cover = 60;
    const one = own(E, c, (l) => { l.mods = l.mods.slice(0, 1); l.links = []; l.structure = [win]; }), soil = new MeshBasicMaterial(), { group } = buildBase(one, true, soil), mod = E.layout(one).mods[0];
    group.updateMatrixWorld(true);
    let node = null;
    group.traverse((x) => { if (x.userData.mod) node = x; });
    const spot = hullSpot(mod, win), up = node.position.y, middle = new Vector3(spot.at[0], 0, -spot.at[1]).applyAxisAngle(new Vector3(0, 1, 0), mod.a * Math.PI / 180), out = new Vector3(spot.out[0], spot.out[2], -spot.out[1]).applyAxisAngle(new Vector3(0, 1, 0), mod.a * Math.PI / 180);
    const all = group.position.clone().add(new Vector3(mod.x, 0, -mod.y)).add(middle), height = (mod.o === 'standing' ? 0.85 + mod.len / 2 : mod.d / 2 + 0.75) + spot.at[2];
    all.y = group.position.y + height;
    const met = (shift) => new Raycaster(all.clone().add(shift).addScaledVector(out, 3), out.clone().negate(), 0, 3.4).intersectObject(group, true).filter((x) => x.object.isMesh);
    const through = met(new Vector3()), beside = met(new Vector3(0, -1.2, 0));
    if (!through.length || !through.every((x) => x.object.material.transparent)) fail(`${what}: something solid covers the window (${through.map((x) => x.object.material.name || x.object.material.type)}; ${up})`);
    if (!beside.some((x) => !x.object.material.transparent)) fail(`${what}: the hull below the window is gone too`);
  }

  // The design file keeps a window and names what it changes.
  const c = setup(sample, bases, 'lying', 6, 8), kept = own(E, c, (l) => { l.structure = [pane]; }), file = JSON.parse(JSON.stringify(E.saveData(kept, '', '')));
  if (E.openData(file).design.design.structure[0].up !== 1.5) fail('the design file loses the height of a window');
  file.b.design.structure[0].up = 9;
  if (!changesIn(file, { ...E.openData(file), name: '', note: '' }).some((x) => /window/i.test(x.what))) fail('a window that had to change when the file was opened is not named');

  // The five checks. Each fault opens a place that is there.
  const row = (x, id) => living(x).find((r) => r.id === id), bare = own(E, c, (l) => { l.items = []; l.structure = []; });
  if (living(bare).some((r) => r.ok !== null) || livingWarnings(bare).length) fail('an empty base already fails the checks for living');
  const { items, structure } = arrangeBase(c), full = own(E, c, (l) => Object.assign(l, { items, structure })), change = (fn) => own(E, full, fn);
  ['decks', 'items', 'suit'].forEach((id) => { if (row(full, id).ok !== true) fail(`Arrange all fails the check "${id}": ${JSON.stringify(row(full, id).faults)}`); });
  if (row(full, 'private').ok !== false) fail('a toilet in the open passes');
  const noWay = change((l) => { l.structure = []; });
  if (row(noWay, 'decks').ok !== false) fail('a deck without a way up passes');
  if (row(change((l) => { l.structure.forEach((p) => { p.h = p.w = 0.8; }); }), 'suit').ok !== false) fail('an opening of 0.8 × 0.8 m passes for a suit');
  const cross = { id: 'S7', t: 'panel', m: 'M1', dk: 0, x: 1, y: 2.58, x2: 1, y2: -2.58 }, narrow = { id: 'S8', t: 'hinged', m: 'M1', dk: 0, on: 'S7', at: 2.58, w: 0.7, h: 2, r: 0 }, only = (list, things) => own(E, c, (l) => { l.items = things; l.structure = list; });
  const thing = (t, x, y, more) => ({ id: `I${t}`, m: 'M1', dk: 0, t, x, y, r: 0, ...more });
  if (row(only([cross], [thing('toilet', -2.9, 2)]), 'items').ok !== false || row(only([cross, { ...narrow, w: 0.9 }], [thing('toilet', -2.9, 2)]), 'items').ok !== true) fail('a wall without a door does not cut off what is behind it, or a door does not open the way');
  if (row(only([cross, narrow], []), 'suit').ok !== false) fail('a door 0.7 m wide passes for a suit');
  if (row(only([cross, { ...narrow, at: 0.6 }], [thing('toilet', 1.7, 2)]), 'swing').ok !== false || row(only([cross, { ...narrow, at: 0.6, t: 'curtain' }], [thing('toilet', 1.7, 2)]), 'swing').ok !== null) fail('a door that swings into an item passes, or a curtain does not');
  const closed = [{ ...cross, id: 'S7', x: -2, y: 2.58, x2: -2, y2: 1 }, { ...cross, id: 'S8', x: -3.48, y: 1, x2: -2, y2: 1 }, { ...narrow, id: 'S9', on: 'S8', at: 0.7, w: 0.8, t: 'curtain' }], pair = [thing('toilet', -2.9, 2), thing('galley', 1, -2)];
  if (row(only(closed, pair), 'private').ok !== true || row(only(closed.slice(0, 1), pair), 'private').ok !== false) fail('a toilet behind walls and a curtain does not pass, or one with an open side does');
  const layout = E.layout(noWay);
  [noWay, full].flatMap((x) => check(x).warnings).filter((w) => w.fix.deck).forEach(({ fix: { deck: { m, dk } } }) => { const mod = layout.mods.find((x) => x.id === m); if (!mod || dk >= E.floorOf(mod).decks) fail('a check opens a place that is not there'); });
  if (!check(noWay).warnings.some((w) => /nobody can reach/.test(w.text))) fail('"What to fix" leaves out the checks for living');
  // Arrange all keeps the doorways free, also on round decks.
  for (const size of [['standing', 6, 10], ['standing', 5, 6, 2], ['lying', 4.5, 8]]) { const x = setup(sample, bases, ...size), got = arrangeBase(x), made = own(E, x, (l) => Object.assign(l, { items: got.items, structure: got.structure })), stuck = row(made, 'items').faults.filter((f) => /doorway|way out/.test(f.text)); if (stuck.length) fail(`Arrange all, ${size}: ${stuck.map((f) => f.text)}`); }

  // The report, the schedule and the film show the parts.
  const all = change((l) => { l.structure.push({ ...pane, id: 'S20' }, { id: 'S21', t: 'hatch', m: 'M1', link: 'M2', w: 1.02, h: 1.52, r: 0 }); }), csv = scheduleCsv(all), text = reportBlocks({ c: all, name: '', note: '', result: () => E.simulate(all) }, null).map((b) => (b.img ? b.img.svg || '' : b.s)).join('\n');
  for (const words of ['Doors and windows', 'S20,Rectangular window', 'S21,Pressure hatch,connector to M2,1.02,1.52,yes', 'Ladder']) if (!csv.includes(words)) fail(`the room schedule leaves out "${words}"`);
  for (const words of ['S20: Rectangular window', 'S21: Pressure hatch', 'weak spot', 'Can people live in it?', 'Way out', '#BFE3FA']) if (!text.includes(words)) fail(`the report leaves out "${words}"`);
  if (/undefined|NaN/.test(csv + text)) fail('bad text in the schedule or the report');
  for (const x of [all, c]) { const { deck } = filmPlan(x, ''), keys = new Set(); buildDeck(deck).group.traverse((q) => { if (q.userData.key) keys.add(q.userData.key); }); if (x === all && !(keys.has('S20') && keys.has('S21'))) fail(`the film leaves out the window or the hatch: ${[...keys]}`); }
  if (!readFileSync(new URL('../js/frame/keys.js', import.meta.url), 'utf8').includes("'window', 'G'")) fail('the key G is not on the list of keys');
}

// On the Interior screen.
export async function windowTools({ page, app, E, fail, settle, window, sample, bases }) {
  const list = () => E.layout(app.c).structure, last = () => list()[list().length - 1], key = async (name, target = document.body, more = {}) => { target.dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more })); await settle(); };
  const chosen = () => page.querySelector('.floor [aria-pressed=true]') || document.body, ghost = () => page.querySelector('.part.window.ghost') || document.body, words = () => page.querySelector('.panel-right').textContent;
  for (const size of [['lying', 6, 8], ['standing', 6, 10]]) {
    app.update((c) => Object.assign(c, setup(sample, bases, ...size)));
    await settle();
    const before = E.mass(app.c).total;
    await key('g');
    if (!page.querySelector('[data-does=window].on') || ghost() === document.body) { fail('the key G does not take a window in the hand'); return; }
    await key('Enter', ghost());
    if (list().length !== 1 || last().t !== 'round') { fail('Enter does not place a window'); return; }
    if (!words().includes('weak spot') || !words().includes('reported')) fail('the window does not say that it is a weak spot, or where its size is from');
    if (E.mass(app.c).total <= before) fail('a window adds no mass');
    const first = JSON.stringify(last());
    await key(size[0] === 'lying' ? 'ArrowRight' : 'ArrowUp', chosen());
    if (JSON.stringify(last()) === first) await key('ArrowRight', chosen());
    if (JSON.stringify(last()) === first) fail('the arrow keys do not move the window');
    const { x, y } = last();
    await key('r', chosen());
    if (Math.sign(last().y) === Math.sign(y) && Math.sign(last().x) === Math.sign(x)) fail('R does not take the window to the other side');
    await key('ArrowRight', chosen(), { shiftKey: true });
    if (last().w <= 0.51) fail('Shift and an arrow do not make the window bigger');
    const kind = page.querySelector('.panel-right select[aria-label="Type"]');
    kind.value = 'pane';
    kind.dispatchEvent(new window.Event('change'));
    await settle();
    if (last().t !== 'pane') fail('the window does not become rectangular');
    await key('Delete', chosen());
    if (list().length) fail('Delete does not remove the window');
    page.querySelector('button[aria-label=Undo]').click();
    await settle();
    if (list().length !== 1) fail('Undo does not bring the window back');
  }
  page.querySelector('.splitbar [title^=Fills]').click();
  await settle();
  if (page.querySelector('[aria-label="Clear the choice"]')) { page.querySelector('[aria-label="Clear the choice"]').click(); await settle(); }
  if (page.querySelectorAll('[data-check]').length !== 5) fail('the inspector does not show the five checks');
  const fault = page.querySelector('[data-fault=private] button');
  if (!fault) { fail('no fault to open'); return; }
  fault.click();
  await settle();
  if (!/Toilet|Hygiene|Crew quarters/.test(page.querySelector('.panel-right h2, .panel-right h3').textContent)) fail('a fault does not open the item it names');
}
