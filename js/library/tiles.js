// The tiles of the component library and the search over them.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import * as lib from './parts.js';
import { thumbnail } from './pictures.js';

const { categories, tech } = E.LIBRARY;
const titles = Object.fromEntries(categories.map(([id, , name]) => [id, name]));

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
  thumbnail(part), h('span', { class: 'tiletext' }, h('span', { class: 'tilename' }, name), h('span', { class: 'muted' }, lib.plain(part.maker)), h('span', { class: 'tilestate' }, h('span', { class: lib.LOOK[part.status] }, part.status), count > 0 && h('span', { class: 'inbase' }, `${count} in base`))),
  h('span', { class: 'tilefigures' }, numbers.length ? numbers.map((x) => h('span', null, x)) : h('span', { class: 'muted' }, 'Mass not published')));
}
