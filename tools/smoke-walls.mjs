// Part of tools/smoke.mjs. Walls, doors and the doorways of connectors: their rules, Arrange all, the 3D picture, the design file, and the tools on the Interior screen.
import { readFileSync } from 'node:fs';
const setup = (sample, bases, orient, dia, len, extra = 1) => { const c = sample(...bases[0]); Object.assign(c.design, { orient, dia, len, extra, design: null }); return c; };
const own = (E, c, structure) => { const layout = structuredClone(E.editableLayout(c)), ids = layout.mods.map((m) => m.id); layout.links = layout.links.map(([a, b, t]) => ({ a: ids[a], b: ids[b], t })); layout.structure = structure(ids, layout); return { ...c, design: { ...c.design, design: layout } }; };

export async function walls({ E, fail, sample, bases }) {
  const { arrangeBase } = await import('../js/studio/arrange.js'), { problems } = await import('../js/studio/rooms.js'), { zones, inZone } = await import('../js/studio/ways.js'), { rectOf } = await import('../js/studio/sizes.js');
  const w = await import('../js/studio/walls.js'), { overlap, patch, around } = await import('../js/studio/polys.js'), { buildDeck } = await import('../js/three/interior.js'), { buildStack } = await import('../js/three/decks.js'), { insides } = await import('../js/three/section.js'), { changesIn } = await import('../js/opened.js');
  const doors = w.kindsOf('door').map((k) => k.id), text = JSON.stringify;
  if (doors.length !== 5 || w.kindsOf('wall').length !== 3) fail('there are not five doors and three walls');
  if (doors.filter((t) => E.STRUCTURE[t].seals).join() !== 'hatch') fail('only the hatch may hold pressure');

  // Shapes at an angle: a box beside a slanting wall is free, although the upright boxes round them overlap.
  const slant = patch({ x: -2, y: -2, ux: Math.SQRT1_2, uy: Math.SQRT1_2 }, 0, 5.6, -0.05, 0.05), wallish = { ...around(slant), poly: slant };
  if (overlap(wallish, { x: 1, y: -1, w: 1, h: 1 }) || !overlap(wallish, { x: 0.3, y: 0.3, w: 1, h: 1 })) fail('a slanting wall takes the wrong floor');

  // One rule after another, on a deck of a module that lies down, 6 m wide.
  const c = setup(sample, bases, 'lying', 6, 8), wall = { id: 'S1', t: 'panel', m: 'M1', dk: 0, x: 1, y: 2.58, x2: 1, y2: -2.58 }, door = { id: 'S2', t: 'hinged', m: 'M1', dk: 0, on: 'S1', at: 2.58, w: 0.9, h: 2, r: 0 };
  const said = (...list) => problems(own(E, c, () => list), [], list), expect = (list, id, words, what) => { const got = said(...list).get(id) || ''; if (words ? !got.includes(words) : got) fail(`${what}: "${got}"`); };
  expect([wall], 'S1', 'walkway', 'a wall right across without a door');
  expect([wall, door], 'S1', '', 'the same with a door in the walkway');
  expect([wall, door], 'S2', '', 'that door');
  expect([wall, { ...door, at: 0.5 }], 'S1', 'walkway', 'a door beside the walkway');
  expect([{ ...wall, x2: 9 }], 'S1', 'fit', 'a wall through the hull');
  expect([wall, door, { ...door, id: 'S3', at: 3 }], 'S3', 'another door', 'two doors in one place');
  expect([wall, { ...door, t: 'sliding', at: 0.5 }], 'S2', 'slide', 'a sliding door at the end of its wall');
  expect([wall, { ...door, t: 'sliding', at: 0.5, r: 1 }], 'S2', '', 'the same, sliding the other way');
  expect([wall, door, { ...wall, id: 'S3', x: 1.5, y: 0.2, x2: 1.5, y2: 1.5 }], 'S2', 'in front', 'a wall before a door');
  expect([wall, door, { id: 'S3', t: 'ladder', m: 'M1', dk: 0, x: 1, y: -1.5, r: 0, w: 1.52, h: 1.02 }], 'S1', 'way between decks', 'a wall through a ladder');
  expect([wall, door, { id: 'S3', t: 'ladder', m: 'M1', dk: 0, x: 1, y: -1.5, r: 0, w: 1.52, h: 1.02 }], 'S3', 'wall', 'a ladder in a wall');
  expect([wall, door, { ...wall, id: 'S3' }], 'S3', 'another wall', 'a wall on a wall');
  const item = (x, y) => problems(own(E, c, () => [wall, door]), [{ id: 'U1', t: 'co2', m: 'M1', dk: 0, x, y, r: 0 }], [wall, door]).get('U1') || '';
  if (!item(1, -2).includes('wall') || !item(1.8, 0).includes('door') || item(3, -2)) fail(`items at a wall: "${item(1, -2)}", at a door: "${item(1.8, 0)}", far away: "${item(3, -2)}"`);

  // A connector's doorway lies on the hull, faces inwards, and follows the angle of its module.
  for (const [orient, turn] of [['lying', 0], ['lying', 90], ['standing', 30]]) {
    const base = own(E, setup(sample, bases, orient, 6, 10), (ids, layout) => { layout.mods[0].a = turn; return []; }), layout = E.layout(base), floor = E.floorOf(layout.mods[0]), [gate] = w.gatesOf(layout, layout.mods[0]);
    if (!gate) { fail(`no doorway in ${orient} at ${turn}`); continue; }
    const edge = floor.round ? Math.abs(Math.hypot(gate.x, gate.y) - floor.r) : Math.min(Math.abs(Math.abs(gate.x) - floor.L / 2), Math.abs(Math.abs(gate.y) - floor.W / 2)), inward = -(gate.x * -gate.uy + gate.y * gate.ux);
    if (edge > 0.01 || inward < 0.5) fail(`the doorway of ${orient} at ${turn} is ${edge} m from the hull and faces ${inward}`);
  }

  // Moving: ends go to the hull; a wall on a round deck goes on touching it; a door keeps its place on a wall that gets longer.
  const round = { round: true, r: 2.8, L: 5.6, W: 5.6 }, chord = { t: 'panel', x: 1, y: Math.sqrt(2.8 ** 2 - 1), x2: 1, y2: -Math.sqrt(2.8 ** 2 - 1) }, shifted = w.movedWall(round, chord, 1, 0);
  if (Math.abs(shifted.x - 2) > 0.01 || Math.abs(Math.hypot(shifted.x, shifted.y) - 2.8) > 0.01 || Math.abs(Math.hypot(shifted.x2, shifted.y2) - 2.8) > 0.01) fail(`a wall on a round deck moved to ${text(shifted)}`);
  if (w.endAt({ round: false, L: 7, W: 5.2 }, [], [1.04, 2.42]).join() !== '1,2.6') fail('an end near the hull does not go to it');
  if (w.endAt({ round: false, L: 7, W: 5.2 }, [], [1.1, -1], [1, 2.6]).join() !== '1,-1') fail('a line that is nearly straight does not get straight');
  const longer = w.withPart([wall, door], { ...wall, y: 2, x2: 1 });
  if (Math.abs(longer[1].at - 2) > 0.001) fail(`the door moved with the start of its wall to ${longer[1].at}`);

  // Arrange all keeps every wall, door and way up, and leaves no item in one.
  for (const [orient, len, structure] of [
    ['lying', 8, (m) => [{ ...wall, m }, { ...door, m }, { id: 'S3', t: 'spiral', m, dk: 0, x: -2, y: 0, r: 0, w: 1.4, h: 1.4 }].slice(0, 2)],
    ['lying', 10, (m) => [{ ...wall, m, dk: 1, x: -1, x2: -1 }, { ...door, m, dk: 1, t: 'curtain' }, { ...wall, id: 'S3', t: 'waterwall', m, x: 1.5, y: 0.9, x2: 4, y2: 0.9 }, { ...door, id: 'S4', t: 'zip', m, on: 'S3', at: 1 }, { id: 'S5', t: 'ladder', m, dk: 0, x: 3, y: -1, r: 0, w: 1.52, h: 1.02 }, { id: 'S6', t: 'hatch', m, link: 'M2', w: 1.02, h: 1.52, r: 0 }]],
    ['standing', 10, (m) => [{ ...wall, t: 'fabric', m, x: 1, y: 2.6, x2: 1, y2: -2.6 }, { ...door, m, at: 2.6, t: 'curtain' }, { ...wall, id: 'S3', m, dk: 2, x: -2.6, y: -1, x2: 2.6, y2: -1 }, { ...door, id: 'S4', m, dk: 2, on: 'S3', t: 'sliding' }, { id: 'S5', t: 'hatch', m, link: 'M2', w: 1.02, h: 1.52, r: 0 }]]
  ]) {
    const base = own(E, setup(sample, bases, orient, 6, len), (ids) => structure(ids[0])), before = E.layout(base).structure, { items, structure: after } = arrangeBase(base), layout = { ...E.layout(base), items, structure: after }, name = `${orient} ${len} m`;
    if (text(after.slice(0, before.length)) !== text(before)) fail(`${name}: Arrange all changes a wall, a door or a way up`);
    const found = problems({ ...base, design: { ...base.design, design: { ...base.design.design, items, structure: after } } }), taken = zones(layout);
    if (found.size) fail(`${name}: red after Arrange all: ${[...found].join(' ')}`);
    if (items.length < 10 || items.some((i) => inZone(taken, i, rectOf(i)))) fail(`${name}: an item stands in a wall or a door, or there are only ${items.length}`);
    // In 3D every wall and door is there, doors open, and dragging draws them again.
    const mod = layout.mods[0], floor = E.floorOf(mod), gates = w.gatesOf(layout, mod), mine = after.filter((p) => p.m === mod.id && (w.isWall(p) || w.isDoor(p))), ways = after.filter((p) => p.m === mod.id && !mine.includes(p)), stack = buildStack({ mod, floor, items: [], ways, gates, built: mine, open: new Set() }, true);
    if (mine.some((p) => stack.group.children.filter((x) => x.userData.key === p.id).length !== 1)) fail(`${name}: All decks does not show every wall and door once`);
    stack.rebuild(after);
    if (mine.some((p) => stack.group.children.filter((x) => x.userData.key === p.id).length !== 1)) fail(`${name}: a drag loses a wall or a door`);
    const kit = insides({ ...base, design: { ...base.design, design: { ...base.design.design, structure: after } } });
    if (kit.gates.length < 2 || !kit.structure.includes(kit.structure.find((p) => w.isWall(p)))) fail(`${name}: the section cut does not get the walls`);
  }
  const mod = E.layout(c).mods[0], floor = E.floorOf(mod);
  for (const t of doors) for (const r of [0, 1, 2, 3]) {
    const one = { ...door, t, r }, deck = buildDeck({ mod, dk: 0, floor, items: [], built: [wall, one], gates: [], open: new Set() }, true), node = deck.group.children.find((x) => x.userData.key === 'S2');
    const shape = () => { node.updateWorldMatrix(true, true); let sum = ''; node.traverse((x) => { sum += x.matrixWorld.elements.map((v) => v.toFixed(2)).join(); }); return sum; }, shut = shape();
    node.userData.swing(1);
    if (shape() === shut) fail(`${t} does not open in 3D`);
    node.userData.swing(0);
    if (shape() !== shut) fail(`${t} does not close again`);
  }

  // What an opened file says about things that cannot be.
  const good = own(E, c, () => [wall, door]), file = JSON.parse(text(E.saveData(good, '', '')));
  file.b.design.structure.push({ ...door, id: 'S3', on: 'S99' }, { ...wall, id: 'S4', x: 1, y: 0, x2: 1.1, y2: 0 }, { ...door, id: 'S5', at: 99 });
  const got = E.openData(file), list = changesIn(file, { ...got, name: '', note: '' }).map((x) => x.what).filter((x) => x !== 'Name');
  if (got.design.design.structure.length !== 3 || list.length !== 3 || !list.some((x) => x.startsWith('Wall 4')) || !list.some((x) => /^Door 5.*place on its wall/.test(x))) fail(`an opened file names these changes: ${list}`);
  if (!readFileSync(new URL('../js/frame/keys.js', import.meta.url), 'utf8').includes("'Draw a wall', 'w'")) fail('the key W is not on the list of keys');
}

