// A 3D picture of the base, or of one deck, with its round buttons, for any screen: put it in an empty box and keep what it returns.
import { h } from '../dom.js';
import { LOADING } from '../stage-box.js';
import { DECK_FRAME, deckPicture } from './interior.js';
import { getViewer } from './viewer.js';

// options: { view, names, soil, label, small, onTap, deck, buttons (false: the screen has its own), inset (() => pixels covered on the left and right), chosen (key), onPick(key or null) }. deck: { mod, dk, floor, items } shows that deck instead of the base. Returns { viewer (null if 3D cannot be shown), stop }.
export function stage(slot, app, options) {
  const { deck } = options, viewer = getViewer(), note = h('span', { class: 'muted stagenote', role: 'status' }, LOADING);
  slot.classList.add('stage');
  slot.classList.toggle('no3d', !viewer);
  slot.replaceChildren(note);
  if (!viewer) {
    note.textContent = 'This browser cannot show 3D pictures. ' + (deck ? 'The floor plan shows the same deck from above.' : 'The Site plan shows the same base from above.') + ' For 3D, use the newest version of your browser and switch on graphics acceleration in its settings.';
    return { viewer: null, stop() {} };
  }
  const button = (sign, name, onClick) => h('button', { type: 'button', 'aria-label': name, title: name, onClick }, sign);
  if (options.buttons !== false) slot.append(h('div', { class: 'cam', role: 'group', 'aria-label': 'Move the view' },
    button('↺', 'Turn left', () => viewer.spin(-20)), button('↻', 'Turn right', () => viewer.spin(20)),
    button('+', 'Zoom in', () => viewer.zoom(1 / 1.25)), button('−', 'Zoom out', () => viewer.zoom(1.25)), button('⌂', deck ? 'Show the whole deck' : 'Show the whole base', () => viewer.home())));
  const stop = viewer.open(slot, deck ? { frame: DECK_FRAME, ...options } : options);
  (deck ? viewer.set(deckPicture(deck)) : viewer.setBase(app.c, options.soil)).then((shown) => { if (shown) note.remove(); }, (error) => { console.error(error); note.textContent = 'The 3D picture could not be drawn. Reload the page to try again.'; });
  return { viewer, stop };
}
