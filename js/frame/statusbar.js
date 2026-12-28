// The status bar: mass, power, heat, dose, room and warnings, on every screen of the frame.
// A figure with a limit has a gauge on its upper edge. The limit stands at the same place in each gauge (AT), so all margins can be read in one look.
import * as E from '../../core/engine.js';
import { h, clear } from '../dom.js';
import { icon } from '../icon.js';
import { sourceText } from '../source.js';
import { check } from '../studio/checks.js';
import { popover } from './popover.js';

const AT = 0.75, DOSE = 600, ROOM = 28.5; // mSv and m³ per person: the limits the engine's review uses
const one = (v) => (v >= 100 ? E.format.number(Math.round(v)) : String(+v.toFixed(1)));

function gauges(app) {
  const { c } = app, { plan: p, dose } = app.result(), empty = c.design.shell === 'none', room = E.moduleSpec(c).per;
  const spare = (left, unit, over) => (left >= 0 ? `${one(left)} ${unit} to spare.` : `${one(-left)} ${unit} ${over}.`);
  return [
    { id: 'mass', name: 'Mass', full: 'Mass to land', value: E.format.tonnes(E.mass(c).total), says: 'Everything that has to be landed for this base. It has no limit of its own; landers set one for each flight.', source: 'calc' },
    { id: 'power', name: 'Power', full: 'Power needed and made', value: `${one(p.total)} of ${one(p.supply)} kW`, share: p.total / p.supply, bad: p.total > p.supply + 0.001, says: `${one(p.total)} kW needed, ${one(p.supply)} kW made. ${spare(p.supply - p.total, 'kW', 'short')}`, source: 'calc' },
    { id: 'heat', name: 'Heat', full: 'Heat and cooling', value: `${one(p.Q)} of ${one(p.cap)} kW`, share: p.Q / p.cap, bad: p.Q > p.cap + 0.001, says: `${one(p.Q)} kW of heat to remove, ${one(p.cap)} kW of cooling. ${spare(p.cap - p.Q, 'kW', 'short')}`, source: 'calc' },
    { id: 'dose', name: 'Radiation', full: `Radiation dose in ${c.days} days`, value: `${one(dose)} of ${DOSE} mSv`, share: dose / DOSE, bad: dose > DOSE, says: `${one(dose)} mSv for each person during the stay. The career limit is ${DOSE} mSv. ${spare(DOSE - dose, 'mSv', 'too much')}`, source: c.site === 'mars' ? 'rad' : 'gcr', limit: 'limit' },
    { id: 'room', name: 'Room', full: 'Room per person', value: empty ? 'none yet' : `${one(room)} m³ each`, share: empty ? 0 : room / ROOM, bad: !empty && room < ROOM, says: empty ? 'There are no modules yet.' : `${one(room)} m³ of free room for each person. Plan at least ${ROOM} m³. ${spare(room - ROOM, 'm³', 'too little')}`, source: 'bvad' }
  ];
}

// Everything that is wrong with the base: { text, fn } where fn is the function to open under Systems.
export function warnings(app) {
  const { exits, warnings: plan } = check(app.c), result = app.result();
  const lacking = E.FUNCTIONS.map((f) => ({ f, ...E.status(f.id, app.c, result) })).filter(({ k }) => ['miss', 'short', 'part'].includes(k));
  return [...lacking.map(({ f, k, why }) => ({ text: `${f.name}${k === 'part' ? '.' : ':'} ${{ miss: 'missing', short: 'not enough', part: `Partly covered: ${why}` }[k]}`, fn: f.id })), ...(exits.ok || app.c.design.shell === 'none' ? [] : [{ text: exits.text }]), ...plan.map((text) => ({ text }))];
}

function cell(g) {
  const filled = Number.isFinite(g.share) ? Math.min(1, g.share * AT) : g.bad ? 1 : 0, limited = g.share !== undefined;
  return h('button', { type: 'button', class: 'gauge' + (g.bad ? ' bad' : ''), 'data-gauge': g.id, 'aria-label': `${g.full}: ${g.value}${g.bad ? ', outside the limit' : ''}. Show the source`, 'aria-expanded': false,
    onClick: (event) => popover(event.currentTarget, g.full, h('div', { class: 'popbody' }, h('p', null, g.says), sourceText('calculated', g.source), g.limit && sourceText('published', g.limit)), 'above') },
  limited && h('span', { class: 'track', style: { '--fill': filled * 100 + '%', '--limit': AT * 100 + '%' } }, h('i'), h('b')),
  h('span', { class: 'what' }, g.name), h('span', { class: 'amount' }, g.value));
}

export function statusBar(footer, app) {
  const list = warnings(app), rows = list.map(({ text, fn }) => (fn ? h('button', { type: 'button', class: 'popitem', onClick: () => { app.fn = fn; app.go('build', 'systems'); } }, text) : h('p', null, text)));
  footer.className = 'statusbar';
  clear(footer).append(...gauges(app).map(cell),
    h('button', { type: 'button', class: 'gauge alerts' + (list.length ? ' bad' : ''), 'aria-expanded': false, onClick: (event) => popover(event.currentTarget, list.length ? 'What to fix' : 'Nothing to fix', h('div', { class: 'poplist alertlist' }, list.length ? rows : h('p', null, 'Every critical function is covered and the plan has no faults.')), 'above') },
      icon(list.length ? 'triangle-alert' : 'circle-check'), h('span', { class: 'amount' }, list.length === 1 ? '1 warning' : list.length ? `${list.length} warnings` : 'No warnings')));
}
