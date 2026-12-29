// The inspector beside the site plan and the 3D view: the chosen module, connector or equipment, or the whole base.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { button, choice, figures, head, iconButton, line, notice, noticeTo, number, part, select, toggle } from '../frame/controls.js';
import { stepNow } from './cad.js';
import { check, noLander } from './checks.js';
import { TYPES, addModule, chosen, choose, connectFrom, current, jointName, moduleName, redraw, removeChosen, showOnDeck, thingOf } from './chosen.js';
import * as edit from './edit.js';
import { openFix } from './fixes.js';
import { gapBetween } from './shapes.js';
import { kindsOf } from './walls.js';
import { gateDoor, setGate } from './walls-edit.js';
import { unitName } from '../library/units.js';
import { outsideBody, unitBody, unitFoot } from './unit-panel.js';

const FAR = 300; // metres, as in edit.js
const kinds = () => Object.keys(E.CONNECTORS).map((t) => [t, jointName(t)]);
const count = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
const headOf = (app, name, under) => head(name, under, chosen.key && (() => choose(app, null)));

function placeOf(app, key, { x, y }) {
  const to = (nx, ny) => edit.moveTo(app, key, nx, ny);
  return [number('East', +x.toFixed(2), { step: stepNow(), unit: 'm', low: -FAR, high: FAR }, (v) => to(v, y)), number('North', +y.toFixed(2), { step: stepNow(), unit: 'm', low: -FAR, high: FAR }, (v) => to(x, v))];
}

// The first hatch is the way out that is chosen under Systems. Every other one brings an airlock or suitport of its own, so its name says what it adds.
function hatchPart(app, m) {
  const { on, first, nth, mass, chooses, next } = edit.hatchOf(app.c, m.id), kind = app.c.design.exit === 'suitport' ? 'suitport' : 'airlock', plus = '+' + E.format.tonnes(mass);
  const name = first ? 'Way out' : `${['Second', 'Third', 'Fourth', 'Fifth'][nth - 2] || 'Another'} ${kind}, ${plus}`;
  const says = chooses ? `Also chooses an airlock under Systems. With its spacesuits that is ${plus}.` : !first ? `A ${kind} of its own for this module.` : on && next ? `The ${kind} chosen under Systems. ${next} has the second one.` : `The ${kind} chosen under Systems. Its mass is counted there.`;
  return part('Hatch to the outside', toggle(name, on, () => edit.setHatch(app, m.id, !on), { 'data-does': 'hatch' }), h('p', { class: 'muted' }, says));
}

function moduleBody(app, m, { mods, links }) {
  const one = E.oneModule(m), set = (patch) => edit.changeModule(app, m.id, patch);
  const [dl, dh] = edit.LIMITS.d, [ll, lh] = edit.LIMITS.len, mine = links.filter((l) => l.a === m.id || l.b === m.id);
  const ships = noLander(app.c).includes(m.id) ? '' : app.c.site === 'mars' ? E.FLEET.starship.name : one.fits.join(', ');
  return [
    part('Shape',
      line('Shell', select('Shell', TYPES, m.type, (type) => set({ type }))),
      choice('Position', [['lying', 'Lying down'], ['standing', 'Standing up']], m.o, (o) => set({ o })),
      number('Diameter', m.d, { step: 0.5, unit: 'm', low: Math.min(dl, m.d), high: Math.max(dh, m.d) }, (d) => set({ d })),
      number(m.o === 'standing' ? 'Height' : 'Length', m.len, { step: 0.5, unit: 'm', low: Math.min(ll, m.len), high: Math.max(lh, m.len) }, (len) => set({ len }))),
    part('Place', placeOf(app, m.id, m),
      number('Angle', (m.a + 360) % 360, { step: 15, unit: '°' }, (a) => edit.turnModule(app, m, a - (m.a + 360) % 360)),
      toggle('Wheels', m.mob, () => set({ mob: !m.mob }))),
    hatchPart(app, m),
    part('Figures', figures([
      ['Mass', E.format.tonnes(one.hull + one.chassis), 'calculated', 'calc'], ['Volume', one.vol.toFixed(0) + '\u00a0m³', 'calculated', 'calc'],
      ['Packed for launch', `${one.packD.toFixed(1)} × ${one.packL.toFixed(1)} m`, 'estimate', 'est'], ['Decks', one.decks || 'none', 'estimate', 'est'],
      ['Lands on', ships || 'no listed lander', 'calculated', 'calc', !ships]])),
    part('Connectors', mine.map((l) => { const other = l.a === m.id ? l.b : l.a; return h('div', { class: 'line' }, h('span', null, 'To ' + other), select(`Connector to ${other}`, kinds(), l.t, (t) => edit.join(app, m.id, other, t)), iconButton('x', `Remove the connector to ${other}`, () => edit.unjoin(app, m.id, other), { tip: 'left' })); }),
      mods.length > 1 && mine.length < mods.length - 1 ? button(chosen.tool === 'connect' ? 'Stop connecting' : 'Connect to another module', () => connectFrom(app), { sign: 'cable' }) : !mine.length && h('p', { class: 'muted' }, 'Add a second module to connect to.'))
  ];
}

