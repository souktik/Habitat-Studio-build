// The inspectors of a window and of the window tool, and what the inspector of a deck says about windows.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { button, choice, figures, head, line, notice, number, part as section, select } from '../frame/controls.js';
import { kindOf, standing } from '../library/units.js';
import { partWords } from './wall-svg.js';
import { kindsOf, partKind } from './walls.js';
import { DESTINY, UP, WEAK, inFront, isDestiny, isWindow, settledIn } from './windows.js';

const options = () => kindsOf('window').map((k) => [k.id, k.name]);
const muted = (text) => h('p', { class: 'muted' }, text);
const weak = () => h('p', { class: 'weak' }, WEAK);
const degrees = ({ x, y }) => Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) % 360);

export function windowPanel({ mod, dk, floor }, win, layout, why, act) {
  const now = settledIn(mod, win), { low, high, w, h: tall } = partKind(win), round = win.t === 'round', all = layout.structure.filter((p) => p.m === mod.id && isWindow(p)).length, hidden = [...new Set(inFront(mod, win, standing(layout)).map((i) => kindOf(i).name.toLowerCase()))];
  const size = (word, value, k, put) => number(word, value, { step: 0.1, unit: 'm', low: low[k], high: high[k] }, put), usual = win.w === w && win.h === tall, area = win.w * win.h * (round ? Math.PI / 4 : 1);
  return {
    name: 'Inspector', of: win.id, foot: [button('Other side', () => act.turn(win.id), { sign: 'rotate-cw', title: 'Takes it to the other side of the module' }), button('Delete', () => act.remove(win.id), { sign: 'trash-2', class: 'btn danger' })],
    body: [head(partKind(win).name, `In the outer hull of ${mod.id}, deck ${dk + 1}`, () => act.tap(null)), why && h('div', { class: 'part' }, notice(false, `It ${why}.`)),
      section('Radiation', weak()),
      section('Kind', line('Type', select('Type', options(), win.t, (t) => act.type(win.id, t))), round ? size('Diameter', win.w, 0, (v) => act.sizeWindow(win.id, v, v)) : [size('Width', win.w, 0, (v) => act.sizeWindow(win.id, v, win.h)), size('Height', win.h, 1, (v) => act.sizeWindow(win.id, win.w, v))], !usual && button('Usual size', () => act.sizeWindow(win.id, w, tall))),
      section('Place in the hull', number('Height above the floor', win.up, { step: 0.1, unit: 'm', low: UP[0], high: UP[1] }, (v) => act.placeWindow(win.id, [now.x, now.y], v)),
        floor.round ? number('Direction', degrees(now), { step: 5, unit: '°', low: 0, high: 360 }, (v) => act.placeWindow(win.id, [Math.cos(v * Math.PI / 180), Math.sin(v * Math.PI / 180)])) : number('Along', now.x, { step: 0.1, unit: 'm', low: -floor.L / 2, high: floor.L / 2 }, (v) => act.placeWindow(win.id, [v, now.y])),
        muted(floor.round ? 'To its middle. 0° is right on the floor plan, 90° is up.' : 'To its middle, along from the middle of the deck.'), hidden.length > 0 && muted(`In front of it: ${hidden.join(', ')}.`)),
      section('Figures', figures([round ? ['Diameter', `${win.w} m`, ...(isDestiny(win) ? ['reported', DESTINY] : ['estimate', 'est'])] : ['Size', `${win.w} × ${win.h} m`, 'estimate', 'est'], ['Area of glass and frame', `${area.toFixed(2)} m²`, 'calculated', 'calc'], ['Mass', `${Math.round(E.structureMass(win, mod) * 1000)} kg`, 'estimate', 'est']]),
        muted('It adds mass only, as the cargo “Interior structure”.'), muted(`${all === 1 ? 'This window replaces' : `The ${all} windows placed in ${mod.id} replace`} the usual ones of the 3D picture.`))]
  };
}

export const handWindow = ({ mod, dk }, t, act) => ({ name: 'Inspector', of: 'hand', body: [head('New window', `${mod.id}, deck ${dk + 1}`, act.putAway), section('Kind', h('div', { class: 'kinds' }, choice('Kind of window', options(), t, act.inHand))), section('How', muted('Press on the outer wall. R takes it to the other side.')), section('Radiation', weak())] });

// For the inspector of a deck.
export function windowsPart({ mod, built }, act) {
  const rows = built.filter(isWindow);
  return section('Windows', rows.length > 0 && h('ul', { class: 'palette' }, rows.map((p) => h('li', null, h('button', { type: 'button', class: 'leaf', 'data-window': p.id, 'data-keep': p.id, onClick: () => act.tap(p.id) }, icon('window'), h('span', { class: 'leafname' }, partWords(p)))))),
    !rows.length && muted(`The first window that you place in ${mod.id} replaces the usual ones of the 3D picture.`), button('Place a window', () => act.take('window'), { sign: 'window' }));
}
