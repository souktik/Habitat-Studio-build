// The checks "Can people live in it?" beside the floor plan. Each thing that is wrong opens the place where it is put right.
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { noticeTo, part } from '../frame/controls.js';
import { sourceTag } from '../source.js';
import { openFix } from './fixes.js';
import { LIMITS, living } from './living.js';

const MOST = 6; // faults shown for one check

export function livingPart(app) {
  const rows = living(app.c), looked = rows.filter((r) => r.ok !== null);
  if (!looked.length) return part('Can people live in it?', h('p', { class: 'muted' }, 'The checks start when something is placed inside.'));
  return part('Can people live in it?', h('ul', { class: 'checks living' }, rows.map((r) => h('li', { 'data-check': r.id, 'aria-label': `${r.ok === null ? 'Nothing to check yet' : r.ok ? 'Met' : 'Missed'}: ${r.name}` },
    h('span', { class: r.ok ? 'good' : r.ok === null ? 'muted' : 'warn' }, icon(r.ok ? 'circle-check' : r.ok === null ? 'minus' : 'triangle-alert')), h('span', { class: r.ok === null ? 'muted' : null }, r.name)))),
  rows.map((r) => [...r.faults.slice(0, MOST).map(({ text, fix }) => h('div', { 'data-fault': r.id }, noticeTo(`${r.id === 'private' ? 'Needs a wall and a door' : r.id === 'suit' ? 'Too small for a suit' : r.id === 'decks' ? 'Not reached' : r.id === 'swing' ? 'Swings into an item' : 'Cannot be reached'}: ${text}`, () => openFix(app, fix)))), r.faults.length > MOST && h('p', { class: 'muted' }, `And ${r.faults.length - MOST} more like this.`)]),
  h('p', { class: 'muted' }, LIMITS, ' ', sourceTag('estimate', 'est', 'Limits of these checks')));
}
