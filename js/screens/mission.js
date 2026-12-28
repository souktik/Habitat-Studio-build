// Launch: the player's own bat chart. Add flights, choose their stops, load cargo, crew and tankers, and see what still has to be right.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { sourceTag } from '../source.js';
import { batChart } from '../charts/batchart.js';
import * as edit from '../launch/flights.js';
import { vehicleFacts } from '../launch/vehicle.js';

const { tonnes } = E.format;
// Kept while the page is open. sel: the chosen flight. scroll, list: how far the chart and the cargo list are scrolled. fresh: another flight was just chosen. held: where the keyboard was.
const ui = { sel: null, scroll: 0, list: 0, fresh: false, held: '' };
const PLANS = { moon: [['artemis', 'Artemis style'], ['commercial', 'Blue Origin cargo'], ['mixed', 'International'], ['blank', 'Blank page']], mars: [['artemis', 'Starship plan'], ['blank', 'Blank page']] };
// Where the limits behind a check come from.
const TAGS = { 'Modules fit their cargo bays': ['estimate', 'est'], 'Refuelled before leaving Earth orbit': ['estimate', 'est'], 'Partners can legally work together': ['published', 'wolf'], 'Vehicles that can reach Mars': ['maker claim', 'shdesign'] };

const chip = (text, onClick, props) => h('button', { type: 'button', class: 'chipbtn', onClick, ...props }, text);
const link = (text, onClick, props) => h('button', { type: 'button', class: 'link', onClick, ...props }, text);
const pm = (text, name, onClick, disabled) => h('button', { type: 'button', class: 'pm', 'aria-label': name, disabled, onClick }, text);
const bar = (part, name, over) => h('div', { class: 'bar', role: 'img', 'aria-label': name }, h('div', { class: 'fill', style: { width: `${Math.min(100, part * 100).toFixed(0)}%`, background: over ? 'var(--orange)' : null } }));
const count = (n, word, words = word + 's') => `${n} ${n === 1 ? word : words}`;

function choose(id) {
  if (ui.sel !== id) ui.list = 0;
  ui.sel = id;
  ui.fresh = true;
}

function startPanel(app) {
  const start = (kind) => {
    const flights = E.missionTemplate(app.c, kind);
    choose(flights.length ? flights[0].id : null);
    edit.setFlights(app, flights);
  };
  return h('div', { class: 'panel start' }, h('h2', null, 'Start from a template or a blank page'),
    h('div', { class: 'wrap' }, PLANS[app.c.site === 'mars' ? 'mars' : 'moon'].map(([kind, name]) => chip(name, () => start(kind), { disabled: kind === 'blank' && !app.c.flights.length }))),
    edit.canUndo(app) && link('Undo last change', () => edit.undo(app)));
}

function addPanel(app) {
  const { site, flights } = app.c, mars = site === 'mars', full = flights.length >= edit.MOST.flights;
  const add = (v) => {
    const next = E.addFlight(app.c, app.c.flights, v);
    choose(next[next.length - 1].id);
    edit.setFlights(app, next);
  };
  const about = (key, v) => (v.tank ? `refuels ${E.FLEET[v.tank].name} in orbit` : [E.capacity(key, site) > 0 && tonnes(E.capacity(key, site)) + ' cargo', v.crew > 0 && `${mars ? app.c.crew : v.crew} crew`].filter(Boolean).join(' · '));
  return h('div', { class: 'panel vehicles' }, h('h2', null, 'Add a flight'),
    full && h('p', { class: 'small short' }, `A mission holds ${edit.MOST.flights} flights at most.`),
    h('div', { class: 'stack' }, Object.entries(E.FLEET).filter(([key]) => !mars || key === 'starship' || key === 'tanker').map(([key, v]) => h('button', { type: 'button', class: 'opt', 'data-vehicle': key, disabled: full, onClick: () => add(key) },
      h('span', { class: 'dot', style: { background: v.color } }), h('span', null, h('strong', { class: 'blk' }, v.name), h('span', { class: 'small muted' }, about(key, v)))))));
}

