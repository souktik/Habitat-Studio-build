// Build > Systems: the 12 functions with their status, the base in 3D, and the choices for one function.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { button } from '../frame/controls.js';
import { showInspector, workspace } from '../frame/workspace.js';
import { baseView } from '../studio/base-view.js';
import { model, redraw, thingOf } from '../studio/chosen.js';
import { functionList } from '../systems/functions.js';
import { functionPanel } from '../systems/panel.js';

// The settings that count as parts. A lesson opens when the first one of a function is added.
const PARTS = {
  shell: ['shell'], rad: ['shelter', 'cover'], heat: ['area', 'mli'], power: ['masts', 'batt', 'fission', 'rfc', 'rtg'], air: ['air', 'airDays'], water: ['rec', 'waterT'],
  food: ['crop', 'foodDays'], exit: ['exit'], fire: ['fire'], med: ['med'], comms: ['comms'], isru: ['o2isru', 'ice']
};
// Kept while the page is open, so a redraw or another screen does not lose the place.
let chosen = 'shell', learning = false;
const seen = new Set();

const hasPart = (id, design) => { const none = E.emptyDesign(); return PARTS[id].some((key) => design[key] !== none[key]); };

function change(app, key, value) {
  const before = hasPart(chosen, app.c.design), after = hasPart(chosen, { ...app.c.design, [key]: value });
  if (!before && after && !seen.has(chosen)) { seen.add(chosen); learning = true; }
  app.update((c) => { c.design = { ...c.design, [key]: value }; });
}

function replaceDesign(app, design) {
  learning = false;
  app.update((c) => { c.design = design; });
}

const sample = (app) => replaceDesign(app, E.presets(app.c.site, app.c.crew, app.c.days).good);

const noShell = (app) => h('div', { class: 'glass empty' }, h('h2', null, 'Start with a pressure shell'),
  h('p', { class: 'muted' }, 'Everything else stands in or around it. The Functions panel shows what a crew cannot live without.'),
  h('div', { class: 'btns' }, button('Use rigid modules', () => { chosen = 'shell'; change(app, 'shell', 'rigid'); }, { main: true, sign: 'cylinder' }), button('Open a sample base', () => sample(app))));

export function render(root, app) {
  if (app.fn) { chosen = app.fn; learning = false; app.fn = ''; showInspector(true); } // another screen asked for this function
  const { mods, outside } = model(app), base = baseView(app, mods, 'Press a part of the base to see the function it belongs to.');
  const pick = (id) => { if (id !== chosen) learning = false; chosen = id; showInspector(); redraw(app); };
  const start = [button('Start empty', () => { seen.clear(); chosen = 'shell'; replaceDesign(app, E.emptyDesign()); }), button('Load sample', () => sample(app), { title: 'Replaces your base with a complete one. Undo brings yours back.' })];
  const space = workspace(root, { tools: base.tools, left: { name: 'Functions', needed: !mods.length, body: functionList(app, chosen, pick), foot: start },
    right: functionPanel(app, chosen, { open: learning, toggle: (on) => { learning = on; }, change: (key, value) => change(app, key, value) }),
    view: base.slot, over: mods.length ? base.said : noShell(app), refit: base.refit });
  space.fit();
  const mark = outside.find((e) => e.kind !== 'rover' && thingOf(e).fn === chosen); // the first part of this function that stands outside
  base.start({ inset: space.inset, chosen: mark && mark.key, onTap: pick });
  return () => { space.stop(); base.stop(); };
}
