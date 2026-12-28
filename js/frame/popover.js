// One small box at a time that belongs to a button: a menu, a source, a list of warnings. Escape or a press elsewhere closes it.
import { h } from '../dom.js';
import { icon } from '../icon.js';

const EDGE = 8;
let box = null, owner = null;

export function closePopover() {
  if (!box) return;
  const inside = box.contains(document.activeElement);
  box.remove();
  owner.setAttribute('aria-expanded', 'false');
  document.removeEventListener('keydown', onKey, true);
  document.removeEventListener('pointerdown', onPress, true);
  window.removeEventListener('resize', closePopover);
  const back = owner;
  box = owner = null;
  if (inside && back.isConnected) back.focus({ preventScroll: true });
}

function onKey(event) {
  if (event.key !== 'Escape') return;
  event.stopPropagation();
  closePopover();
}

function onPress(event) { if (!box.contains(event.target) && !owner.contains(event.target)) closePopover(); }

// Beside the button on the wished side, or on the other one if there is no room; always inside the window.
function place(side) {
  const a = owner.getBoundingClientRect(), { offsetWidth: w, offsetHeight: t } = box, W = window.innerWidth, H = window.innerHeight;
  const flip = { left: a.left - w - EDGE < EDGE, right: a.right + w + EDGE > W - EDGE, below: a.bottom + t + EDGE > H - EDGE, above: a.top - t - EDGE < EDGE }[side];
  const to = flip ? { left: 'right', right: 'left', below: 'above', above: 'below' }[side] : side, level = to === 'left' || to === 'right';
  const x = to === 'left' ? a.left - w - EDGE : to === 'right' ? a.right + EDGE : a.left, y = to === 'below' ? a.bottom + EDGE / 2 : to === 'above' ? a.top - t - EDGE : a.top;
  const keep = (v, size, all) => Math.max(EDGE, Math.min(all - size - EDGE, v));
  Object.assign(box.style, { left: keep(x, w, W) + 'px', top: keep(level ? a.top : y, t, H) + 'px' });
}

// Opens a box with a name and a Close button. Pressing the same button again closes it.
export function popover(button, name, content, side = 'below') {
  const again = owner === button;
  closePopover();
  if (again) return;
  owner = button;
  const close = h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Close', onClick: closePopover }, icon('x'));
  box = h('div', { class: 'popover', role: 'dialog', 'aria-label': name }, h('div', { class: 'pophead' }, h('h2', null, name), close), content);
  document.body.append(box);
  place(side);
  button.setAttribute('aria-expanded', 'true');
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('pointerdown', onPress, true);
  window.addEventListener('resize', closePopover);
  (box.querySelector('.popitem') || close).focus({ preventScroll: true });
}
