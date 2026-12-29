// Part of tools/smoke.mjs. The Build screens: Systems, Interior, Component library, and Air and water loop.
import { airWaterLoop } from '../js/systems/loop.js';

export function buildScreens({ app, E, fail, settle, window, sample, bases }) {
  // Systems: every function's panel, every choice in it, and a lesson that opens with the first part of a function.
  async function systems(page, press) {
    const one = (selector, want) => [...page.querySelectorAll(selector)].findIndex(want), now = () => JSON.stringify(app.c.design);
    for (let f = 0; f < 12; f += 1) {
      await press('[data-fn]', f);
      if (page.querySelectorAll('.leaf.on').length !== 1 || !page.querySelectorAll('.figures .tag').length) fail('the function is not marked, or has no figures');
      if (page.querySelectorAll('.figures tr').length !== page.querySelectorAll('.figures .tag').length) fail('a figure has no tag');
      for (let k = 0; k < page.querySelectorAll('.option>button:first-child').length; k += 1) {
        await press('.option>button:first-child', k);
        if (page.querySelectorAll('.option>button:first-child')[k].getAttribute('aria-pressed') !== 'true') fail('a choice was not taken');
      }
    }
    await press('.panelfoot button', one('.panelfoot button', (x) => x.textContent === 'Start empty'));
    if (page.querySelectorAll('.leaf .missing .icon').length !== 11) fail('an empty base does not miss 11 functions');
    await press('[data-fn=power]', 0);
    await press('[aria-label="More: Solar masts"]', 0);
    if (app.c.design.masts !== 1 || !page.querySelector('.lesson').open) fail('the first mast was not added, or its lesson did not open');
    const input = page.querySelector('input[aria-label="Solar masts"]');
    input.value = '7.4';
    input.dispatchEvent(new window.Event('change'));
    await settle();
    if (app.c.design.masts !== 7) fail('a typed number is not a whole number of masts');
    await press('.panelfoot button', one('.panelfoot button', (x) => x.textContent === 'Load sample'));
    if (now() !== JSON.stringify(E.presets(app.c.site, app.c.crew, app.c.days).good)) fail('Load sample did not load the sample');
  }

  // Interior: arrange an empty deck, then add one of each item, turn and delete one, take a deleted one back, export, and clear.
  async function interior(page, press) {
    const named = async (name, selector = 'main button') => {
      const all = [...page.querySelectorAll(selector)], i = all.findIndex((x) => x.textContent === name || x.getAttribute('aria-label') === name);
      if (i < 0) return fail(`no button "${name}"`);
      return press(selector, i);
    };
    const items = () => E.layout(app.c).items.length;
    if (items()) await named('Clear this deck');
    await named('Arrange all', '.empty button');
    if (!items() || page.querySelector('.ring.bad')) fail('the automatic arrangement is empty or has red outlines');
    if (page.querySelector('.empty')) fail('the deck on show is still empty');
    const start = items(), kinds = page.querySelectorAll('[data-item]').length;
    if (kinds !== Object.keys(E.INTERIOR).length) fail(`${kinds} kinds of item can be added`);
    for (let k = 0; k < kinds; k += 1) await press('[data-item]', k);
    if (items() !== start + kinds) fail(`${items() - start} items were added, not ${kinds}`);
    if (!page.querySelector('.ring.bad') || !page.querySelector('.notice:not(.fine)')) fail('a full deck shows no problem');
    let file = null;
    URL.createObjectURL = (blob) => { file = blob; return 'blob:test'; };
    window.HTMLAnchorElement.prototype.click = () => {};
    await named('Save the room schedule');
    if (!file || (await file.text()).split('\r\n').length < items() + 3) fail('the room schedule is missing or too short');
    const key = async (name) => { page.querySelector('.floor [role=button]:not(.way,.part)').dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true })); await settle(); };
    await key('Enter');
    if (!page.querySelector('.ring.on') || !page.querySelector('.insphead .iconbtn')) fail('the chosen item is not marked');
    const turned = () => JSON.stringify(E.layout(app.c).items.map((i) => i.r)), before = turned();
    await named('Turn');
    if (turned() === before) fail('Turn did not turn the item');
    const x = page.querySelector('input[aria-label="Along in m"]');
    x.value = '999';
    x.dispatchEvent(new window.Event('change'));
    await settle();
    if (E.layout(app.c).items.some((i) => Math.abs(i.x) > 20)) fail('an item was moved through the wall');
    // Size: typed, too large, by keyboard, for the whole kind, back to the usual one, and kept in the design file.
    const chosen = () => E.layout(app.c).items.find((i) => i.id === page.querySelector('.floor [aria-pressed=true]').getAttribute('data-key'));
    const size = async (name, value) => { const field = page.querySelector(`input[aria-label="${name} in m"]`); field.value = value; field.dispatchEvent(new window.Event('change')); await settle(); };
    const shown = () => ['Size along', 'Size across'].map((name) => +page.querySelector(`input[aria-label="${name} in m"]`).value).join();
    await size('Size along', '1.5');
    await size('Size across', '1.7');
    if (shown() !== '1.5,1.7' || !chosen().w) fail(`the size is ${shown()}, not 1.5,1.7`);
    const sizes = () => E.layout(app.c).items.map((i) => [i.t, i.w, i.h].join()).join(' '), sized = sizes(), design = JSON.parse(JSON.stringify(app.save()));
    await named('Usual size');
    if (chosen().w || sizes() === sized) fail('Usual size did not work');
    app.open(design);
    await settle();
    if (sizes() !== sized) fail('the design file does not keep the sizes');
    await key('Enter');
    const { t } = chosen();
    await size('Size along', '999');
    if (+shown().split(',')[0] > 20) fail('an area is wider than its deck');
    await size('Size along', '1.2');
    const all = () => E.layout(app.c).items.filter((i) => i.t === t);
    if (all().length > 1) {
      await named(`Same size for all ${all().length}`);
      if (new Set(all().map((i) => `${i.w},${i.h}`)).size !== 1) fail('the areas of one kind have different sizes');
    }
    await named('Delete');
    if (items() !== start + kinds - 1) fail('Delete did not remove one item');
    await press('button[aria-label=Undo]', 0);
    if (items() !== start + kinds) fail('Undo did not bring the item back');
    await named('Clear this deck');
    if (page.querySelector('.floor [role=button]:not(.way,.part)')) fail('a cleared deck is not empty');
  }

  // Library: every kind and the search; then make each technology bigger, add it, and check the mass, the design file, Undo and Remove.
  async function library(page, press) {
    app.update((c) => Object.assign(c, sample(...bases[0]))); // few modules, so that all parts fit under the limit of 30
    await settle();
    const all = E.LIBRARY.tech, count = () => page.querySelectorAll('[data-part]').length, set = (selector, value, kind) => { const el = page.querySelector(selector); el.value = value; el.dispatchEvent(new window.Event(kind)); };
    for (const cat of [...E.LIBRARY.categories.map(([id]) => id), 'mine', 'all']) {
      set('.board select', cat, 'change');
      const want = cat === 'mine' ? 0 : all.filter((t) => cat === 'all' || t.cats.includes(cat)).length;
      if (count() !== want) fail(`the kind ${cat} does not show ${want} tiles`);
    }
    for (const [words, want] of [['sierra DEVELOPMENT', 2], ['nothing at all', 0], ['', all.length]]) {
      set('[type=search]', words, 'input');
      if (count() !== want) fail(`a search for "${words}" finds ${count()}, not ${want}`);
    }
    let added = 0;
    for (const part of all) {
      await press(`[data-part=${part.id}]`, 0);
      if (page.querySelectorAll('.figures tr').length !== page.querySelectorAll('.figures .tag').length) fail(`${part.name}: a figure has no tag`);
      const before = E.mass(app.c).total, more = [...page.querySelectorAll('[data-step-by=more]')].findIndex((x) => !x.disabled && (part.kind === 'airlock' || !/How many/.test(x.getAttribute('aria-label'))));
      if (more >= 0) await press('[data-step-by=more]', more);
      if (E.mass(app.c).total !== before) fail(`${part.name}: a new size changed the base before it was added`);
      await press('.panelfoot .main', 0);
      if (/lander/.test(part.kind) ? E.mass(app.c).total !== before : !(E.mass(app.c).total > before)) fail(`${part.name}: adding it ${/lander/.test(part.kind) ? 'changed the' : 'did not add'} mass`);
      if (!page.querySelector('.parttile.on .inbase') || !page.querySelector('.notice.fine')) fail(`${part.name}: nothing says that it is in the base`);
      added += 1;
    }
    const { mods, kit } = app.c.design.design, saved = E.openData(JSON.parse(JSON.stringify(app.save()))), full = E.mass(app.c).total;
    if (!saved || Math.abs(E.mass({ ...app.c, design: saved.design }).total - full) > 1e-6) fail('the design file loses library parts');
    if (new Set([...mods, ...kit].map((x) => x.part || x.id)).size < added) fail('some parts are not in the design');
    await press('button[aria-label=Undo]', 0);
    if (E.mass(app.c).total >= full) fail('Undo did not take the last part out');
    for (const part of all) {
      if (!page.querySelector(`[data-part=${part.id}] .inbase`)) continue;
      await press(`[data-part=${part.id}]`, 0);
      while (page.querySelector('[aria-label^="Remove "]')) await press('[aria-label^="Remove "]', 0);
    }
    if (page.querySelector('.inbase')) fail('a removed part is still marked on its tile');
  }

  // Air and water loop: every kind of air, water and local supply; every box says two lines, and every figure has a tag.
  async function loop(page, press) {
    const airs = [{ air: 'none' }, { air: 'stored' }, ...['none', 'sabatier', 'bosch'].map((reduce) => ({ air: 'regen', capture: 'sieve', reduce })), { air: 'regen', capture: 'amine', reduce: 'sabatier' }];
    const tap = async (id) => { page.querySelector(`[data-box=${id}]`).dispatchEvent(new window.MouseEvent('click', { bubbles: true })); await settle(); };
    for (const air of airs) for (const rec of ['none', 'r93', 'r98']) for (const more of [{}, { ice: true, o2isru: true }, { crop: 'full' }]) {
      app.update((c) => { Object.assign(c, sample(...bases[0])); Object.assign(c.design, air, { rec, ...more }); });
      await settle();
      const about = JSON.stringify({ ...air, rec, ...more }), { boxes, says } = airWaterLoop(app.c, app.result());
      if (boxes.length !== 9 || page.querySelectorAll('[data-box]').length !== 9) fail(`${about}: ${boxes.length} boxes, not 9`);
      for (const { id } of boxes) {
        const [lines] = says[id];
        if (lines.length !== 2 || lines.some((x) => !x || x.length > 100) || /\s(of|gives back|catch|needs|makes)\s*[.:]|  |undefined|NaN/.test(lines.join('|'))) fail(`${about}: ${id} says "${lines.join(' / ')}"`);
      }
      if (rec === 'r98' && more.crop) for (const { id } of boxes) { // the drawing is the same for the others, so press the boxes of one of each kind
        await tap(id);
        if (!page.querySelector(`[data-box=${id}]`).classList.contains('on')) fail(`${about}: a pressed box is not marked`);
        if ([...page.querySelectorAll('.loopsays p')].map((x) => x.textContent).join() !== says[id][0].join()) fail(`${about}: the inspector does not say what ${id} does`);
      }
      if (page.querySelectorAll('.figures tr').length !== page.querySelectorAll('.figures .tag').length) fail(`${about}: a figure has no tag`);
      for (const x of E.lifeSupportLoop(app.c, app.result()).out) if (!page.querySelector('.panel-left').textContent.includes(x.v)) fail(`${about}: "${x.k}" is missing`);
    }
    await tap('tank');
    await press('.panel-right .panelfoot button', 0);
    if (app.tab !== 'systems') fail('the button does not open Systems');
    app.update((c) => Object.assign(c, sample(...bases[0])));
    await settle();
  }
  return { systems, interior, library, loop };
}
