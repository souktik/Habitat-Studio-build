// Part of tools/smoke.mjs. Ways between decks (ladder, stair, elevator): their openings, Arrange all, the tools on the Interior screen, and the design file.
const setup = (sample, bases, orient, dia, len, kind = 0) => { const c = sample(...bases[kind]); Object.assign(c.design, { orient, dia, len, design: null }); return c; };

// Without the screen: openings in 3D, ladders by Arrange all, mass, and what an opened file says.
export async function ways({ E, fail, sample, bases }) {
  const { arrangeBase } = await import('../js/studio/arrange.js'), { problems } = await import('../js/studio/rooms.js'), { openingOf, reaches, wayFaults, zones, inZone } = await import('../js/studio/ways.js');
  const { rectOf } = await import('../js/studio/sizes.js'), { buildDeck } = await import('../js/three/interior.js'), { buildStack } = await import('../js/three/decks.js'), { plate } = await import('../js/three/plate.js'), { insides } = await import('../js/three/section.js');
  const { changesIn } = await import('../js/opened.js'), { Raycaster, Vector3 } = await import('three');
  const area = (floor, holes) => { const g = plate(floor, holes, -0.1, 0), p = g.attributes.position, n = g.attributes.normal; let sum = 0; for (let i = 0; i < p.count; i += 3) { if (n.getY(i) < 0.9) continue; const [a, b, c] = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(p, i + k)); sum += b.sub(a).cross(c.sub(a)).length() / 2; } return sum; };
  const near = (got, want, what) => { if (Math.abs(got - want) > want * 0.01) fail(`${what} is ${got.toFixed(2)} m², not ${want.toFixed(2)}`); };
  near(area({ w: 8, h: 5 }, [{ x: 1, y: 1, w: 1.5, h: 1 }]), 38.5, 'a floor with an opening');
  near(area({ w: 8, h: 5 }, [{ x: 1, y: 1, w: 1, h: 1 }, { x: 1.5, y: 1, w: 1, h: 1 }, { x: 4, y: 0, w: 1, h: 1 }]), 38, 'a floor with openings that overlap or reach over the edge');
  near(area({ w: 6, round: true }, [{ x: 0.5, y: 1, w: 1.8, h: 1.8, round: true }]), Math.PI * (9 - 0.81), 'a round floor with a round opening');

  const down = (group, x, y, from, far) => { group.updateMatrixWorld(true); return new Raycaster(new Vector3(x, from, -y), new Vector3(0, -1, 0), 0, far).intersectObject(group, true).length > 0; };
  for (const [orient, dia, len] of [['lying', 6, 8], ['lying', 5.5, 7], ['standing', 6, 10], ['standing', 4, 5.4], ['lying', 4.5, 8]]) {
    const c = setup(sample, bases, orient, dia, len), { items, structure } = arrangeBase(c), layout = { ...E.layout(c), items, structure }, name = `${orient} ${dia} × ${len}`;
    layout.mods.forEach((m) => { const floor = E.floorOf(m); for (let dk = 0; dk + 1 < floor.decks; dk += 1) if (!structure.some((p) => p.m === m.id && p.t === 'ladder' && p.dk === dk)) fail(`${name}: no ladder in ${m.id} from deck ${dk + 1}`); });
    if (wayFaults(layout).size || problems(c, items, structure).size) fail(`${name}: Arrange all leaves red outlines (${[...problems(c, items, structure)].join(' ')})`);
    const kept = zones(layout);
    if (items.some((i) => inZone(kept, i, rectOf(i)))) fail(`${name}: an item stands in a way up`);
    if (orient === 'lying' && dia === 4.5 && structure.length) fail(`${name}: a ladder in a module with one deck`);
    for (const p of structure) {
      const mod = layout.mods.find((m) => m.id === p.m), floor = E.floorOf(mod), hole = openingOf(p), on = (dk) => ({ mod, dk, floor, items: [], ways: structure.filter((q) => q.m === mod.id && reaches(q, dk, floor.decks)) });
      const upper = buildDeck({ ...on(p.dk + 1), stacked: true }), lower = buildDeck({ ...on(p.dk), stacked: true }), spot = [hole.x, hole.y - 0.05];
      if (down(upper.group, ...spot, 0.04, 0.5)) fail(`${name}: no opening above ${p.id}`);
      if (p.dk === 0 && !down(lower.group, ...spot, 0.04, 0.5)) fail(`${name}: an opening below the first deck`);
      if (![upper, lower].every((d) => d.group.children.some((x) => x.userData.key === p.id) && d.labels.some((l) => /^Ladder (up|down)$/.test(l.text)))) fail(`${name}: ${p.id} is not on both decks in 3D`);
      const moved = upper.move(p.id, p.x + 0.5, p.y, { w: hole.w, h: hole.h });
      if (!moved || down(upper.group, p.x + 0.5, p.y - 0.05, 0.04, 0.5)) fail(`${name}: the opening does not follow a dragged way`);
      const stack = buildStack({ mod, floor, items: items.filter((i) => i.m === mod.id), ways: structure.filter((q) => q.m === mod.id) }, true);
      if (stack.labels.length !== floor.decks || stack.group.children.filter((x) => x.userData.key === p.id).length !== 2) fail(`${name}: All decks does not show every deck and way`);
      if (Math.abs(stack.extent.max.y - (floor.decks - 1) * E.deckStep(mod) - 2.1) > 0.01) fail(`${name}: the decks are not at their height`);
    }
  }

  // One elevator through three decks, and its mass; then a file with things that cannot be.
  const c = setup(sample, bases, 'standing', 6, 10), layout = structuredClone(E.editableLayout(c)), m = layout.mods[0].id, bare = E.mass({ ...c, design: { ...c.design, design: layout } }).total;
  layout.structure = [{ id: 'S1', t: 'lift', m, dk: 0, to: 2, x: 0, y: 0, r: 0, w: 1.52, h: 1.02 }];
  const full = { ...c, design: { ...c.design, design: layout } }, heavier = E.mass(full).total - bare;
  if (!(heavier > 0.05 && heavier < 5)) fail(`an elevator changes the mass by ${heavier} t`);
  if (!JSON.stringify(E.cargo(full)).includes('Interior structure')) fail('the interior structure is not cargo');
  if (insides(full).key === insides({ ...c, design: { ...c.design, design: { ...layout, structure: [] } } }).key) fail('the section cut does not see a new elevator');
  const file = JSON.parse(JSON.stringify(E.saveData(full, '', '')));
  file.b.design.structure = [{ ...layout.structure[0], w: 99 }, { t: 'rope', m }, { ...layout.structure[0], m: 'M99' }];
  const got = E.openData(file), said = got && changesIn(file, { ...got, name: '', note: '' }).map((x) => x.what);
  if (!said || said.filter((x) => x.startsWith('Way between decks')).length !== 3) fail(`an opened file names these changes: ${said}`);
}

