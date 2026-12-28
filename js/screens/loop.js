// Build > Air and water loop: the diagram, what a tapped box does, what is lost and what must be resupplied.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { sourceTag } from '../source.js';
import { totals } from '../totals.js';
import { loopChart } from '../charts/loopchart.js';
import { airWaterLoop } from '../systems/loop.js';

const KINDS = { P: 'published', E: 'estimate', K: 'calculated' };
let chosen = 'crew'; // kept while the page is open

const figure = ({ text, value, tag: [kind, src] }) => h('div', { class: 'fig' }, h('span', null, text, ' ', h('strong', null, value)), sourceTag(KINDS[kind], src, text));
const list = (title, rows) => h('div', { class: 'panel' }, h('h2', null, title), rows.map(figure));

export function render(root, app) {
  const loop = airWaterLoop(app.c, app.result());
  const card = h('div', { class: 'loopsays', role: 'status' });

  function fill() {
    const box = loop.boxes.find((x) => x.id === chosen), [lines, fn] = loop.says[chosen], part = E.FUNCTIONS.find((x) => x.id === fn);
    chart.choose(chosen);
    card.replaceChildren(h('div', { class: 'row wrap' }, h('strong', null, box.title),
      h('div', { class: 'row' }, part && h('button', { type: 'button', class: 'link', onClick: () => { app.fn = fn; app.go('build', 'systems'); } }, `Change it in Systems: ${part.name}`), sourceTag('calculated', 'calc', box.title))),
    h('p', null, lines[0]), h('p', null, lines[1]));
  }
  const chart = loopChart(loop, (id) => {
    chosen = id;
    fill();
    card.scrollIntoView({ block: 'nearest' }); // in one column the words are below the picture
  });
  fill();

  root.append(h('div', { class: 'grid loopgrid' },
    h('section', { class: 'col', 'aria-label': 'Air and water loop' },
      h('div', { class: 'panel looppanel' },
        h('div', { class: 'row wrap' }, h('h2', null, 'Air and water on a normal day'), sourceTag('calculated', 'calc', 'Daily amounts')),
        h('div', { class: 'small muted' }, 'Tap a box to see what it does. Dashed grey boxes are not in your base.', h('span', { class: 'slidehint' }, ' Slide the picture sideways to see all of it.')),
        card, chart.el), totals(app)),
    h('aside', { class: 'col side', 'aria-label': 'About the loop' },
      loop.note && h('div', { class: 'why small' }, loop.note, ' ', sourceTag('calculated', 'calc', 'Oxygen left out')),
      list('Lost each day', loop.lost), list('Must be resupplied', loop.supply), list('Figures behind this', loop.figures))));
}
