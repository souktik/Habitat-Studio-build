// The middle of the frame: tool rail, and the view with a panel floating over each side of it.
// Below 1280 px the panels are drawers: closed until asked for. Which panels were opened or closed by hand is kept while the page is open.
import { h } from '../dom.js';

const page = document.documentElement, asked = {}; // asked.left: 'open', 'closed', or nothing for the usual
let now = null;

const seen = (el) => !!el && getComputedStyle(el).display !== 'none';

// How much of each side of the view the panels cover, in pixels. An open drawer counts like any panel, so what the view shows gets narrower instead of lying under it.
function inset() {
  const none = { left: 0, right: 0 };
  if (!now || window.innerWidth <= 860) return none;
  const { left, right } = now.panels, W = now.view.clientWidth;
  return { left: seen(left) ? left.offsetLeft + left.offsetWidth : 0, right: seen(right) ? W - right.offsetLeft : 0 };
}

function fit() {
  if (!now) return;
  lend();
  if (narrow() && seen(now.panels.left) && seen(now.panels.right)) setPanel('left', false); // the window became narrower: one drawer at a time
  const { left, right } = inset();
  now.view.style.setProperty('--in-l', left + 'px');
  now.view.style.setProperty('--in-r', right + 'px');
  document.querySelectorAll('[data-panel]').forEach((x) => { const panel = now.panels[x.dataset.panel]; x.hidden = !panel; x.setAttribute('aria-pressed', seen(panel)); if (panel) x.setAttribute('aria-label', panel.getAttribute('aria-label')); });
  now.refit();
}

const narrow = () => window.innerWidth < 1280 && window.innerWidth > 860; // the panels are drawers

// An empty screen that sends people to a panel opens it, once, if it is a drawer that nobody closed. It goes back when the screen is no longer empty.
const closed = {}; // sides that were closed by hand
let lent = null; // lent: { side, for } the panel that was opened for an empty screen
function lend() {
  const side = ['left', 'right'].find((x) => now.panels[x] && now.needs[x]), about = side && now.panels[side].getAttribute('aria-label');
  if (lent && lent.for !== about) {
    if (lent.side) { delete asked[lent.side]; delete page.dataset[lent.side]; }
    lent = null;
  }
  if (!side || lent || !narrow()) return;
  lent = { side: null, for: about };
  if (closed[side] || seen(now.panels[side])) return;
  setPanel(side === 'left' ? 'right' : 'left', false);
  setPanel(side, true);
  lent.side = side;
}

function setPanel(side, open) {
  if (lent && lent.side === side) lent.side = null; // someone else decides now
  asked[side] = open ? 'open' : 'closed';
  page.dataset[side] = asked[side];
}

export function togglePanel(side) {
  const panel = now && now.panels[side];
  if (!panel) return;
  const open = !seen(panel);
  if (open && window.innerWidth < 1280) setPanel(side === 'left' ? 'right' : 'left', false); // one drawer at a time
  setPanel(side, open);
  closed[side] = !open;
  panel.classList.toggle('moving', open);
  fit();
}

// For a new choice on a narrow window: the inspector is a closed drawer there, so open it. On a phone all panels stand in one column: a choice from the list on the left brings the inspector into sight, a choice in the picture does not move the page.
// sight: bring it into sight on a phone from anywhere.
export function showInspector(sight = false) {
  if (narrow()) {
    setPanel('left', false);
    setPanel('right', true);
    fit();
  }
  if (window.innerWidth <= 860 && (fromList || sight)) requestAnimationFrame(() => requestAnimationFrame(() => { const panel = now && now.panels.right; if (panel) panel.scrollIntoView({ block: 'start' }); })); // after the screen is drawn again
}
let fromList = false; // true while a press in the left panel is being handled
document.addEventListener('click', (event) => { fromList = Boolean(event.target.closest && event.target.closest('.panel-left')); setTimeout(() => { fromList = false; }); }, true);

const panel = (side, { name, top, body, foot, of, first }) => h('aside', { class: `glass panel-${side}${first ? ' first' : ''}`, 'aria-label': name }, top && h('div', { class: 'paneltop' }, top), h('div', { class: 'keepscroll', 'data-of': of }, body), foot && h('div', { class: 'panelfoot' }, foot));

// parts: { tools: buttons of the rail (null makes a gap; leave it out for a screen without tools), left and right: { name, body, top and foot (above and below the part that scrolls), of (what it is about; the list stays scrolled while this is the same), needed (the screen is empty and its text sends people to this panel, so it is opened if it is a drawer), first (left only: the screen starts here, so it stays open on a narrow window and comes before the inspector on a phone) }, view: what fills the middle, over: small things on it, refit(): called when the free area changes }.
// Returns { inset, fit, stop }. Call fit() once the view can be drawn, and stop() on leaving.
export function workspace(root, { tools, left, right, view, over, refit }) {
  const panels = { left: left && panel('left', left), right: right && panel('right', right) };
  const middle = h('div', { class: 'view' }, view, over, panels.left, panels.right);
  const rail = tools && h('div', { class: 'toolrail', role: 'toolbar', 'aria-label': 'Tools', 'aria-orientation': 'vertical' }, tools.map((x) => x || h('span', { class: 'split' })));
  root.append(h('div', { class: 'workspace' + (tools ? '' : ' norail') }, rail, middle));
  const mine = { view: middle, panels, refit, needs: { left: left && left.needed, right: right && right.needed } };
  now = mine;
  window.addEventListener('resize', fit);
  return { inset, fit, stop() { window.removeEventListener('resize', fit); if (now === mine) now = null; } };
}
