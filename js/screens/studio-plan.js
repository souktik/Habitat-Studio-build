// Build > Site plan: the base from above. Place, turn and connect modules, and move the equipment outside.
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { iconButton, select } from '../frame/controls.js';
import { closePopover, popover } from '../frame/popover.js';
import { workspace } from '../frame/workspace.js';
import { TYPES, addModule, chosen, choose, connectFrom, current, jointName, model, redraw, removeChosen } from '../studio/chosen.js';
import * as edit from '../studio/edit.js';
import { inspector } from '../studio/inspector.js';
import { sitePlan } from '../studio/plan-svg.js';
import { emptyBase } from '../studio/start.js';
import { modelTree } from '../studio/tree.js';

const KINDS = ['tunnel', 'node', 'airlock'];

function tools(app, { mods }, { mod, link }) {
  const tool = (sign, name, onClick, more) => iconButton(sign, name, onClick, { tip: 'right', ...more }), full = mods.length >= edit.MOST;
  const menu = (event) => popover(event.currentTarget, 'Add a module', h('div', { class: 'poplist' }, TYPES.map(([type, name, sign]) => h('button', { type: 'button', class: 'popitem', 'data-add': type, onClick: () => { closePopover(); addModule(app, type); } }, icon(sign), name))), 'right');
  return [
    tool('mouse-pointer-2', 'Select and move', () => { chosen.tool = 'select'; redraw(app); }, { on: chosen.tool === 'select' }),
    tool('cable', 'Connect two modules', () => connectFrom(app), { on: chosen.tool === 'connect', disabled: mods.length < 2 }), null,
    tool('plus', full ? `A base can hold ${edit.MOST} modules` : 'Add a module', menu, { disabled: full, 'data-menu': 'add', 'aria-expanded': false }),
    tool('copy', 'Duplicate the module', () => addModule(app, mod.type, mod), { disabled: !mod || full }),
    tool('trash-2', 'Delete', () => removeChosen(app), { disabled: !mod && !link })
  ];
}

// One line at the foot of the plan: what the tool in hand expects next.
function hint(app, { mod }) {
  if (chosen.tool !== 'connect') return h('div', { class: 'viewnote' }, 'Drag to move, in steps of 0.5 m. Large squares are 5 m.');
  return h('div', { class: 'viewnote glass', role: 'status' }, mod ? `Choose the module to join to ${mod.id}` : 'Choose the first module',
    select('Kind of connector', KINDS.map((t) => [t, jointName(t)]), chosen.joint, (t) => { chosen.joint = t; }));
}

export function render(root, app) {
  const all = model(app), now = current(all);
  const plan = sitePlan(app, chosen, { tap: (key) => { chosen.focus = key; choose(app, key); }, move: (key, x, y) => { chosen.focus = key; chosen.key = key; edit.moveTo(app, key, x, y); }, inset: () => space.inset() });
  const space = workspace(root, { tools: tools(app, all, now), left: { name: 'Model', body: modelTree(app, all) }, right: inspector(app, all),
    view: plan.el, over: all.mods.length ? hint(app, now) : emptyBase(app), refit: plan.fit });
  space.fit();
  if (chosen.focus) plan.focus(chosen.focus);
  chosen.focus = null;
  const stopConnecting = (event) => { if (event.key === 'Escape' && chosen.tool === 'connect') connectFrom(app); };
  document.addEventListener('keydown', stopConnecting);
  return () => { document.removeEventListener('keydown', stopConnecting); space.stop(); };
}
