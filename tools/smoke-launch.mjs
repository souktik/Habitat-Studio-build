// Part of smoke.mjs. Launch: every template, every vehicle, and each way to edit a flight; the design file must keep the mission.
export async function launch({ page, press, app, E, fail, settle, window, sample, bases }) {
  const all = (selector) => [...page.querySelectorAll(selector)], flights = () => app.c.flights;
  const at = (name) => all('main button').findIndex((x) => x.textContent === name || x.getAttribute('aria-label') === name);
  const named = (name) => (at(name) < 0 ? fail(`no button "${name}"`) : press('main button', at(name)));
  const base = async (...want) => { app.update((c) => Object.assign(c, sample(...want))); await settle(); };
  const agrees = (what) => {
    const checks = E.missionChecks(app.c, flights()), said = page.querySelector('.bathead').textContent;
    if (all('[data-flight]').length !== flights().length) fail(`${what}: the chart does not show ${flights().length} flights`);
    if (flights().length && !said.includes(`${checks.passed} of ${checks.rows.length} checks met`)) fail(`${what}: the checks on screen are not the engine's (${said})`);
    if (all('.checkrow').length !== checks.rows.length) fail(`${what}: a check is missing`);
    if (/optional/i.test(page.textContent)) fail('the Launch step is called optional');
  };
  const tap = async (id) => { page.querySelector(`[data-flight="${id}"]`).dispatchEvent(new window.MouseEvent('click', { bubbles: true })); await settle(); };

  for (const b of bases) {
    await base(...b);
    for (const [name, kind] of b[0] === 'mars' ? [['Starship plan', 'artemis']] : [['Artemis style', 'artemis'], ['Blue Origin cargo', 'commercial'], ['International', 'mixed']]) {
      await named(name);
      if (JSON.stringify(flights()) !== JSON.stringify(E.missionTemplate(app.c, kind))) fail(`${name}: not the engine's template`);
      agrees(`${name}, ${b.join(' ')}`);
    }
    const kept = JSON.stringify(flights());
    if (JSON.stringify(E.openData(JSON.parse(JSON.stringify(app.save()))).flights) !== kept) fail('the design file changes the mission');
    await named('Blank page');
    agrees('blank page');
    app.undo();
    await settle();
    if (JSON.stringify(flights()) !== kept) fail('Undo does not bring the template back');
    await named('Blank page');
    for (let i = 0; i < all('[data-vehicle]').length; i += 1) {
      const v = all('[data-vehicle]')[i].dataset.vehicle, before = flights().length;
      await press('[data-vehicle]', i);
      agrees(`added ${E.FLEET[v].name}`);
      if (flights().at(-1).v !== v || flights().length - before !== (E.tankersNeeded(v, app.c.site) ? 2 : 1)) fail(`adding ${v} did not add it with its tankers`);
      if (/Refuelled/.test([...E.missionChecks(app.c, flights()).rows].filter((r) => !r.ok).map((r) => r.name).join())) fail(`${v} is not refuelled after it was added`);
      if (!page.querySelector('.flightcard h2').textContent.startsWith(`Flight ${flights().length}: `)) fail('a new flight is not opened');
    }
  }

  await base(...bases[0]);
  // Tankers: a lander brings what it still needs, takes them along when it moves, and leaves none behind.
  const plan = () => flights().map((f) => f.v + (f.n > 1 ? f.n : '')).join(' '), expect = (want, what) => { if (plan() !== want) fail(`${what}: ${plan()}, not ${want}`); };
  await press('[data-vehicle="tanker"]', 0);
  await named('Less: Launches');
  await press('[data-vehicle="starship"]', 0);
  expect('tanker9 tanker starship', 'one spare launch short');
  await press('button[aria-label=Undo]', 0);
  expect('tanker9', 'one Undo after adding a lander');
  await press('button[aria-label=Redo]', 0);
  const places = all('[data-flight] rect').map((x) => [Number(x.getAttribute('x')), Number(x.getAttribute('width'))]);
  if (places[1][0] - places[0][0] > places[0][1] + 1 || all('.ink').length !== 2) fail('two tanker flights in a row do not share a column');
  await press('[data-vehicle="argonaut"]', 0);
  await press('[data-vehicle="bm2"]', 0);
  expect('tanker9 tanker starship argonaut gtank3 bm2', 'four vehicles');
  await named('Move this flight and its tankers earlier');
  expect('tanker9 tanker starship gtank3 bm2 argonaut', 'one step earlier');
  await named('Move this flight and its tankers earlier');
  expect('gtank3 bm2 tanker9 tanker starship argonaut', 'two steps earlier');
  await tap(flights()[5].id);
  await named('Move this flight earlier');
  expect('gtank3 bm2 argonaut tanker9 tanker starship', 'a flight goes past a lander and its tankers');
  await tap(flights()[1].id);
  await named('Remove flight');
  expect('argonaut tanker9 tanker starship', 'a removed lander takes its tankers with it');
  await press('button[aria-label=Undo]', 0);
  expect('gtank3 bm2 argonaut tanker9 tanker starship', 'one Undo after removing a lander');
  // Dragging: jsdom has no layout, so the flights get places of their own: 100 px each.
  const { spots } = await import('../js/launch/order.js');
  const rects = () => all('[data-flight] rect').forEach((x, i) => { x.getBoundingClientRect = () => ({ left: 100 * i, right: 100 * i + 98 }); });
  const drag = async (i, x, type = 'mouse') => {
    rects();
    const el = all('[data-flight]')[i], send = (name, clientX) => el.dispatchEvent(Object.assign(new window.MouseEvent(name, { bubbles: true, cancelable: true, clientX, clientY: 5 }), { pointerId: 1, isPrimary: true, pointerType: type }));
    send('pointerdown', 100 * i + 50); send('pointermove', x); send('pointerup', x);
    await settle();
  };
  await drag(5, 5);
  expect('tanker9 tanker starship gtank3 bm2 argonaut', 'a lander dragged to the front');
  if (all('[data-flight][aria-pressed=true]').length !== 1) fail('the dragged flight is not chosen');
  await drag(5, 120, 'touch');
  expect('argonaut tanker9 tanker starship gtank3 bm2', 'a flight dropped between a lander and its tankers goes before them');
  await drag(0, 52);
  expect('argonaut tanker9 tanker starship gtank3 bm2', 'a tap that trembles');
  if (spots(flights(), 'pole', flights()[0].id).free.join() !== '0,3,5') fail('the places for a flight are wrong');
  await named('Blank page');
  await press('[data-vehicle="starship"]', 0);
  await tap(flights()[0].id);
  const ship = flights()[1].id, now = () => flights().find((f) => f.id === ship);
  await tap(ship);
  if (page.querySelector('[data-flight][aria-pressed=true]').dataset.flight !== String(ship)) fail('a tapped flight is not marked');
  await named('More: On board');
  if (now().crew !== 1 || now().route.join() !== E.usualRoute('starship', true, 'pole').join()) fail('crew on board did not change the usual stops');
  await named('Less: On board');
  if (now().route.join() !== E.usualRoute('starship', false, 'pole').join()) fail('without crew the usual stops do not come back');
  await named('Remove last stop');
  await named('Add stop: Unload');
  if (now().route.at(-1) !== 'unload') fail('a stop was not added');
  await named('Fill with what waits');
  const cargo = E.cargo(app.c), full = E.flightLoad(now(), cargo);
  if (!(full > 0) || full > E.capacity('starship', 'pole') + 0.001) fail(`Fill loads ${full} t`);
  await named('Unload all');
  for (const q of cargo.groups) await named(`More ${q.name}`);
  if (Object.keys(now().cargo).length !== cargo.groups.length || !/too heavy/.test(page.querySelector('.flightcard').textContent)) fail('an overloaded flight is not marked');
  await named(`Less ${cargo.groups[0].name}`);
  if (now().cargo[cargo.groups[0].name]) fail('Less did not take the cargo off');
  app.update((c) => { c.design = E.emptyDesign(); });
  await settle();
  await named('Take it off the flights');
  if (Object.keys(now().cargo).some((name) => !E.cargo(app.c).by[name])) fail('cargo that the base no longer has is still loaded');
  agrees('after the base changed');
  app.update((c) => { c.site = 'mars'; c.days = 500; }); // flights planned for the Moon must still open
  await settle();
  agrees('Moon flights on Mars');
  await named('Remove flight');
  if (now() || flights().length) fail('Remove flight did not remove it and its tankers');
  await base(...bases[0]);
}
