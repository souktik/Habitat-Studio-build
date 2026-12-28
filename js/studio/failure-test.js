// The failure test: takes one thing away at a time and flies the mission again. Simulate and Share show the same one.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { button, notice } from '../frame/controls.js';
import { sourceTag } from '../source.js';

const kept = { key: '', test: null }; // the last test, shown again as long as the base and the events are the ones it was about
const keyOf = ({ c }) => JSON.stringify([c.site, c.crew, c.days, c.design, c.off]);

// A list of things that are met or not: { ok, name, detail, tag }. ok: null means not checked yet.
export const checkList = (rows, look) => h('ul', { class: 'checks' }, rows.map(({ ok, name, detail, tag }) => h('li', { class: look },
  h('span', { class: ok === null ? 'muted' : ok ? 'good' : 'warn', role: 'img', 'aria-label': ok === null ? 'Not checked' : ok ? 'Met' : 'Not met' }, icon(ok === null ? 'minus' : ok ? 'circle-check' : 'triangle-alert')),
  h('span', null, h('strong', null, name), h('span', { class: 'muted' }, detail)), tag || h('span'))));

export function failureTest(app) {
  const out = h('div', { class: 'stack', role: 'status' }), key = keyOf(app);
  const show = ({ rows, passed, base }) => out.replaceChildren(h('strong', null, `${passed} of ${rows.length} failures survived`),
    base.fail ? notice(false, 'The base already loses the crew without any extra failure. Fix that first.') : '', checkList(rows.map((r) => ({ ...r, detail: r.result })), 'testrow'));
  if (kept.key === key) show(kept.test);
  return h('div', { class: 'stack' }, h('div', { class: 'said' }, h('span', { class: 'muted' }, 'Takes one thing away at a time and flies the mission again.'), sourceTag('calculated', 'calc', 'Failure test')),
    h('div', null, button('Start test', () => { Object.assign(kept, { key, test: E.failureTest(app.c) }); show(kept.test); }, { sign: 'shield-alert' })), out);
}
