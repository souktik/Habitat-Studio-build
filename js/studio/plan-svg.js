// The site plan drawing: modules, connectors and outside equipment seen from above, and moving them by mouse, touch or arrow keys.
import * as E from '../../core/engine.js';
import { s, clear } from '../dom.js';
import { TINT, cornerRadius, equipment, footLength, overlaps, snap, viewOf, wheels } from './shapes.js';

const STEP = 0.5, TOUCH = 44; // metres in one move; pixels a finger needs
const JOINT = { tunnel: '#7C8598', node: '#AEB8CC', airlock: '#F0BE3C' };
const KIND = { mast: 'Solar mast', crate: 'Library part' };
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const n = (v) => +v.toFixed(2);

// on.tap(key or null) and on.move(key, x, y) report what the person did. ui.sel is the chosen module.
// Returns { el, fit, focus }. Call fit() once el is on the page, and again when its size changes.
export function sitePlan(app, ui, on) {
  const { mods, links, hatches } = E.layout(app.c), outside = E.outsideItems(app.c);
  const things = new Map(); // key → { key, x, y, a, nodes }
  let view = null, drag = null, ground = null, joints = null;
  const el = s('svg', { class: 'plan site', role: 'group', 'aria-label': 'Site plan seen from above. Choose a module with Enter. Move modules and equipment with the arrow keys.',
    onPointerdown: down, onPointermove: move, onPointerup: up, onPointercancel: cancel, onLostpointercapture: cancel, onKeydown: key,
    onTouchstart: (event) => { if (keyOf(event)) event.preventDefault(); } }); // a finger on a module moves it, not the page

  function keyOf(event) { const hit = event.target.closest('[data-key]'); return hit && hit.getAttribute('data-key'); }

  function put(thing, x, y) {
    Object.assign(thing, { x, y });
    thing.nodes.forEach(([node, turns]) => node.setAttribute('transform', `translate(${n(x)} ${n(-y)})` + (turns ? ` rotate(${n(-thing.a)})` : '')));
  }

  // The parts that depend on more than one module: connectors, and the pink outline on modules that overlap.
  function relate() {
    const now = mods.map((m) => { const { x, y } = things.get(m.id); return { ...m, x, y }; }), hit = overlaps(now);
    clear(joints).append(...links.map(([a, b, t]) => {
      const p = now[a], q = now[b], c = JOINT[t] || JOINT.tunnel;
      return s('g', null, s('line', { x1: n(p.x), y1: n(-p.y), x2: n(q.x), y2: n(-q.y), stroke: c, 'stroke-width': t === 'tunnel' ? 1.5 : 1.8, 'stroke-dasharray': t === 'tunnel' ? '0.6 0.25' : null }),
        t !== 'tunnel' && s('circle', { cx: n((p.x + q.x) / 2), cy: n(-(p.y + q.y) / 2), r: 1.1, fill: c }));
    }));
    mods.forEach((m) => things.get(m.id).body.setAttribute('class', 'body' + (hit.has(m.id) ? ' bad' : m.id === ui.sel ? ' on' : '')));
  }

  function moduleShape(m, i) {
    const L = footLength(m), body = s('rect', { x: n(-L / 2), y: n(-m.d / 2), width: n(L), height: n(m.d), rx: cornerRadius(m), fill: TINT[m.type] || TINT.rigid });
    const name = `${m.id}, ${m.name || E.SHELL_TYPES[m.type][0]}`;
    return [body, s('g', { 'data-key': m.id, tabindex: 0, role: 'button', 'aria-label': name, 'aria-pressed': m.id === ui.sel }, s('title', null, name),
      m.mob && wheels(m).map((w) => s('rect', { x: w.x, y: w.y, width: 1.4, height: 0.7, rx: 0.3, fill: '#5A647C' })), body,
      hatches.includes(i) && s('rect', { x: n(L / 2 - 0.25), y: -0.9, width: 0.7, height: 1.8, fill: '#D9533B' }))];
  }

  function fit() {
    const box = el.getBoundingClientRect();
    if (drag) return;
    view = viewOf(mods, outside, box.width || 900, box.height || 500);
    const { x, y, w, h: tall, u } = view, layer = () => s('g'), pads = layer(), tops = layer(), texts = s('g', { class: 'texts' });
    const pad = (short) => n(Math.max(0, TOUCH * u - short)); // see-through edge that makes small things easy to hit
    const text = (words, below, big) => s('text', { y: n(below), 'font-size': n((big ? 13 : 11) * u), class: big ? 'id' : null }, words);
    const add = (item, a, nodes, body) => { const thing = { key: item.key || item.id, a, nodes, body }; things.set(thing.key, thing); put(thing, item.x, item.y); };
    let lines = '';
    for (let gx = Math.ceil(x / 5) * 5; gx < x + w; gx += 5) lines += `M${gx} ${n(y)}v${n(tall)}`;
    for (let gy = Math.ceil(y / 5) * 5; gy < y + tall; gy += 5) lines += `M${n(x)} ${gy}h${n(w)}`;
    joints = layer();
    things.clear();
    outside.forEach((e) => {
      const { d, w: wide, h: high, fill } = equipment(e), name = e.label || KIND[e.kind] || e.kind;
      const edge = s('path', { d, class: 'pad', 'stroke-width': pad(Math.min(wide, high)), 'data-key': e.key });
      const top = s('path', { d, fill, class: 'item', 'data-key': e.key, tabindex: 0, role: 'button', 'aria-label': name }, s('title', null, name));
      const label = e.label && text(e.label, high / 2 + 13 * u);
      pads.append(edge); tops.append(top);
      if (label) texts.append(label);
      add(e, 0, [[edge], [top], label && [label]].filter(Boolean));
    });
    mods.forEach((m, i) => {
      const L = footLength(m), [body, top] = moduleShape(m, i), label = text(m.id, 4.5 * u, true);
      const edge = s('rect', { x: n(-L / 2), y: n(-m.d / 2), width: n(L), height: n(m.d), class: 'pad', 'stroke-width': pad(Math.min(L, m.d)), 'data-key': m.id });
      pads.append(edge); tops.append(top); texts.append(label);
      add(m, m.a, [[edge, true], [top, true], [label]], body);
    });
    el.setAttribute('viewBox', [x, y, w, tall].map(n).join(' '));
    clear(el).append(s('path', { d: lines, class: 'lines' }), joints, pads, tops, texts);
    relate();
  }

  function down(event) {
    if (drag || !event.isPrimary || event.button > 0) return;
    const thing = things.get(keyOf(event));
    ground = thing ? null : [event.clientX, event.clientY];
    if (!thing) return;
    el.setPointerCapture(event.pointerId);
    drag = { thing, id: event.pointerId, x: thing.x, y: thing.y, from: [event.clientX, event.clientY], slack: event.pointerType === 'mouse' ? 4 : 9, moved: false };
  }

  function move(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.from[0], dy = event.clientY - drag.from[1];
    if (!drag.moved && Math.hypot(dx, dy) < drag.slack) return; // a tap that trembles is still a tap
    drag.moved = true;
    const x = snap(drag.x + dx * view.u, STEP), y = snap(drag.y - dy * view.u, STEP);
    if (x === drag.thing.x && y === drag.thing.y) return;
    put(drag.thing, x, y);
    relate();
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
    if (!moved) on.tap(thing.key);
    else if (thing.x !== x || thing.y !== y) on.move(thing.key, thing.x, thing.y);
  }

  // The browser took the pointer away: put the module back.
  function cancel(event) {
    ground = null;
    if (!drag || event.pointerId !== drag.id) return;
    const { thing, x, y } = drag;
    drag = null;
    put(thing, x, y);
    relate();
  }

  function key(event) {
    const thing = things.get(keyOf(event)), by = ARROWS[event.key];
    if (!thing || drag || (!by && event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    if (by) on.move(thing.key, thing.x + by[0] * STEP, thing.y + by[1] * STEP); else on.tap(thing.key);
  }

  const focus = (name) => { const top = things.has(name) && el.querySelector(`[tabindex][data-key="${name}"]`); if (top) top.focus({ preventScroll: true }); };
  return { el, fit, focus };
}
