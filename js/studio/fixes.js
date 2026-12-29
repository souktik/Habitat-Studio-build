// Opens the place where a warning is put right. A fix is { fn } for a function under Systems, { key } for a part on the site plan, { second } for the module that needs a second way out, { room } for more room on the site plan, { interior }, or { deck: { m, dk, key } } for a place on a deck.
import * as E from '../../core/engine.js';
import { showInspector } from '../frame/workspace.js';
import { cad } from './cad.js';
import { chosen, showOnDeck } from './chosen.js';
import { withHatch } from './edit.js';

// The module where a second way out helps most: the farthest from the first one where a hatch solves it, or else the farthest.
export function secondWay(c) {
  const { mods, exits } = E.layout(c), first = mods[exits[0]] || mods[0], far = (m) => Math.hypot(m.x - first.x, m.y - first.y);
  const others = mods.filter((m, i) => !exits.includes(i) && m.type !== 'airlock').sort((a, b) => far(b) - far(a));
  return (others.find((m) => E.exits({ ...c, design: withHatch(c, m.id, true) }).ok) || others[0] || first).id;
}

// Shows a part again if it was hidden in the view, with the whole plan in sight.
function onPlan(app, key) {
  cad.hidden.delete(key);
  cad.plan = null;
  Object.assign(chosen, { key, tool: 'select', focus: key });
  app.go('build', 'studio-plan');
  showInspector(true);
}

export function openFix(app, fix) {
  if (fix.fn) { app.fn = fix.fn; app.go('build', 'systems'); } else if (fix.deck) { showOnDeck(app, fix.deck.m, fix.deck.dk, fix.deck.key); showInspector(true); } else if (fix.interior) { showOnDeck(app, null, 0, null); showInspector(true); } else if (fix.room) {
    onPlan(app, null);
    setTimeout(() => { const add = document.querySelector('[data-menu=add]'); if (add && !add.disabled) add.click(); }); // more room is one more module; or make one bigger
  } else onPlan(app, fix.second ? secondWay(app.c) : fix.key);
}