// On the Interior screen, with an M1 that has two decks, then three, then one.
export async function wayTools({ page, app, E, fail, settle, window, sample, bases }) {
  const list = () => E.layout(app.c).structure, last = () => list()[list().length - 1], click = async (selector) => { const x = page.querySelector(selector); if (!x) return fail(`nothing at ${selector}`); x.click(); return settle(); };
  const key = async (name, target = document.body) => { target.dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); await settle(); }, chosen = () => page.querySelector('.floor [aria-pressed=true]') || document.body;
  const undo = () => click('button[aria-label=Undo]');
  const start = async (...size) => { app.update((c) => Object.assign(c, setup(sample, bases, ...size))); await settle(); };
  await start('lying', 6, 8);
  for (const [letter, does, t] of [['l', 'ladder', 'ladder'], ['t', 'stair', 'stair'], ['e', 'lift', 'lift']]) {
    const before = list().length;
    await key(letter);
    if (!page.querySelector('.way.ghost') || !page.querySelector(`[data-does=${does}].on`)) { fail(`the key ${letter} does not take a ${t} in the hand`); continue; }
    await key('Enter', page.querySelector('.way.ghost'));
    if (list().length !== before + 1 || last().t !== t || !/^S\d+$/.test(last().id)) { fail(`Enter does not place the ${t}`); continue; }
    const at = JSON.stringify(last());
    await key('ArrowRight', chosen());
    if (Math.abs(last().x - JSON.parse(at).x) < 0.05) fail(`the arrow keys do not move the ${t}`);
    const { r } = last();
    await key('r', chosen());
    if (last().r === r) fail(`R does not turn the ${t}`);
    if (!/estimate|published/.test(page.querySelector('.panel-right').textContent)) fail(`the ${t} has no source tag`);
    await key('Delete', chosen());
    if (list().length !== before) fail(`Delete does not remove the ${t}`);
    await undo();
    if (list().length !== before + 1) fail(`Undo does not bring the ${t} back`);
    for (let i = 0; i < 3; i += 1) await undo();
    if (list().length !== before) fail(`Undo does not take the ${t} away`);
  }
  await key('l');
  await key('Escape');
  if (page.querySelector('.way.ghost') || list().length) fail('Esc does not put the ladder away');
  await click('[data-does=ladder]');
  await key('Enter', page.querySelector('.way.ghost'));
  for (let dk = 0; dk < 2; dk += 1) { page.querySelectorAll('.splitbar .choice button')[dk].click(); await settle(); if (!page.querySelector('.floor .way')) fail(`the ladder is not on the plan of deck ${dk + 1}`); }
  const plain = () => JSON.stringify(list().map((p) => Object.entries(p).sort())), saved = plain();
  app.open(JSON.parse(JSON.stringify(app.save())));
  await settle();
  if (plain() !== saved) fail('the design file does not keep the ladder');
  await key('a');
  if (!page.querySelector('.onpicture [aria-pressed=true]')?.textContent.includes('All decks')) fail('the key A does not show all decks');
  await key('a');

  await start('lying', 4.5, 8);
  await click('[data-does=ladder]');
  const why = page.querySelector('.panel-right').textContent;
  if (page.querySelector('.way.ghost') || !why.includes('one deck') || !why.includes('5.5 m') || !why.includes('5.4 m')) fail('a module with one deck does not say how to get two');
  await start('lying', 6, 8);
}
