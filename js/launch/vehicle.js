// The figures of one vehicle: what it lands, its rocket, and its lander or spacecraft.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { sourceTag } from '../source.js';
import { ROUNDED, cargoSource } from './sources.js';

const figures = (title, name, rows) => h('div', { class: 'panel facts-of' }, h('div', { class: 'row' }, h('h2', null, title), sourceTag('estimate', ROUNDED, name)),
  rows.map(([label, value]) => h('div', { class: 'fig' }, h('span', { class: 'muted' }, label), h('strong', null, value))));

// key: an id in E.VEHICLES, which is E.FLEET[...].info.
export function vehicleFacts(key, c) {
  const v = E.VEHICLES[key], mars = c.site === 'mars' && key === 'starship';
  const lands = mars ? `up to ${E.format.tonnes(E.capacity('starship', 'mars'))}` : v.cargo ? E.format.tonnes(v.cargo) : 'none';
  return [
    h('div', { class: 'panel facts-of' }, h('h2', null, v.name), h('div', { class: 'small muted' }, v.who),
      h('div', { class: 'fig' }, h('span', null, 'Cargo to the surface ', h('strong', null, lands)), sourceTag(...cargoSource(key, c.site), 'Cargo to the surface')),
      h('div', { class: 'small muted' }, mars ? 'Company plan for Mars, with refuelling in orbit. The heaviest thing landed on Mars so far is about 1 t.' : v.claim)),
    figures(`Rocket: ${v.rocket}`, 'Rocket figures', [['Height', v.h], ['Engines', v.eng], ['Thrust at liftoff', v.thrust], ['Fuel', v.fuel]]),
    figures('Lander or spacecraft', 'Lander figures', [['Vehicle', v.lander], ['Engines', v.leng], ['Thrust', v.lthrust], ['Fuel', v.lfuel]]),
    h('div', { class: 'panel small' }, v.status)
  ];
}
