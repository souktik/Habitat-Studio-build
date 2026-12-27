// Step 1: pick the site, the crew and the stay; see the place and what the base must cover.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { sourceTag } from '../source.js';

const CREW = [2, 8], STAYS = [30, 90, 180, 365, 500];
const DARK = { pole: ['3–5 days', 'light'], equator: ['354 hours', 'night'], mars: ['12 h + dust storms', 'night'] };
const num = (n) => E.format.number(n);

// The engine does the sums: fly a base that carries everything, recycles nothing and has no soil cover, then read what it used.
function needs({ site, crew, days }) {
  const design = { ...E.emptyDesign(), air: 'stored', airDays: days, waterT: 60, foodDays: days };
  const quiet = { site, crew, days, design, off: {}, flights: [] };
  quiet.off = Object.fromEntries(E.simulate(quiet).events.map((x) => [x.id, true]));
  const flown = E.simulate(quiet), water = flown.series.water;
  const mars = site === 'mars';
  const rows = [
    ['Oxygen, if none is recycled', E.format.tonnes(flown.max.o2 / 1000), 'calculated', 'bvad'],
    ['Water, if none is recycled', E.format.tonnes((water[0] - water[days]) / 1000), 'calculated', 'logi'],
    ['Food, all packaged', E.format.tonnes(E.mass(quiet).by.food), 'calculated', 'logi'],
    ['Longest dark', DARK[site][0], 'published', DARK[site][1]],
    ['Radiation with no cover', num(flown.dose) + ' mSv', 'calculated', mars ? 'rad' : 'gcr'],
    ['Career limit', '600 mSv', 'published', 'limit']
  ];
  if (mars) rows.push(['Flights there and back', 'about ' + num(E.marsFlightDose(days)) + ' mSv', 'estimate', 'rad']);
  return rows;
}

function pickSite(app, id) {
  if (id === app.c.site) return;
  app.update((c) => {
    if ((id === 'mars') !== (c.site === 'mars')) c.days = E.SITES[id].days; // Moon and Mars stays differ, so use the usual one
    c.site = id;
  });
}

const option = (on, pick, ...inside) => h('button', { type: 'button', class: 'opt' + (on ? ' on' : ''), 'aria-pressed': on, onClick: pick }, inside);
const words = (name, line) => h('span', null, h('strong', { class: 'blk' }, name), h('span', { class: 'small muted' }, line));

const sitePicker = (app) => Object.entries(E.SITES).map(([id, site]) => option(id === app.c.site, () => pickSite(app, id),
  h('img', { class: 'thumb', src: site.img, alt: '' }), words(site.name, site.line)));

function crewPicker(app) {
  const crew = app.c.crew;
  const step = (sign, by, name) => h('button', { type: 'button', class: 'pm', 'aria-label': name, disabled: crew + by < CREW[0] || crew + by > CREW[1],
    onClick: () => app.update((c) => { c.crew += by; }) }, sign);
  return h('div', { class: 'panel' }, h('h2', null, 'Crew'), h('div', { class: 'row' },
    step('−', -1, 'One crew member fewer'),
    h('span', { class: 'val', role: 'status' }, crew, ' ', h('span', { class: 'small muted' }, 'people')),
    step('+', 1, 'One crew member more')));
}

function stayPicker(app) {
  const days = app.c.days, pick = (d) => () => app.update((c) => { c.days = d; });
  if (app.c.site !== 'mars') {
    return h('div', { class: 'panel' }, h('h2', null, 'Stay on the surface'), h('div', { class: 'row stay' },
      STAYS.map((d) => h('button', { type: 'button', class: 'seg' + (d === days ? ' on' : ''), 'aria-pressed': d === days, 'aria-label': d + ' days', onClick: pick(d) }, d + ' d'))));
  }
  return h('div', { class: 'panel' }, h('h2', null, 'Stay on the surface'), h('div', { class: 'stack' },
    E.MARS_FLIGHTS.map((f) => option(f.id === days, pick(f.id), words(f.name, `${f.out} days out · ${f.id} on Mars · ${f.back} back`)))),
  h('div', { class: 'small muted', style: 'margin-top:6px' }, 'On Mars the flight path sets the stay.'));
}

function picture(site) {
  return h('div', { class: 'panel orbit' },
    h('div', { class: 'row' }, h('h2', null, site.name), h('span', { class: 'muted' }, site.coords)),
    h('div', { class: 'photo' }, h('img', { src: site.img, alt: site.alt }), h('span', { class: 'scale', 'aria-hidden': true }), h('span', { class: 'km' }, '5 km')),
    h('div', { class: 'small muted ctr' }, 'Real orbital image. ' + site.credit));
}

export function render(root, app) {
  root.append(h('div', { class: 'grid' },
    h('section', { class: 'col side', 'aria-label': 'Choices' }, sitePicker(app), crewPicker(app), stayPicker(app)),
    h('section', { class: 'col', 'aria-label': 'The place' }, picture(E.SITES[app.c.site])),
    h('aside', { class: 'col side', 'aria-label': 'Information' }, h('div', { class: 'panel' }, h('h2', null, 'What your base must cover'),
      needs(app.c).map(([name, value, kind, src]) => h('div', { class: 'fig need' },
        h('span', null, h('span', { class: 'muted' }, name), h('strong', null, value)), sourceTag(kind, src, name)))))));
}
