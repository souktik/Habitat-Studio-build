// Simulate: fly the mission day by day, switch events off, see how it ends, and read the graphs.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { button, iconButton, notice, part } from '../frame/controls.js';
import { workspace } from '../frame/workspace.js';
import { sourceTag } from '../source.js';
import { graphs, largeGraph, smallGraph } from '../charts/graphs.js';
import { baseView } from '../studio/base-view.js';
import { model } from '../studio/chosen.js';
import { failureTest } from '../studio/failure-test.js';

// Kept while the page is open. A changed design starts again at day 0; a switched event does not.
const ui = { day: 0, design: '', toEnd: false };
const HINT = 'Press Run mission, or drag the day.', DOCK = 62; // px: height of the timeline with its margin, which the base stays clear of
// Which function each event tests.
const KIND = { fire: 'fire', spe: 'rad', meteor: 'heat', medical: 'med', air: 'air', water: 'water', dark: 'power', storm: 'power', blight: 'food' };
const HELD = { dark: 'Power held', storm: 'Power held', air: 'Reserve oxygen used', water: 'Stored water used', home: 'Everyone is home' };

// How many days an event lasts, for the band on the timeline and for finding the one that ended the mission.
const lasts = ({ site, days }, e) => (e.id === 'dark' ? (site === 'pole' ? Math.ceil(e.dur / 24) : days) : e.dur);

// The event that ended the mission. It may have started some days before the crew was lost.
function culprit(c, { fail, events }) {
  if (!fail) return null;
  return events.filter((e) => !c.off[e.id] && KIND[e.id] === fail.fn && e.day <= fail.day && fail.day <= e.day + lasts(c, e)).pop() || null;
}

// How the mission ends, once the day is reached.
function resultBox(app, { fail }, day) {
  const { crew, days } = app.c;
  if (fail && day >= fail.day) {
    const name = E.FUNCTIONS.find((f) => f.id === fail.fn).name;
    return h('div', { class: 'ending why' }, icon('triangle-alert', 20), h('div', null, h('strong', null, `${fail.day ? `Day ${fail.day}` : 'Cannot launch'}: ${name.toLowerCase()} failed`),
      h('p', null, fail.why, ' ', sourceTag('calculated', 'calc', 'Result')), h('p', null, h('strong', null, 'Fix: '), fail.fix)),
    button('Fix it in Systems', () => { app.fn = fail.fn; app.go('build', 'systems'); }, { main: true }));
  }
  if (!fail && day >= days) return h('div', { class: 'ending ok' }, icon('circle-check', 20), h('div', null, h('strong', null, `Survived all ${days} days`), h('p', null, `All ${crew} crew are home.`)), button('Share it', () => app.go('share')));
  return null;
}

// Each part below returns { el, setDay }, so a new day changes only what depends on it.
// The timeline: run, back to the start, and the days with a mark for every event that is switched on.
function timeline(c, result, jump, run) {
  const { days } = c, { fail, events } = result, title = h('strong', { class: 'daynow' }), go = button('', run, { main: true, class: 'btn main run', 'data-keep': 'run' });
  const slider = h('input', { type: 'range', min: 0, max: days, step: 1, value: ui.day, 'aria-label': 'Mission day', onInput: () => jump(Number(slider.value)) });
  const share = (n) => `${(n / days * 100).toFixed(2)}%`, after = h('i', { class: 'after', hidden: true, style: { left: share(fail ? fail.day : days), right: 0 } });
  const marks = events.filter((e) => e.id !== 'home' && !c.off[e.id]).map((e) => h('i', { style: { left: share(e.day), width: share(Math.min(days - e.day, lasts(c, e))) }, title: `Day ${e.day}: ${e.text}` }));
  let shown = null;
  return {
    el: h('div', { class: 'glass timeline' }, go, iconButton('skip-back', 'Back to day 0', () => jump(0), { tip: 'above' }), h('span', { class: 'days' }, title, h('span', { class: 'muted' }, ` of ${days}`)),
      h('div', { class: 'daytrack' }, h('div', { class: 'marks', 'aria-hidden': true }, marks, after), slider)),
    setDay(day, running) {
      title.textContent = `Day ${day}`;
      if (Number(slider.value) !== day) slider.value = day;
      slider.setAttribute('aria-valuetext', `Day ${day} of ${days}`);
      after.hidden = !(fail && day >= fail.day);
      if (shown === !!running) return;
      shown = !!running;
      go.replaceChildren(icon(running ? 'pause' : 'play'), running ? 'Pause' : 'Run mission');
    }
  };
}

