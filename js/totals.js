// The strip of live totals at the top of the Build screens: mass, power, heat, dose and room.
import * as E from '../core/engine.js';
import { h } from './dom.js';
import { sourceTag } from './source.js';

export function totals(app) {
  const { c } = app, { plan: p, dose } = app.result(), none = c.design.shell === 'none', room = E.moduleSpec(c).per;
  const tile = (name, value, short, kind, src) => h('div', { class: 'tile' }, h('span', { class: 'small muted' }, name),
    h('strong', { style: short ? 'color:var(--orange)' : null }, value), kind && sourceTag(kind, src, name));
  return h('div', { class: 'tiles', role: 'group', 'aria-label': 'Totals' },
    tile('Mass to land', E.format.tonnes(E.mass(c).total), false, 'calculated', 'calc'),
    tile('Power needed / made', `${p.total.toFixed(0)} / ${p.supply.toFixed(0)} kW`, p.total > p.supply + 0.001, 'calculated', 'calc'),
    tile('Heat / cooling', `${p.Q.toFixed(0)} / ${p.cap.toFixed(0)} kW`, p.Q > p.cap + 0.001, 'calculated', 'calc'),
    tile(`Dose in ${c.days} days`, E.format.number(dose) + ' mSv', dose > 600, 'calculated', c.site === 'mars' ? 'rad' : 'gcr'),
    tile('Room per person', none ? '—' : room.toFixed(0) + ' m³', !none && room < 28.5, !none && 'calculated', 'bvad'));
}
