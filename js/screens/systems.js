// Build > Systems: the 12 functions, a choice panel for each, and the live totals.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { sourceTag } from '../source.js';
import { choices } from '../systems/choices.js';
import { lesson } from '../systems/lessons.js';

const KINDS = { P: 'published', M: 'maker claim', R: 'reported', E: 'estimate', K: 'calculated' };
// The settings that count as parts. A lesson opens when the first one of a function is added.
const PARTS = {
  shell: ['shell'], rad: ['shelter', 'cover'], heat: ['area', 'mli'], power: ['masts', 'batt', 'fission', 'rfc', 'rtg'], air: ['air', 'airDays'], water: ['rec', 'waterT'],
  food: ['crop', 'foodDays'], exit: ['exit'], fire: ['fire'], med: ['med'], comms: ['comms'], isru: ['o2isru', 'ice']
};
// Kept while the page is open, so a redraw or another screen does not lose the place.
let chosen = 'shell', learning = false, undo = null;
const seen = new Set();

const tag = ([kind, src], figure) => sourceTag(KINDS[kind], src, figure);
const hasPart = (id, design) => { const none = E.emptyDesign(); return PARTS[id].some((key) => design[key] !== none[key]); };

function change(app, id, key, value) {
  const before = hasPart(id, app.c.design), after = hasPart(id, { ...app.c.design, [key]: value });
  if (!before && after && !seen.has(id)) { seen.add(id); learning = true; }
  undo = null;
  app.update((c) => { c.design = { ...c.design, [key]: value }; });
}

// Start empty and Load a sample replace the whole design, so the last one can be brought back.
function replaceDesign(app, design) {
  const old = app.c.design;
  learning = false;
  app.update((c) => { c.design = design; undo = { old, now: design }; });
}

function startButtons(app) {
  const { site, crew, days, design } = app.c;
  const button = (text, onClick) => h('button', { type: 'button', class: 'ghost', onClick }, text);
  return [
    h('div', { class: 'row pair' },
      button('Start empty', () => { seen.clear(); chosen = 'shell'; replaceDesign(app, E.emptyDesign()); }),
      button('Load a sample', () => replaceDesign(app, E.presets(site, crew, days).good))),
    undo && undo.now === design && h('div', { class: 'row pair' }, button('Bring back my last base', () => {
      const { old } = undo;
      undo = null;
      app.update((c) => { c.design = old; });
    }))
  ];
}

function totals(app) {
  const { c } = app, { plan: p, dose } = app.result(), none = c.design.shell === 'none', room = E.moduleSpec(c).per;
  const tile = (name, value, short, kind, src) => h('div', { class: 'tile' }, h('span', { class: 'small muted' }, name),
    h('strong', { style: short ? 'color:var(--orange)' : null }, value), kind && tag([kind, src], name));
  return h('div', { class: 'tiles', role: 'group', 'aria-label': 'Totals' },
    tile('Mass to land', E.format.tonnes(E.mass(c).total), false, 'K', 'calc'),
    tile('Power needed / made', `${p.total.toFixed(0)} / ${p.supply.toFixed(0)} kW`, p.total > p.supply + 0.001, 'K', 'calc'),
    tile('Heat / cooling', `${p.Q.toFixed(0)} / ${p.cap.toFixed(0)} kW`, p.Q > p.cap + 0.001, 'K', 'calc'),
    tile(`Dose in ${c.days} days`, E.format.number(dose) + ' mSv', dose > 600, 'K', c.site === 'mars' ? 'rad' : 'gcr'),
    tile('Room per person', none ? '—' : room.toFixed(0) + ' m³', !none && room < 28.5, !none && 'K', 'bvad'));
}

function listControl(app, id, control) {
  const { title, key, options, type } = control, now = app.c.design[key];
  const buttons = options.map(([value, name, sub, kind, src]) => {
    const props = { type: 'button', 'aria-pressed': now === value, 'aria-label': `${title}: ${name}${sub ? '. ' + sub : ''}`, onClick: () => change(app, id, key, value) };
    if (type === 'row') return h('button', { ...props, class: 'seg' + (now === value ? ' on' : '') }, name);
    return h('div', { class: 'pick' },
      h('button', { ...props, class: 'opt' + (now === value ? ' on' : '') }, h('span', null, h('strong', { class: 'blk' }, name), sub && h('span', { class: 'small muted' }, sub))),
      kind && tag([kind, src], name));
  });
  return h('div', { class: 'panel', role: 'group', 'aria-label': title }, h('h2', null, title), h('div', { class: type === 'row' ? 'row stay' : 'stack' }, buttons));
}

