// Build > Design studio > Site plan: place, size, turn and connect the modules, and move the equipment outside.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { sourceTag } from '../source.js';
import { totals } from '../totals.js';
import { check, noLander } from '../studio/checks.js';
import * as edit from '../studio/edit.js';
import { sitePlan } from '../studio/plan-svg.js';

const TYPES = [['rigid', 'Rigid'], ['inflatable', 'Inflatable'], ['telescopic', 'Telescoping'], ['airlock', 'Airlock']];
// Kept while the page is open. sel: the chosen module. joining: the next module tapped is connected to it. joint: kind of connector.
const ui = { sel: null, joining: false, joint: 'tunnel', focus: null };
const show = (app) => app.go(app.screen, app.tab); // draws the screen again when only the choice changed

const seg = (text, on, onClick, name) => h('button', { type: 'button', class: 'seg' + (on ? ' on' : ''), 'aria-pressed': on, 'aria-label': name, onClick }, text);
const chip = (text, onClick, props) => h('button', { type: 'button', class: 'chipbtn', onClick, ...props }, text);
const tile = (name, value, kind, src, short) => h('div', { class: 'tile' }, h('span', { class: 'small muted' }, name), h('strong', { style: short ? 'color:var(--orange)' : null }, value), kind && sourceTag(kind, src, name));
const count = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;

function tap(app, key) {
  const isModule = E.layout(app.c).mods.some((m) => m.id === key);
  ui.focus = key;
  if (ui.joining && ui.sel && isModule && key !== ui.sel) {
    ui.joining = false;
    edit.join(app, ui.sel, key, ui.joint);
    return;
  }
  ui.sel = isModule ? key : null;
  ui.joining = false;
  show(app);
}

function add(app, options) {
  const { mods } = E.layout(app.c);
  if (mods.length >= edit.MOST) return;
  // The new id has to be known before the screen is drawn, so choose it as the edit does: one above the highest.
  const beside = ui.sel;
  ui.joining = false;
  ui.sel = 'M' + (1 + mods.reduce((top, m) => Math.max(top, +m.id.slice(1) || 0), 0));
  edit.addModule(app, { ...options, beside, joint: ui.joint });
}

function toolbar(app, mods) {
  const mobile = app.c.design.mobile, full = mods.length >= edit.MOST;
  return h('div', { class: 'wrap planbar' },
    TYPES.map(([type, name]) => chip('+ ' + name, () => add(app, { type }), { 'data-add': type, disabled: full, 'aria-label': 'Add: ' + name })),
    h('button', { type: 'button', class: 'chipbtn' + (mobile ? ' on' : ''), role: 'switch', 'aria-checked': mobile, 'aria-label': 'Mobile base', disabled: !mods.length, onClick: () => edit.setMobile(app, !mobile) }, (mobile ? '● ' : '○ ') + 'Mobile base'),
    edit.canUndo(app) && chip('Undo', () => edit.undo(app)),
    app.c.design.design && h('button', { type: 'button', class: 'link', onClick: () => { ui.sel = null; edit.backToAutomatic(app); } }, 'Back to automatic layout'));
}

function sizeRow(app, m, title, key, inc, unit) {
  const [low, high] = edit.LIMITS[key] || [-Infinity, Infinity];
  const button = (sign, by, word) => {
    const next = +(m[key] + by).toFixed(2);
    return h('button', { type: 'button', class: 'pm', 'aria-label': `${word}: ${title}`, disabled: by < 0 ? next < low : next > high,
      onClick: () => (key === 'a' ? edit.turnModule(app, m, by) : edit.changeModule(app, m.id, { [key]: next })) }, sign);
  };
  return h('div', { class: 'row', role: 'group', 'aria-label': title }, h('span', { class: 'small muted sizename' }, title), button('−', -inc, 'Less'),
    h('strong', { class: 'val', role: 'status' }, `${key === 'a' ? (m.a + 360) % 360 : m[key]}${unit}`), button('+', inc, 'More'));
}