// The events in the left panel: press one to go to its day, or switch it off.
function eventList(app, result, jump, toggle) {
  const { fail, events, notes } = result, killer = culprit(app.c, result);
  const rows = events.map((e) => {
    const off = !!app.c.off[e.id], note = h('span', { class: 'muted' }), mark = h('span', { class: 'tick' });
    const go = h('button', { type: 'button', class: 'evt' + (off ? ' off' : ''), 'aria-label': `Go to day ${e.day}: ${e.text}`, onClick: () => jump(fail ? Math.min(e.day, fail.day) : e.day) },
      mark, h('span', null, h('span', { class: 'what' }, e.text), note));
    const flip = e.id !== 'home' && h('button', { type: 'button', class: 'toggle bare', role: 'switch', 'aria-checked': !off, 'aria-label': `${e.text}, day ${e.day}`, title: off ? 'Switch on' : 'Switch off', onClick: () => toggle(e.id) }, h('span', { class: 'knob' }));
    let was = null;
    return {
      el: h('li', { class: 'evtrow' }, go, flip),
      setDay(day) {
        const past = !off && day >= e.day && !(fail && e.day > fail.day), killed = past && e === killer && day >= fail.day, now = killed ? 'x' : past ? 'past' : 'ahead';
        if (now === was) return;
        was = now;
        go.classList.toggle('past', past);
        mark.replaceChildren(past ? icon(killed ? 'circle-x' : 'circle-check') : '');
        mark.className = 'tick ' + (killed ? 'missing' : 'good');
        note.textContent = `Day ${e.day}` + (off ? ', switched off' : past && !killed && (notes[e.id] || HELD[e.id]) ? `. ${notes[e.id] || HELD[e.id]}` : '');
      }
    };
  });
  return {
    el: h('section', { class: 'part events', 'aria-label': 'Events' }, h('div', { class: 'said' }, h('h3', null, 'What happens'), sourceTag('estimate', 'est', 'Event days')), h('ul', null, rows.map((r) => r.el))),
    setDay: (day) => rows.forEach((r) => r.setDay(day))
  };
}

export function render(root, app) {
  const { c } = app, result = app.result(), end = result.fail ? result.fail.day : c.days, design = JSON.stringify([c.site, c.crew, c.days, c.design]), large = app.tab === 'graphs';
  if (ui.design !== design) Object.assign(ui, { design, day: 0 });
  if (ui.toEnd) ui.day = end;
  ui.toEnd = false;
  let timer = 0, ended = null;

  const answer = h('div', { role: 'status' });
  const setDay = (day) => {
    ui.day = day;
    if (day && base && base.said.textContent === HINT) base.said.textContent = '';
    [days, events, ...parts].forEach((x) => x.setDay(day, !!timer));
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
    app.update((now) => { now.off = { ...now.off, [id]: !now.off[id] }; });
  };
  const days = timeline(c, result, jump, run), events = eventList(app, result, jump, toggle), parts = graphs({ c, result }).map((g) => (large ? largeGraph : smallGraph)(g, ui.day, jump));
  const base = !large && baseView(app, model(app).mods, HINT);
  // Beside the graphs there is no room under the view, so the ending goes to the top of the list.
  const space = workspace(root, large
    ? { left: { name: 'Events', body: [answer, events.el], first: true }, view: h('div', { class: 'board both' }, h('div', { class: 'graphs' }, parts.map((x) => x.el)), days.el), refit() {} }
    : { tools: base.tools, left: { name: 'Events', body: events.el, first: true }, view: base.slot, over: h('div', { class: 'dock' }, base.said, answer, days.el), refit: base.refit,
      right: { name: 'Day by day', body: [result.warn.length > 0 && h('div', { class: 'part' }, result.warn.map((text) => notice(false, text))), part('Day by day', h('div', { class: 'sparks' }, parts.map((x) => x.el))), part('Failure test', failureTest(app))] } });
  space.fit();
  setDay(ui.day);
  if (base) base.start({ view: 'simulate', inset: () => ({ ...space.inset(), bottom: window.innerWidth > 860 ? DOCK : 0 }) });
  return () => { stop(); parts.forEach((x) => x.stop()); space.stop(); if (base) base.stop(); };
}
