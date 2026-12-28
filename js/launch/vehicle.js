// The figures of one vehicle: what it lands, its rocket, and its lander or spacecraft.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { sourceTag } from '../source.js';

const KIND = { P: 'published', M: 'maker claim', E: 'estimate' };
// The engine names a source only for the cargo figures, so the others are shown as estimates (as elsewhere in the app).
const ROUNDED = { title: 'Rounded figures from version 2 of this tool', says: 'No source was kept for these rocket and spacecraft figures. Check them before using them in a design.', url: '' };

const figures = (title, name, rows) => h('div', { class: 'panel facts-of' }, h('div', { class: 'row' }, h('h2', null, title), sourceTag('estimate', ROUNDED, name)),
  rows.map(([label, value]) => h('div', { class: 'fig' }, h('span', { class: 'muted' }, label), h('strong', null, value))));

// key: an id in E.VEHICLES, which is E.FLEET[...].info.
export function vehicleFacts(key, c) {
  const v = E.VEHICLES[key], mars = c.site === 'mars' && key === 'starship';
  const lands = mars ? `up to ${E.format.tonnes(E.capacity('starship', 'mars'))}` : v.cargo ? E.format.tonnes(v.cargo) : 'none';
  const source = mars ? ['maker claim', 'shdesign'] : v.src === 'est' || !v.src ? ['estimate', v.src || ROUNDED] : [KIND[v.tag], v.src];
  return [
    h('div', { class: 'panel facts-of' }, h('h2', null, v.name), h('div', { class: 'small muted' }, v.who),
      h('div', { class: 'fig' }, h('span', null, 'Cargo to the surface ', h('strong', null, lands)), sourceTag(...source, 'Cargo to the surface')),
      h('div', { class: 'small muted' }, mars ? 'Company plan for Mars, with refuelling in orbit. The heaviest thing landed on Mars so far is about 1 t.' : v.claim)),
    figures(`Rocket: ${v.rocket}`, 'Rocket figures', [['Height', v.h], ['Engines', v.eng], ['Thrust at liftoff', v.thrust], ['Fuel', v.fuel]]),
    figures('Lander or spacecraft', 'Lander figures', [['Vehicle', v.lander], ['Engines', v.leng], ['Thrust', v.lthrust], ['Fuel', v.lfuel]]),
    h('div', { class: 'panel small' }, v.status)
  ];
}
