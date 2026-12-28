// The small tag beside every figure, and the box that shows where the figure comes from.
import * as E from '../core/engine.js';
import { h } from './dom.js';
import { closePopover, popover } from './frame/popover.js';

const KINDS = {
  'published': ['P', 'Published figure'],
  'maker claim': ['M', 'Maker claim, not independently checked'],
  'reported': ['R', 'Reported figure'],
  'estimate': ['E', 'Estimate'],
  'calculated': ['K', 'Calculated from published figures'],
  'game value': ['G', 'Value from the training game']
};
export const closeSource = closePopover;

// What the box says: the kind of figure, the source, and its address.
export function sourceText(kind, id) {
  const src = typeof id === 'object' ? id : E.SOURCES[id];
  return h('div', { class: 'srctext' }, h('p', { class: 'srckind' }, KINDS[kind][1]), h('p', null, h('strong', null, src.title)), h('p', { class: 'muted' }, src.says),
    src.url && h('a', { href: src.url, target: '_blank', rel: 'noopener noreferrer' }, src.url));
}

// sourceTag('published', 'limit', 'Career limit') → a button to put next to that figure.
// Instead of an id in E.SOURCES it also takes { title, says, url }, which the component library uses.
export function sourceTag(kind, id, figure) {
  return h('button', { type: 'button', class: 'tag ' + KINDS[kind][0], 'aria-label': `${figure}: ${kind}. Show the source`,
    'aria-expanded': false, onClick: (event) => popover(event.currentTarget, 'Source', sourceText(kind, id), 'left') }, kind + ' ›');
}

// Where the limit in a line of the design review comes from: [kind, id], or null for a line that has no limit from outside.
export const reviewLimit = (name, days) => (/^Radiation/.test(name) ? ['published', 'limit'] : /^Room per person/.test(name) ? (days > 180 ? ['estimate', 'est'] : ['published', 'bvad']) : null);
