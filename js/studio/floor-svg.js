// The floor plan of one deck: its items seen from above, and moving them by mouse, touch or keys.
import * as E from '../../core/engine.js';
import { s, clear } from '../dom.js';
import { cad } from './cad.js';
import { kindOf, standing } from '../library/units.js';
import { outsideDoor } from './hull.js';
import { ruler, spotsOf } from './ruler.js';
import { keepInside, mostFor, problems, stretch } from './rooms.js';
import { snap } from './shapes.js';
import { rectOf, sizeOf } from './sizes.js';
import { wallPlan } from './wall-plan.js';
import { partShape } from './wall-svg.js';
import { isWall, lengthOf } from './walls.js';
import { wayShape } from './way-svg.js';
import { asItem, facing, fromItem, isWay, stretchWay } from './ways.js';

const STEP = 0.1, TOUCH = 44, EDGE = 0.4, READ = 10; // metres in one move; pixels a finger needs; metres kept free around the floor; the smallest words in pixels
const GRIP = 9, HOLD = globalThis.matchMedia && matchMedia('(pointer:coarse)').matches ? 34 : 18, SIDE = 64; // pixels: a handle, the area that takes hold of it, and the shortest side with a handle in its middle matchMedia is missing in node, where the reports load this too.
const GRIPS = [[-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]; // which sides a handle moves: along, across
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const n = (v) => +v.toFixed(3);
export const shortName = (name) => name.replace(' rack', '').replace('Crew quarters', 'Bunk').replace(' table', '').replace(' station', '').replace(' removal', '');

// Text size in pixels that fits in a box of w × h pixels, or 0 if it would be too small to read.
export function textSize(words, w, h, least = 7.5) {
  const size = Math.min(14, (w - 6) / (words.length * 0.62), h - 4);
  return size >= least ? size : 0;
}

// deck: { mod, dk, floor, items, ways (parts of the structure; both on this deck) }. ui.sel is the chosen item or way.
// on.moving(id, x, y) is called all the time while an item is dragged. A resize also gives its size. on.tap(id or null), on.move(id, x, y), on.resize(id, wide, deep, [x, y]), on.turn(id) and on.remove(id) report what the person did.
// on.measuring: a press sets a point instead; on.marked() is called for each one.
// on.adding: a way, wall or door to place, without an id. It follows the pointer or the arrow keys (as the thing NEW) until on.place(part). A wall needs two points: press and drag, or press twice.
// Walls, doors and the doorways of connectors are the things with `build`; wall-plan.js knows how they move. on.building(structure) is called while one is dragged, on.build(part) when it is done.
// Returns { el, fit, focus }. Call fit() once el is on the page, and again when its size changes.
export const NEW = 'new';
export function floorPlan(app, deck, ui, on) {
  const { floor, items, dk, mod } = deck, layout = E.layout(app.c), all = standing(layout), ways = deck.ways.map(asItem);
  const placing = !!on.adding && !isWay(on.adding), made = wallPlan(deck, layout, NEW, placing ? on.adding : null);
  let ghost = on.adding && !placing && asItem({ ...on.adding, id: NEW }), turnedByHand = false;
  const things = new Map(); // id → { item, x, y, nodes, ring }
  let u = 0.02, drag = null, ground = null, grips = null;
  const el = s('svg', { class: 'plan site floor', role: 'group', 'aria-label': 'Floor plan of this deck seen from above. Choose an item with Enter, move it with the arrow keys, resize it with Shift and the arrow keys, turn it with R, remove it with Delete.',
    onPointerleave: () => { if (on.measuring) tape.leave(); },
    onPointerdown: down, onPointermove: move, onPointerup: up, onPointercancel: cancel, onLostpointercapture: cancel, onKeydown: key,
    onTouchstart: (event) => { if (idOf(event) || gripOf(event)) event.preventDefault(); } }); // a finger on an item moves it, not the page

  const place = (event) => { const box = el.getBoundingClientRect(); return [(event.clientX - box.left - box.width / 2) * u, (box.top + box.height / 2 - event.clientY) * u]; };
  const tape = ruler('floor', { point: place, u: () => u, step: () => cad.snap && 0.1, spots: () => [...spotsOf({ x: 0, y: 0, w: floor.L, h: floor.W, round: floor.round }), ...[...items, ...ways].flatMap((i) => spotsOf(rectOf(i))), ...made.ends()] }, () => on.marked());

  function idOf(event) { const hit = event.target.closest('[data-key]'); return hit && hit.getAttribute('data-key'); }

  function gripOf(event) { const hit = event.target.closest('[data-grip]'); return hit && GRIPS[hit.getAttribute('data-grip')]; }

  function put(thing, x, y) {
    Object.assign(thing, { x, y });
    thing.nodes.forEach((node) => node.setAttribute('transform', `translate(${n(x)} ${n(-y)})`));
  }

  // Red outlines depend on every item, so look again after each move.
  function judge() {
    const now = (i) => { const t = things.get(i.id); return t ? { ...t.item, x: t.x, y: t.y } : i; };
    const wrong = problems(app.c, all.map(now), [...made.live.map((p) => (isWay(p) ? fromItem(now(asItem(p))) : p)), ...(ghost ? [fromItem(now(ghost))] : [])]);
    things.forEach((t, id) => t.ring.setAttribute('class', 'ring' + (wrong.has(id) ? ' bad' : '') + (id === ui.sel ? ' on' : '')));
  }

  // The way out of the base, where it leaves this deck. It is fixed, so nothing can be done with it here.
  function wayOut() {
    const out = outsideDoor(layout, mod);
    if (!out || out.dk !== dk) return null;
    const { x, y, ux, uy } = out, up = Math.abs(ux) < 0.5, at = 0.06 + 9 * u;
    return s('g', { class: 'wayout', transform: `translate(${n(x)} ${n(-y)})` }, s('title', null, 'The way out. Keep the floor in front of it free.'), s('path', { d: `M${n(-ux * 0.5)} ${n(uy * 0.5)}L${n(ux * 0.5)} ${n(-uy * 0.5)}` }),
      s('text', { x: n(-uy * at), y: n(-ux * at), dy: n(3.5 * u), 'font-size': n(10 * u), transform: up ? `rotate(-90 ${n(-uy * at)} ${n(-ux * at)})` : null }, 'Way out'));
  }

  function background() {
    const { L, W, r, round } = floor, shape = { class: 'deck' };
    if (round) return [s('circle', { r: n(r), ...shape }), s('circle', { r: 0.4, class: 'aisle' })];
    let lines = '';
    for (let x = 0.5; x < L / 2; x += 0.5) lines += `M${x} ${n(-W / 2)}v${n(W)}M${-x} ${n(-W / 2)}v${n(W)}`;
    for (let y = 0.5; y < W / 2; y += 0.5) lines += `M${n(-L / 2)} ${y}h${n(L)}M${n(-L / 2)} ${-y}h${n(L)}`;
    lines += `M0 ${n(-W / 2)}v${n(W)}M${n(-L / 2)} 0h${n(L)}`;
    return [s('rect', { x: n(-L / 2), y: n(-W / 2), width: n(L), height: n(W), rx: 0.2, ...shape }),
      W >= 3 && s('rect', { x: n(-L / 2), y: -0.4, width: n(L), height: 0.8, class: 'aisle' }), s('path', { d: lines, class: 'lines' })].filter(Boolean);
  }

  function itemShape(item) {
    if (item.build) return partShape(item, { chosen: item.id === ui.sel, ghost: item.id === NEW, dk }, u);
    if (item.way) return wayShape(item, { dk, decks: floor.decks, step: E.deckStep(mod), chosen: item.id === ui.sel, ghost: item.id === NEW }, u);
    const kind = kindOf(item), { w, h } = rectOf(item), shelter = item.t === 'shelter', words = kind.short || shortName(kind.name);
    const box = (grow, attrs) => s('rect', { x: n(-w / 2 - grow), y: n(-h / 2 - grow), width: n(w + 2 * grow), height: n(h + 2 * grow), rx: 0.08, ...attrs });
    const turned = !shelter && h > w * 1.3, size = shelter ? textSize(words, w / u, 20, READ) : textSize(words, (turned ? h : w) / u, (turned ? w : h) / u, READ);
    // Berths stand inside the shelter, so its name goes on the side that faces the walkway.
    const at = shelter ? (item.y > 0 ? h / 2 - 0.32 * size * u - 3 * u : -h / 2 + 0.95 * size * u + 3 * u) : 0.35 * size * u;
    const label = size > 0 && s('text', { y: n(at), 'font-size': n(size * u), transform: turned ? 'rotate(-90)' : null, class: shelter ? 'name shelter' : 'name' }, words);
    const top = s('g', { 'data-key': item.id, style: { '--tint': kind.color }, tabindex: 0, role: 'button', 'aria-label': kind.name, 'aria-pressed': item.id === ui.sel }, s('title', null, kind.name),
      box(0, { class: 'body' + (shelter ? ' shelter' : ''), fill: kind.color }), label);
    const pad = s('rect', { x: n(-Math.max(w, TOUCH * u) / 2), y: n(-Math.max(h, TOUCH * u) / 2), width: n(Math.max(w, TOUCH * u)), height: n(Math.max(h, TOUCH * u)), class: 'pad', 'data-key': item.id });
    const ring = s('g', { class: 'ring' }, shelter && box(0, { class: 'dashes' }), box(1.5 * u, { class: 'red' }), box(-1.5 * u, { class: 'white' }));
    return { pad, top, ring };
  }

  // Handles on the chosen item, and while one is dragged the size it has now.
  function handles() {
    const thing = things.get(ui.sel);
    clear(grips);
    if (!thing || on.measuring || on.adding) return;
    if (thing.item.build) { grips.removeAttribute('transform'); grips.append(...partGrips(thing.item)); return; }
    if (thing.item.part) return; // a library part has the size that it has
    const { w, h } = rectOf(thing.item), long = [w / u, h / u], mark = (size, attrs) => s('rect', { x: -size * u / 2, y: -size * u / 2, width: size * u, height: size * u, ...attrs });
    grips.setAttribute('transform', `translate(${n(thing.x)} ${n(-thing.y)})`);
    grips.append(...GRIPS.map(([gx, gy], k) => (gx && gy) || (gx ? long[1] : long[0]) >= SIDE ? s('g', { 'data-grip': k, class: 'grip', style: { cursor: gx && gy ? (gx === gy ? 'nesw-resize' : 'nwse-resize') : gx ? 'ew-resize' : 'ns-resize' },
      transform: `translate(${n(gx * (w / 2 + 2 * u))} ${n(-gy * (h / 2 + 2 * u))})` }, mark(HOLD, { class: 'hold' }), mark(GRIP, { class: 'corner', rx: 2 * u })) : null).filter(Boolean));
    if (drag && drag.grip) grips.append(s('text', { y: n(4.5 * u), 'font-size': n(13 * u), class: 'name measure' }, `${w.toFixed(1)} × ${h.toFixed(1)} m`));
  }

  // Round handles at the ends of a wall or on both sides of a door, and while one is dragged its length or width.
  function partGrips({ id, part, x, y }) {
    const dot = (r, attrs) => s('circle', { r: n(r * u), ...attrs }), long = part && (isWall(part) ? lengthOf(part) : part.w);
    return [...made.grips(id).map(([end, gx, gy]) => s('g', { 'data-end': end, class: 'grip', style: { cursor: 'move' }, transform: `translate(${n(gx)} ${n(-gy)})` }, dot(HOLD / 2, { class: 'hold' }), dot(GRIP / 2 + 1, { class: 'corner' }))), drag && drag.moved && part ? measure(long, x, y) : null].filter(Boolean);
  }
  const measure = (long, x, y) => s('text', { x: n(x), y: n(-y - 14 * u), 'font-size': n(13 * u), class: 'name measure' }, `${long.toFixed(2)} m`);

  // Draws walls and doors again as they are now.
  function rebuild(tell) {
    made.ids().forEach((id) => { const thing = things.get(id); if (thing) reshape(thing, made.itemOf(id)); });
    if (placing) { clear(grips); const item = made.itemOf(NEW); if (item && made.drawing && made.pen) grips.append(measure(lengthOf(item.part), item.x, item.y)); }
    if (tell) on.building(made.live.filter((p) => p.id !== NEW));
    judge();
    if (!placing) handles();
  }

  // Draws one thing again with another size.
  function reshape(thing, item) {
    const { pad, top, ring } = itemShape(item), nodes = [pad, top, ring];
    thing.nodes.forEach((node, k) => node.replaceWith(nodes[k]));
    Object.assign(thing, { item, nodes, ring });
    put(thing, item.x, item.y);
    if (drag) top.classList.add('sizing');
  }

  function fit() {
    if (drag) return;
    const box = el.getBoundingClientRect(), width = box.width || 900, height = box.height || 460;
    u = Math.max((floor.L + 2 * EDGE) / width, (floor.W + 2 * EDGE) / height);
    const pads = s('g'), tops = s('g'), rings = s('g', { class: 'rings' });
    grips = s('g', { 'aria-hidden': true });
    things.clear();
    // Ways and the shelter go below what stands on them, so both can be picked up.
    const high = s('g'); // walls and doors: under the items for a press, above them for the eye
    [...made.ids().map(made.itemOf), ...ways, ...[...items].sort((a, b) => (b.t === 'shelter') - (a.t === 'shelter')), ...(ghost ? [ghost] : [])].forEach((item) => {
      const { pad, top, ring } = itemShape(item), thing = { item, nodes: [pad, top, ring], ring };
      pads.append(pad); (item.build ? high : tops).append(top); rings.append(ring);
      things.set(item.id, thing);
      put(thing, item.x, item.y);
    });
    el.setAttribute('viewBox', [-width * u / 2, -height * u / 2, width * u, height * u].map(n).join(' '));
    clear(el).append(...background(), wayOut() || '', pads, tops, high, rings, grips, tape.layer);
    el.classList.toggle('measuring', !!(on.measuring || on.adding));
    tape.draw();
    judge();
    handles();
    if (placing) rebuild();
  }

  // The new way goes under the pointer, and faces the walkway unless it was turned by hand.
  function carry(event, fixed) {
    if (placing) { if (made.carry(place(event), fixed)) rebuild(); return; }
    const thing = things.get(NEW), [px, py] = place(event), r = turnedByHand ? ghost.way.r : facing(floor, ghost.way.t, px, py);
    if (r !== ghost.way.r) turnGhost(r);
    const [x, y] = keepInside(floor, ghost, snap(px, STEP), snap(py, STEP));
    if (x !== thing.x || y !== thing.y) { put(thing, x, y); judge(); }
  }
  function turnGhost(r) {
    const thing = things.get(NEW), held = document.activeElement && el.contains(document.activeElement);
    ghost = asItem({ ...ghost.way, r, x: thing.x, y: thing.y });
    [ghost.x, ghost.y] = keepInside(floor, ghost, ghost.x, ghost.y);
    reshape(thing, ghost);
    judge();
    if (held) focus(NEW);
  }
  const drop = () => { if (placing) { const part = made.held(); if (part) on.place(part); return; } const { x, y } = things.get(NEW); on.place(fromItem({ ...ghost, x, y })); };

  function down(event) {
    if (drag || !event.isPrimary || event.button > 0) return;
    if (on.adding) { ground = [event.clientX, event.clientY]; el.setPointerCapture(event.pointerId); carry(event, true); return; }
    const end = event.target.closest('[data-end]'), grip = gripOf(event), thing = !on.measuring && things.get(grip || end ? ui.sel : idOf(event));
    ground = thing ? null : [event.clientX, event.clientY];
    if (!thing) return;
    el.setPointerCapture(event.pointerId);
    drag = { thing, grip, end: end && +end.getAttribute('data-end'), item: thing.item, id: event.pointerId, x: thing.x, y: thing.y, from: [event.clientX, event.clientY], slack: event.pointerType === 'mouse' ? 4 : 9, moved: false };
  }

  function move(event) {
    if (on.adding) { if (event.isPrimary) carry(event); return; }
    if (on.measuring && event.pointerType !== 'touch') { tape.hover(event); return; }
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.from[0], dy = event.clientY - drag.from[1], { thing } = drag;
    if (!drag.moved && Math.hypot(dx, dy) < drag.slack) return; // a tap that trembles is still a tap
    drag.moved = true;
    if (drag.item.build) {
      const { part } = drag.item, at = place(event);
      if (part && (drag.end === null ? made.drag(part, dx * u, -dy * u, at) : made.pull(part, drag.end, at))) rebuild(true);
      return;
    }
    if (drag.grip) {
      const next = (drag.item.way ? stretchWay({ ...drag.item, x: drag.x, y: drag.y }, drag.grip, dx * u, -dy * u) : stretch(floor, { ...drag.item, x: drag.x, y: drag.y }, drag.grip, dx * u, -dy * u));
      if (next && next.way) next.way = fromItem(next);
      if (!next || (next.x === thing.x && next.y === thing.y && next.w === thing.item.w && next.h === thing.item.h)) return;
      reshape(thing, next);
      on.moving(next.id, next.x, next.y, sizeOf(next));
      judge();
      handles();
      return;
    }
    const [x, y] = keepInside(floor, thing.item, snap(drag.x + dx * u, STEP), snap(drag.y - dy * u, STEP));
    if (x === thing.x && y === thing.y) return;
    put(thing, x, y);
    on.moving(thing.item.id, x, y);
    judge();
    if (thing.item.id === ui.sel) handles();
  }

  function up(event) {
    if (on.adding) { if (ground && event.isPrimary) drop(); ground = null; return; }
    if (!drag) {
      if (ground && event.isPrimary && Math.hypot(event.clientX - ground[0], event.clientY - ground[1]) < 9) { if (on.measuring) tape.press(event); else on.tap(null); }
      ground = null;
      return;
    }
    if (event.pointerId !== drag.id) return;
    const { thing, moved, x, y, grip, item } = drag, built = item.build, now = built || rectOf(thing.item), old = built || rectOf(item);
    drag = null;
    if (built) {
      const part = made.live.find((p) => p.id === item.id);
      if (!moved) on.tap(item.id); else if (part && JSON.stringify(part) !== JSON.stringify(item.part)) on.build(part); else rebuild();
      return;
    }
    if (grip) {
      if (now.w !== old.w || now.h !== old.h) on.resize(item.id, now.w, now.h, [thing.x, thing.y]); else { reshape(thing, { ...item, x, y }); judge(); handles(); }
    } else if (!moved) on.tap(thing.item.id);
    else if (thing.x !== x || thing.y !== y) on.move(thing.item.id, thing.x, thing.y);
  }

  // The browser took the pointer away: put the item back.
  function cancel(event) {
    ground = null;
    if (!drag || event.pointerId !== drag.id) return;
    const { thing, x, y, item } = drag;
    drag = null;
    if (item.build) { made.reset(); rebuild(true); return; }
    reshape(thing, { ...item, x, y });
    on.moving(item.id, x, y, sizeOf(item));
    judge();
    handles();
  }

  function key(event) {
    const thing = things.get(idOf(event)), by = ARROWS[event.key], id = thing && thing.item.id;
    if (!thing || drag || event.ctrlKey || event.metaKey || event.altKey) return;
    if (placing) {
      if (by) { if (made.nudge(by)) rebuild(); } else if (event.key === 'Enter') { if (made.enter()) drop(); else rebuild(); } else if (/^r$/i.test(event.key)) { if (made.turn()) rebuild(); } else return;
      event.preventDefault();
      focus(NEW);
      return;
    }
    if (thing.item.build && by) {
      if (event.shiftKey ? made.stretch(id, by) : made.step(id, by, STEP)) on.build(made.live.find((p) => p.id === id));
      event.preventDefault();
      return;
    }
    if (id === NEW) {
      if (by) { put(thing, ...keepInside(floor, ghost, thing.x + by[0] * STEP, thing.y + by[1] * STEP)); judge(); } else if (event.key === 'Enter') drop(); else if (/^r$/i.test(event.key)) { turnedByHand = true; turnGhost((ghost.way.r + 1) % 4); } else return;
      event.preventDefault();
      return;
    }
    if (by && event.shiftKey) {
      if (thing.item.part) return;
      const { w, h } = rectOf(thing.item), most = [mostFor(floor, true, h), mostFor(floor, false, w)];
      on.resize(id, Math.min(most[0], w + by[0] * STEP), Math.min(most[1], h + by[1] * STEP));
    } else if (by) on.move(id, thing.x + by[0] * STEP, thing.y + by[1] * STEP);
    else if (event.key === 'Enter' || event.key === ' ') { if (on.measuring) tape.add([thing.x, thing.y]); else on.tap(id); }
    else if (event.key === 'r' || event.key === 'R') on.turn(id);
    else if (event.key === 'Delete' || event.key === 'Backspace') on.remove(id);
    else return;
    event.preventDefault();
  }

  const focus = (id) => { const top = things.has(id) && el.querySelector(`[tabindex][data-key="${id}"]`); if (top) top.focus({ preventScroll: true }); };
  return { el, fit, focus };
}
