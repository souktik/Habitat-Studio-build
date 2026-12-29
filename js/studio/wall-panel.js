// The inspectors of a wall, of a door and of a connector's doorway, of a tool in the hand, and what the inspector of a deck says about them.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { button, choice, figures, head, line, notice, number, part as section, select } from '../frame/controls.js';
import { cad } from './cad.js';
import { partWords } from './wall-svg.js';
import { isDoor, isWall, kindsOf, lengthOf, longest, partKind, swings } from './walls.js';
import { tallest } from './walls-edit.js';
import { OPENING } from './ways.js';
import { handWindow } from './window-panel.js';
import { isWindow } from './windows.js';

const options = (what) => kindsOf(what).map((k) => [k.id, k.name]);
const kilos = (t) => { const kg = t * 1000; return `${kg < 10 ? kg.toFixed(1) : Math.round(kg)} kg`; };
const muted = (text) => h('p', { class: 'muted' }, text);
const isUsualHatch = (door) => door.t === 'hatch' && door.w === E.STRUCTURE.hatch.w && door.h === E.STRUCTURE.hatch.h; // NASA's size
const ONLY_MASS = 'It adds mass only, as the cargo “Interior structure”.';
const WATER = 'It adds mass only: Simulate counts its water neither as radiation cover nor as drinking water.';
export const signOf = (part) => (isWall(part) ? 'brick-wall' : 'door-open');
export const holds = (t) => (E.STRUCTURE[t].seals ? 'yes' : 'no');
const remove = (act, id) => button('Delete', () => act.remove(id), { sign: 'trash-2', class: 'btn danger' });

export function wallPanel({ mod, dk, floor }, wall, structure, why, act) {
  const { name, thick } = partKind(wall), doors = structure.filter((p) => p.on === wall.id), high = E.wallHeight(mod), half = [floor.L / 2, floor.W / 2].map((v) => (floor.round ? floor.r : v));
  const end = (word, key, k) => number(word, wall[key], { step: 0.1, unit: 'm', low: -half[k], high: half[k] }, (v) => act.build({ ...wall, [key]: v }));
  return {
    name: 'Inspector', of: wall.id, foot: [button('Turn', () => act.turn(wall.id), { sign: 'rotate-cw' }), remove(act, wall.id)],
    body: [head(name, `${mod.id}, deck ${dk + 1}`, () => act.tap(null)), why && h('div', { class: 'part' }, notice(false, `It ${why}.`)),
      section('Kind', line('Type', select('Type', options('wall'), wall.t, (t) => act.type(wall.id, t))), number('Length', +lengthOf(wall).toFixed(2), { step: 0.1, unit: 'm', low: 0.3, high: longest(floor, wall) }, (v) => act.lengthen(wall.id, v)), muted('Or drag an end on the floor plan.')),
      section('Doors in it', doors.length > 0 && h('ul', { class: 'palette' }, doors.map((d) => entry(d, act))), button('Set a door into it', () => act.doorIn(wall), { sign: 'door-open', 'data-do': 'doorin' })),
      section('Ends', end('Start along', 'x', 0), end('Start across', 'y', 1), end('End along', 'x2', 0), end('End across', 'y2', 1), muted('Measured from the middle of the deck.')),
      section('Figures', figures([['Length', `${lengthOf(wall).toFixed(2)} m`, 'calculated', 'calc'], ['Height', `${high.toFixed(2)} m`, 'estimate', 'est'], ['Thickness', `${Math.round(thick * 100)} cm`, 'estimate', 'est'], ['Mass', kilos(E.structureMass(wall, mod, structure)), 'estimate', 'est']]), muted(wall.t === 'waterwall' ? WATER : ONLY_MASS), muted('It holds no pressure.'))]
  };
}

// The sizes and figures of a door in a wall or at a connector.
function doorBody(mod, door, wall, act) {
  const { low, high, w, h: tall } = partKind(door), usual = door.w === w && door.h === Math.min(tall, tallest(mod, door.t)), open = cad.open.has(door.id), len = wall && lengthOf(wall), half = wall && Math.min(door.w, len) / 2;
  return [
    section('In the 3D picture', button(open ? 'Close it' : 'Open it', () => act.swing(door.id), { sign: 'door-open', 'data-do': 'swing' }), muted('Or press it in the 3D picture. This is only for looking, not part of the design.')),
    section('Size', number('Width', door.w, { step: 0.1, unit: 'm', low: low[0], high: high[0] }, (v) => act.sizeDoor(door.id, v, door.h)), number('Height', door.h, { step: 0.1, unit: 'm', low: low[1], high: tallest(mod, door.t) }, (v) => act.sizeDoor(door.id, door.w, v)), !usual && button('Usual size', () => act.sizeDoor(door.id, w, tall)),
      wall && number('Place on the wall', door.at, { step: 0.1, unit: 'm', low: +half.toFixed(2), high: +(len - half).toFixed(2) }, (v) => act.placeDoor(door.id, v)), wall && muted('From the start of the wall to the middle of the door.')),
    section('Figures', figures([['Opening', `${door.w} × ${door.h} m`, ...(isUsualHatch(door) ? ['published', OPENING] : ['estimate', 'est'])], ['Holds pressure', holds(door.t), 'estimate', 'est'], ['Mass', kilos(E.structureMass(door, mod)), 'estimate', 'est']]),
      muted(door.t !== 'hatch' ? 'Only a pressure hatch holds pressure.' : wall ? 'The hatch holds pressure, but the wall around it does not. At a connector it can shut off a module.' : `Closed, it can shut off ${mod.id} from ${door.link}.`), muted(ONLY_MASS))
  ];
}

