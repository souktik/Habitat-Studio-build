// Build > Air and water loop: the diagram, what the chosen box does, what is lost and what must be resupplied.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { button, figures, head, notice, part } from '../frame/controls.js';
import { showInspector, workspace } from '../frame/workspace.js';
import { loopChart } from '../charts/loopchart.js';
import { redraw } from '../studio/chosen.js';
import { airWaterLoop } from '../systems/loop.js';

const KINDS = { P: 'published', E: 'estimate', K: 'calculated' };
const ui = { chosen: 'crew', focus: false }; // kept while the page is open
const table = (rows) => figures(rows.map(({ text, value, tag: [kind, src] }) => [text, value, KINDS[kind], src]));

export function render(root, app) {
  const loop = airWaterLoop(app.c, app.result()), box = loop.boxes.find((x) => x.id === ui.chosen), [lines, fn] = loop.says[ui.chosen], info = E.FUNCTIONS.find((x) => x.id === fn);
  const chart = loopChart(loop, (id) => { Object.assign(ui, { chosen: id, focus: true }); showInspector(); redraw(app); });
  chart.choose(ui.chosen);
  const space = workspace(root, {
    left: { name: 'Daily balance', body: [loop.note && h('div', { class: 'part' }, notice(false, loop.note)), part('Lost each day', table(loop.lost)), part('Must be resupplied', table(loop.supply))] },
    right: { name: 'Inspector', of: ui.chosen, foot: info && button(`Change it in ${info.name}`, () => { app.fn = fn; app.go('build', 'systems'); }),
      body: [head(box.title, box.off && 'Not in your base'), h('div', { class: 'part loopsays', role: 'status' }, lines.map((text) => h('p', null, text))), part('Figures behind this', table(loop.figures))] },
    view: h('div', { class: 'loopview' }, chart.el), over: h('div', { class: 'viewnote' }, 'A normal day. Press a box to see what it does. Dashed boxes are not in your base.'), refit() {}
  });
  space.fit();
  if (ui.focus) chart.focus(ui.chosen);
  ui.focus = false;
  return space.stop;
}
