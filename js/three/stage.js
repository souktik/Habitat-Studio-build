// A 3D picture of the base with its round buttons, for any screen: put it in an empty box and keep what it returns.
import { h } from '../dom.js';
import { getViewer } from './viewer.js';

// options: { view, names, soil, label, small, onTap }. Returns { viewer (null if 3D cannot be shown), stop }.
export function stage(slot, app, options) {
  const viewer = getViewer(), note = h('span', { class: 'muted stagenote', role: 'status' }, 'Loading the 3D picture…');
  slot.classList.add('stage');
  slot.replaceChildren(note);
  if (!viewer) {
    note.textContent = 'This browser cannot show 3D pictures. The Site plan shows the same base from above.';
    return { viewer: null, stop() {} };
  }
  const button = (sign, name, onClick) => h('button', { type: 'button', 'aria-label': name, title: name, onClick }, sign);
  slot.append(h('div', { class: 'cam', role: 'group', 'aria-label': 'Move the view' },
    button('↺', 'Turn left', () => viewer.spin(-20)), button('↻', 'Turn right', () => viewer.spin(20)),
    button('+', 'Zoom in', () => viewer.zoom(1 / 1.25)), button('−', 'Zoom out', () => viewer.zoom(1.25)), button('⌂', 'Show the whole base', () => viewer.home())));
  const stop = viewer.open(slot, options);
  viewer.setBase(app.c, options.soil).then((shown) => { if (shown) note.remove(); }, (error) => { console.error(error); note.textContent = 'The 3D picture could not be drawn. Reload the page to try again.'; });
  return { viewer, stop };
}
