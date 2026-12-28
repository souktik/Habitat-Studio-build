// The floor plan of one deck: its items seen from above, and moving them by mouse, touch or keys.
import * as E from '../../core/engine.js';
import { s, clear } from '../dom.js';
import { keepInside, problems } from './rooms.js';
import { snap } from './shapes.js';

const STEP = 0.1, TOUCH = 44, EDGE = 0.4, READ = 10; // metres in one move; pixels a finger needs; metres kept free around the floor; the smallest words in pixels
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const n = (v) => +v.toFixed(3);
export const shortName = (name) => name.replace(' rack', '').replace('Crew quarters', 'Bunk').replace(' table', '').replace(' station', '').replace(' removal', '');

// Text size in pixels that fits in a box of w × h pixels, or 0 if it would be too small to read.
export function textSize(words, w, h, least = 7.5) {
  const size = Math.min(14, (w - 6) / (words.length * 0.62), h - 4);
  return size >= least ? size : 0;
}

// deck: { mod, dk, floor, items (on this deck) }. ui.sel is the chosen item.
// on.moving(id, x, y) is called all the time while an item is dragged. on.tap(id or null), on.move(id, x, y), on.turn(id) and on.remove(id) report what the person did.
// Returns { el, fit, focus }. Call fit() once el is on the page, and again when its size changes.
export function floorPlan(app, deck, ui, on) {
  const { floor, items } = deck, all = E.layout(app.c).items;
  const things = new Map(); // id → { item, x, y, nodes, ring }
  let u = 0.02, drag = null, ground = null;
  const el = s('svg', { class: 'plan site floor', role: 'group', 'aria-label': 'Floor plan of this deck seen from above. Choose an item with Enter, move it with the arrow keys, turn it with R, remove it with Delete.',
    onPointerdown: down, onPointermove: move, onPointerup: up, onPointercancel: cancel, onLostpointercapture: cancel, onKeydown: key,
    onTouchstart: (event) => { if (idOf(event)) event.preventDefault(); } }); // a finger on an item moves it, not the page

  function idOf(event) { const hit = event.target.closest('[data-key]'); return hit && hit.getAttribute('data-key'); }

  function put(thing, x, y) {
    Object.assign(thing, { x, y });
    thing.nodes.forEach((node) => node.setAttribute('transform', `translate(${n(x)} ${n(-y)})`));
  }

  // Red outlines depend on every item, so look again after each move.
  function judge() {
    const wrong = problems(app.c, all.map((i) => { const t = things.get(i.id); return t ? { ...i, x: t.x, y: t.y } : i; }));
    things.forEach((t, id) => t.ring.setAttribute('class', 'ring' + (wrong.has(id) ? ' bad' : '') + (id === ui.sel ? ' on' : '')));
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
    const kind = E.INTERIOR[item.t], { w, h } = E.itemRect(item), shelter = item.t === 'shelter', words = shortName(kind.name);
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

  function fit() {
    if (drag) return;
    const box = el.getBoundingClientRect(), width = box.width || 900, height = box.height || 460;
    u = Math.max((floor.L + 2 * EDGE) / width, (floor.W + 2 * EDGE) / height);
    const pads = s('g'), tops = s('g'), rings = s('g', { class: 'rings' });
    things.clear();
    // The shelter goes below the berths it covers, so both can be picked up.
    [...items].sort((a, b) => (b.t === 'shelter') - (a.t === 'shelter')).forEach((item) => {
      const { pad, top, ring } = itemShape(item), thing = { item, nodes: [pad, top, ring], ring };
      pads.append(pad); tops.append(top); rings.append(ring);
      things.set(item.id, thing);
      put(thing, item.x, item.y);
    });
    el.setAttribute('viewBox', [-width * u / 2, -height * u / 2, width * u, height * u].map(n).join(' '));
    clear(el).append(...background(), pads, tops, rings);
    judge();
  }

  function down(event) {
    if (drag || !event.isPrimary || event.button > 0) return;
    const thing = things.get(idOf(event));
    ground = thing ? null : [event.clientX, event.clientY];
    if (!thing) return;
    el.setPointerCapture(event.pointerId);
    drag = { thing, id: event.pointerId, x: thing.x, y: thing.y, from: [event.clientX, event.clientY], slack: event.pointerType === 'mouse' ? 4 : 9, moved: false };
  }

  function move(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.from[0], dy = event.clientY - drag.from[1], { thing } = drag;
    if (!drag.moved && Math.hypot(dx, dy) < drag.slack) return; // a tap that trembles is still a tap
    drag.moved = true;
    const [x, y] = keepInside(floor, thing.item, snap(drag.x + dx * u, STEP), snap(drag.y - dy * u, STEP));
    if (x === thing.x && y === thing.y) return;
    put(thing, x, y);
    on.moving(thing.item.id, x, y);
    judge();
  }

  function up(event) {
    if (!drag) {
      if (ground && event.isPrimary && Math.hypot(event.clientX - ground[0], event.clientY - ground[1]) < 9) on.tap(null);
      ground = null;
      return;
    }
    if (event.pointerId !== drag.id) return;
    const { thing, moved, x, y } = drag;
    drag = null;
    if (!moved) on.tap(thing.item.id);
    else if (thing.x !== x || thing.y !== y) on.move(thing.item.id, thing.x, thing.y);
  }

  // The browser took the pointer away: put the item back.
  function cancel(event) {
    ground = null;
    if (!drag || event.pointerId !== drag.id) return;
    const { thing, x, y } = drag;
    drag = null;
    put(thing, x, y);
    on.moving(thing.item.id, x, y);
    judge();
  }

  function key(event) {
    const thing = things.get(idOf(event)), by = ARROWS[event.key], id = thing && thing.item.id;
    if (!thing || drag || event.ctrlKey || event.metaKey || event.altKey) return;
    if (by) on.move(id, thing.x + by[0] * STEP, thing.y + by[1] * STEP);
    else if (event.key === 'Enter' || event.key === ' ') on.tap(id);
    else if (event.key === 'r' || event.key === 'R') on.turn(id);
    else if (event.key === 'Delete' || event.key === 'Backspace') on.remove(id);
    else return;
    event.preventDefault();
  }

  const focus = (id) => { const top = things.has(id) && el.querySelector(`[tabindex][data-key="${id}"]`); if (top) top.focus({ preventScroll: true }); };
  return { el, fit, focus };
}
