// Simulate: fly the mission day by day, switch events off, see how it ends, and read the graphs.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { sourceTag } from '../source.js';
import { graphs, largeGraph, smallGraph } from '../charts/graphs.js';

// Kept while the page is open. A changed design starts again at day 0; a switched event does not.
const ui = { day: 0, view: 'base', test: null, design: '', toEnd: false };
// Which function each event tests.
const KIND = { fire: 'fire', spe: 'rad', meteor: 'heat', medical: 'med', air: 'air', water: 'water', dark: 'power', storm: 'power', blight: 'food' };
const HELD = { dark: 'Power held', storm: 'Power held', air: 'Reserve oxygen used', water: 'Stored water used', home: 'Everyone is home' };

// The event that ended the mission. It may have started some days before the crew was lost.
function culprit({ site, days, off }, { fail, events }) {
  if (!fail) return null;
  const lasts = (e) => (e.id === 'dark' ? (site === 'pole' ? Math.ceil(e.dur / 24) : days) : e.dur);
  return events.filter((e) => !off[e.id] && KIND[e.id] === fail.fn && e.day <= fail.day && fail.day <= e.day + lasts(e)).pop() || null;
}

function resultBox(app, result, day) {
  const { fail } = result, { crew, days } = app.c;
  if (fail && day >= fail.day) {
    const name = E.FUNCTIONS.find((f) => f.id === fail.fn).name;
    return h('div', { class: 'why' }, h('strong', { class: 'big' }, `${fail.day ? `Day ${fail.day}` : 'Cannot launch'}: ${name.toLowerCase()} failed`),
      h('p', null, fail.why), h('p', null, h('strong', null, 'Fix: '), fail.fix), sourceTag('calculated', 'calc', 'Result'),
      h('button', { type: 'button', class: 'cta', onClick: () => { app.fn = fail.fn; app.go('build', 'systems'); } }, 'Fix it in Systems'));
  }
  if (!fail && day >= days) return h('div', { class: 'ok' }, h('strong', { class: 'big' }, `Survived all ${days} days`), h('p', null, `All ${crew} crew are home.`));
  return null;
}

// Each part below returns { el, setDay }, so a new day changes only what depends on it.
function dayPanel(days, jump, run) {
  const title = h('strong', { class: 'daynow' }), go = h('button', { type: 'button', class: 'cta', onClick: run });
  const slider = h('input', { type: 'range', min: 0, max: days, step: 1, value: ui.day, 'aria-label': 'Mission day', onInput: () => jump(Number(slider.value)) });
  return {
    el: h('div', { class: 'panel' }, h('div', { class: 'row' }, title, h('span', { class: 'muted' }, `of ${days}`)), slider,
      h('div', { class: 'row' }, go, h('button', { type: 'button', class: 'ghost', onClick: () => jump(0) }, 'Day 0'))),
    setDay(day, running) {
      title.textContent = `Day ${day}`;
      if (Number(slider.value) !== day) slider.value = day;
      slider.setAttribute('aria-valuetext', `Day ${day} of ${days}`);
      const text = running ? 'Pause' : 'Run mission';
      if (go.textContent !== text) go.textContent = text;
    }
  };
}

function eventPanel(app, result, jump, toggle) {
  const { fail, events, notes } = result, killer = culprit(app.c, result);
  const rows = events.map((e) => {
    const off = !!app.c.off[e.id], note = h('span', { class: 'small muted blk' }, off ? 'Switched off' : ''), mark = h('span', { class: 'tick' });
    const go = h('button', { type: 'button', class: 'evt', 'aria-label': `Go to day ${e.day}: ${e.text}`, onClick: () => jump(fail ? Math.min(e.day, fail.day) : e.day) },
      h('span', { class: 'when' }, `Day ${e.day}`), h('span', { class: 'what' }, e.text, note), mark);
    const flip = e.id !== 'home' && h('button', { type: 'button', class: 'seg' + (off ? '' : ' on'), role: 'switch', 'aria-checked': !off, 'aria-label': `${e.text}, day ${e.day}`, onClick: () => toggle(e.id) }, off ? 'Off' : 'On');
    return {
      el: h('div', { class: 'evtrow' }, go, flip),
      setDay(day) {
        const past = !off && day >= e.day && !(fail && e.day > fail.day), killed = past && e === killer && day >= fail.day;
        go.classList.toggle('past', past);
        mark.textContent = past ? (killed ? '✗' : '✓') : '';
        if (!off) note.textContent = past && !killed ? notes[e.id] || HELD[e.id] || '' : '';
      }
    };
  });
  return {
    el: h('div', { class: 'panel' }, h('div', { class: 'row evthead' }, h('h2', null, 'What happens to your base'), sourceTag('estimate', 'est', 'Event days')), rows.map((r) => r.el)),
    setDay: (day) => rows.forEach((r) => r.setDay(day))
  };
}

const warnings = (list) => list.length > 0 && h('div', { class: 'panel small' }, h('h2', null, 'Design warnings'), list.map((text) => h('div', { class: 'stepline' }, h('strong', { class: 'short' }, '!'), h('span', null, text))));

