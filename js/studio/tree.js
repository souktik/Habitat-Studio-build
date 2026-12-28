// The model tree: every module, connector and piece of equipment of the base in one list. Choose, hide or delete from here.
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { signOf, unitName } from '../library/units.js';
import { button } from '../frame/controls.js';
import { cad, isHidden } from './cad.js';
import { chosen, choose, flipHidden, jointName, moduleName, removeChosen, showAll, thingOf, typeOf } from './chosen.js';
import { overlaps } from './shapes.js';

const shut = new Set(); // groups that were closed, kept while the page is open

function group(name, rows, empty) {
  return h('details', { class: 'branch', open: !shut.has(name), onToggle: (event) => { if (event.target.open) shut.delete(name); else shut.add(name); } },
    h('summary', null, icon('chevron-right', 14), h('span', null, name), h('span', { class: 'count muted' }, rows.length)),
    rows.length ? h('ul', null, rows) : h('p', { class: 'muted' }, empty));
}

// Two small buttons take the place of the size while the pointer or the focus is on the line. removable: equipment follows from Systems, so it cannot be deleted here, but library parts can. inside: it is on a deck, so there is nothing to hide outside.
function row(app, key, sign, name, { more, wrong, removable, inside }) {
  const on = chosen.key === key, off = isHidden(key), small = (mark, words, onClick, props) => h('button', { type: 'button', class: 'leafbtn', 'aria-label': words, title: words, onClick, ...props }, icon(mark, 14));
  return h('li', { class: (on ? 'on' : '') + (off ? ' off' : '') },
    h('button', { type: 'button', class: 'leaf' + (on ? ' on' : ''), 'aria-pressed': on, 'data-leaf': key, 'data-keep': key, title: wrong || name, onClick: () => choose(app, on ? null : key) },
      icon(sign), h('span', { class: 'leafname' }, name), more && h('span', { class: 'muted size' }, more), wrong && h('span', { class: 'warn', role: 'img', 'aria-label': wrong }, icon('triangle-alert', 14))),
    h('span', { class: 'leafacts' }, removable && small('trash-2', `Delete ${name}`, () => removeRow(app, key)),
      !inside && small(off ? 'eye-off' : 'eye', off && !cad.hidden.has(key) ? 'Hidden with its module' : `${off ? 'Show' : 'Hide'} ${name}`, () => flipHidden(app, key), { 'data-hide': key, 'data-keep': 'eye ' + key, disabled: off && !cad.hidden.has(key) })));
}

function removeRow(app, key) { chosen.key = key; removeChosen(app); }

// Up and Down go from line to line, Left goes to the head of the group and closes it, Right opens it. Delete and H act on the line with the focus.
function onKey(app, event) {
  const lines = [...event.currentTarget.querySelectorAll('summary,.leaf')].filter((x) => x.matches('summary') || x.closest('details').open), at = lines.indexOf(event.target), to = (x) => { if (x) x.focus(); };
  if (at < 0 || event.ctrlKey || event.metaKey || event.altKey) return;
  const fold = event.target.closest('details'), head = event.target.matches('summary'), key = event.target.dataset.leaf;
  if (event.key === 'ArrowDown') to(lines[at + 1]);
  else if (event.key === 'ArrowUp') to(lines[at - 1]);
  else if (event.key === 'Home') to(lines[0]);
  else if (event.key === 'End') to(lines[lines.length - 1]);
  else if (event.key === 'ArrowLeft') { if (head) fold.open = false; else to(fold.querySelector('summary')); }
  else if (event.key === 'ArrowRight' && head) { if (fold.open) to(lines[at + 1]); else fold.open = true; }
  else if (event.key === 'Delete' && key) removeRow(app, key);
  else if (event.key === 'h' && key && event.target.closest('li').querySelector('[data-hide]')) flipHidden(app, key);
  else return;
  event.preventDefault();
}

// The left panel for workspace(): { name, body, foot }.
export function modelTree(app, { mods, links, outside, units }) {
  const hit = overlaps(mods), { size } = cad.hidden;
  const body = h('div', { onKeydown: (event) => onKey(app, event) },
    group('Modules', mods.map((m) => row(app, m.id, typeOf(m)[2], `${m.id} ${moduleName(m)}`, { more: `${m.d} × ${m.len} m`, wrong: hit.has(m.id) && 'Overlaps another module', removable: true })), 'None yet.'),
    group('Connectors', links.map((l) => row(app, l.key, 'cable', `${l.a} to ${l.b}`, { more: jointName(l.t), removable: true })), mods.length > 1 ? 'None yet. Use the Connect tool.' : 'They join two modules.'),
    group('Outside', outside.map((e) => { const { name, sign } = thingOf(e); return row(app, e.key, sign, name, { removable: !!e.part }); }), 'Comes with the choices under Systems.'),
    units.length > 0 && group('Library parts inside', units.map((u) => { const deck = u.at && mods.some((m) => m.id === u.at.m) && `${u.at.m}, deck ${u.at.dk + 1}`; return row(app, u.key, signOf(u.id), unitName(u), { more: deck || '', wrong: !deck && 'Stands on no deck yet', removable: true, inside: true }); })));
  return { name: 'Model', body, foot: size > 0 && button(size === 1 ? 'Show 1 hidden part' : `Show ${size} hidden parts`, () => showAll(app), { sign: 'eye' }) };
}