// The door at one end of a connector, as on the Interior screen.
function gateLine(app, layout, key, m, link) {
  const door = gateDoor(layout, m, link);
  return E.floorOf(layout.mods.find((x) => x.id === m)).decks > 0 && line(`Door in ${m}`, select(`Door in ${m}`, [['', 'Open doorway'], ...kindsOf('door').map((k) => [k.id, k.name])], door ? door.t : '', (t) => { chosen.key = key; setGate(app, m, link, t); }));
}

function linkBody(app, l, { mods, layout }) {
  const gap = Math.max(0, gapBetween(mods.find((m) => m.id === l.a), mods.find((m) => m.id === l.b))), [, mass] = E.CONNECTORS[l.t] || E.CONNECTORS.tunnel;
  return [part('Connector', line('Kind', select('Kind', kinds(), l.t, (t) => { chosen.key = `${l.a}-${l.b}`; edit.join(app, l.a, l.b, t); }))),
    part('Doors', gateLine(app, layout, l.key, l.a, l.b), gateLine(app, layout, l.key, l.b, l.a), h('p', { class: 'muted' }, 'A pressure hatch holds pressure, so it can shut off a module. The other doors do not.')),
    part('Figures', figures([['Open ground between', gap.toFixed(1) + ' m', 'calculated', 'calc'], ['Mass', E.format.tonnes(mass), 'estimate', 'est']]))];
}

function itemBody(app, e) {
  const { fn } = thingOf(e), name = fn && E.FUNCTIONS.find((f) => f.id === fn).name;
  return [part('Place', placeOf(app, e.key, e)),
    part('Amount', h('p', { class: 'muted' }, name ? `How much of it there is follows from your choices under Systems, ${name}.` : e.kind === 'lander' ? 'Landers are chosen on the Launch screen. This one shows the size and a safe place.' : ''),
      name && button(`Open ${name}`, () => { app.fn = fn; app.go('build', 'systems'); }))];
}

function baseBody(app, all) {
  const { mods, layout } = all, { exits, warnings } = check(app.c), spec = E.moduleSpec(app.c), heavy = noLander(app.c), { mobile } = app.c.design;
  if (!mods.length) return part('Start', h('p', { class: 'muted' }, 'Once there is a module, choose it to see and change its size, place and connectors here.'));
  return [
    part('Checks', exits.ok && notice(true, exits.text), [...(exits.ok ? [] : [exits]), ...warnings].map(({ text, fix }) => noticeTo(text, () => openFix(app, fix)))),
    part('Figures', figures([
      ['Pressurised volume', E.format.number(Math.round(spec.PV)) + '\u00a0m³', 'calculated', 'calc'], ['Free room per person', spec.per.toFixed(0) + '\u00a0m³', 'calculated', 'bvad'],
      ['Shell and connectors', E.format.tonnes(E.mass(app.c).by.shell || 0), 'calculated', 'calc'], ['Modules no lander can carry', heavy.join(', ') || 'none', 'calculated', 'calc', heavy.length > 0]])),
    part('Layout', toggle('Whole base on wheels', mobile, () => edit.setMobile(app, !mobile)),
      layout.auto ? h('p', { class: 'muted' }, 'Arranged automatically. Move anything to make it your own.') : button('Back to automatic layout', () => { chosen.key = null; edit.backToAutomatic(app); }, { sign: 'rotate-ccw', title: 'Also takes away the items inside and the library parts. Undo brings them back.' }))
  ];
}

// The panel for workspace(): { name, body, foot }.
export function inspector(app, all) {
  const { mod, link, item, unit } = current(all), full = all.mods.length >= edit.MOST, name = 'Inspector';
  const remove = button('Delete', () => removeChosen(app), { sign: 'trash-2', class: 'btn danger' });
  if (mod) return { name, of: mod.id, body: [headOf(app, mod.id, moduleName(mod) + (mod.type === 'airlock' || mod.name ? '' : ' module')), moduleBody(app, mod, all)], foot: [button('Duplicate', () => addModule(app, mod.type, mod), { sign: 'copy', disabled: full }), remove] };
  if (link) return { name, of: link.key, body: [headOf(app, `${link.a} to ${link.b}`, jointName(link.t)), linkBody(app, link, all)], foot: remove };
  const foot = (u, turn) => unitFoot(app, u, { turn, added: (fresh) => { if (fresh) { chosen.key = fresh.key; redraw(app); } }, done: () => { chosen.key = null; } });
  if (item && item.part) return { name, of: item.key, body: [headOf(app, thingOf(item).name, 'Library part, outside'), outsideBody(app, item)], foot: foot({ ...item, id: item.part }) };
  if (unit) return { name, of: unit.key, body: [headOf(app, unitName(unit), 'Library part, inside'), unitBody(app, unit, (...at) => showOnDeck(app, ...at))], foot: foot(unit) };
  if (item) return { name, of: item.key, body: [headOf(app, thingOf(item).name, 'Outside equipment'), itemBody(app, item)] };
  return { name, body: [headOf(app, 'Base', all.mods.length ? `${count(all.mods.length, 'module')}, ${count(all.links.length, 'connector')}, ${count(all.outside.length, 'item')} outside` : 'Nothing built yet'), baseBody(app, all)] };
}
