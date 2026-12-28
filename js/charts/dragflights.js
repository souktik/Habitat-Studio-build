// Dragging flights along the bat chart, with a mouse, a pen or a finger. The flight and its tankers follow the pointer, and a line shows where they would land.
// Where the chart is wider than its box, a finger scrolls it, so there a flight has to be held for a moment first.
import { h } from '../dom.js';

const SLACK = 5, SHAKY = 9, HOLD = 300, EDGE = 32, SPEED = 9; // px a mouse and a finger may tremble; ms; px from the edge where the chart scrolls by itself, and how fast

// places(id): from spots() in js/launch/order.js. move(id, to) makes the change. Returns { cancel, stop }.
export function dragFlights(el, places, move) {
  const line = h('div', { class: 'dropline' });
  let hand = null, frame = 0;
  const flight = (id) => el.querySelector(`[data-flight="${id}"]`), box = (f) => flight(f.id).querySelector('rect').getBoundingClientRect();
  const scrolls = () => el.scrollWidth > el.clientWidth + 1;

  function begin() {
    const { id, pointer } = hand, { group, rest, at, free } = places(id), ids = group.map((f) => String(f.id));
    const all = rest.map(box), own = group.map(box), x0 = el.getBoundingClientRect().left - el.scrollLeft;
    // Each place has two edges: the end of the flight before it and the start of the one after. They lie apart only where the dragged flights stand now.
    const edges = free.map((to) => ({ to, xs: [to > 0 && all[to - 1].right - x0, to < all.length && all[to].left - x0].filter((x) => x !== false) })).filter(({ xs }) => xs.length);
    const inks = [...el.querySelectorAll('.ink')].filter((x) => x.dataset.of.split(' ').every((k) => ids.includes(k)));
    Object.assign(hand, { on: true, at, to: at, edges, from: hand.x - x0, home: [Math.min(...own.map((b) => b.left)) - x0, Math.max(...own.map((b) => b.right)) - x0], parts: [...ids.map(flight), ...inks] });
    hand.parts.forEach((x) => x.classList.add('held'));
    el.classList.add('dragging');
    el.append(line);
    try { el.setPointerCapture(pointer); } catch { /* the finger has just been lifted */ }
    follow();
  }

  function follow() {
    const { left } = el.getBoundingClientRect(), x = hand.x - left + el.scrollLeft, { home, edges, at } = hand;
    let best = { far: Infinity, to: at, x: home[0] };
    if (x < home[0] || x > home[1]) edges.forEach(({ to, xs }) => xs.forEach((edge) => { const far = Math.abs(edge - x); if (far < best.far) best = { far, to, x: edge }; }));
    hand.to = best.to;
    line.style.left = `${best.x}px`;
    line.hidden = best.to === at;
    hand.parts.forEach((part) => part.setAttribute('transform', `translate(${(x - hand.from).toFixed(1)} 0)`));
  }

  // Near an edge the chart scrolls by itself.
  function glide() {
    frame = 0;
    if (!hand || !hand.on) return;
    const { left, right } = el.getBoundingClientRect(), by = hand.x < left + EDGE ? -SPEED : hand.x > right - EDGE ? SPEED : 0, before = el.scrollLeft;
    if (by && scrolls()) el.scrollLeft += by;
    if (el.scrollLeft !== before) { follow(); frame = requestAnimationFrame(glide); }
  }

  function end() {
    if (!hand) return;
    clearTimeout(hand.timer);
    cancelAnimationFrame(frame);
    frame = 0;
    if (hand.on) hand.parts.forEach((part) => { part.classList.remove('held'); part.removeAttribute('transform'); });
    el.classList.remove('dragging');
    line.remove();
    hand = null;
  }

  function down(event) {
    if (hand) { if (!event.isPrimary) end(); return; } // a second finger: put the flight back
    const button = event.target.closest('[data-flight]');
    if (!button || !event.isPrimary || event.button > 0) return;
    const touch = event.pointerType === 'touch';
    hand = { id: Number(button.dataset.flight), pointer: event.pointerId, x: event.clientX, start: [event.clientX, event.clientY], slack: touch ? SHAKY : SLACK, waits: touch && scrolls() };
    if (hand.waits) hand.timer = setTimeout(begin, HOLD);
  }
  function shift(event) {
    if (!hand || event.pointerId !== hand.pointer) return;
    if (!hand.on) {
      if (Math.hypot(event.clientX - hand.start[0], event.clientY - hand.start[1]) < hand.slack) return;
      if (hand.waits) { end(); return; } // it moved before it was held long enough: the finger scrolls
      begin();
    }
    hand.x = event.clientX;
    follow();
    if (!frame) frame = requestAnimationFrame(glide);
  }
  function up(event) {
    if (!hand || event.pointerId !== hand.pointer) return;
    const { on, id, to, at } = hand;
    end();
    if (!on) return;
    // The click that follows a drag chooses nothing.
    const still = (click) => { click.stopPropagation(); click.preventDefault(); };
    window.addEventListener('click', still, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', still, true));
    if (to !== at) move(id, to);
  }
  const lost = (event) => { if (hand && event.pointerId === hand.pointer) end(); };
  const key = (event) => { if (event.key === 'Escape' && hand && hand.on) { event.stopPropagation(); end(); } };
  const still = (event) => { if (hand && hand.on) event.preventDefault(); }; // keeps the page still under a finger that drags
  const menu = (event) => { if (hand && (hand.on || hand.waits)) event.preventDefault(); }; // a long press opens no menu

  const all = { pointerdown: down, pointermove: shift, pointerup: up, pointercancel: lost, touchmove: still, contextmenu: menu };
  el.classList.add('movable');
  Object.entries(all).forEach(([name, fn]) => el.addEventListener(name, fn, { passive: false }));
  window.addEventListener('keydown', key, true);
  return { cancel: end, stop() { end(); window.removeEventListener('keydown', key, true); } };
}
