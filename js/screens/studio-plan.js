// Build > Site plan: the base from above. Place, turn and connect modules, and move the equipment outside.
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { iconButton, select } from '../frame/controls.js';
import { keyOf, listen } from '../frame/keys.js';
import { closePopover, popover } from '../frame/popover.js';
import { workspace } from '../frame/workspace.js';
import { moveUnit, turnTo } from '../library/place.js';
import { ON_SITE, cad, measured } from '../studio/cad.js';
import { TYPES, addModule, canRemove, chosen, choose, connectFrom, current, flipHidden, jointName, letGo, model, redraw, removeChosen, showAll, take } from '../studio/chosen.js';
import { isUnit } from '../library/units.js';
import * as edit from '../studio/edit.js';
import { inspector } from '../studio/inspector.js';
import { sitePlan } from '../studio/plan-svg.js';
import { emptyBase } from '../studio/start.js';
import { modelTree } from '../studio/tree.js';

const KINDS = ['tunnel', 'node', 'airlock'];

// does: every action of this screen by its name in js/frame/keys.js.
function tools(app, does, { mods }, now) {
  const { mod } = now;
  const tool = (sign, name, id, more) => iconButton(sign, name, does[id], { tip: 'right', 'data-keys': keyOf(id), 'data-does': id, ...more }), full = mods.length >= edit.MOST;
  const menu = (event) => popover(event.currentTarget, 'Add a module', h('div', { class: 'poplist' }, TYPES.map(([type, name, sign]) => h('button', { type: 'button', class: 'popitem', 'data-add': type, onClick: () => { closePopover(); addModule(app, type); } }, icon(sign), name))), 'right');
  return [
    tool('mouse-pointer-2', 'Select and move', 'select', { on: chosen.tool === 'select' }),
    tool('cable', 'Connect two modules', 'connect', { on: chosen.tool === 'connect', disabled: mods.length < 2 }),
    tool('ruler', 'Measure', 'measure', { on: chosen.tool === 'measure', disabled: !mods.length }), null,
    iconButton('plus', full ? `A base can hold ${edit.MOST} modules` : 'Add a module', menu, { tip: 'right', disabled: full, 'data-menu': 'add', 'aria-expanded': false }),
    tool('copy', 'Duplicate the module', 'copy', { disabled: !mod || full }),
    tool('trash-2', 'Delete', 'remove', { disabled: !canRemove(now) }), null,
    tool('magnet', 'Snap to 0.5 m', 'snap', { on: cad.snap, 'aria-pressed': cad.snap }), null,
    tool('zoom-in', 'Zoom in', 'zoomIn'), tool('zoom-out', 'Zoom out', 'zoomOut'), tool('maximize', 'Show the whole base', 'fit')
  ];
}

// One line at the foot of the plan: what the tool in hand expects next.
function hint(app, { mod }) {
  if (chosen.tool === 'measure') return h('div', { class: 'viewnote glass', role: 'status' }, measured(cad.marks.plan, ON_SITE));
  if (chosen.tool !== 'connect') return h('div', { class: 'viewnote' }, `Drag a part to move it, in steps of ${cad.snap ? '0.5' : '0.1'} m. Drag the ground to move the plan, scroll to zoom.`);
  return h('div', { class: 'viewnote glass', role: 'status' }, mod ? `Choose the module to join to ${mod.id}` : 'Choose the first module',
    select('Kind of connector', KINDS.map((t) => [t, jointName(t)]), chosen.joint, (t) => { chosen.joint = t; }));
}

export function render(root, app) {
  const all = model(app), now = current(all);
  const { mod, item } = now, full = all.mods.length >= edit.MOST;
  const does = { select: () => { if (chosen.tool !== 'select') take(app, chosen.tool); }, ...(all.mods.length > 1 ? { connect: () => connectFrom(app) } : {}), ...(all.mods.length ? { measure: () => take(app, 'measure') } : {}),
    ...(mod && !full ? { copy: () => addModule(app, mod.type, mod) } : {}), ...(mod ? { turn: () => { chosen.focus = mod.id; edit.turnModule(app, mod, 15); } } : item && item.part ? { turn: () => { chosen.focus = item.key; turnTo(app, item.key, item.a + 15); } } : {}), remove: () => removeChosen(app), hide: () => flipHidden(app, chosen.key), showAll: () => showAll(app),
    snap: () => { cad.snap = !cad.snap; redraw(app); }, zoomIn: () => plan.zoom(1 / 1.25), zoomOut: () => plan.zoom(1.25), fit: () => { cad.plan = null; plan.fit(); }, escape: () => letGo(app, 'plan') };
  const note = hint(app, now), plan = sitePlan(app, chosen, { tap: (key) => { chosen.focus = key; choose(app, key); }, move: (key, x, y) => { chosen.focus = key; chosen.key = key; (isUnit(key) ? moveUnit : edit.moveTo)(app, key, x, y); }, marked: () => { note.textContent = measured(cad.marks.plan, ON_SITE); }, inset: () => space.inset() });
  const space = workspace(root, { tools: tools(app, does, all, now), left: modelTree(app, all), right: inspector(app, all),
    view: plan.el, over: all.mods.length ? note : emptyBase(app), refit: plan.fit });
  space.fit();
  if (chosen.focus) plan.focus(chosen.focus);
  chosen.focus = null;
  const stop = listen(does);
  return () => { stop(); space.stop(); };
}
