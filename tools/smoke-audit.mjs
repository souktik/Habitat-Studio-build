// Part of smoke.mjs. What the audit of the live site asked for: no value changes without a word, and every warning opens its fix.
import { chosen } from '../js/studio/chosen.js';
import { closePopover } from '../js/frame/popover.js';
import { addUnits, moveUnit } from '../js/library/place.js';
import * as edit from '../js/studio/edit.js';

export async function audit({ page, app, E, fail, settle, window, sample, bases }) {
  const { document } = window, go = async (...to) => { app.go(...to); await settle(); };
  const type = async (label, text) => { const x = page.querySelector(`main input[aria-label^="${label}"]`); x.value = text; x.dispatchEvent(new window.Event('change', { bubbles: true })); await settle(); return [...page.querySelectorAll('main .typed')].map((n) => n.textContent).join(''); };
  const good = () => Object.assign(app.c, sample(...bases[0]));

  // Typed numbers.
  app.update(good);
  await go('site');
  for (const [text, crew, says] of [['50', 8, 'Crew is 2 to 8. Set to 8.'], ['99', 8, 'Crew is 2 to 8. Set to 8.'], ['1', 2, 'Crew is 2 to 8. Set to 2.'], ['4.4', 4, 'Crew is a whole number. Set to 4.'], ['5', 5, '']]) {
    const said = await type('People', text);
    if (app.c.crew !== crew || said !== says) fail(`crew ${text} gives ${app.c.crew} and says “${said}”`);
  }
  await type('People', '50');
  document.dispatchEvent(new window.Event('pointerdown'));
  await go('site');
  if (page.querySelector('main .typed:not(:empty)')) fail('the line under a number box stays after the next press');

  // Opening a design with values that the app cannot keep.
  const file = E.saveData(sample(...bases[0]), 'Clean', '');
  if (!app.open(structuredClone(file)) || (await settle(), document.querySelector('.openedbox'))) fail('a clean file is said to be changed');
  app.open({ ...structuredClone(file), c: 50, d: 77, n: 'x'.repeat(60) });
  await settle();
  const box = document.querySelector('.openedbox');
  if (!box || !/50.*8/s.test(box.textContent) || !box.textContent.includes('77') || !/40 characters/.test(box.textContent)) fail(`opening does not list what was changed: ${box && box.textContent}`);
  app.undo();
  await settle();
  if (document.querySelector('.openedbox')) fail('the list of changes stays after Undo');

  // Hatches: each one says what it adds, before and after.
  const hatch = async (id, press) => { chosen.key = id; await go('build', 'studio-plan'); const b = () => page.querySelector('[data-does=hatch]'); if (press) { b().click(); await settle(); } return `${b().textContent} ${b().getAttribute('aria-checked')} ${b().closest('section').textContent.includes('Also chooses')}`; };
  for (const [exit, words, add] of [['none', 'airlock, +6.1 t', 6.064], ['suitport', 'suitport, +1.5 t', 1.5]]) {
    app.update((c) => { Object.assign(c, sample(...bases[0])); c.design = { ...c.design, exit, design: null, extra: 2 }; });
    edit.changeModule(app, 'M1', {});
    const want = (got, right) => { if (got !== right) fail(`hatch, ${exit}: “${got}”, not “${right}”`); };
    want(await hatch('M1'), exit === 'none' ? 'Way out false true' : 'Way out true false');
    if (exit === 'none') want(await hatch('M1', true), 'Way out true false');
    const before = E.mass(app.c).total;
    want(await hatch('M2'), `Second ${words} false false`);
    want(await hatch('M2', true), `Second ${words} true false`);
    if (Math.abs(E.mass(app.c).total - before - add) > 1e-6) fail('a second hatch does not add what it says');
    want(await hatch('M3'), `Third ${words} false false`);
    want(await hatch('M1'), 'Way out true false');
  }

  // Every warning is a button that opens its fix, in “What to fix” on any screen and in the checks on the site plan.
  const hull = (id, x, more) => ({ id, type: 'rigid', o: 'lying', d: 5, len: 8, x, y: 0, a: 0, mob: false, hatch: false, ...more });
  const built = (mods, more = {}, layout = {}) => () => { app.update((c) => { Object.assign(c, sample(...bases[0]), { crew: 2 }); c.design = { ...c.design, shell: 'rigid', exit: 'airlock', cover: 0, ...more, design: { v: 1, sync: 'rigid', mods, links: mods.slice(1).map((m, i) => ({ a: mods[i].id, b: m.id, t: 'tunnel' })), items: [], kit: [], pos: {}, seq: 100, ...layout } }; }); };
  const way = { hatch: true }, three = [hull('M1', 0, way), hull('M2', 12), hull('M3', 24)];
  const cases = [
    ['No way outside', built(three, { exit: 'none' }), 'systems', 'Exit and dust'], ['No way outside', built([hull('M1', 0), hull('M2', 12)]), 'studio-plan', 'M1'],
    ['Only one way out', built(three), 'studio-plan', 'M3'], ['Sealing M2', built([hull('M1', 0, way), hull('M2', 12, way), hull('M3', 24)]), 'studio-plan', 'M3'],
    ['overlap', built([hull('M1', 0, way), hull('M4', 2, way)]), 'studio-plan', 'M1'], ['not connected', built(three, {}, { links: [{ a: 'M1', b: 'M2', t: 'tunnel' }] }), 'studio-plan', 'M3'],
    ['m long', built([hull('M1', 0, way), hull('M2', 60, way)]), 'studio-plan', 'M2'], ['no cargo lander', built([hull('M1', 0, way), hull('M2', 20, { d: 9, len: 14 })]), 'studio-plan', 'M2'],
    ['free room for each', built([hull('M1', 0, { ...way, d: 2.5, len: 4 })]), 'studio-plan', 'Base'], ['mobile base', built(three, { mobile: true, cover: 50 }), 'systems', 'Radiation'],
    ['on no deck', () => { built(three)(); addUnits(app, E.LIBRARY.tech.find((t) => t.kind === 'rack' || /rack/i.test(t.name)).id, 1); app.update((c) => { c.design = structuredClone(c.design); c.design.design.kit.forEach((k) => { k.at = null; }); }); }, 'studio-interior', 'deck'],
    ['in a module', () => { built(three)(); addUnits(app, 'hls', 1); const e = E.outsideItems(app.c).find((x) => x.part); moveUnit(app, e.key, 0, 0); }, 'studio-plan', 'Starship']
  ];
  for (const [words, make, tab, head] of cases) for (const from of ['status bar', 'site plan']) {
    chosen.key = null;
    make();
    await go(...(from === 'site plan' ? ['build', 'studio-plan'] : ['site']));
    if (from === 'status bar') { document.querySelector('.alerts').click(); if (document.querySelector('.alertlist p')) fail('a warning under What to fix is plain text'); }
    const row = [...document.querySelectorAll(from === 'status bar' ? '.alertlist button' : 'main button.notice')].find((x) => x.textContent.includes(words));
    if (!row) { fail(`${from}: no button for “${words}”`); continue; }
    row.click();
    await settle();
    const title = page.querySelector('.panel-right h2'), said = title ? title.closest('.panel-right').textContent : '';
    if (app.tab !== tab || !title || !(tab === 'systems' ? said : title.textContent).includes(head)) fail(`${from}: “${words}” opens ${app.tab} with ${title && title.textContent}, not ${tab} with ${head}`);
    const menu = document.querySelector('.popover');
    if (Boolean(menu) !== (words === 'free room for each')) fail(`${from}: “${words}” ${menu ? 'leaves a box open' : 'does not offer a module to add'}`);
    if (menu) closePopover();
  }

  // Modules that no lander can carry, by name. On Mars Starship lands more.
  chosen.key = null;
  const figure = async () => { await go('build', 'studio-plan'); return [...page.querySelectorAll('.panel-right tr,.panel-right .part:has(h3) *')].map((x) => x.textContent).filter((x) => x.startsWith('Modules no lander can carry')).sort((a, b) => b.length - a.length)[0] || ''; };
  built([hull('M1', 0, way), hull('M2', 20, { d: 8, len: 12 })])();
  if (!/M2/.test(await figure())) fail('the module that no lander can carry is not named');
  app.update((c) => { c.site = 'mars'; });
  if (!/none/.test(await figure())) fail('on Mars a module that Starship can land is said to fit no lander');

  // The text of an empty screen names a panel that is there (tools/fit-check.mjs sees to it that the panel is open on a narrow window).
  for (const [to, side, name] of [[['build', 'systems'], 'left', 'Functions'], [['launch'], 'left', 'Vehicles'], [['build', 'studio-interior'], 'right', 'Inspector']]) {
    app.update((c) => { Object.assign(c, sample(...bases[name === 'Inspector' ? 0 : 3])); c.flights = []; });
    await go('site');
    await go(...to);
    const text = page.querySelector('main .empty').textContent, panel = page.querySelector(`.panel-${side}`);
    if (!text.includes(name) || /list/.test(text) || !panel || panel.getAttribute('aria-label') !== name) fail(`the empty screen ${to.join(' ')} does not name the ${name} panel`);
  }

  // Name and note.
  await go('share');
  const name = page.querySelector('input[aria-label="Name your base"]'), left = () => name.closest('label').textContent;
  if (!name) return fail('there is no box for the name');
  name.value = 'x'.repeat(39);
  name.dispatchEvent(new window.Event('input'));
  if (!left().includes('1 character left')) fail('the name does not show how much room is left');
}
