// The inspector of one flight on the Launch screen: its place in the plan, stops, tankers, crew and cargo.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { button, head, iconButton, notice, number, part } from '../frame/controls.js';
import { sourceTag } from '../source.js';
import * as edit from './flights.js';
import { next as nextPlace, spots, without } from './order.js';

const { tonnes } = E.format;
// A thin bar that fills up. Its limit is its right end.
export const meter = (share, name, over) => h('span', { class: 'track still' + (over ? ' bad' : ''), role: 'img', 'aria-label': name, style: { '--fill': `${Math.min(100, share * 100).toFixed(0)}%` } }, h('i'));

function cargoPart(app, f, cargo) {
  const { c } = app, cap = E.capacity(f.v, c.site), mass = E.flightLoad(f, cargo), over = mass > cap + 0.0005, waiting = E.stillWaiting(c.flights, cargo);
  const rows = cargo.groups.map((q) => ({ q, here: Math.min(f.cargo[q.name] || 0, q.units.length), wait: Math.max(0, waiting[q.name]) }));
  const heavy = (units) => tonnes(units.reduce((sum, t) => sum + t, 0));
  // What this flight carries or could carry comes first.
  rows.sort((a, b) => Number(!(a.here || a.wait)) - Number(!(b.here || b.wait)));
  return part('Cargo',
    h('div', { class: 'said' }, h('strong', { class: over ? 'warn' : null }, `${tonnes(mass)} of ${tonnes(cap)}${over ? ', too heavy' : ''}`), sourceTag('calculated', 'calc', 'Cargo on this flight')),
    meter(mass / cap, 'How full this flight is', over),
    h('div', { class: 'btns' }, button('Fill with what waits', () => edit.setFlights(app, E.fillFlight(app.c, app.c.flights, f.id)), { disabled: !rows.some((x) => x.wait), title: 'Loads everything that is not on a flight yet, as far as it fits' }),
      button('Unload all', () => edit.change(app, f.id, (x) => { x.cargo = {}; }), { disabled: !Object.keys(f.cargo).length })),
    h('ul', { class: 'cargolist' }, rows.map(({ q, here, wait }) => h('li', { class: here || wait ? null : 'none' },
      h('span', { class: 'what' }, h('span', null, q.name), h('span', { class: 'muted' }, q.bulk ? `${heavy(q.units.slice(q.units.length - wait))} of ${tonnes(q.t)} waiting` : `${tonnes(q.units[0])}${q.units.length > 1 ? ' each' : ''}, ${wait} waiting`)),
      iconButton('minus', `Less ${q.name}`, () => edit.load(app, f.id, q.name, -1, q.units.length), { disabled: !here, tip: null, title: 'Less' }),
      h('strong', { class: here ? null : 'muted' }, q.bulk ? heavy(q.units.slice(0, here)) : here),
      iconButton('plus', `More ${q.name}`, () => edit.load(app, f.id, q.name, 1, q.units.length), { disabled: !wait, tip: null, title: 'More' })))));
}

// choose(id) opens another flight without a redraw; every edit redraws by itself.
export function flightPanel(app, f, cargo, choose) {
  const { c } = app;
  if (!f) return h('div', { class: 'part flightcard' }, h('p', { class: 'muted' }, c.flights.length ? 'Press a flight in the chart to set its stops, crew and cargo.' : 'Your first flight opens here, so you can set its stops, crew and cargo.'));
  const at = c.flights.indexOf(f), v = E.FLEET[f.v], next = E.nextStops(f, c.site), most = edit.mostCrew(c, f.v), long = f.route.length >= edit.MOST.stops, usual = E.usualRoute(f.v, f.crew > 0, c.site);
  const route = (fn) => () => edit.change(app, f.id, (x) => { x.route = fn(x.route); });
  const remove = () => {
    const left = without(c.flights, c.site, f.id), beside = c.flights.slice(0, at).filter((x) => left.some((y) => y.id === x.id)).pop() || left[0];
    choose(beside ? beside.id : null);
    edit.remove(app, f.id);
  };
  const which = spots(c.flights, c.site, f.id).group.length > 1 ? 'this flight and its tankers' : 'this flight', step = (by, sign, name) => { const to = nextPlace(c.flights, c.site, f.id, by); return iconButton(sign, name, () => edit.moveTo(app, f.id, to), { disabled: to === null }); };
  const title = head(`Flight ${at + 1}: ${v.name}`, `${at + 1} of ${c.flights.length} in the plan`);
  title.querySelector('h2').tabIndex = -1;
  return h('div', { class: 'flightcard', style: { '--tint': v.color } }, title,
    h('div', { class: 'btns flightacts' }, step(-1, 'arrow-left', `Move ${which} earlier`), step(1, 'arrow-right', `Move ${which} later`), h('span', { class: 'push' }),
      button('Remove flight', remove, { class: 'btn danger', sign: 'trash-2' })),
    part('Stops', h('ol', { class: 'stops' }, f.route.length ? f.route.map((x) => h('li', null, E.STOPS[x][0])) : h('li', { class: 'muted' }, 'None yet, still on the ground')),
      h('div', { class: 'btns' }, !long && next.map((x) => button(E.STOPS[x][0], route((r) => [...r, x]), { sign: 'plus', 'aria-label': `Add stop: ${E.STOPS[x][0]}` })),
        f.route.length > 0 && button('Remove last stop', route((r) => r.slice(0, -1)), { class: 'btn plain' }), f.route.join() !== usual.join() && button('Usual stops', route(() => usual), { class: 'btn plain' })),
      long && next.length > 0 && notice(false, `A flight holds ${edit.MOST.stops} stops at most.`)),
    v.tank && part('Tankers', h('div', { class: 'sizes' }, number('Launches', f.n, { step: 1, low: 1, high: edit.MOST.tankers, whole: true, unit: '' }, (n) => edit.change(app, f.id, (x) => { x.n = n; })), h('div', { class: 'said' }, h('span', { class: 'muted' }, `Needed for one ${E.FLEET[v.tank].name}: ${E.tankersNeeded(v.tank, c.site)}`), sourceTag('estimate', 'est', 'Tanker launches needed')))),
    v.crew > 0 && part('Crew', number('On board', Math.min(f.crew, most), { step: 1, low: 0, high: most, whole: true, unit: `of ${most}`, called: 'Crew on board' }, (n) => edit.setCrew(app, f.id, n))),
    !v.tank && E.capacity(f.v, c.site) > 0 && cargoPart(app, f, cargo));
}
