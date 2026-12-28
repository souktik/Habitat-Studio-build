// The figures of one vehicle: what it lands, its rocket, and its lander or spacecraft.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { figures, head, part } from '../frame/controls.js';
import { sourceTag } from '../source.js';
import { ROUNDED, cargoSource } from './sources.js';

const facts = (title, name, rows) => part(title, h('dl', { class: 'facts' }, rows.map(([label, value]) => [h('dt', null, label), h('dd', null, value)])), h('div', null, sourceTag('estimate', ROUNDED, name)));

// key: an id in E.VEHICLES, which is E.FLEET[...].info.
export function vehicleFacts(key, c) {
  const v = E.VEHICLES[key], mars = c.site === 'mars' && key === 'starship';
  const lands = mars ? `up to ${E.format.tonnes(E.capacity('starship', 'mars'))}` : v.cargo ? E.format.tonnes(v.cargo) : 'none';
  return h('div', null, head(v.name, v.who.replaceAll(' · ', ', ')),
    h('div', { class: 'part' }, figures([['Cargo to the surface', lands, ...cargoSource(key, c.site)]]), h('p', { class: 'muted' }, mars ? 'Company plan for Mars, with refuelling in orbit. The heaviest thing landed on Mars so far is about 1 t.' : v.claim), h('p', null, v.status)),
    facts(`Rocket: ${v.rocket}`, 'Rocket figures', [['Height', v.h], ['Engines', v.eng], ['Thrust', v.thrust], ['Fuel', v.fuel]]),
    facts('Lander or spacecraft', 'Lander figures', [['Vehicle', v.lander], ['Engines', v.leng], ['Thrust', v.lthrust], ['Fuel', v.lfuel]]));
}
