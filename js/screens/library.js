// Build > Component library: every technology in E.LIBRARY, with a drawing, sizes to change, its sources, and "Add to my base".
import * as E from '../../core/engine.js';
import { h, s, clear } from '../dom.js';
import { sourceTag } from '../source.js';
import { totals } from '../totals.js';
import { canUndo, undo } from '../studio/edit.js';
import * as lib from '../library/parts.js';

const { categories, tech, draw, params, size } = E.LIBRARY;
// Kept while the page is open. said: the last message, shown only while the design is still the one it was about.
const ui = { cat: 'all', part: tech[0].id, said: null };

const listed = () => tech.filter((t) => ui.cat === 'all' || t.cats.includes(ui.cat));
const button = (cls, text, onClick, more) => h('button', { type: 'button', class: cls, onClick, ...more }, text);
const box = (all) => all.map((x) => x.toFixed(2)).join(' ');

// The drawing is in metres with the ground at y = 0. With a person beside it when `scale` is true.
function drawing(part, scale) {
  const d = draw(part, lib.valuesOf(part)), tall = Math.max(d.h, 2);
  return s('svg', { class: 'partpic', viewBox: scale ? box([-1.8, -(tall + 0.4), d.w + 2.4, tall + 0.7]) : box([-0.3, -(d.h + 0.3), d.w + 0.6, d.h + 0.6]),
    preserveAspectRatio: 'xMidYMax meet', ...(scale ? { role: 'img', 'aria-label': `Simple drawing of ${lib.nameOf(part)} with a person for scale` } : { 'aria-hidden': 'true' }) },
  s('path', { class: 'body', d: d.body }), s('path', { class: 'lines', d: d.lines }), s('path', { class: 'acc', d: d.acc }), scale && s('path', { class: 'person', d: lib.PERSON }));
}

function card(part, have, pick) {
  const on = part.id === ui.part;
  return h('button', { type: 'button', class: 'lcard' + (on ? ' on' : ''), 'data-part': part.id, 'aria-pressed': on, onClick: () => pick(part),
    'aria-label': `${lib.nameOf(part)}, ${part.maker}, ${part.status}${have ? `, ${have} in your base` : ''}` },
  drawing(part), h('strong', null, lib.nameOf(part)), h('span', { class: 'small muted' }, part.maker),
  h('span', { class: 'small', style: `color:${lib.TINT[part.status]}` }, part.status, have > 0 && h('strong', { class: 'good' }, ` ✓ ${have}`)));
}

function sizeRow(part, p, change) {
  const now = lib.valuesOf(part)[p.key];
  const step = (by, sign, word) => {
    const next = Math.max(p.min, Math.min(p.max, +(now + by).toFixed(3)));
    return button('pm', sign, () => change(p.key, next), { 'aria-label': `${word}: ${p.label}`, disabled: next === now });
  };
  return h('div', { class: 'row sizes', role: 'group', 'aria-label': p.label }, h('span', { class: 'small muted' }, p.label),
    step(-p.step, '−', 'Less'), h('strong', { class: 'val', role: 'status' }, p.show(now)), step(p.step, '+', 'More'));
}

const figure = (part) => ([name, value, kind]) => h('div', { class: 'fig' }, h('span', { class: 'muted' }, name),
  h('span', { class: 'figval' }, h('strong', null, value), sourceTag(kind, lib.sourceOf(part, kind), name)));

function adding(app, part) {
  const { lines, fn } = lib.effect(app.c, part), stop = lib.blocked(app.c, part), done = ui.said && ui.said.design === app.c.design;
  const add = () => { if (stop) return; const text = lib.addPart(app, part); ui.said = { text, design: app.c.design }; }; // the new drawing starts after this, so it shows the message
  return [
    !lib.isLander(part) && button('cta', 'Add to my base', add, { 'aria-disabled': !!stop }), // not `disabled`, so the keyboard keeps its place
    h('div', { class: 'row', role: 'status' }, done && h('strong', { class: 'small good' }, ui.said.text), done && canUndo(app) && button('link', 'Undo', () => undo(app))),
    stop && !done && h('div', { class: 'small short' }, stop),
    lines.map((x) => h('div', { class: 'small muted' }, x)),
    fn && button('link start', `Open ${E.FUNCTIONS.find((f) => f.id === fn).name} under Systems`, () => { app.fn = fn; app.go('build', 'systems'); })
  ];
}

