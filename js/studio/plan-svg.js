// The site plan drawing: modules, connectors and outside equipment seen from above, and moving them by mouse, touch or arrow keys.
import * as E from '../../core/engine.js';
import { s, clear } from '../dom.js';
import { cad, isHidden, stepNow } from './cad.js';
import { thingOf } from './chosen.js';
import { roam } from './roam.js';
import { ruler, spotsOf } from './ruler.js';
import { TINT, cornerRadius, equipment, footLength, overlaps, snap, viewOf, wheels } from './shapes.js';

const TOUCH = 44; // pixels a finger needs
const JOINT = { tunnel: '#7C8CA0', node: '#4A5D70', airlock: '#C08A12' };
const BARS = [1, 2, 5, 10, 20, 50, 100];
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const n = (v) => +v.toFixed(2);

// ui.tool 'measure': a press sets a point instead. on.marked() is called for each one.
// on.tap(key or null) and on.move(key, x, y) report what the person did; on.inset() says how much of each side is covered by a panel. ui.key is what is chosen.
// Returns { el, fit, focus, zoom(by) }. Call fit() once el is on the page, and again when its size changes.
export function sitePlan(app, ui, on) {
  const { mods, links, hatches } = E.layout(app.c), outside = E.outsideItems(app.c);
  const things = new Map(); // key → { key, x, y, a, nodes }
  let view = null, drag = null, ground = null, joints = null, fitted = 1, drawing = 0; // fitted: metres in one pixel when the whole base is on show
  const el = s('svg', { class: 'plan site', role: 'group', 'aria-label': 'Site plan seen from above. Choose a module with Enter. Move modules and equipment with the arrow keys.',
    onPointerleave: () => { if (ui.tool === 'measure') tape.leave(); },
    onPointerdown: down, onPointermove: move, onPointerup: up, onPointercancel: cancel, onLostpointercapture: cancel, onKeydown: key,
    onTouchstart: (event) => { if (keyOf(event)) event.preventDefault(); } }); // a finger on a module moves it, not the page

  const measuring = () => ui.tool === 'measure';
  const place = (event) => { const box = el.getBoundingClientRect(); return [view.x + (event.clientX - box.left) * view.u, -view.y - (event.clientY - box.top) * view.u]; };
  const tape = ruler('plan', { point: place, u: () => view.u, step: () => cad.snap && stepNow(), spots: () => [...mods.filter((m) => !isHidden(m.id)).flatMap((m) => spotsOf({ x: m.x, y: m.y, w: footLength(m), h: m.d, a: m.a, round: m.o === 'standing' })), ...outside.filter((e) => !isHidden(e.key)).flatMap((e) => { const { w, h: high, round } = equipment(e); return spotsOf({ x: e.x, y: e.y, w, h: high, a: e.a, round }); })] }, () => on.marked());
  // Many moves of the wheel or the hand can come before the next picture; one drawing is enough, and the focus stays on its part.
  const again = () => { if (!drawing) drawing = requestAnimationFrame(() => { drawing = 0; const at = el.contains(document.activeElement) && document.activeElement.getAttribute('data-key'); fit(); if (at) focus(at); }); };
  const hand = roam(el, { now: () => ({ x: view.x + (view.left + view.free / 2) * view.u, y: -view.y - view.H / 2 * view.u, u: view.u, ...cad.plan }), middle: () => [view.left + view.free / 2, view.H / 2], whole: () => fitted, changed: again });

  function keyOf(event) { const hit = event.target.closest('[data-key]'); return hit && hit.getAttribute('data-key'); }

  function put(thing, x, y) {
    Object.assign(thing, { x, y });
    thing.nodes.forEach(([node, turns]) => node.setAttribute('transform', `translate(${n(x)} ${n(-y)})` + (turns ? ` rotate(${n(-thing.a)})` : '')));
  }

  // The parts that depend on more than one module: connectors, and the pink outline on modules that overlap.
  function relate() {
    const now = mods.map((m) => { const { x, y } = things.get(m.id); return { ...m, x, y }; }), hit = overlaps(now.filter((m) => !isHidden(m.id)));
    clear(joints).append(...links.filter(([a, b]) => !isHidden(`${mods[a].id}-${mods[b].id}`)).map(([a, b, t]) => {
      const p = now[a], q = now[b], c = JOINT[t] || JOINT.tunnel, id = `${p.id}-${q.id}`, ends = { x1: n(p.x), y1: n(-p.y), x2: n(q.x), y2: n(-q.y) };
      return s('g', { 'data-link': id, class: 'joint' }, id === ui.key && s('line', { ...ends, class: 'jointon' }), s('line', { ...ends, class: 'pad', 'stroke-width': n(24 * view.u) }), s('line', { x1: n(p.x), y1: n(-p.y), x2: n(q.x), y2: n(-q.y), stroke: c, 'stroke-width': t === 'tunnel' ? 1.5 : 1.8, 'stroke-dasharray': t === 'tunnel' ? '0.6 0.25' : null }),
        t !== 'tunnel' && s('circle', { cx: n((p.x + q.x) / 2), cy: n(-(p.y + q.y) / 2), r: 1.1, fill: c }));
    }));
    mods.forEach((m) => things.get(m.id).body.setAttribute('class', 'body' + (hit.has(m.id) ? ' bad' : m.id === ui.key ? ' on' : '')));
  }

  function moduleShape(m, i) {
    const L = footLength(m), body = s('rect', { x: n(-L / 2), y: n(-m.d / 2), width: n(L), height: n(m.d), rx: cornerRadius(m), fill: TINT[m.type] || TINT.rigid, style: { '--tint': TINT[m.type] || TINT.rigid } });
    const name = `${m.id}, ${m.name || E.SHELL_TYPES[m.type][0]}`;
    return [body, s('g', { 'data-key': m.id, tabindex: 0, role: 'button', 'aria-label': name, 'aria-pressed': m.id === ui.key }, s('title', null, name),
      m.mob && wheels(m).map((w) => s('rect', { x: w.x, y: w.y, width: 1.4, height: 0.7, rx: 0.3, fill: '#5A647C' })), body, s('path', { d: seams(m), class: 'seams' }),
      hatches.includes(i) && s('rect', { x: n(L / 2 - 0.25), y: -0.9, width: 0.7, height: 1.8, fill: '#D9533B' }))];
  }

  // Lines on the hull, so that a module reads as one on a drawing: rings where its ends begin, or the round deck of a standing one.
  function seams(m) {
    const L = footLength(m), r = m.d / 2;
    if (m.o === 'standing') return `M${n(-r * 0.6)} 0a${n(r * 0.6)} ${n(r * 0.6)} 0 1 0 ${n(r * 1.2)} 0a${n(r * 0.6)} ${n(r * 0.6)} 0 1 0 ${n(-r * 1.2)} 0`;
    return [-1, 1].map((side) => `M${n(side * (L / 2 - m.d * 0.22))} ${n(-r)}v${n(m.d)}`).join('');
  }

  // The size of the chosen module, drawn as dimension lines beside it.
  function dimensions(m) {
    const { u } = view, L = footLength(m), off = 16 * u, r = m.d / 2, over = ((m.a % 360) + 360) % 360, flip = over > 90 && over <= 270;
    // The width stands at the end without a connector, if there is one.
    const at = links.filter(([a, b]) => mods[a].id === m.id || mods[b].id === m.id).map(([a, b]) => { const o = mods[mods[a].id === m.id ? b : a], t = m.a * Math.PI / 180; return (o.x - m.x) * Math.cos(t) + (o.y - m.y) * Math.sin(t); });
    const end = (at.some((v) => v < -L / 2) && !at.some((v) => v > L / 2) ? 1 : -1) * (L / 2 + off);
    const one = (x1, y1, x2, y2, words) => {
      const up = x1 === x2, tick = 4 * u, x = (x1 + x2) / 2, y = (y1 + y2) / 2, turn = up ? -90 : 0;
      return [s('path', { d: `M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}` + [[x1, y1], [x2, y2]].map(([px, py]) => `M${n(px - tick)} ${n(py + tick)}L${n(px + tick)} ${n(py - tick)}`).join('') }),
        s('text', { transform: `translate(${n(x)} ${n(y)}) rotate(${turn + (flip ? 180 : 0)}) translate(0 ${n((flip ? 13 : -5) * u)})`, 'font-size': n(12 * u) }, words)];
    };
    return s('g', { class: 'dims' }, one(-L / 2, -r - off, L / 2, -r - off, L.toFixed(1) + ' m'), one(end, r, end, -r, m.d.toFixed(1) + ' m'));
  }

  // A scale bar in the lower left corner of the free part of the view.
  function scaleBar(left, height) {
    const { x, y, u } = view, size = BARS.find((b) => b / u >= 60) || 100, px = x + (left + 16) * u, py = y + (height - 18) * u;
    return s('g', { class: 'scalebar', transform: `translate(${n(px)} ${n(py)})` }, s('path', { d: `M0 ${n(-5 * u)}V0H${size}V${n(-5 * u)}` }), s('text', { x: n(size / 2), y: n(-5 * u), 'font-size': n(12 * u) }, size + ' m'));
  }

  // View of the whole window; the base is fitted into the part of it that no panel covers.
  function freeView(box) {
    const W = box.width || 900, H = box.height || 500, { left, right } = on.inset(), free = Math.max(200, W - left - right), v = viewOf(mods, outside, free, H), { plan } = cad;
    fitted = v.u;
    if (plan) Object.assign(v, { u: plan.u, x: plan.x - free / 2 * plan.u, y: -plan.y - H / 2 * plan.u, h: H * plan.u });
    return { ...v, x: v.x - left * v.u, w: W * v.u, left, free, H };
  }

  function fit() {
    const box = el.getBoundingClientRect();
    if (drag) return;
    view = freeView(box);
    el.classList.toggle('zoomed', !!cad.plan);
    el.classList.toggle('measuring', measuring());
    const { x, y, w, h: tall, u } = view, layer = () => s('g'), pads = layer(), tops = layer(), texts = s('g', { class: 'texts' });
    const pad = (short) => n(Math.max(0, TOUCH * u - short)); // see-through edge that makes small things easy to hit
    const text = (words, below, big) => s('text', { y: n(below), 'font-size': n((big ? 13 : 12) * u), class: big ? 'id' : null }, words);
    const add = (item, a, nodes, body) => { const thing = { key: item.key || item.id, a, nodes, body }; things.set(thing.key, thing); put(thing, item.x, item.y); };
    const grid = (every) => {
      let lines = '';
      for (let gx = Math.ceil(x / every) * every; gx < x + w; gx += every) lines += `M${gx} ${n(y)}v${n(tall)}`;
      for (let gy = Math.ceil(y / every) * every; gy < y + tall; gy += every) lines += `M${n(x)} ${gy}h${n(w)}`;
      return lines;
    };
    joints = layer();
    things.clear();
    outside.forEach((e) => {
      const { d, w: wide, h: high, fill, far = [wide, high] } = equipment(e), name = thingOf(e).name;
      const edge = s('path', { d, class: 'pad', 'stroke-width': pad(Math.min(wide, high)), 'data-key': e.key });
      const top = s('path', { d, fill, style: { '--tint': fill }, class: 'item' + (e.key === ui.key ? ' on' : ''), 'data-key': e.key, tabindex: 0, role: 'button', 'aria-label': name, 'aria-pressed': e.key === ui.key }, s('title', null, name));
      const label = e.label && text(e.label, far[1] / 2 + 13 * u);
      if (!isHidden(e.key)) { pads.append(edge); tops.append(top); }
      if (label && !isHidden(e.key)) texts.append(label);
      add(e, e.a || 0, [[edge, true], [top, true], label && [label]].filter(Boolean));
    });
    mods.forEach((m, i) => {
      const L = footLength(m), [body, top] = moduleShape(m, i), label = text(m.id, 4.5 * u, true);
      const edge = s('rect', { x: n(-L / 2), y: n(-m.d / 2), width: n(L), height: n(m.d), class: 'pad', 'stroke-width': pad(Math.min(L, m.d)), 'data-key': m.id });
      if (!isHidden(m.id)) { pads.append(edge); tops.append(top); texts.append(label); }
      const dims = m.id === ui.key && !isHidden(m.id) && dimensions(m);
      if (dims) texts.append(dims);
      add(m, m.a, [[edge, true], [top, true], [label], dims && [dims, true]].filter(Boolean), body);
    });
    el.setAttribute('viewBox', [x, y, w, tall].map(n).join(' '));
    clear(el).append(...[u < 0.14 && s('path', { d: grid(1), class: 'lines fine' }), s('path', { d: grid(u < 0.7 ? 5 : 50), class: 'lines' }), joints, pads, tops, texts, tape.layer, scaleBar(view.left, view.H)].filter(Boolean));
    relate();
    tape.draw();
  }

  function down(event) {
    if (hand.down(event)) { // a second finger: zoom, and put back what the first one held
      if (drag) { put(drag.thing, drag.x, drag.y); drag = null; relate(); }
      ground = null;
      return;
    }
    if (drag || !event.isPrimary || event.button > 0) return;
    const thing = !measuring() && things.get(keyOf(event));
    const link = event.target.closest('[data-link]');
    ground = thing ? null : { at: [event.clientX, event.clientY], last: [event.clientX, event.clientY], link: link ? link.getAttribute('data-link') : null, moved: false };
    if (!thing) return;
    el.setPointerCapture(event.pointerId);
    drag = { thing, id: event.pointerId, x: thing.x, y: thing.y, from: [event.clientX, event.clientY], slack: event.pointerType === 'mouse' ? 4 : 9, moved: false };
  }

  function move(event) {
    if (hand.move(event)) return;
    if (ground && event.isPrimary && event.buttons) {
      if (!ground.moved && Math.hypot(event.clientX - ground.at[0], event.clientY - ground.at[1]) < 6) return;
      if (event.pointerType === 'touch' && !cad.plan && window.innerWidth <= 860) return; // there one finger scrolls the page until the plan is zoomed
      if (!ground.moved) { ground.moved = true; el.setPointerCapture(event.pointerId); el.classList.add('moving'); }
      hand.pan(event.clientX - ground.last[0], event.clientY - ground.last[1]);
      ground.last = [event.clientX, event.clientY];
      return;
    }
    if (measuring() && event.pointerType !== 'touch') { tape.hover(event); return; }
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.from[0], dy = event.clientY - drag.from[1];
    if (!drag.moved && Math.hypot(dx, dy) < drag.slack) return; // a tap that trembles is still a tap
    drag.moved = true;
    const x = snap(drag.x + dx * view.u, stepNow()), y = snap(drag.y - dy * view.u, stepNow());
    if (x === drag.thing.x && y === drag.thing.y) return;
    put(drag.thing, x, y);
    relate();
  }

  function up(event) {
    if (hand.up(event)) { ground = null; return; }
    if (!drag) {
      const press = ground;
      ground = null;
      el.classList.remove('moving');
      if (press && !press.moved && event.isPrimary) { if (measuring()) tape.press(event); else on.tap(press.link); }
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
    hand.up(event);
    ground = null;
    el.classList.remove('moving');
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
    const next = (v, k) => (k ? snap(v + k * stepNow(), stepNow()) : v);
    if (by) on.move(thing.key, next(thing.x, by[0]), next(thing.y, by[1])); else if (measuring()) tape.add([thing.x, thing.y]); else on.tap(thing.key);
  }

  const focus = (name) => { const top = things.has(name) && el.querySelector(`[tabindex][data-key="${name}"]`); if (top) top.focus({ preventScroll: true }); };
  return { el, fit, focus, zoom: (by) => hand.zoom(by) };
}
