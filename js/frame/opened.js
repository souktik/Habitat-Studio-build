// The box that lists what the app had to change in a design that was just opened. It stays until it is closed, or until another design takes its place.
import { h } from '../dom.js';
import { button } from './controls.js';

let box = null, about = null;

function onKey(event) { if (event.key === 'Escape' && !document.querySelector('.popover')) closeChanges(); }

export function closeChanges() {
  if (!box) return;
  box.remove();
  box = about = null;
  document.removeEventListener('keydown', onKey);
}
// The list is about one design (app.c), so it goes when Undo or another file replaces that.
export const keepFor = (design) => { if (about !== design) closeChanges(); };

export const howMany = (n) => (n === 1 ? '1 value was changed' : `${n} values were changed`);

// changes: from js/opened.js.
export function showChanges(changes, design) {
  closeChanges();
  if (!changes.length) return;
  about = design;
  const title = h('h2', { tabindex: '-1' }, `Opened, but ${howMany(changes.length)}`);
  box = h('section', { class: 'openedbox', role: 'dialog', 'aria-label': 'What was changed on opening' }, title, h('p', { class: 'muted' }, 'This app cannot use these values of the file or code. Everything else is as it was.'),
    h('ul', { tabindex: 0, 'aria-label': 'Changes' }, changes.map(({ what, was, now, why }) => h('li', null, h('strong', null, what), h('span', null, `Was ${was}, now ${now}.`), h('span', { class: 'muted' }, why)))),
    h('div', { class: 'btns' }, button('Close', closeChanges, { main: true })));
  document.body.append(box);
  document.addEventListener('keydown', onKey);
  title.focus({ preventScroll: true });
}
