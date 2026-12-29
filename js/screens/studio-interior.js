// Build > Interior: one deck as a floor plan and in 3D, side by side. Add, move, turn and arrange what stands on it, and join it to the decks above and below.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { button, choice, select } from '../frame/controls.js';
import { showInspector, workspace } from '../frame/workspace.js';
import { download, fileName } from '../export/files.js';
import { makeWay, moveUnit, putOnDeck, removeUnit, turnOnDeck } from '../library/place.js';
import { isUnit, nameOf, find, onDecks } from '../library/units.js';
import { stageBox, stageFailed } from '../stage-box.js';
import { moveKeys, moveTools, saveTool, tool } from '../studio/base-view.js';
import { arrangeBase } from '../studio/arrange.js';
import { ON_DECK, addMark, cad, measured } from '../studio/cad.js';
import { chosen, letGo, moduleName, redraw, take } from '../studio/chosen.js';
import { deckInspector } from '../studio/deck-inspector.js';
import { NEW, floorPlan } from '../studio/floor-svg.js';
import { openFix } from '../studio/fixes.js';
import * as rooms from '../studio/rooms.js';
import { scheduleCsv } from '../studio/schedule.js';
import { emptyBase } from '../studio/start.js';
import * as walls from '../studio/walls-edit.js';
import { isWindow } from '../studio/windows.js';
import { gatesOf, isDoor, isWall, lengthOf } from '../studio/walls.js';
import * as ways from '../studio/ways-edit.js';
import { TWO_DECKS, bestSpot, facing, isPart, isWay, lostParts, reaches } from '../studio/ways.js';

// Kept while the page is open. mod and dk: the deck on show. sel: the chosen item or part of the structure. adding: the kind of way, wall or door in the hand (a key of E.STRUCTURE), or null. usual: the kinds of wall and door that were taken last. all: the 3D picture shows every deck. note: the result of the last button, for that design only.
const ui = { mod: null, dk: 0, sel: null, adding: null, usual: { wall: 'panel', door: 'hinged', window: 'round' }, all: false, focus: null, note: null, noteFor: null };
const say = (note) => { ui.note = note; ui.noteFor = null; };

function arrange(app) {
  const { items, structure, left } = arrangeBase(app.c);
  ui.sel = ui.adding = null;
  // If next to nothing landed on the deck on show, go to the fullest one, so that the result can be seen.
  const on = (m, dk) => items.filter((i) => i.m === m && i.dk === dk).length, full = items.reduce((best, i) => (on(i.m, i.dk) > on(best.m, best.dk) ? i : best), items[0]);
  if (full && on(ui.mod, ui.dk) < 3) Object.assign(ui, { mod: full.m, dk: full.dk });
  say(left.length ? { ok: false, text: `No room left for ${[...new Set(left)].join(', ').toLowerCase().replace(/ in m(?=\d)/g, ' in M')}. Add a module, make one bigger, or make an area smaller.` } : { ok: true, text: 'Everything on the list is placed.' });
  rooms.arrangeAll(app, items, (layout) => { layout.structure = structure; makeWay(layout); });
}

// Which module and deck, its size, and Arrange all.
function bar(app, layout, things, { mod, dk, floor }, show) {
  const { decks, round, L, W } = floor, all = Array.from({ length: decks }, (_, k) => [k, `Deck ${k + 1}`]);
  const pick = decks > 4 ? select('Deck', all, dk, (k) => show(mod.id, +k)) : choice('Deck', all, dk, (k) => show(mod.id, k));
  return h('div', { class: 'splitbar' }, select('Module and its number of items', layout.mods.map((m) => [m.id, `${m.id} ${moduleName(m)} (${things.filter((i) => i.m === m.id).length})`]), mod.id, (id) => show(id, 0)), decks > 1 && pick,
    decks > 0 && h('span', { class: 'muted' }, round ? `${L.toFixed(1)} m across` : `${L.toFixed(1)} × ${W.toFixed(1)} m`), h('span', { class: 'push' }), button('Arrange all', () => arrange(app), { sign: 'layout-grid', title: 'Fills every deck of the base, replaces the items that are there, and adds a ladder where nothing joins two decks. Undo brings it back.' }));
}

const emptyDeck = (app) => h('div', { class: 'glass empty' }, h('h2', null, 'This deck is empty'), h('p', { class: 'muted' }, 'Arrange all places everything the crew needs, on every deck. Or add items one by one from the Inspector.'),
  h('div', { class: 'btns' }, button('Arrange all', () => arrange(app), { main: true, sign: 'layout-grid' })));

