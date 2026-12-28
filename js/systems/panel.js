// The inspector of the Systems screen: how one function stands, how it works, its choices, and the figures behind them.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { choice, figures, head, notice, part, stepper } from '../frame/controls.js';
import { sourceTag } from '../source.js';
import { choices } from './choices.js';
import { standing } from './functions.js';
import { lesson } from './lessons.js';

const KINDS = { P: 'published', M: 'maker claim', R: 'reported', E: 'estimate', K: 'calculated' };
const tag = ([kind, src], figure) => sourceTag(KINDS[kind], src, figure);
const said = (text, from, name = text) => h('div', { class: 'said' }, h('span', { class: 'muted' }, text), from && tag(from, name));

const option = (title, now, set) => ([value, name, sub, kind, src]) => h('div', { class: 'option' + (now === value ? ' on' : '') },
  h('button', { type: 'button', 'aria-pressed': now === value, 'aria-label': `${title}: ${name}${sub ? '. ' + sub : ''}`, onClick: () => now !== value && set(value) },
    h('span', { class: 'dot' }), h('span', null, h('span', { class: 'optname' }, name.replaceAll(' · ', ', ')), sub && h('span', { class: 'muted' }, sub))),
  kind && tag([kind, src], name));

function control(app, x, change) {
  const { title, key, options, inc, max, min, unit, sub, tag: from } = x, now = app.c.design[key], set = (value) => change(key, value);
  if (x.type === 'note') return said(x.text, x.tag);
  if (x.type === 'row') return part(title, choice(title, options, now, set));
  if (x.type === 'list') return part(title, h('div', { class: 'options', role: 'group', 'aria-label': title }, options.map(option(title, now, set))));
  return part(title, h('div', { class: 'line amount', role: 'group', 'aria-label': title }, stepper(title, now, { step: inc, unit, low: min, high: max, whole: true }, set), h('span', { class: 'muted' }, unit), from && tag(from, title)), sub && said(sub));
}

function howItWorks(id, site, open, toggle) {
  const { lead, leadTag, real, realTag } = lesson(id, site === 'mars');
  return h('details', { class: 'lesson', open, onToggle: (event) => toggle(event.target.open) }, h('summary', null, icon('chevron-right', 14), 'How it works'),
    said(lead, leadTag, 'How it works'), said(real, realTag, 'Where it is used'));
}

// change(key, value) sets one choice. Returns the panel for workspace().
export function functionPanel(app, id, { open, toggle, change }) {
  const { c } = app, result = app.result(), info = E.FUNCTIONS.find((x) => x.id === id), { word, look, sum } = standing(app, id), { controls, figures: rows } = choices(id, c, result), { fail } = result;
  return {
    name: 'Inspector', of: id,
    body: [head(info.name, h('span', null, h('span', { class: look }, word), sum && `. ${sum}`)),
      fail && fail.fn === id && h('div', { class: 'part' }, notice(false, `${fail.day ? `Day ${fail.day}. ` : ''}${fail.why} ${fail.fix}`)),
      howItWorks(id, c.site, open, toggle), controls.map((x) => control(app, x, change)),
      part('Figures behind this', figures(rows.map(({ text, value, tag: [kind, src] }) => [text, value.replaceAll(' · ', ', '), KINDS[kind], src])))]
  };
}
