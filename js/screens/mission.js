// Launch: the player's own bat chart. Add flights, choose their stops, load cargo, crew and tankers, and see what still has to be right.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { button, faces, head, notice, part } from '../frame/controls.js';
import { showInspector, workspace } from '../frame/workspace.js';
import { sourceTag } from '../source.js';
import { launchChart, legend } from '../charts/launchchart.js';
import { missionPanel } from '../export/mission-panel.js';
import { flightPanel, meter } from '../launch/flight-panel.js';
import * as edit from '../launch/flights.js';
import { CHECK_SOURCES } from '../launch/sources.js';
import { vehicleFacts } from '../launch/vehicle.js';
import { redraw } from '../studio/chosen.js';
import { checkList } from '../studio/failure-test.js';
import { openFix } from '../studio/fixes.js';

const { tonnes } = E.format;
// Kept while the page is open. sel: the chosen flight. face: what the inspector shows. held: where the keyboard was.
const ui = { sel: null, face: 'flight', held: '' };
const PLANS = { moon: [['artemis', 'Artemis style'], ['commercial', 'Blue Origin cargo'], ['mixed', 'International'], ['blank', 'Blank page']], mars: [['artemis', 'Starship plan'], ['blank', 'Blank page']] };
const plansFor = (site) => PLANS[site === 'mars' ? 'mars' : 'moon'];
const count = (n, word, words = word + 's') => `${n} ${n === 1 ? word : words}`;

const choose = (id) => { ui.sel = id; ui.face = 'flight'; };

function start(app, kind) {
  const flights = E.missionTemplate(app.c, kind);
  choose(flights.length ? flights[0].id : null);
  edit.setFlights(app, flights);
}

function addList(app) {
  const { site, flights } = app.c, mars = site === 'mars', full = flights.length >= edit.MOST.flights;
  const add = (v) => edit.add(app, v, choose); // the list stays open, for the next one
  const about = (key, v) => (v.tank ? `Refuels ${E.FLEET[v.tank].name}` : [E.capacity(key, site) > 0 && tonnes(E.capacity(key, site)) + ' cargo', v.crew > 0 && `${mars ? app.c.crew : v.crew} crew`].filter(Boolean).join(', '));
  return part('Add a flight', full && notice(false, `A mission holds ${edit.MOST.flights} flights at most.`),
    h('div', { class: 'leaves' }, Object.entries(E.FLEET).filter(([key]) => !mars || key === 'starship' || key === 'tanker').map(([key, v]) => h('button', { type: 'button', class: 'leaf two', 'data-vehicle': key, disabled: !edit.hasRoom(app.c, key), 'aria-label': `Add ${v.name}. ${about(key, v)}`, title: E.tankersNeeded(key, site) ? `Comes with the ${E.tankersNeeded(key, site)} tanker launches it needs, less the spare ones` : null, onClick: () => add(key) },
      h('span', { class: 'swatch', style: { background: v.color } }), h('span', { class: 'leafname' }, h('span', null, v.name), h('span', { class: 'muted' }, about(key, v))), icon('plus', 14)))));
}

const templates = (app) => part('Start from a plan', h('div', { class: 'leaves' }, plansFor(app.c.site).map(([kind, name]) => h('button', { type: 'button', class: 'leaf', disabled: kind === 'blank' && !app.c.flights.length, title: app.c.flights.length ? 'Replaces your flights. Undo brings them back.' : null, onClick: () => start(app, kind) }, icon(kind === 'blank' ? 'x' : 'rocket'), h('span', { class: 'leafname' }, name)))));

function checksFace(app, { rows, passed }) {
  const planned = app.c.flights.length > 0, local = () => { app.fn = 'isru'; app.go('build', 'systems'); };
  return h('div', null, head('Will this mission work?', planned ? `${passed} of ${rows.length} checks met` : 'Add flights to check them'), h('div', { class: 'part' }, checkList(rows.map(({ ok, name, detail }) => ({
    ok: planned ? ok : null, name, detail: [planned ? detail : '', planned && !ok && /Local resources/.test(detail) && button('Open Local resources', local, { class: 'btn plain' })], tag: CHECK_SOURCES[name] && sourceTag(...CHECK_SOURCES[name], name)
  })), 'checkrow')));
}