export function render(root, app) {
  const layout = E.layout(app.c), { mods, items } = layout;
  if (!mods.length) {
    const space = workspace(root, { view: h('div', { class: 'fill' }), over: emptyBase(app), refit() {} });
    space.fit();
    return space.stop;
  }
  if (chosen.deck) Object.assign(ui, { mod: chosen.deck.m, dk: chosen.deck.dk, sel: chosen.deck.key });
  chosen.deck = null;
  const parts = onDecks(layout), all = [...items, ...parts.items];
  const mod = mods.find((m) => m.id === ui.mod) || mods.find((m) => E.floorOf(m).decks > 0) || mods[0], floor = E.floorOf(mod), wrong = rooms.problems(app.c);
  ui.mod = mod.id;
  ui.dk = Math.max(0, Math.min(ui.dk, floor.decks - 1));
  const { dk } = ui, deck = { mod, floor, dk, items: all.filter((i) => i.m === mod.id && i.dk === dk), ways: layout.structure.filter((p) => p.m === mod.id && reaches(p, dk, floor.decks)), open: cad.open };
  // Walls and doors of the whole module, and those of this deck.
  const allGates = gatesOf(layout, mod), onDeck = (p, k) => (p.link ? allGates.some((g) => g.link === p.link && g.dk === k) : p.dk === k), allBuilt = layout.structure.filter((p) => !isWay(p) && p.m === mod.id);
  Object.assign(deck, { gates: allGates.filter((g) => g.dk === dk), built: allBuilt.filter((p) => onDeck(p, dk)) });
  const part = [...deck.ways, ...deck.built].find((p) => p.id === ui.sel), gate = deck.gates.find((g) => (part ? g.link === part.link : g.id === ui.sel)), sel = part || gate ? { id: ui.sel, built: { part: part || null, gate } } : deck.items.find((i) => i.id === ui.sel);
  [...cad.open].filter((id) => !layout.structure.some((p) => p.id === id && isDoor(p))).forEach((id) => cad.open.delete(id)); // a new part may get the name of one that is gone
  if (floor.decks < 2) { if (ui.adding && isWay({ t: ui.adding })) ui.adding = null; ui.all = false; }
  if (!floor.decks) ui.adding = null;
  if (!sel) ui.sel = null;
  if (ui.noteFor === null) ui.noteFor = app.c.design;
  if (ui.noteFor !== app.c.design) ui.note = null;

  const moved = (id, act) => { ui.sel = id; say(null); act(); }, remove = (gone) => { ui.sel = null; say(null); rooms.removeItems(app, gone); }, lost = [...rooms.lostItems(layout), ...lostParts(layout)];
  const partOf = (id) => layout.structure.find((p) => p.id === id), kind = (id, way, unit, item) => (isPart(id) ? way : isUnit(id) ? unit : item);
  const act = {
    show(m, k, id = null) { Object.assign(ui, { mod: m, dk: k, sel: id, adding: null }); redraw(app); },
    tap(id) { ui.sel = id; if (!id || isUnit(id)) chosen.key = id; if (id) showInspector(); redraw(app); },
    move: (id, x, y) => moved(id, () => kind(id, ways.moveWay, moveUnit, rooms.moveItem)(app, id, x, y)), turn: (id) => moved(id, () => kind(id, partOf(id) && !isWay(partOf(id)) ? walls.turnPart : ways.turnWay, turnOnDeck, rooms.turnItem)(app, id)),
    remove: (id) => { if (isUnit(id)) { chosen.key = null; ui.sel = null; say(null); removeUnit(app, id); } else if (isPart(id)) { ui.sel = null; say(null); cad.open.delete(id); ways.removePart(app, id); } else remove((i) => i.id === id); },
    toDeck: (id, m, k) => { Object.assign(ui, { mod: m, dk: k, sel: id }); putOnDeck(app, id, m, k, (free) => say(free ? null : { ok: false, text: `No free room for ${nameOf(find(id.slice(4, id.lastIndexOf('-'))))} on this deck. Move it, or choose another deck.` })); },
    resize: (id, wide, deep, at) => moved(id, () => (isPart(id) ? ways.resizeWay : rooms.resizeItem)(app, id, wide, deep, at)), usual: (id) => moved(id, () => (isPart(id) ? ways.usualOpening : rooms.usualSize)(app, id)),
    kind: (id, t) => moved(id, () => ways.changeKind(app, id, t)), join: (id, from, to) => { if (dk < from || dk > to) ui.dk = from; moved(id, () => ways.joinDecks(app, id, from, to)); }, resizeModule: (id) => openFix(app, { key: id }),
    addLadder(k) { const spot = bestSpot(layout, mod, k, 'ladder', { free: true }) || bestSpot(layout, mod, k, 'ladder'); if (spot) { const { x, y, r, w, h: deep } = spot; ways.addWay(app, { t: 'ladder', m: mod.id, dk: k, x, y, r, w, h: deep }, (id) => { ui.sel = id; if (k !== dk && k + 1 !== dk) ui.dk = k; say(null); }); } else { say({ ok: false, text: 'No room for a ladder here. Move something, or make the module bigger.' }); redraw(app); } }, sizeAll: (id) => moved(id, () => rooms.sizeAll(app, id)),
    gone() { ui.sel = null; chosen.key = null; say(null); }, added(u) { if (u && u.at) act.show(u.at.m, u.at.dk, u.key); else { ui.sel = null; say({ ok: false, text: 'It is in your base, but no deck has free room for it.' }); redraw(app); } },
    clear: () => remove((i) => i.m === mod.id && i.dk === dk), dropLost: () => { ui.sel = null; say(null); rooms.arrangeAll(app, layout.items.filter((i) => !lost.includes(i)), ways.dropLostParts); },
    build: (p) => moved(p.id, () => walls.setPart(app, p)), type: (id, t) => moved(id, () => walls.changeType(app, id, t)), lengthen: (id, v) => moved(id, () => walls.lengthen(app, id, v)), sizeDoor: (id, w, tall) => moved(id, () => walls.sizeDoor(app, id, w, tall)), placeDoor: (id, at) => moved(id, () => walls.placeDoor(app, id, at)), sizeWindow: (id, w, tall) => moved(id, () => walls.sizeWindow(app, id, w, tall)), placeWindow: (id, at, up) => moved(id, () => walls.placeWindow(app, id, at, up)),
    gate: (link, t) => { say(null); walls.setGate(app, mod.id, link, t, (id) => { ui.sel = id || `gate-${link}`; }); }, other: (link) => { const m = mods.find((x) => x.id === link), there = gatesOf(layout, m).find((g) => g.link === mod.id), door = there && walls.gateDoor(layout, link, mod.id); act.show(link, there ? there.dk : 0, there ? (door ? door.id : there.id) : null); },
    swing, take: (what) => build(what), inHand: (t) => { ui.usual[E.STRUCTURE[t].is] = t; Object.assign(ui, { adding: t, focus: NEW }); redraw(app); }, putAway: () => { ui.adding = null; redraw(app); },
    doorIn: (wall) => walls.addPart(app, { t: ui.usual.door, m: mod.id, dk, on: wall.id, at: +(lengthOf(wall) / 2).toFixed(3), w: E.STRUCTURE[ui.usual.door].w, h: Math.min(E.STRUCTURE[ui.usual.door].h, E.wallHeight(mod)), r: 0 }, (id) => { ui.sel = id; say(null); }),
    add: (kind) => rooms.addItem(app, mod, dk, kind.id, (id, free) => { ui.sel = null; say(free ? { ok: true, text: `${kind.name} added.` } : { ok: false, text: `No free room for ${kind.name.toLowerCase()} on this deck. Move it, or choose another deck.` }); })
  };
  // A way in the hand: it starts at the best free place, and goes where the pointer or the arrow keys take it. From the top deck it leads down.
  const low = Math.min(dk, floor.decks - 2);
  function inTheHand(t) {
    if (floor.decks < 2) { say({ ok: false, text: `${mod.id} has one deck, so there is nowhere to go. ${TWO_DECKS}` }); ui.sel = null; showInspector(true); redraw(app); return; }
    if (chosen.tool !== 'select') take(app, chosen.tool);
    Object.assign(ui, { adding: ui.adding === t ? null : t, sel: null, focus: NEW });
    redraw(app);
  }
  // A wall, a door or a window in the hand.
  function build(what) {
    if (!floor.decks) return;
    if (what === 'door' && !deck.gates.length && !deck.built.some(isWall)) { say({ ok: false, text: 'A door needs a wall. Draw a wall first (W).' }); ui.sel = null; ui.adding = null; showInspector(true); redraw(app); return; }
    if (chosen.tool !== 'select') take(app, chosen.tool);
    const now = ui.adding && E.STRUCTURE[ui.adding].is === what;
    Object.assign(ui, { adding: now ? null : ui.usual[what], sel: null, focus: NEW });
    redraw(app);
  }
  function inHand() {
    if (!isWay({ t: ui.adding })) return { t: ui.adding, m: mod.id, dk };
    const t = ui.adding, { w, h: deep } = E.STRUCTURE[t], spot = bestSpot(layout, mod, low, t, { free: true });
    return { t, m: mod.id, dk: low, ...(t === 'lift' ? { to: low + 1 } : {}), ...(spot ? { x: spot.x, y: spot.y, r: spot.r } : { x: 0, y: 0, r: facing(floor, t, 0, 0) }), w, h: deep };
  }
  const placeWay = (p) => (isWay(p) ? ways.addWay : walls.addPart)(app, p, (id) => { Object.assign(ui, { adding: null, sel: id }); say(null); showInspector(); });
  const wayTool = (does, sign, name, t) => tool(sign, name, () => inTheHand(t), { on: !!ui.adding && ui.adding === t, 'data-does': does, 'aria-disabled': floor.decks < 2 ? 'true' : null });
  const stairs = floor.round ? 'spiral' : 'stair', buildTool = (what, sign, name) => tool(sign, name, () => build(what), { on: !!ui.adding && E.STRUCTURE[ui.adding].is === what, 'data-does': what }), wayTools = [buildTool('wall', 'brick-wall', 'Draw a wall'), buildTool('door', 'door-open', 'Set a door'), buildTool('window', 'window', 'Place a window'), null, wayTool('ladder', 'ladder', 'Place a ladder', 'ladder'), wayTool('stair', 'stairs-arrow-up-right', 'Place a stair', stairs), wayTool('lift', 'elevator', 'Place an elevator', 'lift')];
  // In the picture of all decks, a press goes to the deck of what was pressed.
  function pickAny(id) {
    const it = id && [...all, ...layout.structure, ...allGates].find((i) => i.id === id), gateHere = it && it.link && allGates.find((g) => g.link === it.link);
    if (it && !deck.ways.some((p) => p.id === id)) ui.dk = gateHere ? gateHere.dk : it.dk;
    pick(id);
  }
  // A press on a door in 3D opens or closes it.
  function pick(id) { const p = id && partOf(id); if (p && isDoor(p)) turnLeaf(id); act.tap(id); }
  function turnLeaf(id) { const on = !cad.open.has(id); if (on) cad.open.add(id); else cad.open.delete(id); ask((v) => v.swing(id, on))(); }
  function swing(id) { turnLeaf(id); redraw(app); }
  let shown = null, over = false;
  const ask = (fn) => () => { if (shown && shown.viewer) fn(shown.viewer); }, hold = (id) => { ui.focus = id; }; // from the plan, so the keyboard stays on the item
  const measuring = chosen.tool === 'measure', tell = (name) => { note.textContent = measured(cad.marks[name], ON_DECK); };
  const plan = floor.decks > 0 && floorPlan(app, deck, ui, { measuring, adding: ui.adding && inHand(), place: placeWay, marked: () => tell('floor'), building: (structure) => ask((v) => v.rebuild(structure))(), build: (p) => { hold(p.id); act.build(p); }, moving: (id, x, y, size) => ask((v) => v.move(id, x, y, size))(), tap: (id) => { hold(id); act.tap(id); }, remove: act.remove, move: (id, x, y) => { hold(id); act.move(id, x, y); }, turn: (id) => { hold(id); act.turn(id); }, resize: (id, ...size) => { hold(id); act.resize(id, ...size); } });
  const words = measuring ? measured([], ON_DECK) : ui.adding && !isWay({ t: ui.adding }) ? (E.STRUCTURE[ui.adding].is === 'wall' ? 'Press at one point and drag to the other. By keys: the arrows move the end, Enter sets it, Esc puts it away.' : isWindow({ t: ui.adding }) ? 'Press on the outer wall. The arrow keys move it, R takes it to the other side, Enter places it, Esc puts it away.' : 'Press on a wall or on a doorway. R turns it, the arrow keys move it, Enter places it, Esc puts it away.') : ui.adding ? 'Press where it should stand. R turns it, the arrow keys move it, Enter places it, Esc puts it away.' : sel && sel.built && !(part && isWay(part)) ? (part && isWindow(part) ? 'Drag the window along the outer wall, or a side to change its size. R takes it to the other side.' : part && isWall(part) ? 'Drag the wall, or one of its ends. R turns it, Shift and the arrow keys change its length.' : part && gate ? 'Drag a side to make the door wider. R turns it, O opens it in 3D.' : part ? 'Drag the door along its wall, or a side to make it wider. R turns it, O opens it in 3D.' : 'Choose a door for this doorway in the Inspector.') : sel && sel.part ? 'Drag to move, or press R to turn it. A library part keeps the size of its model.' : floor.round ? 'Drag to move. Choose an item and drag a corner to resize it. The circle in the middle must stay clear.' : `Drag to move. Choose an item and drag a corner to resize it. Squares are 0.5 m.${floor.W >= 3 ? ' Keep the shaded walkway clear.' : ''}`, note = h('p', { class: 'muted', role: 'status' }, words);
  const allDecks = (on) => { ui.all = on; redraw(app); }, picture = stageBox('fill'), moves = moveTools(ask, 'Show the whole deck'), save = saveTool(app, ask, `${mod.id} deck ${dk + 1}`, (text) => { note.textContent = text; });
  const schedule = tool('download', 'Save the room schedule', () => download(fileName(app, ' schedule.csv'), 'text/csv;charset=utf-8', '\ufeff' + scheduleCsv(app.c)));
  const view = h('div', { class: 'board' }, bar(app, layout, all, deck, act.show),
    plan ? h('div', { class: 'panes' }, h('section', { class: 'pane', 'aria-label': 'Floor plan' }, plan.el, !deck.items.length && !deck.ways.length && !deck.built.length && !ui.adding && emptyDeck(app)), h('section', { class: 'pane', id: 'deck-3d', 'aria-label': '3D picture of this deck' }, picture, floor.decks > 1 && h('div', { class: 'onpicture' }, choice('Decks in the 3D picture', [[false, 'This deck'], [true, 'All decks']], ui.all, allDecks))))
      : h('div', { class: 'panes' }, h('p', { class: 'nothing muted' }, 'This module is an airlock. Nothing else is fitted inside it.')), plan && note);
  const space = workspace(root, { tools: plan ? [...moves, null, tool('ruler', 'Measure', () => { ui.adding = null; take(app, 'measure'); }, { on: measuring, 'data-does': 'measure' }), null, ...wayTools, null, save, schedule] : [schedule], right: { ...deckInspector(app, deck, sel, { layout, all: items, wrong, lost, note: ui.note, parts, hand: ui.adding && !isWay({ t: ui.adding }) ? ui.adding : null }, act), needed: plan && !deck.items.length && !deck.ways.length && !deck.built.length }, view, refit: () => { if (plan) plan.fit(); ask((v) => v.refit())(); } });
  space.fit();
  if (!plan) return space.stop;
  if (ui.focus) plan.focus(ui.focus);
  ui.focus = null;
  // three.js is large, so the floor plan does not wait for it.
  import('../three/stage.js').then(({ stage }) => {
    if (over) return;
    shown = stage(picture, app, { view: ui.all ? `decks ${mod.id}` : `deck ${mod.id} ${dk}`, deck: ui.all ? { mod, floor, items: all.filter((i) => i.m === mod.id), ways: layout.structure.filter((p) => p.m === mod.id && isWay(p)), gates: allGates, built: allBuilt, open: cad.open, all: true } : deck, names: true, small: window.innerWidth <= 860, chosen: ui.sel, ruler: 'deck', ...(measuring ? { onPoint: (point) => { addMark('deck', point); tell('deck'); } } : { onPick: ui.all ? pickAny : pick }), label: ui.all ? `3D picture of ${mod.id} with all its decks` : `3D picture of ${mod.id}, deck ${dk + 1}, with its roof off` });
    save.disabled = !shown.viewer;
    if (!shown.viewer) moves.forEach((x) => { x.disabled = true; });
  }).catch((error) => stageFailed(picture, error));
  const keys = moveKeys(ask, { measure: () => { ui.adding = null; take(app, 'measure'); }, ladder: () => inTheHand('ladder'), stair: () => inTheHand(stairs), lift: () => inTheHand('lift'), wall: () => build('wall'), door: () => build('door'), window: () => build('window'), ...(part && isDoor(part) ? { swing: () => swing(part.id) } : {}), ...(floor.decks > 1 ? { decks: () => allDecks(!ui.all) } : {}), ...(sel ? { remove: () => act.remove(sel.id), turn: () => act.turn(sel.id) } : {}), escape: () => { if (ui.adding) { ui.adding = null; redraw(app); } else if (measuring) letGo(app, cad.marks.floor.length ? 'floor' : 'deck'); else if (sel) act.tap(null); } });
  return () => { over = true; if (app.tab !== 'studio-interior') ui.adding = null; keys(); space.stop(); if (shown) shown.stop(); };
}
