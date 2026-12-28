// The model tree: every module, connector and piece of equipment of the base in one list.
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { chosen, choose, jointName, moduleName, thingOf, typeOf } from './chosen.js';
import { overlaps } from './shapes.js';

const shut = new Set(); // groups that were closed, kept while the page is open

function group(name, rows, empty) {
  return h('details', { class: 'branch', open: !shut.has(name), onToggle: (event) => { if (event.target.open) shut.delete(name); else shut.add(name); } },
    h('summary', null, icon('chevron-right', 14), h('span', null, name), h('span', { class: 'count muted' }, rows.length)),
    rows.length ? h('ul', null, rows.map((x) => h('li', null, x))) : h('p', { class: 'muted' }, empty));
}

function row(app, key, sign, name, more, wrong) {
  const on = chosen.key === key;
  return h('button', { type: 'button', class: 'leaf' + (on ? ' on' : ''), 'aria-pressed': on, 'data-leaf': key, title: wrong, onClick: () => choose(app, on ? null : key) },
    icon(sign), h('span', { class: 'leafname' }, name), more && h('span', { class: 'muted' }, more), wrong && h('span', { class: 'warn', role: 'img', 'aria-label': wrong }, icon('triangle-alert', 14)));
}

export function modelTree(app, { mods, links, outside }) {
  const hit = overlaps(mods);
  return [
    group('Modules', mods.map((m) => row(app, m.id, typeOf(m)[2], `${m.id} ${moduleName(m)}`, `${m.d} × ${m.len} m`, hit.has(m.id) && 'Overlaps another module')), 'None yet.'),
    group('Connectors', links.map((l) => row(app, l.key, 'cable', `${l.a} to ${l.b}`, jointName(l.t))), mods.length > 1 ? 'None yet. Use the Connect tool.' : 'They join two modules.'),
    group('Outside', outside.map((e) => { const { name, sign } = thingOf(e); return row(app, e.key, sign, name); }), 'Comes with the choices under Systems.')
  ];
}
