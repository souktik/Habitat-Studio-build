// The tiles of the component library, the search over them, and the simple drawing of a part.
import * as E from '../../core/engine.js';
import { h, s } from '../dom.js';
import * as lib from './parts.js';

const { categories, tech, draw } = E.LIBRARY;
const box = (all) => all.map((x) => x.toFixed(2)).join(' ');
const titles = Object.fromEntries(categories.map(([id, , name]) => [id, name]));

// The drawing is in metres with the ground at y = 0. With a person beside it when `scale` is true.
export function drawing(part, scale) {
  const d = draw(part, lib.valuesOf(part)), tall = Math.max(d.h, 2);
  return s('svg', { class: 'partpic', viewBox: scale ? box([-1.8, -(tall + 0.4), d.w + 2.4, tall + 0.7]) : box([-0.3, -(d.h + 0.3), d.w + 0.6, d.h + 0.6]),
    preserveAspectRatio: 'xMidYMid meet', ...(scale ? { role: 'img', 'aria-label': `Simple drawing of ${lib.nameOf(part)} with a person for scale` } : { 'aria-hidden': 'true' }) },
  s('path', { class: 'body', d: d.body }), s('path', { class: 'lines', d: d.lines }), s('path', { class: 'acc', d: d.acc }), scale && s('path', { class: 'person', d: lib.PERSON }));
}

export const kinds = (have) => [['all', `All kinds (${tech.length})`], ['mine', `In my base (${tech.filter((t) => lib.countIn(have, t)).length})`], ...categories.map(([id, , name]) => [id, `${name} (${tech.filter((t) => t.cats.includes(id)).length})`])];

// Every word that is typed has to be in the name, maker, status or kind.
export function find(cat, words, have) {
  const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
  return tech.filter((t) => (cat === 'all' || (cat === 'mine' ? lib.countIn(have, t) > 0 : t.cats.includes(cat)))
    && wanted.every((word) => `${lib.nameOf(t)} ${t.maker} ${t.status} ${t.cats.map((id) => titles[id]).join(' ')}`.toLowerCase().includes(word)));
}

export function tile(part, count, on, pick) {
  const name = lib.nameOf(part), numbers = lib.tileFigures(part);
  return h('button', { type: 'button', class: 'parttile' + (on ? ' on' : ''), 'data-part': part.id, 'aria-pressed': on, onClick: () => pick(part),
    'aria-label': [name, lib.plain(part.maker), part.status, ...numbers, count && `${count} in your base`].filter(Boolean).join(', ') },
  drawing(part), h('span', { class: 'tiletext' }, h('span', { class: 'tilename' }, name), h('span', { class: 'muted' }, lib.plain(part.maker)), h('span', { class: 'tilestate' }, h('span', { class: lib.LOOK[part.status] }, part.status), count > 0 && h('span', { class: 'inbase' }, `${count} in base`))),
  h('span', { class: 'tilefigures' }, numbers.length ? numbers.map((x) => h('span', null, x)) : h('span', { class: 'muted' }, 'Mass not published')));
}
