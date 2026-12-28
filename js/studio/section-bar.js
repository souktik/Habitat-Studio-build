// The bar under the 3D view that moves the section cut: which way it goes, how far, which half stays, and a look straight at it.
import { h } from '../dom.js';
import { button, choice, iconButton } from '../frame/controls.js';
import { cad, stepNow } from './cad.js';
import { chosen } from './chosen.js';
import { corners } from './shapes.js';

const FACES = { front: ['front', 'back'], side: ['side', 'west'], top: ['top', 'top'] }; // the view that faces the cut, and the one for the other half
const WORDS = { front: (v) => `${Math.abs(v).toFixed(1)} m ${v < 0 ? 'south' : 'north'}`, side: (v) => `${Math.abs(v).toFixed(1)} m ${v < 0 ? 'west' : 'east'}`, top: (v) => `${v.toFixed(1)} m up` };

// From where to where a cut can go, in metres.
function rangeOf(mods, axis) {
  if (axis === 'top') return [0, Math.ceil(Math.max(...mods.map((m) => (m.o === 'standing' ? m.len : m.d))) + 2.5)];
  const all = mods.flatMap((m) => corners(m).map((p) => p[axis === 'side' ? 0 : 1]));
  return [Math.floor(Math.min(...all) - 1), Math.ceil(Math.max(...all) + 1)];
}

// A new cut goes through the middle of the chosen module, or of the first one; a flat one goes above the lowest deck.
export function newSection(mods, axis = 'front') {
  const m = mods.find((x) => x.id === chosen.key) || mods[0];
  return { axis, at: axis === 'front' ? m.y : axis === 'side' ? m.x : m.o === 'standing' ? 3 : m.d / 2 + 1.2, flip: false };
}

// show(): the cut moved. again(): the bar has to be drawn again. look(name): turn the camera to a named view.
export function sectionBar(mods, { show, again, look, close }) {
  const { section } = cad, [low, high] = rangeOf(mods, section.axis), at = h('output', null), step = stepNow();
  const input = h('input', { type: 'range', min: low, max: high, step, value: Math.max(low, Math.min(high, section.at)), 'aria-label': 'Place of the cut', onInput: () => { section.at = +input.value; tell(); show(); } });
  const tell = () => { at.textContent = WORDS[section.axis](section.at); input.setAttribute('aria-valuetext', at.textContent); };
  section.at = Math.max(low, Math.min(high, section.at));
  tell();
  return h('div', { class: 'glass sectionbar', role: 'group', 'aria-label': 'Section cut' },
    choice('Direction of the cut', [['front', 'Front'], ['side', 'Side'], ['top', 'Top']], section.axis, (axis) => { cad.section = newSection(mods, axis); again(); }), input, at,
    iconButton('flip-horizontal-2', 'Keep the other half', () => { section.flip = !section.flip; show(); }, { tip: 'above' }),
    button('Face the cut', () => look(FACES[section.axis][section.flip ? 1 : 0])),
    iconButton('x', 'Close the section', close, { tip: 'above' }));
}
