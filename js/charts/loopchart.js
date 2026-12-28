// Draws the air and water loop as SVG. It gets boxes and arrows that are ready to draw; the words come from js/systems/loop.js.
import { h, s } from '../dom.js';

const WIDE = 150;

// The small triangle at the end of an arrow, pointing along its last piece.
function tip(d) {
  const [x0, y0, x, y] = d.match(/-?[\d.]+/g).slice(-4).map(Number), turn = Math.atan2(y - y0, x - x0) * 180 / Math.PI;
  return { d: 'M0 0L-12 -6.5L-12 6.5Z', transform: `translate(${x} ${y}) rotate(${turn.toFixed(1)})` };
}

const line = ({ d, color, off }) => s('g', { class: 'pipe' + (off ? ' off' : '') },
  s('path', { d, fill: 'none', stroke: off ? null : color, class: off ? null : 'flow slow' }),
  s('path', { ...tip(d), class: 'tip', fill: off ? null : color }));

const name = ({ label, lx, ly, at }) => label && s('text', { x: lx, y: ly, class: 'amount', 'text-anchor': at || 'middle' }, label);

function box(b, pick) {
  const tall = b.tall || 60, middle = b.x + WIDE / 2;
  return s('g', {
    class: 'loopbox' + (b.off ? ' absent' : ''), role: 'button', tabindex: 0, 'data-box': b.id, 'aria-pressed': false, 'aria-label': [b.title, ...b.lines].filter(Boolean).join('. '),
    onClick: () => pick(b.id),
    onKeydown: (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pick(b.id); } }
  },
  s('rect', { x: b.x, y: b.y, width: WIDE, height: tall, rx: 8, stroke: b.off ? null : b.color }),
  s('text', { x: middle, y: b.y + 24, class: 'boxname', 'text-anchor': 'middle' }, b.title),
  b.lines.map((text, i) => s('text', { x: middle, y: b.y + 43 + i * 17, class: 'boxline', 'text-anchor': 'middle' }, text)));
}

// Returns { el, choose, focus }. pick(id) is called when a box is pressed; choose(id) marks that box.
export function loopChart({ boxes, arrows }, pick) {
  const drawn = boxes.map((b) => box(b, pick));
  const svg = s('svg', { viewBox: '8 22 708 436', class: 'loop', role: 'group', 'aria-label': 'Diagram of the air and water loop with daily amounts' },
    [...arrows].sort((a, b) => Number(!!b.off) - Number(!!a.off)).map(line), arrows.map(name), drawn);
  return {
    el: h('div', { class: 'loopwrap' }, svg),
    choose: (id) => drawn.forEach((el) => {
      const on = el.getAttribute('data-box') === id;
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', String(on));
    }),
    focus: (id) => drawn.find((el) => el.getAttribute('data-box') === id).focus({ preventScroll: true })
  };
}