function testPanel(app) {
  const out = h('div', { role: 'status' });
  const show = () => {
    const { rows, passed, base } = ui.test;
    out.replaceChildren(h('strong', { class: 'blk' }, `${passed} of ${rows.length} failures survived`),
      base.fail ? h('div', { class: 'small short' }, 'The base already loses the crew without any extra failure. Fix that first.') : '',
      ...rows.map((r) => h('div', { class: 'fig testrow' }, h('strong', { class: r.ok ? 'good' : 'short' }, r.ok ? '✓' : '✗'), h('span', null, h('strong', { class: 'blk' }, r.name), h('span', { class: 'small muted' }, r.result)))));
  };
  if (ui.test) show();
  return h('div', { class: 'panel stack' }, h('h2', null, 'Failure test'), h('div', { class: 'small muted' }, 'Takes one thing away at a time and flies the mission again.'),
    h('button', { type: 'button', class: 'ghost', onClick: () => { ui.test = E.failureTest(app.c); show(); } }, 'Start test'), out);
}

export function render(root, app) {
  const { c } = app, result = app.result(), end = result.fail ? result.fail.day : c.days, design = JSON.stringify([c.site, c.crew, c.days, c.design]);
  if (ui.design !== design) Object.assign(ui, { design, day: 0, test: null });
  if (ui.toEnd) ui.day = end;
  ui.toEnd = false;
  const all = graphs({ c, result });
  let timer = 0, parts = [], shown = null, over = false, ended = null;

  const answer = h('div', { role: 'status' });
  const setDay = (day) => {
    ui.day = day;
    [days, events, ...parts].forEach((part) => part.setDay(day, !!timer));
    if (ended === day >= end) return;
    ended = day >= end;
    answer.replaceChildren(resultBox(app, result, day) || '');
  };
  const stop = () => { clearInterval(timer); timer = 0; };
  const jump = (day) => { stop(); setDay(day); };
  const run = () => {
    if (timer) return jump(ui.day);
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return jump(end);
    const step = Math.max(1, Math.round(c.days / 120)), from = ui.day >= end ? 0 : ui.day;
    timer = setInterval(() => {
      const next = Math.min(end, ui.day + step);
      if (next >= end) stop();
      setDay(next);
    }, 80);
    setDay(from);
  };
  // If an ending is on screen, show the new ending at once, so one event can be tested after another.
  const toggle = (id) => {
    stop();
    ui.toEnd = ui.day >= end;
    ui.test = null;
    app.update((now) => { now.off = { ...now.off, [id]: !now.off[id] }; });
  };
  const days = dayPanel(c.days, jump, run), events = eventPanel(app, result, jump, toggle);

  const grid = h('div', { class: 'grid' }), left = h('section', { class: 'col side', 'aria-label': 'Mission' }, days.el, answer, events.el, warnings(result.warn));
  const close = () => { parts.forEach((part) => part.stop()); parts = []; if (shown) shown.stop(); shown = null; };
  function show(view, focus) {
    close();
    ui.view = view;
    const tabs = h('div', { class: 'row' }, [['base', 'Your base'], ['graphs', 'Graphs']].map(([id, name]) => h('button', { type: 'button', class: 'seg' + (id === view ? ' on' : ''), 'aria-pressed': id === view, onClick: () => show(id, true) }, name)));
    grid.classList.toggle('graphs', view === 'graphs');
    if (view === 'graphs') {
      parts = all.map((g) => largeGraph(g, ui.day, jump));
      grid.replaceChildren(left, h('section', { class: 'col', 'aria-label': 'Graphs' }, tabs,
        h('div', { class: 'small muted' }, 'Tap any graph to jump to that day. Orange words mean a problem.', result.fail ? ' The shaded part is after the crew is lost.' : ''),
        h('div', { class: 'charts2' }, parts.map((part) => part.el))));
    } else {
      const slot = h('div', { class: 'slot' });
      parts = all.map((g) => smallGraph(g, ui.day, jump));
      grid.replaceChildren(left,
        h('section', { class: 'col', 'aria-label': 'Your base' }, tabs, h('div', { class: 'panel base3d' }, h('div', { class: 'row' }, h('h2', null, 'Your base'), h('span', { class: 'small muted' }, 'Drag to turn · scroll to zoom')), slot)),
        h('aside', { class: 'col side', 'aria-label': 'Day by day' }, h('button', { type: 'button', class: 'ghost', onClick: () => show('graphs', true) }, 'See large graphs'),
          h('div', { class: 'panel' }, h('div', { class: 'row' }, h('h2', null, 'Day by day'), h('span', { class: 'small muted' }, 'dashed = limit')), parts.map((part) => part.el)), testPanel(app)));
      // three.js is large, so the rest of the screen does not wait for it.
      import('../three/stage.js').then(({ stage }) => {
        if (!over && slot.isConnected) shown = stage(slot, app, { view: 'simulate', names: true, soil: true, label: '3D picture of your base' });
      }).catch((error) => { console.error(error); slot.textContent = 'The 3D picture could not be loaded.'; });
    }
    if (focus) tabs.querySelector('.on').focus({ preventScroll: true });
  }
  show(ui.view);
  setDay(ui.day);
  root.append(grid);
  return () => { over = true; stop(); close(); };
}