// Launches, checks and the mass that lands, above the chart.
function summary(app, checks, toChecks) {
  const { flights } = app.c, all = checks.rows.length, met = checks.passed === all, landed = `${tonnes(checks.landed)} of ${tonnes(checks.total)}`;
  return h('div', { class: 'splitbar bathead' }, h('strong', null, count(checks.launches, 'launch', 'launches')),
    h('span', { class: 'landed' }, h('span', null, landed, h('span', { class: 'muted' }, ' on the surface')), meter(checks.total ? checks.landed / checks.total : 0, `Delivered: ${landed}`)), sourceTag('calculated', 'calc', 'Mass on the surface'), h('span', { class: 'push' }),
    flights.length > 0 && button(`${checks.passed} of ${all} checks met`, toChecks, { sign: met ? 'circle-check' : 'triangle-alert', class: 'btn ' + (met ? 'good' : 'warn') }));
}

export function render(root, app) {
  const { c } = app, f = c.flights.find((x) => x.id === ui.sel) || null, cargo = E.cargo(c), checks = E.missionChecks(c, c.flights), tidy = edit.withoutLeftovers(c.flights, cargo), [stuck, ...more] = E.stranded(c);
  const chart = launchChart(c, f && f.id, (id) => { choose(id); showInspector(); redraw(app); }, (id, to) => { choose(id); edit.moveTo(app, id, to); });
  const card = flightPanel(app, f, cargo, choose);
  const inspector = faces('Inspector', [['flight', 'Flight', card], ['vehicle', 'Vehicle', vehicleFacts(f ? E.FLEET[f.v].info : 'starship', c)], ['checks', 'Checks', checksFace(app, checks)], ['files', 'Files', h('div', null, head('Mission downloads'), missionPanel(app).el)]], ui.face, (id) => { ui.face = id; });
  const empty = !c.flights.length && h('div', { class: 'glass empty' }, h('h2', null, 'Plan the first flight'), h('p', { class: 'muted' }, 'Each flight is a line from Earth to the surface. Start from a plan and change it, or add vehicles one by one from the Vehicles panel.'),
    h('div', { class: 'btns' }, plansFor(c.site).slice(0, 1).map(([kind, name]) => button(name, () => start(app, kind), { main: true, sign: 'rocket' }))));
  const says = [!E.layout(c).mods.length && ['Your base has no modules yet. Its parts appear here as cargo when you build it.', 'Go to Build', () => app.go('build', 'systems')], tidy && ['Your base has changed: some flights carry cargo that it no longer has.', 'Take it off the flights', () => edit.setFlights(app, tidy)],
    stuck && [`${stuck.name} fits no lander, so no plan can bring it. ${stuck.why}${more.length ? ` The same goes for ${more.map((x) => x.name).join(', ')}.` : ''}`, 'Change it on the site plan', () => openFix(app, { key: stuck.id })]]
    .filter(Boolean).map(([text, name, act]) => h('div', { class: 'notice' }, icon('triangle-alert'), h('span', null, text), button(name, act, { class: 'btn plain' })));
  const space = workspace(root, { left: { name: 'Vehicles', needed: !c.flights.length, body: [templates(app), addList(app)] }, right: { name: 'Inspector', of: `${ui.sel} ${ui.face}`, top: inspector.top, body: inspector.body },
    view: h('div', { class: 'board both' }, summary(app, checks, () => { showInspector(); inspector.show('checks'); }), says, h('div', { class: 'chartpane' }, chart.el, empty), legend()), refit() {} });
  space.fit();
  // The frame puts the focus back first. If its button is gone, it goes to the chosen flight.
  const { held } = ui, soon = requestAnimationFrame(() => {
    if (!held || document.activeElement !== document.body) return;
    if (held === 'chart') chart.focus(); else if (card.querySelector('h2')) card.querySelector('h2').focus({ preventScroll: true });
  });
  return () => {
    cancelAnimationFrame(soon);
    ui.held = chart.el.contains(document.activeElement) ? 'chart' : card.contains(document.activeElement) ? 'card' : '';
    chart.stop();
    space.stop();
  };
}