function chartPanel(app, checks, cargo, chart) {
  const { flights } = app.c, all = checks.rows.length, tidy = edit.withoutLeftovers(flights, cargo);
  return h('div', { class: 'panel stack batpanel' },
    h('div', { class: 'row wrap bathead' }, h('h2', null, 'Mission bat chart'), h('span', null, h('strong', null, count(checks.launches, 'launch', 'launches')), ' · ',
      h('strong', { class: !flights.length ? 'muted' : checks.passed === all ? 'good' : 'short' }, flights.length ? `${checks.passed} of ${all} checks met` : 'no flights yet'))),
    bar(checks.total ? checks.landed / checks.total : 0, 'Share of the base that is delivered'),
    h('div', { class: 'row' }, h('span', { class: 'small muted' }, `${tonnes(checks.landed)} of ${tonnes(checks.total)} on the surface`), sourceTag('calculated', 'calc', 'Mass on the surface')),
    !E.layout(app.c).mods.length && h('div', { class: 'why small' }, 'Your base has no modules yet. Its parts appear here as cargo when you build it.', link('Go to Build', () => app.go('build', 'systems'))),
    tidy && h('div', { class: 'why small' }, 'Your base has changed: some flights carry cargo that it no longer has.', link('Take it off the flights', () => edit.setFlights(app, tidy))),
    !flights.length && h('div', { class: 'why small' }, 'Nothing is planned yet. Add a flight, or start from a template.'),
    chart,
    h('div', { class: 'small muted' }, 'Tap a flight to edit it. Diamond: refuel. White dot: docking. Square: landing. Triangle: unloading. Dashed: tankers. Scroll sideways to see every flight.'));
}

function checkPanel(app, { rows }) {
  const planned = app.c.flights.length > 0;
  const local = () => { app.fn = 'isru'; app.go('build', 'systems'); };
  return h('div', { class: 'panel checks' }, h('h2', null, 'Will this mission work?'), rows.map(({ ok, name, detail }) => h('div', { class: 'fig checkrow' },
    h('strong', { class: !planned ? 'muted' : ok ? 'good' : 'short', role: 'img', 'aria-label': !planned ? 'Not checked' : ok ? 'Met' : 'Not met' }, !planned ? '·' : ok ? '✓' : '✗'),
    h('span', { class: 'what' }, h('strong', { class: 'blk' }, name), h('span', { class: 'small muted' }, planned ? detail : 'Add flights to check this.'),
      planned && !ok && /Local resources/.test(detail) && link('Open Local resources', local)),
    TAGS[name] && sourceTag(...TAGS[name], name))));
}

const counter = (name, value, of, less, more, tag) => h('div', { class: 'row counter' }, h('span', { class: 'small muted' }, name),
  pm('−', `${name}: one fewer`, less.go, less.stop), h('strong', { class: 'val' }, value, of && h('span', { class: 'small muted' }, ` of ${of}`)), pm('+', `${name}: one more`, more.go, more.stop), tag);

function cargoPart(app, f, cargo) {
  const { c } = app, cap = E.capacity(f.v, c.site), mass = E.flightLoad(f, cargo), over = mass > cap + 0.0005, waiting = E.stillWaiting(c.flights, cargo);
  const rows = cargo.groups.map((q) => ({ q, here: Math.min(f.cargo[q.name] || 0, q.units.length), wait: Math.max(0, waiting[q.name]) }));
  const heavy = (units) => tonnes(units.reduce((sum, t) => sum + t, 0));
  // What this flight carries or could carry comes first.
  rows.sort((a, b) => Number(!(a.here || a.wait)) - Number(!(b.here || b.wait)));
  const list = h('div', { class: 'cargolist', onScroll: () => { ui.list = list.scrollTop; } }, rows.map(({ q, here, wait }) => h('div', { class: 'row' + (here || wait ? '' : ' none') },
    h('span', { class: 'what' }, h('strong', { class: 'blk' }, q.name), h('span', { class: 'small muted' }, q.bulk
      ? `${tonnes(q.t)} in all · ${heavy(q.units.slice(q.units.length - wait))} waiting`
      : `${q.units.length > 1 ? q.units.length + ' × ' : ''}${tonnes(q.units[0])} · ${wait} waiting`)),
    pm('−', `Less ${q.name}`, () => edit.load(app, f.id, q.name, -1, q.units.length), !here),
    h('strong', { class: 'here ' + (here ? 'good' : 'muted') }, q.bulk ? heavy(q.units.slice(0, here)) : here),
    pm('+', `More ${q.name}`, () => edit.load(app, f.id, q.name, 1, q.units.length), !wait))));
  return [
    h('div', { class: 'row' }, h('strong', { class: 'small' }, 'Cargo'), h('span', { class: 'figval' }, h('strong', { class: over ? 'short' : 'good' }, `${tonnes(mass)} of ${tonnes(cap)}`), sourceTag('calculated', 'calc', 'Cargo on this flight'))),
    bar(mass / cap, 'How full this flight is', over),
    h('div', { class: 'wrap' }, chip('Fill with what is waiting', () => edit.setFlights(app, E.fillFlight(app.c, app.c.flights, f.id)), { disabled: !rows.some((x) => x.wait) }),
      chip('Unload all', () => edit.change(app, f.id, (x) => { x.cargo = {}; }), { disabled: !Object.keys(f.cargo).length })),
    list
  ];
}

