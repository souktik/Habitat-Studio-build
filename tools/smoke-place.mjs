// Part of tools/smoke.mjs. Library parts in the base: every one gets a place, can be moved, turned and removed, and is where it was after saving. No sum may change.
export async function placing({ app, E, fail, sample, bases }) {
  const place = await import('../js/library/place.js'), { fittings, footprint, isUnit, onDecks, unitsOf } = await import('../js/library/units.js'), { problems } = await import('../js/studio/rooms.js');
  const { buildBase, needed } = await import('../js/three/base.js'), { filmPlan } = await import('../js/three/film-plan.js'), { removeModule } = await import('../js/studio/edit.js'), { scheduleCsv } = await import('../js/studio/schedule.js');
  const { corners, crosses } = await import('../js/studio/shapes.js'), { MeshBasicMaterial } = await import('three');
  const parts = E.LIBRARY.tech.filter((t) => !['module', 'inflatable', 'origami', 'airlock'].includes(t.kind)), reopen = () => app.open(JSON.parse(JSON.stringify(app.save()))), kit = () => JSON.stringify(E.layout(app.c).kit);
  const sums = (c) => JSON.stringify([E.mass(c), E.buildSteps(c), E.layoutScore(c), E.cargo(c).total, E.simulate(c)]);
  app.update((c) => { Object.assign(c, sample(...bases[0])); Object.assign(c.design, { extra: 3, design: null }); });

  parts.forEach((t) => place.addUnits(app, t.id, 1));
  const units = unitsOf(app.c), { items, lost } = onDecks(E.layout(app.c)), outside = E.outsideItems(app.c).filter((e) => e.part);
  if (new Set(units.map((u) => u.id)).size !== parts.length) fail('not every library part is in the base');
  if (lost.length || items.length + outside.length !== units.length) fail(`${lost.length} parts found no deck, and ${items.length + outside.length} of ${units.length} have a place`);
  if (problems(app.c).size) fail(`parts were put where they do not fit: ${[...problems(app.c)].join(' ')}`);
  const boxes = [...E.layout(app.c).mods.map((m) => corners(m)), ...outside.map((e) => { const { w, h } = footprint(e.part, e.each); return corners({ o: 'lying', x: e.x, y: e.y, a: e.a, len: w, d: h }); })];
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => { if (i >= E.layout(app.c).mods.length && crosses(a, b)) fail('two parts stand in each other'); }));
  if (JSON.stringify(outside).includes('null')) fail('a part outside has no place');

  // Places change nothing that is worked out.
  const bare = structuredClone(app.c);
  bare.design.design.kit.forEach((k) => { delete k.at; });
  if (sums(bare) !== sums(app.c)) fail('the place of a part changes a sum');
  const landers = structuredClone(app.c);
  landers.design.design.kit = landers.design.design.kit.filter((k) => E.LIBRARY.tech.find((t) => t.id === k.id).cats[0] !== 'lander');
  if (sums(landers) !== sums(app.c)) fail('a parked lander changes a sum');

  // Move and turn each one; the design file keeps it to the centimetre.
  for (const e of outside) { place.moveUnit(app, e.key, e.x + 1.5, e.y - 0.5); place.turnTo(app, e.key, -30); const now = E.outsideItems(app.c).find((x) => x.key === e.key); if (now.x !== e.x + 1.5 || now.y !== e.y - 0.5 || now.a !== 330) fail(`${e.part} did not move and turn`); }
  for (const i of items) { place.moveUnit(app, i.id, 999, 0); place.turnOnDeck(app, i.id); }
  if (onDecks(E.layout(app.c)).items.some((i) => Math.abs(i.x) > 20 || problems(app.c, [i]).has(i.id) && /fit/.test(problems(app.c, [i]).get(i.id)))) fail('a part went through the wall');
  const was = kit(), mass = E.mass(app.c).total;
  if (!reopen() || kit() !== was || E.mass(app.c).total !== mass) fail('the design file loses the places');

  // In 3D and in the film.
  const { group } = buildBase(app.c, true, new MeshBasicMaterial()), keys = group.children.map((x) => x.userData.key);
  if (outside.some((e) => !keys.includes(e.key))) fail('a part is missing in the 3D picture');
  if (!needed(app.c).includes('library/hls') || needed(app.c).some((x) => /undefined|library$/.test(x))) fail('the 3D picture does not ask for the right models');
  const film = filmPlan(app.c, ''), steps = group.children.filter((x) => isUnit(x.userData.key)).map((x) => x.userData.step);
  if (steps.some((step) => !film.parts[step])) fail('a part never comes into the film');
  if (fittings(app.c).items.filter((i) => i.part).length !== items.length) fail('the look inside leaves out parts');
  if (!scheduleCsv(app.c).includes('Oxygen generator')) fail('the room schedule leaves out parts');

  // One piece less, a whole set less, a module less.
  const count = (id) => unitsOf(app.c).filter((u) => u.id === id).length;
  place.addUnits(app, 'nors', 3);
  const third = JSON.stringify(unitsOf(app.c).find((u) => u.key === 'lib-nors-2').at);
  place.removeUnit(app, 'lib-nors-1');
  if (count('nors') !== 3 || JSON.stringify(unitsOf(app.c).find((u) => u.key === 'lib-nors-1').at) !== third) fail('removing one piece moved another');
  place.removeUnit(app, 'lib-acls-1');
  if (count('acls')) fail('a set that counts once was not removed as a whole');
  const { at: { m } } = unitsOf(app.c).find((u) => u.deck);
  removeModule(app, m);
  if (!onDecks(E.layout(app.c)).lost.length || onDecks(E.layout(app.c)).items.some((i) => i.m === m)) fail('parts stay on the deck of a removed module');
  const [{ key }] = onDecks(E.layout(app.c)).lost, [mod] = E.layout(app.c).mods.filter((x) => E.floorOf(x).decks);
  place.putOnDeck(app, key, mod.id, 0);
  if (onDecks(E.layout(app.c)).items.find((i) => i.id === key)?.m !== mod.id) fail('a part cannot be placed by hand');

  // A design from before: no places, and the first outside part under its old key. Food was outside then, so it takes a number too.
  const old = JSON.parse(JSON.stringify(app.save()));
  Object.assign(old.b.design, { kit: [{ id: 'food', n: 1 }, { id: 'cruiser', n: 2 }, { id: 'acls', n: 1 }], pos: { kit1: [33, -44], lander: [50, 50] } });
  if (!app.open(old)) fail('an old design does not open');
  const [first, second] = E.outsideItems(app.c).filter((e) => e.part);
  if (first.x !== 33 || first.y !== -44 || !second || (second.x === 33 && second.y === -44)) fail('an old design loses the place of a part');
  if (count('food') !== 1 || onDecks(E.layout(app.c)).lost.length || Object.keys(app.c.design.design.pos).join() !== 'lander') fail('an old design is not brought up to date');
  const settled = kit();
  if (!reopen() || kit() !== settled) fail('parts move when a design is opened again');

  // Wrong places in a file do no harm.
  for (const at of [[null], ['x'], [[1]], [{ m: 'M99', dk: 0, x: 0, y: 0 }], [[1e9, NaN, 'a']], 7, {}]) {
    const bad = JSON.parse(JSON.stringify(app.save()));
    bad.b.design.kit = [{ id: 'cruiser', n: 1, at }, { id: 'acls', n: 1, at }];
    if (!app.open(bad)) fail('a design with a wrong place does not open');
    if (E.outsideItems(app.c).some((e) => ![e.x, e.y].every((v) => Math.abs(v) <= 300))) fail(`a wrong place gets through: ${JSON.stringify(at)}`);
    buildBase(app.c, true, new MeshBasicMaterial());
  }
  app.update((c) => { Object.assign(c, sample(...bases[0])); });
}