function connectors(app, m, mods, links) {
  const mine = links.map(([a, b, t]) => ({ other: mods[a].id === m.id ? mods[b].id : mods[b].id === m.id ? mods[a].id : null, t })).filter((x) => x.other);
  const kinds = Object.keys(E.CONNECTORS), nameOf = (t) => (E.CONNECTORS[t] || E.CONNECTORS.tunnel)[0];
  const others = mods.filter((o) => o.id !== m.id && !mine.some((x) => x.other === o.id));
  return [
    h('h2', { class: 'part' }, 'Connectors'),
    mine.map(({ other, t }) => h('div', { class: 'row' }, h('span', { class: 'small', style: 'flex:1 1 auto' }, `To ${other} · ${nameOf(t)}`),
      h('button', { type: 'button', class: 'tag', 'aria-label': `Change the connector to ${other}`, onClick: () => edit.join(app, m.id, other, kinds[(kinds.indexOf(t) + 1) % kinds.length]) }, 'Change type'),
      h('button', { type: 'button', class: 'tag', 'aria-label': `Remove the connector to ${other}`, onClick: () => edit.unjoin(app, m.id, other) }, '✕'))),
    h('div', { class: 'small muted' }, 'Kind for new connectors'),
    h('div', { class: 'wrap' }, kinds.map((t) => seg(nameOf(t), ui.joint === t, () => { ui.joint = t; show(app); }))),
    others.length > 0 && h('button', { type: 'button', class: 'seg join' + (ui.joining ? ' on' : ''), 'aria-pressed': ui.joining, 'aria-label': 'Connect to another module', onClick: () => { ui.joining = !ui.joining; show(app); } },
      ui.joining ? 'Now tap the other module' : 'Connect to…'),
    ui.joining && h('div', { class: 'wrap' }, others.map((o) => chip(o.id, () => tap(app, o.id), { 'aria-label': `Connect ${m.id} to ${o.id}` })))
  ];
}

function moduleCard(app, { mods, links }) {
  const m = mods.find((x) => x.id === ui.sel);
  if (!m) return h('div', { class: 'panel small muted' }, mods.length ? 'Tap a module to resize, turn, connect or remove it.' : 'The base has no modules yet. Add one with the buttons above the plan.');
  const one = E.oneModule(m), set = (patch) => edit.changeModule(app, m.id, patch), exit = app.c.design.exit !== 'none', hatch = m.hatch && exit;
  const { type, o, d, len, mob, part, mass0, vol0, d0, len0, name } = m;
  const like = Object.fromEntries(Object.entries({ type, o, d, len, mob, part, mass0, vol0, d0, len0, name }).filter(([, value]) => value !== undefined));
  return h('div', { class: 'panel stack modcard', role: 'group', 'aria-label': 'Chosen module' },
    h('div', { class: 'row' }, h('h2', null, `${m.id} · ${m.name || E.SHELL_TYPES[m.type][0] + (m.type === 'airlock' ? '' : ' module')}`),
      h('button', { type: 'button', class: 'pm', 'aria-label': 'Close this module', onClick: () => tap(app, null) }, '✕')),
    h('div', { class: 'wrap' }, TYPES.map(([t, text]) => seg(text, m.type === t, () => m.type !== t && set({ type: t })))),
    h('div', { class: 'row stay' }, [['lying', 'Lying down'], ['standing', 'Standing up']].map(([o2, text]) => seg(text, m.o === o2, () => m.o !== o2 && set({ o: o2 })))),
    sizeRow(app, m, 'Diameter', 'd', 0.5, ' m'), sizeRow(app, m, m.o === 'standing' ? 'Height' : 'Length', 'len', 0.5, ' m'), sizeRow(app, m, 'Angle', 'a', 15, '°'),
    h('div', { class: 'row stay' }, seg(mob ? '● On wheels' : '○ On legs', mob, () => set({ mob: !mob }), 'Wheels'),
      seg(hatch ? '● Hatch fitted' : '○ Add a hatch', hatch, () => edit.setHatch(app, m.id, !hatch), 'Hatch')),
    !exit && h('div', { class: 'small muted' }, 'Adding a hatch also chooses an airlock under Systems.'),
    h('div', { class: 'facts two2' }, tile('Mass', E.format.tonnes(one.hull + one.chassis), 'calculated', 'calc'), tile('Volume', one.vol.toFixed(0) + ' m³', 'calculated', 'calc'),
      tile('Packed for launch', `${one.packD.toFixed(1)} × ${one.packL.toFixed(1)} m`, 'estimate', 'est'), tile('Decks', one.decks || 'none', 'estimate', 'est')),
    h('div', { class: 'small', style: `color:var(--${one.fits.length ? 'green' : 'orange'})` }, one.fits.length ? 'Fits: ' + one.fits.join(', ') : 'Fits no listed cargo lander.'),
    connectors(app, m, mods, links),
    h('div', { class: 'row pair' }, h('button', { type: 'button', class: 'ghost', disabled: mods.length >= edit.MOST, onClick: () => add(app, { type, like }) }, 'Duplicate'),
      h('button', { type: 'button', class: 'ghost', onClick: () => { ui.sel = null; edit.removeModule(app, m.id); } }, 'Remove')));
}

