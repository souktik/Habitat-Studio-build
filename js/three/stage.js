// A 3D picture of the base, or of one deck, for any screen: put it in an empty box and keep what it returns.
import { onDetail } from '../detail.js';
import { h } from '../dom.js';
import { LOADING } from '../stage-box.js';
import { stackFrame } from './decks.js';
import { DECK_FRAME, deckPicture } from './interior.js';
import { onProgress, progress } from './fetch.js';
import { getViewer } from './viewer.js';

const mega = (n) => (n / 1e6).toFixed(1);

// options: { view, names, soil, label, small, onTap, deck, inset (() => pixels covered on the left, right and bottom), chosen (key), onPick(key or null) }. deck: { mod, dk, floor, items } shows that deck instead of the base; { mod, floor, items, ways, all: true } shows all decks of the module. Returns { viewer (null if 3D cannot be shown), stop }.
export function stage(slot, app, options) {
  const { deck } = options, viewer = getViewer(), said = h('span', { role: 'status' }, LOADING), bar = h('progress', { max: 1, value: 0, 'aria-label': 'Loading the 3D models', hidden: true }), note = h('span', { class: 'muted stagenote' }, said, bar);
  slot.classList.add('stage');
  slot.classList.toggle('no3d', !viewer);
  slot.replaceChildren(note);
  if (!viewer) {
    said.textContent = 'This browser cannot show 3D pictures. ' + (deck ? 'The floor plan shows the same deck from above.' : 'The Site plan shows the same base from above.') + ' For 3D, use the newest version of your browser and switch on graphics acceleration in its settings.';
    return { viewer: null, stop() {} };
  }
  // How much has arrived. Small waits show no numbers.
  const quiet = onProgress(() => {
    const now = progress(), long = !!now && now.all > 3e5;
    bar.hidden = !long;
    if (long) { bar.value = now.got / now.all; bar.textContent = Math.round(now.got / now.all * 100) + '%'; }
    said.textContent = long ? `Loading the 3D models: ${mega(now.got)} of ${mega(now.all)} MB` : LOADING;
  });
  const failed = (error) => { console.error(error); bar.hidden = true; said.textContent = 'The 3D picture could not be drawn. Reload the page to try again.'; };
  const shut = viewer.open(slot, deck ? { frame: deck.all ? stackFrame(deck) : DECK_FRAME, ...options } : options);
  (deck ? viewer.set(deckPicture(deck)) : viewer.setBase(app.c, options.soil)).then((shown) => { if (shown) note.remove(); }, failed);
  const deaf = onDetail(() => { slot.append(note); viewer.again().then((shown) => { if (shown) note.remove(); }, failed); });
  return { viewer, stop() { quiet(); deaf(); shut(); } };
}