function details(app, part, change) {
  return h('div', { class: 'panel stack partcard', role: 'group', 'aria-label': 'Chosen technology' },
    h('div', null, h('h2', null, lib.nameOf(part)), h('div', { class: 'small muted' }, part.maker, ' · ', h('span', { style: `color:${lib.TINT[part.status]}` }, part.status))),
    drawing(part, true),
    params(part).map((p) => sizeRow(part, p, change)),
    lib.isChanged(part) && button('link start', 'Back to the usual sizes', () => change(null)),
    h('div', null, size(part, lib.valuesOf(part)).out.map(figure(part))),
    adding(app, part),
    h('div', null, h('strong', { class: 'small' }, 'Facts'), part.facts.map(figure(part))),
    part.src ? h('a', { class: 'srclink', href: part.src, target: '_blank', rel: 'noopener noreferrer' }, `Source: ${part.srcName || part.src}`) : h('span', { class: 'small muted' }, 'A part of the training game, so it has no source.'));
}

function mine(app, list) {
  return list.length > 0 && h('div', { class: 'panel', role: 'group', 'aria-label': 'In your base from the library' }, h('h2', null, 'In your base from the library'),
    list.map((x) => h('div', { class: 'fig' }, h('span', null, h('strong', { class: 'blk' }, x.name), h('span', { class: 'small muted' }, x.mass ? E.format.tonnes(x.mass) : 'mass not published')),
      h('span', { class: 'figval' }, x.mass > 0 && sourceTag('calculated', 'calc', `Mass of ${x.name}`), button('tag', 'Remove', () => lib.removePart(app, x), { 'aria-label': `Remove ${x.name}` })))));
}

export function render(root, app) {
  const have = lib.inBase(app.c), chips = h('div', { class: 'wrap', role: 'group', 'aria-label': 'Kinds of technology' });
  const count = h('div', { class: 'small muted', role: 'status' }), cards = h('div', { class: 'cards side', role: 'group', 'aria-label': 'Technologies' }), side = h('aside', { class: 'stack', 'aria-label': 'Chosen technology and your base' });
  const now = () => tech.find((t) => t.id === ui.part);

  function fillSide() { clear(side).append(...[details(app, now(), change), mine(app, have)].filter(Boolean)); }

  // The sizes are not part of the design, so only the panel and this card are drawn again.
  function change(key, value) {
    const held = document.activeElement, name = side.contains(held) && held.getAttribute('aria-label'), part = now();
    if (key) lib.setValue(part, key, value); else lib.resetValues(part);
    ui.said = null;
    fillSide();
    cards.querySelector(`[data-part="${part.id}"] svg`).replaceWith(drawing(part));
    const same = name && [...side.querySelectorAll('.pm')].find((x) => x.getAttribute('aria-label') === name);
    const next = same && same.disabled ? [...same.parentNode.querySelectorAll('.pm')].find((x) => !x.disabled) : same || side.querySelector('.pm'); // at the limit, the other button
    if (next) next.focus({ preventScroll: true });
  }

  function pick(part) {
    ui.part = part.id;
    ui.said = null;
    for (const x of cards.children) {
      const on = x.dataset.part === part.id;
      x.classList.toggle('on', on);
      x.setAttribute('aria-pressed', String(on));
    }
    fillSide();
    if (window.matchMedia && window.matchMedia('(max-width:980px)').matches) side.scrollIntoView({ block: 'start' }); // one column: the panel is below the cards
  }

  function filter(cat) {
    ui.cat = cat;
    const list = listed();
    if (!list.some((t) => t.id === ui.part)) { ui.part = list[0].id; ui.said = null; }
    for (const x of chips.children) {
      const on = x.dataset.cat === cat;
      x.classList.toggle('on', on);
      x.setAttribute('aria-pressed', String(on));
    }
    count.textContent = `${list.length} of ${tech.length} technologies`;
    clear(cards).append(...list.map((t) => card(t, lib.countIn(have, t), pick)));
    cards.scrollTop = 0;
    fillSide();
  }

  chips.append(...[['all', 'All'], ...categories].map(([id, name]) => button('chipbtn', name, () => filter(id), { 'data-cat': id })));
  filter(ui.cat);
  root.append(totals(app), chips, h('div', { class: 'libgrid' }, h('section', { class: 'stack', 'aria-label': 'Technologies' }, count, cards), side));
}