function flightPanel(app, f, cargo) {
  const { c } = app;
  if (!f) return h('div', { class: 'panel small muted flightcard' }, c.flights.length ? 'Tap a flight in the chart to edit it.' : 'Your first flight opens here, so you can set its stops, cargo and crew.');
  const at = c.flights.indexOf(f), v = E.FLEET[f.v], next = E.nextStops(f, c.site), most = edit.mostCrew(c, f.v), long = f.route.length >= edit.MOST.stops;
  const route = (fn) => () => edit.change(app, f.id, (x) => { x.route = fn(x.route); });
  const remove = () => {
    const beside = c.flights[at - 1] || c.flights[at + 1];
    choose(beside ? beside.id : null);
    edit.setFlights(app, c.flights.filter((x) => x.id !== f.id));
  };
  const tankers = (by) => ({ go: () => edit.change(app, f.id, (x) => { x.n += by; }), stop: by < 0 ? f.n <= 1 : f.n >= edit.MOST.tankers });
  const crew = (by) => ({ go: () => edit.setCrew(app, f.id, f.crew + by), stop: by < 0 ? f.crew <= 0 : f.crew >= most });
  return h('div', { class: 'panel stack flightcard' },
    h('h2', { style: { color: v.color }, tabindex: -1 }, `Flight ${at + 1}: ${v.name}`),
    h('div', { class: 'wrap' }, chip('‹ Earlier', () => edit.move(app, f.id, -1), { disabled: at === 0, 'aria-label': 'Move this flight earlier' }),
      chip('Later ›', () => edit.move(app, f.id, 1), { disabled: at === c.flights.length - 1, 'aria-label': 'Move this flight later' }), chip('Remove flight', remove)),
    h('div', { class: 'small' }, h('strong', null, 'Stops: '), f.route.map((x) => E.STOPS[x][0]).join(' › ') || 'none yet, still on the ground'),
    h('div', { class: 'wrap' }, !long && next.map((x) => chip(`+ ${E.STOPS[x][0]}`, route((r) => [...r, x]))),
      f.route.length > 0 && link('Remove last stop', route((r) => r.slice(0, -1))),
      f.route.join() !== E.usualRoute(f.v, f.crew > 0, c.site).join() && link('Usual stops', route(() => E.usualRoute(f.v, f.crew > 0, c.site)))),
    long && next.length > 0 && h('div', { class: 'small muted' }, `A flight holds ${edit.MOST.stops} stops at most.`),
    v.tank && counter('Tanker launches', f.n, null, tankers(-1), tankers(1), sourceTag('estimate', 'est', 'Tanker launches needed')),
    v.crew > 0 && counter('Crew on board', f.crew, most, crew(-1), crew(1)),
    !v.tank && E.capacity(f.v, c.site) > 0 && cargoPart(app, f, cargo));
}

export function render(root, app) {
  const { c } = app, f = c.flights.find((x) => x.id === ui.sel) || null, cargo = E.cargo(c), checks = E.missionChecks(c, c.flights);
  const pick = (id) => { choose(id); app.go(app.screen, app.tab); };
  const chart = batChart(c, f && f.id, pick, ui.scroll, (x) => { ui.scroll = x; });
  const card = flightPanel(app, f, cargo), side = h('aside', { class: 'col side', 'aria-label': 'Chosen flight' }, card, vehicleFacts(f ? E.FLEET[f.v].info : 'starship', c));
  root.append(h('div', { class: 'grid launch' },
    h('section', { class: 'col side', 'aria-label': 'Add flights' }, startPanel(app), addPanel(app)),
    h('section', { class: 'col', 'aria-label': 'Mission' }, chartPanel(app, checks, cargo, chart.el), checkPanel(app, checks)), side));
  chart.reveal(f && f.id);
  const list = card.querySelector('.cargolist'), { fresh, held } = ui;
  if (list) list.scrollTop = ui.list;
  ui.fresh = false;
  // The frame puts the scroll and the focus back first; then show a newly chosen flight.
  const soon = requestAnimationFrame(() => {
    const lost = held && document.activeElement === document.body && (held === 'chart' ? chart.el.querySelector('[aria-pressed=true]') : card.querySelector('h2'));
    if (lost) lost.focus({ preventScroll: true });
    if (fresh) side.scrollTop = 0;
    if (fresh && f) {
      const { top } = card.getBoundingClientRect();
      if (top < 0 || top > window.innerHeight - 200) card.scrollIntoView({ block: 'start' });
    }
  });
  return () => {
    cancelAnimationFrame(soon);
    ui.held = chart.el.contains(document.activeElement) ? 'chart' : card.contains(document.activeElement) ? 'card' : '';
  };
}
