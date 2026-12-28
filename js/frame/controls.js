// The controls of the new frame, so that every screen has the same buttons, fields and switches.
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { sourceTag } from '../source.js';

// A square button with an icon. Its name is also its tooltip; `tip` is the side on which the tooltip opens.
export const iconButton = (sign, name, onClick, { on, tip = 'below', ...props } = {}) => h('button', { type: 'button', class: 'iconbtn' + (on ? ' on' : ''), 'aria-label': name, 'aria-pressed': on, 'data-tip': tip, onClick, ...props }, icon(sign));

export const button = (text, onClick, { main, sign, ...props } = {}) => h('button', { type: 'button', class: 'btn' + (main ? ' main' : ''), onClick, ...props }, sign && icon(sign), text);

// One of a few choices: options is [[value, words]].
export const choice = (name, options, value, onPick) => h('div', { class: 'choice', role: 'group', 'aria-label': name },
  options.map(([key, words]) => h('button', { type: 'button', class: key === value ? 'on' : null, 'aria-pressed': key === value, onClick: () => key !== value && onPick(key) }, words)));

export const select = (name, options, value, onPick) => h('select', { class: 'input', 'aria-label': name, value, onChange: (event) => onPick(event.target.value) }, options.map(([key, words]) => h('option', { value: key }, words)));

export const toggle = (name, on, onClick, props) => h('button', { type: 'button', class: 'toggle', role: 'switch', 'aria-checked': !!on, onClick, ...props }, h('span', null, name), h('span', { class: 'knob' }));

export const line = (name, control) => h('div', { class: 'line' }, h('span', { class: 'muted' }, name), control);

// A titled part of an inspector, and the head of an inspector. onClose makes the button that clears the choice.
export const part = (name, ...body) => h('section', { class: 'part', 'aria-label': name }, h('h3', null, name), body);
export const head = (name, under, onClose) => h('div', { class: 'insphead' }, h('div', null, h('h2', null, name), under && h('p', { class: 'muted' }, under)), onClose && iconButton('x', 'Clear the choice', onClose, { tip: 'left' }));

// A number that can be typed or changed in steps. onPick gets a number inside the limits. whole: only whole steps can be typed.
export function stepper(name, value, { step, unit, low = -Infinity, high = Infinity, whole }, onPick) {
  const put = (v) => {
    const near = whole ? Math.round(v / step) * step : v, next = Number.isFinite(v) ? +Math.max(low, Math.min(high, near)).toFixed(2) : value;
    if (next === value) input.value = value; else onPick(next);
  };
  const input = h('input', { class: 'input', type: 'number', step: 'any', 'aria-label': unit ? `${name} in ${unit}` : name, value, onChange: () => put(input.value === '' ? NaN : +input.value) });
  const nudge = (by, word, sign) => h('button', { type: 'button', 'aria-label': `${word}: ${name}`, disabled: by < 0 ? value <= low : value >= high, onClick: () => put(value + by) }, icon(sign, 14));
  return h('span', { class: 'number' }, nudge(-step, 'Less', 'minus'), input, nudge(step, 'More', 'plus'));
}

// The same with its name before it and its unit after it, on one line.
export const number = (name, value, limits, onPick) => h('div', { class: 'line', role: 'group', 'aria-label': name }, h('span', { class: 'muted' }, name), stepper(name, value, limits, onPick), h('span', { class: 'unit muted' }, limits.unit));

// Rows of [name, value, kind, source id, short]. Without a kind there is no source to open.
export const figures = (rows) => h('table', { class: 'figures' }, h('tbody', null, rows.map(([name, value, kind, source, short]) => h('tr', null,
  h('th', { scope: 'row' }, name), h('td', { class: short ? 'warn' : null }, value), h('td', null, kind && sourceTag(kind, source, name))))));

export const notice = (ok, text) => h('div', { class: 'notice' + (ok ? ' fine' : '') }, icon(ok ? 'circle-check' : 'triangle-alert'), h('span', null, text));

// A panel with a few faces, one at a time: list is [[id, words, element]]. top goes above the part that scrolls, body into it. All of them stay on the page, so nothing that is typed or running in one is lost. onShow(id) is called for each change.
export function faces(name, list, now, onShow) {
  const buttons = list.map(([id, words]) => h('button', { type: 'button', onClick: () => show(id) }, words)), body = h('div', null, list.map(([, , el]) => el));
  const mark = (id) => list.forEach(([key, , el], i) => { el.hidden = key !== id; buttons[i].className = key === id ? 'on' : ''; buttons[i].setAttribute('aria-pressed', key === id); });
  const show = (id) => { mark(id); if (body.parentElement) body.parentElement.scrollTop = 0; onShow(id); };
  mark(now);
  return { top: h('div', { class: 'choice', role: 'group', 'aria-label': name }, buttons), body, show };
}
