// A 3D picture of the base, or of one deck, for any screen: put it in an empty box and keep what it returns.
import { h } from '../dom.js';
import { LOADING } from '../stage-box.js';
import { DECK_FRAME, deckPicture } from './interior.js';
import { getViewer } from './viewer.js';

// options: { view, names, soil, label, small, onTap, deck, inset (() => pixels covered on the left, right and bottom), chosen (key), onPick(key or null) }. deck: { mod, dk, floor, items } shows that deck instead of the base. Returns { viewer (null if 3D cannot be shown), stop }.
export function stage(slot, app, options) {
  const { deck } = options, viewer = getViewer(), note = h('span', { class: 'muted stagenote', role: 'status' }, LOADING);
  slot.classList.add('stage');
  slot.classList.toggle('no3d', !viewer);
  slot.replaceChildren(note);
  if (!viewer) {
    note.textContent = 'This browser cannot show 3D pictures. ' + (deck ? 'The floor plan shows the same deck from above.' : 'The Site plan shows the same base from above.') + ' For 3D, use the newest version of your browser and switch on graphics acceleration in its settings.';
    return { viewer: null, stop() {} };
  }
  const stop = viewer.open(slot, deck ? { frame: DECK_FRAME, ...options } : options);
  (deck ? viewer.set(deckPicture(deck)) : viewer.setBase(app.c, options.soil)).then((shown) => { if (shown) note.remove(); }, (error) => { console.error(error); note.textContent = 'The 3D picture could not be drawn. Reload the page to try again.'; });
  return { viewer, stop };
}