function studioTotals(app, mods, spec) {
  const mass = E.mass(app.c), none = !mods.length, heavy = noLander(mods, spec);
  return h('div', { class: 'facts two2', role: 'group', 'aria-label': 'Site plan totals' },
    tile('Free room per person', none ? '—' : spec.per.toFixed(0) + ' m³', !none && 'calculated', 'bvad'),
    tile('Shell and connectors', E.format.tonnes(mass.by.shell || 0), 'calculated', 'calc'),
    tile('Everything to land', E.format.tonnes(mass.total), 'calculated', 'calc'),
    tile('Fits no lander', none ? '—' : heavy.join(', ') || 'none', !none && 'calculated', 'calc', heavy.length > 0));
}

export function render(root, app) {
  const layout = E.layout(app.c), { mods, links } = layout, spec = E.moduleSpec(app.c);
  if (!mods.some((m) => m.id === ui.sel)) { ui.sel = null; ui.joining = false; }
  const { exits, warnings } = check(app.c);
  const plan = sitePlan(app, ui, { tap: (key) => tap(app, key), move: (key, x, y) => { ui.focus = key; if (mods.some((m) => m.id === key)) ui.sel = key; edit.moveTo(app, key, x, y); } });
  root.append(totals(app),
    h('div', { class: 'small muted' }, mods.length ? `${count(mods.length, 'module')} · ${count(links.length, 'connector')} · ${E.format.number(Math.round(spec.PV))} m³ · ${layout.auto ? 'automatic layout' : 'your layout'}` : 'No modules yet'),
    h('div', { class: 'studio' },
      h('section', { class: 'panel stack planbox', 'aria-label': 'Plan' }, toolbar(app, mods), plan.el,
        h('div', { class: 'small muted' }, mods.length >= edit.MOST ? `A base can hold ${edit.MOST} modules. ` : '', 'Grid squares are 5 m. Drag modules and equipment to move them. Red bars are hatches.')),
      h('aside', { class: 'stack', 'aria-label': 'Checks and choices' },
        h('div', { class: (exits.ok ? 'ok' : 'why') + ' small', role: 'status' }, (exits.ok ? '✓ ' : '! ') + exits.text),
        warnings.map((text) => h('div', { class: 'why small' }, text)),
        moduleCard(app, layout), studioTotals(app, mods, spec))));
  plan.fit();
  if (ui.focus) plan.focus(ui.focus);
  ui.focus = null;
  window.addEventListener('resize', plan.fit);
  return () => window.removeEventListener('resize', plan.fit);
}
