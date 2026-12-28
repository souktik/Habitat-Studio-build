// The pictures of the library parts: the model on a tile, and the model beside a person in the inspector. tools/library-pictures.mjs makes the files.
// While a file loads its place stays empty. When it cannot be loaded, the simple line drawing takes its place.
import * as E from '../../core/engine.js';
import { h, s } from '../dom.js';
import * as lib from './parts.js';

const { draw } = E.LIBRARY;
const box = (all) => all.map((x) => x.toFixed(2)).join(' ');
const kept = new Map(); // one picture for each tile, used again when the screen is drawn again, so that it does not blink

// The line drawing is in metres with the ground at y = 0. With a person beside it when `scale` is true.
function drawing(part, scale) {
  const d = draw(part, lib.valuesOf(part)), tall = Math.max(d.h, 2);
  return s('svg', { class: 'partpic', viewBox: scale ? box([-1.8, -(tall + 0.4), d.w + 2.4, tall + 0.7]) : box([-0.3, -(d.h + 0.3), d.w + 0.6, d.h + 0.6]),
    preserveAspectRatio: 'xMidYMid meet', ...(scale ? { role: 'img', 'aria-label': `Simple drawing of ${lib.nameOf(part)} with a person for scale` } : { 'aria-hidden': 'true' }) },
  s('path', { class: 'body', d: d.body }), s('path', { class: 'lines', d: d.lines }), s('path', { class: 'acc', d: d.acc }), scale && s('path', { class: 'person', d: lib.PERSON }));
}

function picture(file, props, instead) {
  const img = h('img', { class: 'partpic', decoding: 'async', ...props, onLoad: () => img.classList.add('ready'), onError: () => img.replaceWith(instead()) });
  img.src = new URL(`../../img/library/${file}.webp`, import.meta.url).href;
  return img;
}

export function thumbnail(part) {
  if (!kept.has(part.id)) kept.set(part.id, picture(part.id, { alt: '', width: 88, height: 72, loading: 'lazy' }, () => { kept.delete(part.id); return drawing(part); }));
  return kept.get(part.id);
}

// The model shows the usual size. When a chosen size changes the shape, the line drawing shows it instead.
export function besidePerson(part) {
  const usual = draw(part, lib.usual(part)), now = draw(part, lib.valuesOf(part)), other = usual.body !== now.body || usual.acc !== now.acc;
  return h('figure', { class: 'beside' },
    other ? drawing(part, true) : picture(`${part.id}-person`, { alt: `Model of ${lib.nameOf(part)} beside a person 1.8 m tall`, width: 276, height: 156 }, () => drawing(part, true)),
    h('figcaption', { class: 'muted' }, other ? 'A simple drawing at the sizes you chose, beside a person 1.8 m tall.' : 'The usual size, beside a person 1.8 m tall.'));
}