// On the Interior screen, in M1 of a base with two modules.
export async function wallTools({ page, app, E, fail, settle, window, sample, bases }) {
  const list = () => E.layout(app.c).structure, last = () => list()[list().length - 1], click = async (selector) => { const x = page.querySelector(selector); if (!x) return fail(`nothing at ${selector}`); x.click(); return settle(); };
  const key = async (name, target = document.body, more = {}) => { target.dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more })); await settle(); }, chosen = () => page.querySelector('.floor [aria-pressed=true]') || document.body, ghost = () => page.querySelector('.part.ghost') || document.body;
  const pick = async (label, value) => { const field = page.querySelector(`.panel-right select[aria-label="${label}"]`); if (!field) return fail(`no menu "${label}"`); field.value = value; field.dispatchEvent(new window.Event('change')); return settle(); }, words = () => page.querySelector('.panel-right').textContent, undo = () => click('button[aria-label=Undo]');
  const start = async (...size) => { app.update((c) => Object.assign(c, setup(sample, bases, ...size))); await settle(); const menu = page.querySelector('.splitbar select'); menu.value = 'M1'; menu.dispatchEvent(new window.Event('change')); await settle(); };
  for (const size of [['lying', 6, 8], ['standing', 6, 10]]) {
    await start(...size);
    await key('w');
    if (!page.querySelector('[data-does=wall].on') || ghost() === document.body) { fail('the key W does not take a wall in the hand'); return; }
    await key('Enter', ghost());
    await key('Enter', ghost());
    if (list().length !== 1 || last().t !== 'panel') { fail('Enter twice does not draw a wall'); return; }
    if (!words().includes('walkway') || !page.querySelector('.ring.bad')) fail('a wall that closes the walkway is not red');
    const wall = JSON.stringify(last());
    await key('ArrowRight', chosen());
    if (Math.abs(last().x - JSON.parse(wall).x) < 0.05) fail('the arrow keys do not move the wall');
    await key('ArrowLeft', chosen(), { shiftKey: true });
    const long = (p) => Math.hypot(p.x2 - p.x, p.y2 - p.y);
    if (long(last()) > long(JSON.parse(wall)) - 0.05) fail('Shift and an arrow do not make the wall shorter');
    await undo();
    await pick('Type', 'waterwall');
    if (last().t !== 'waterwall' || !/drinking water/.test(words()) || !words().includes('estimate')) fail('a water wall does not say what it is');
    await key('d');
    await key('Enter', ghost());
    if (list().length !== 2 || !last().on) { fail('the keys D and Enter do not set a door'); return; }
    for (const t of ['sliding', 'hatch', 'zip', 'curtain', 'hinged']) {
      await pick('Type', t);
      const holds = page.querySelector('.panel-right .figures').textContent;
      if (last().t !== t || /Holds pressure(yes|no)/.exec(holds)?.[1] !== (t === 'hatch' ? 'yes' : 'no')) fail(`${t} does not say whether it holds pressure`);
      if (t === 'hatch' && !page.querySelector('.panel-right .figures .tag').textContent.includes('published')) fail('the size of the hatch is not tagged published');
    }
    const { r } = last();
    await key('r', chosen());
    if (last().r === r) fail('R does not turn the door');
    const saved = JSON.stringify(app.c.design);
    await key('o');
    if (page.querySelector('[data-do=swing]').textContent !== 'Close it' || JSON.stringify(app.c.design) !== saved) fail('O does not open the door, or changes the design');
    app.open(JSON.parse(JSON.stringify(app.save())));
    await settle();
    const plain = (text) => JSON.stringify(JSON.parse(text).design.structure.map((p) => Object.entries(p).sort()));
    if (plain(JSON.stringify(app.c.design)) !== plain(saved)) fail('the design file does not keep the wall and its door');
    // The doorway at the connector.
    if (page.querySelector('[aria-label="Clear the choice"]')) await click('[aria-label="Clear the choice"]');
    await pick('Door to M2', 'hatch');
    if (last().link !== 'M2' || !words().includes('shut off M1')) fail('the doorway of the connector gets no hatch');
    await click('.panel-right .danger');
    if (list().some((p) => p.link)) fail('the hatch of the connector stays');
    await undo();
    if (!list().some((p) => p.link)) fail('Undo does not bring the hatch back');
    // Without its wall there is no door.
    if (page.querySelector('[aria-label="Clear the choice"]')) await click('[aria-label="Clear the choice"]');
    await click('[data-built]');
    await key('Delete', chosen());
    if (list().some((p) => !p.link)) fail('the door stays when its wall is deleted');
    await undo();
    if (list().length !== 3) fail('Undo does not bring the wall and its door back');
    app.update((c) => { c.design.design.links = []; });
    await settle();
    if (list().some((p) => p.link)) fail('the door of a connector stays without the connector');
  }
  await key('w');
  await key('Escape');
  if (page.querySelector('.part.ghost')) fail('Esc does not put the wall away');
}
