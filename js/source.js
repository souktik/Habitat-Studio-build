// The small tag beside every figure, and the box that shows where the figure comes from.
import * as E from '../core/engine.js';
import { h } from './dom.js';

const KINDS = {
  'published': ['P', 'Published figure'],
  'maker claim': ['M', 'Maker claim, not independently checked'],
  'reported': ['R', 'Reported figure'],
  'estimate': ['E', 'Estimate'],
  'calculated': ['K', 'Calculated from published figures'],
  'game value': ['G', 'Value from the training game']
};
let box = null, opener = null;

export function closeSource() {
  if (!box) return;
  const inside = box.contains(document.activeElement);
  box.remove();
  box = null;
  document.removeEventListener('keydown', onKey);
  if (inside && opener && opener.isConnected) opener.focus();
  opener = null;
}

function onKey(event) { if (event.key === 'Escape') closeSource(); }

function openSource(kind, id, button) {
  closeSource();
  const src = typeof id === 'object' ? id : E.SOURCES[id];
  opener = button;
  const close = h('button', { type: 'button', class: 'pm', 'aria-label': 'Close source', onClick: closeSource }, '✕');
  box = h('div', { class: 'pop', role: 'dialog', 'aria-label': 'Source' },
    h('div', { class: 'row' }, h('span', { class: 'small', style: 'color:var(--orange);font-weight:700' }, KINDS[kind][1]), close),
    h('div', { style: 'font-weight:700' }, src.title),
    h('div', { class: 'muted', style: 'margin:6px 0' }, src.says),
    src.url && h('a', { href: src.url, target: '_blank', rel: 'noopener noreferrer' }, src.url));
  document.body.append(box);
  document.addEventListener('keydown', onKey);
  close.focus();
}

// sourceTag('published', 'limit', 'Career limit') → a button to put next to that figure.
// Instead of an id in E.SOURCES it also takes { title, says, url }, which the component library uses.
export function sourceTag(kind, id, figure) {
  return h('button', { type: 'button', class: 'tag ' + KINDS[kind][0], 'aria-label': `${figure}: ${kind}. Show the source`,
    onClick: (event) => openSource(kind, id, event.currentTarget) }, kind + ' ›');
}

// Where the limit in a line of the design review comes from: [kind, id], or null for a line that has no limit from outside.
export const reviewLimit = (name, days) => (/^Radiation/.test(name) ? ['published', 'limit'] : /^Room per person/.test(name) ? (days > 180 ? ['estimate', 'est'] : ['published', 'bvad']) : null);