export function doorPanel({ mod, dk }, door, structure, why, act) {
  const wall = structure.find((p) => p.id === door.on);
  return {
    name: 'Inspector', of: door.id, foot: [(swings(door) || door.t === 'sliding') && button('Turn', () => act.turn(door.id), { sign: 'rotate-cw', title: 'The hinge at the other side, then opening to the other side' }), remove(act, door.id)].filter(Boolean),
    body: [head(partKind(door).name, `In a wall, ${mod.id}, deck ${dk + 1}`, () => act.tap(null)), why && h('div', { class: 'part' }, notice(false, `It ${why}.`)),
      section('Kind', line('Type', select('Type', options('door'), door.t, (t) => act.type(door.id, t))), button('Choose its wall', () => act.tap(wall.id))), doorBody(mod, door, wall, act)]
  };
}

// The doorway of a connector. door: the door in it, or null.
export function gatePanel({ mod, dk }, gate, door, why, act) {
  return {
    name: 'Inspector', of: door ? door.id : gate.id, foot: door ? [swings(door) && button('Turn', () => act.turn(door.id), { sign: 'rotate-cw', title: 'The hinge at the other side' }), remove(act, door.id)].filter(Boolean) : null,
    body: [head(`Doorway to ${gate.link}`, `${mod.id}, deck ${dk + 1}, where the connector arrives`, () => act.tap(null)), why && h('div', { class: 'part' }, notice(false, `It ${why}.`)),
      section('Kind', line('Type', select('Type', [['', 'Open doorway'], ...options('door')], door ? door.t : '', (t) => act.gate(gate.link, t))), button(`Show ${gate.link}`, () => act.other(gate.link)), !door && muted('Nothing closes it yet. A pressure hatch can shut off a module that leaks.')), door && doorBody(mod, door, null, act)]
  };
}

// While a wall or a door is in the hand: which kind it is.
export function handPanel({ mod, dk }, t, act) {
  const wall = partKind({ t }).is === 'wall';
  if (isWindow({ t })) return handWindow({ mod, dk }, t, act);
  return { name: 'Inspector', of: 'hand', body: [head(wall ? 'New wall' : 'New door', `${mod.id}, deck ${dk + 1}`, act.putAway),
    section('Kind', h('div', { class: 'kinds' }, choice(wall ? 'Kind of wall' : 'Kind of door', options(wall ? 'wall' : 'door'), t, act.inHand)),
      !wall && muted(t === 'hatch' ? 'It holds pressure.' : 'It holds no pressure. Only a pressure hatch does.')),
    section('How', muted(wall ? 'Press at one point and drag to the other, or press twice. The hull and other walls attract the ends.' : 'Press on a wall, or on the doorway of a connector. R turns it.'))] };
}

const entry = (p, act) => h('li', null, h('button', { type: 'button', class: 'leaf', 'data-built': p.id, 'data-keep': p.id, onClick: () => act.tap(p.id) }, icon(signOf(p)), h('span', { class: 'leafname' }, partWords(p))));
// For the inspector of a deck.
export function wallsPart({ gates, built }, act) {
  const rows = [...built.filter(isWall), ...built.filter((p) => isDoor(p) && !p.link)];
  return section('Walls and doors', rows.length > 0 && h('ul', { class: 'palette' }, rows.map((p) => entry(p, act))),
    h('div', { class: 'btns' }, button('Draw a wall', () => act.take('wall'), { sign: 'brick-wall' }), button('Set a door', () => act.take('door'), { sign: 'door-open' })),
    gates.map((g) => { const door = built.find((p) => p.link === g.link); return line(`Doorway to ${g.link}`, select(`Door to ${g.link}`, [['', 'Open doorway'], ...options('door')], door ? door.t : '', (t) => act.gate(g.link, t))); }));
}