function stepControl(app, id, { title, key, inc, max, unit, sub, big, tag: from, min }) {
  const now = app.c.design[key];
  const button = (by) => {
    const next = Math.max(min, Math.min(max, +(now + by).toFixed(2))), large = Math.abs(by) !== inc, sign = by < 0 ? '−' : '+';
    return h('button', { type: 'button', class: 'pm' + (large ? ' big' : ''), disabled: next === now, onClick: () => change(app, id, key, next),
      'aria-label': `${by < 0 ? 'Less' : 'More'}: ${title}, by ${Math.abs(by)}` }, large ? sign + Math.abs(by) : sign);
  };
  return h('div', { class: 'panel', role: 'group', 'aria-label': title }, h('h2', null, title),
    h('div', { class: 'row stay' }, big ? button(-big) : '', button(-inc),
      h('span', { class: 'val', role: 'status' }, Number.isInteger(now) ? E.format.number(now) : now.toFixed(1), ' ', h('span', { class: 'small muted' }, unit)),
      button(inc), big ? button(big) : ''),
    h('div', { class: 'row tagged' }, h('span', { class: 'small muted' }, sub), from && tag(from, title)));
}

const noteLine = ({ text, tag: from }) => h('div', { class: 'row tagged', style: 'padding:0 4px' }, h('span', { class: 'small muted' }, text), from && tag(from, text));

function lessonCard(id, site, close) {
  const { lead, leadTag, real, realTag } = lesson(id, site === 'mars');
  return h('div', { class: 'lesson', role: 'status' },
    h('div', { class: 'row' }, h('strong', null, lead), leadTag && tag(leadTag, 'How it works')),
    h('div', { class: 'row' }, h('span', { class: 'small muted' }, real), realTag && tag(realTag, 'Where it is used')),
    h('button', { type: 'button', class: 'link', onClick: close }, 'Got it'));
}

function panel(app, redraw) {
  const id = chosen, c = app.c, result = app.result(), state = E.status(id, c, result), info = E.FUNCTIONS.find((x) => x.id === id);
  const { controls, figures } = choices(id, c, result);
  const show = (on) => () => { learning = on; redraw(on ? 'How it works' : 'Choose'); };
  const half = (text, on, to) => h('button', { type: 'button', class: 'seg' + (on ? ' on' : ''), 'aria-pressed': on, onClick: show(to) }, text);
  return [
    h('div', { class: 'row' }, h('strong', { style: `font-size:17px;color:${info.color}` }, info.name), h('span', { style: `font-weight:700;color:${state.color}` }, state.label)),
    h('div', { class: 'row stay' }, half('Choose', !learning, false), half('How it works', learning, true)),
    learning && lessonCard(id, c.site, show(false)),
    controls.map((x) => (x.type === 'step' ? stepControl(app, id, x) : x.type === 'note' ? noteLine(x) : listControl(app, id, x))),
    h('div', { class: 'panel' }, h('h2', null, 'Figures behind this'), figures.map((x) => h('div', { class: 'fig' }, h('span', null, x.text, ' ', h('strong', null, x.value)), tag(x.tag, x.text))))
  ];
}

function functionList(app, pick) {
  return h('div', { class: 'stack fns', role: 'group', 'aria-label': 'The 12 functions' }, E.FUNCTIONS.map((x) => {
    const state = E.status(x.id, app.c, app.result());
    return h('button', { type: 'button', class: 'fnb' + (x.id === chosen ? ' on' : ''), 'aria-pressed': x.id === chosen, 'aria-label': `${x.name}: ${state.label.replace(/^\W+/, '')}. ${state.sum}`, 'data-fn': x.id, onClick: () => pick(x.id) },
      h('span', { class: 'dot', style: `background:${x.color}` }),
      h('span', null, h('strong', { class: 'blk' }, x.name), h('span', { class: 'small muted blk' }, state.sum)),
      h('span', { class: 'state', style: `color:${state.color}` }, state.label));
  }));
}

export function render(root, app) {
  const side = h('aside', { class: 'col side', 'aria-label': 'Choices' });
  const fill = () => side.replaceChildren(h('div', { class: 'stack', style: 'gap:8px' }, panel(app, redraw)));
  // Only the panel changes here, not the design, so the rest of the screen stays as it is.
  function redraw(focus) {
    fill();
    const button = [...side.querySelectorAll('.seg')].find((x) => x.textContent === focus);
    if (button) button.focus({ preventScroll: true });
  }
  const list = functionList(app, (id) => {
    chosen = id;
    learning = false;
    for (const button of list.children) {
      const on = button.dataset.fn === id;
      button.classList.toggle('on', on);
      button.setAttribute('aria-pressed', String(on));
    }
    fill();
    side.scrollTop = 0;
    if (window.matchMedia && window.matchMedia('(max-width:1080px)').matches) side.scrollIntoView({ block: 'start' }); // one column: the panel is below the list
  });
  fill();
  root.append(h('div', { class: 'grid' },
    h('section', { class: 'col side', 'aria-label': 'Functions' }, list, startButtons(app)),
    h('section', { class: 'col', 'aria-label': 'Your base' }, totals(app),
      h('div', { class: 'panel base3d' }, h('div', { class: 'row' }, h('h2', null, 'Your base')),
        h('div', { class: 'slot', id: 'base-3d' }, h('span', { class: 'muted' }, 'The 3D picture of your base will be here.')))),
    side));
}
