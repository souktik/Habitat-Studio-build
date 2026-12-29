// The room schedule: every item and every module of the base, as text for a spreadsheet. From v2, plus floor area, problems, and the lists of doors, windows, walls and ways.
import * as E from '../../core/engine.js';
import { kindOf, standing } from '../library/units.js';
import { partList } from './part-list.js';
import { problems } from './rooms.js';
import { rectOf } from './sizes.js';

export function scheduleCsv(c) {
  const g = E.layout(c), wrong = problems(c), place = (it) => g.mods.findIndex((m) => m.id === it.m);
  const rows = [['Module', 'Deck', 'Item', 'x (m)', 'y (m)', 'Width (m)', 'Depth (m)', 'Area (m2)', 'Check']];
  [...standing(g)].sort((p, q) => place(p) - place(q) || p.dk - q.dk).forEach((it) => {
    const r = rectOf(it);
    rows.push([it.m, it.dk + 1, kindOf(it).name, it.x, it.y, r.w, r.h, (r.w * r.h).toFixed(2), wrong.get(it.id) || 'ok']);
  });
  const { doors, walls } = partList(c), line = (r) => [r.m, r.deck || '', r.id, r.name, r.where, r.w, r.h];
  rows.push([], ['Doors and windows'], ['Module', 'Deck', 'Name', 'Type', 'Where', 'Width (m)', 'Height (m)', 'Holds pressure', 'Mass (kg)', 'Size from', 'Check'], ...doors.map((r) => [...line(r), r.holds ? 'yes' : 'no', r.kg, r.tag[0], r.check]));
  if (!doors.length) rows.push(['None yet']);
  if (walls.length) rows.push([], ['Walls and ways between decks'], ['Module', 'Deck', 'Name', 'Type', 'Where', 'Length (m)', 'Height or depth (m)', 'Mass (kg)', 'Size from', 'Check'], ...walls.map((r) => [...line(r), r.kg, r.tag[0], r.check]));
  rows.push([]);
  rows.push(['Module', 'Type', 'Orientation', 'Diameter (m)', 'Length (m)', 'Mass (t)', 'x (m)', 'y (m)', 'Angle (deg)', 'Mobile']);
  g.mods.forEach((m) => {
    const one = E.oneModule(m);
    rows.push([m.id, m.name || E.SHELL_TYPES[m.type][0], m.o, m.d, m.len, (one.hull + one.chassis).toFixed(2), m.x, m.y, m.a, m.mob ? 'yes' : 'no']);
  });
  return rows.map((r) => r.map((v) => { const t = String(v).replace(/₂/g, '2'); return /[",\n]/.test(t) || /^[=+\-@]\D/.test(t) ? '"' + t.replace(/"/g, '""').replace(/^([=+\-@])/, "'$1") + '"' : t; }).join(',')).join('\r\n');
}
