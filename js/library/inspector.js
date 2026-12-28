// The inspector of the component library: picture, sizes to change, figures with their sources, and "Add to my base".
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { button, figures, head, iconButton, notice, part as section } from '../frame/controls.js';
import * as lib from './parts.js';
import { modelRows } from './model-table.js';
import { besidePerson } from './pictures.js';

const { params, size } = E.LIBRARY;

function sizeRow(part, p, change) {
  const now = lib.valuesOf(part)[p.key];
  const step = (by, sign, word) => {
    const next = Math.max(p.min, Math.min(p.max, +(now + by).toFixed(3)));
    return h('button', { type: 'button', onClick: () => change(p.key, next), 'aria-label': `${word}: ${p.label}`, 'data-step-by': by > 0 ? 'more' : 'less', disabled: next === now }, icon(sign, 14));
  };
  return h('div', { class: 'line sizes', role: 'group', 'aria-label': p.label }, h('span', { class: 'muted' }, p.label), h('span', { class: 'number' }, step(-p.step, 'minus', 'Less'), h('output', null, p.show(now)), step(p.step, 'plus', 'More')));
}

const rows = (part, list) => figures(list.map(([name, value, kind]) => [name, value, kind, lib.sourceOf(part, kind)]));

// said: { text, key, warn } after adding, or null. act: { change(key, value) (no key: back to the usual sizes), add(), show(key) }. Returns the panel for workspace().
export function partPanel(app, part, have, said, { change, add, show }) {
  const mine = have.filter((x) => x.id === part.id), { lines, fn } = lib.effect(app.c, part), stop = lib.blocked(app.c, part), sizes = params(part);
  return {
    name: 'Inspector', of: part.id,
    foot: button('Add to my base', () => { if (!stop) add(); }, { main: true, sign: 'plus', 'aria-disabled': !!stop }), // not `disabled`, so the keyboard keeps its place
    body: [head(lib.nameOf(part), h('span', null, lib.plain(part.maker), '. ', h('span', { class: lib.LOOK[part.status] }, part.status))),
      (said || stop) && h('div', { class: 'part', role: 'status' }, said ? [notice(!said.warn, said.text), button('Show where it stands', () => show(said.key))] : notice(false, stop)),
      besidePerson(part),
      section('Size of the model', figures(modelRows(part, lib.nameOf(part)))),
      mine.length > 0 && section('In your base', mine.map((x) => h('div', { class: 'line mine' }, h('span', null, x.name), h('span', { class: 'muted' }, x.mass ? E.format.tonnes(x.mass) : lib.isLander(part) ? 'adds no mass' : 'mass not published'), iconButton('trash-2', `Remove ${x.name}`, () => lib.removePart(app, x), { tip: 'left' })))),
      sizes.length > 0 && section('Sizes', sizes.map((p) => sizeRow(part, p, change)), lib.isChanged(part) && button('Back to the usual sizes', () => change(null), { sign: 'rotate-ccw' })),
      section('Figures', rows(part, size(part, lib.valuesOf(part)).out)),
      section('What adding it does', lines.map((x) => h('p', { class: 'muted' }, x)), fn && button(`Open ${E.FUNCTIONS.find((f) => f.id === fn).name} under Systems`, () => { app.fn = fn; app.go('build', 'systems'); })),
      section('Facts', rows(part, part.facts.filter(([, value]) => value !== 'assumed for drawing')), part.src ? h('p', null, 'Source: ', h('a', { href: part.src, target: '_blank', rel: 'noopener noreferrer' }, part.srcName || part.src)) : h('p', { class: 'muted' }, 'A part of the training game, so it has no source.'))]
  };
}
