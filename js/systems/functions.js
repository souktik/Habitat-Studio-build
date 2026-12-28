// The 12 functions as a list: icon, name, what is chosen, and how each one stands.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { icon } from '../icon.js';

export const SIGNS = { shell: 'cylinder', rad: 'shield', heat: 'heater', power: 'zap', air: 'wind', water: 'droplets', food: 'sprout', exit: 'door-open', fire: 'flame', med: 'heart-pulse', comms: 'satellite-dish', isru: 'pickaxe' };
const STATES = { ok: ['circle-check', 'Covered', 'good'], short: ['triangle-alert', 'Not enough', 'warn'], part: ['triangle-alert', 'Partly covered', 'warn'], miss: ['circle-x', 'Missing', 'missing'], opt: ['minus', 'Optional', 'muted'] };

// { sign, word, look, sum } for one function. sum: what is chosen now, from the engine.
export function standing(app, id) {
  const { k, sum, why } = E.status(id, app.c, app.result()), [sign, name, look] = STATES[k], word = why ? `${name}: ${why}` : name;
  return { k, sign, word, look, sum: sum.replaceAll(' · ', ', ') };
}

export const functionList = (app, chosen, pick) => h('ul', { class: 'fnlist' }, E.FUNCTIONS.map(({ id, name }) => {
  const { k, sign, word, look, sum } = standing(app, id), on = id === chosen;
  return h('li', null, h('button', { type: 'button', class: 'leaf two' + (on ? ' on' : ''), 'aria-pressed': on, 'aria-label': `${name}: ${word}. ${sum}`, 'data-fn': id, onClick: () => pick(id) }, icon(SIGNS[id]),
    h('span', { class: 'leafname' }, h('span', null, name), h('span', { class: k === 'ok' ? 'muted' : k === 'part' ? `${look} whole` : look }, k === 'ok' ? sum : k === 'short' ? `${word}: ${sum}` : word)),
    h('span', { class: look }, icon(sign))));
}));
