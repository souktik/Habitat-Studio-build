// Site: pick the place, the crew and the stay; see the place from orbit or on the ground, and what the base must cover.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { choice, figures, head, number, part } from '../frame/controls.js';
import { workspace } from '../frame/workspace.js';
import { baseView } from '../studio/base-view.js';
import { model } from '../studio/chosen.js';

const CREW = { step: 1, low: 2, high: 8, whole: true, unit: '', called: 'Crew' }, STAYS = [30, 90, 180, 365, 500];
const DARK = { pole: ['3–5 days', 'light'], equator: ['354 hours', 'night'], mars: ['12 h + dust storms', 'night'] };
const num = (n) => E.format.number(n);

// The engine does the sums: fly a base that carries everything, recycles nothing and has no soil cover, then read what it used.
function needs({ site, crew, days }) {
  const design = { ...E.emptyDesign(), air: 'stored', airDays: days, waterT: 60, foodDays: days };
  const quiet = { site, crew, days, design, off: {}, flights: [] };
  quiet.off = Object.fromEntries(E.simulate(quiet).events.map((x) => [x.id, true]));
  const flown = E.simulate(quiet), water = flown.series.water, mars = site === 'mars';
  return {
    supplies: [['Oxygen', E.format.tonnes(flown.max.o2 / 1000), 'calculated', 'bvad'], ['Water', E.format.tonnes((water[0] - water[days]) / 1000), 'calculated', 'logi'], ['Packaged food', E.format.tonnes(E.mass(quiet).by.food), 'calculated', 'logi']],
    dark: [['Longest dark', DARK[site][0], 'published', DARK[site][1]]],
    dose: [['On the surface', num(flown.dose) + ' mSv', 'calculated', mars ? 'rad' : 'gcr', flown.dose > 600], mars && ['Flights', 'about ' + num(E.marsFlightDose(days)) + ' mSv', 'estimate', 'rad'], ['Career limit', '600 mSv', 'published', 'limit']].filter(Boolean)
  };
}

function pickSite(app, id) {
  app.update((c) => {
    if ((id === 'mars') !== (c.site === 'mars')) c.days = E.SITES[id].days; // Moon and Mars stays differ, so use the usual one
    c.site = id;
  });
}

const option = (on, pick, name, line, img) => h('div', { class: 'option' + (on ? ' on' : '') }, h('button', { type: 'button', 'aria-pressed': on, onClick: () => { if (!on) pick(); } },
  img ? h('img', { class: 'thumb', src: img, alt: '' }) : h('span', { class: 'dot' }), h('span', null, h('span', { class: 'optname' }, name), h('span', { class: 'muted' }, line))));

function choices(app) {
  const { site, crew, days } = app.c, stay = (d) => app.update((c) => { c.days = d; });
  return [
    part('Place', h('div', { class: 'options' }, Object.entries(E.SITES).map(([id, x]) => option(id === site, () => pickSite(app, id), x.name, x.line, x.img)))),
    part('Crew', number('People', crew, CREW, (n) => app.update((c) => { c.crew = n; }))),
    site === 'mars'
      ? part('Stay', h('div', { class: 'options' }, E.MARS_FLIGHTS.map((f) => option(f.id === days, () => stay(f.id), f.name, `${f.out} days out, ${f.id} on Mars, ${f.back} back`))), h('p', { class: 'muted note' }, 'On Mars the flight path sets the stay.'))
      : part('Stay in days', choice('Stay in days', STAYS.map((d) => [d, d]), days, stay))
  ];
}

function mustCover(app) {
  const { supplies, dark, dose } = needs(app.c), { crew, days } = app.c;
  return [head('What your base must cover', `${crew} people for ${days} days`), part('Supplies, if nothing is recycled', figures(supplies)), part('Power', figures(dark)), part('Radiation, with no cover', figures(dose))];
}

// The real picture from orbit. Its side is 15 km.
const orbit = (site) => h('div', { class: 'orbit' }, h('figure', null,
  h('div', { class: 'photo' }, h('img', { src: site.img, alt: site.alt }), h('span', { class: 'km', 'aria-label': 'Scale: this line is 5 km long' }, '5 km')),
  h('figcaption', null, h('strong', null, site.name), h('span', null, site.coords), h('span', { class: 'muted' }, `Orbital image: ${site.credit}`))));

export function render(root, app) {
  const site = E.SITES[app.c.site], ground = app.tab === 'ground', { mods } = model(app);
  const base = ground && baseView(app, mods, 'The ground is a model of this kind of terrain, not a survey of the place. Drag to turn, scroll to zoom.');
  const space = workspace(root, { tools: base && base.tools, left: { name: 'Mission', body: choices(app), first: true }, right: { name: 'Needs', body: mustCover(app) },
    view: base ? base.slot : orbit(site), over: base && base.said, refit() { if (base) base.refit(); } });
  space.fit();
  if (base) base.start({ view: 'site', inset: space.inset });
  return () => { space.stop(); if (base) base.stop(); };
}
