// Share: name the base and take it away as a picture, a PDF report, a film, a mission plan, a file or a code; read the design review and run the failure test.
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { button, head, notice } from '../frame/controls.js';
import { showInspector, workspace } from '../frame/workspace.js';
import { reviewLimit, sourceTag } from '../source.js';
import { launchChart } from '../charts/launchchart.js';
import { filmPanel } from '../export/film-panel.js';
import { missionPanel } from '../export/mission-panel.js';
import { eventsOff, withoutEvents } from '../export/post-picture.js';
import { codePanel, filePanel, openedBox, picturePanel, reportPanel } from '../share/items.js';
import { MOST } from '../opened.js';
import { baseView } from '../studio/base-view.js';
import { model } from '../studio/chosen.js';
import { checkList, failureTest } from '../studio/failure-test.js';
import { review } from '../studio/sizes.js';

const ui = { item: 'picture' }; // kept while the page is open
const GROUPS = [
  ['Take it away', [['picture', 'Picture to post', 'PNG, 1920 × 1280', 'image'], ['report', 'PDF report', 'Numbers, plans, graphs, sources', 'file-text'], ['film', 'Build film', 'MP4, 40 seconds', 'film'], ['mission', 'Mission plan', 'PDF and chart picture', 'rocket'], ['file', 'Design file', 'Save it, or open one', 'file-braces'], ['code', 'Build code', 'Copy it, or open one', 'code-xml']]],
  ['Check it', [['review', 'Design review', '', 'clipboard-check'], ['test', 'Failure test', 'One thing breaks at a time', 'shield-alert']]]
];

// Name and note. changed() runs after every letter. The browser keeps the text to `most` characters, but it cuts a paste without a word, so that is said here.
function names(app, changed) {
  const field = (title, most, value, hint, put) => {
    const left = h('span', { class: 'muted' }), lost = h('span', { class: 'warn', role: 'status' });
    const count = () => { const n = most - input.value.length; left.textContent = `${n} ${n === 1 ? 'character' : 'characters'} left`; };
    const before = (event) => {
      lost.textContent = '';
      if (!/^insertFrom(Paste|Drop)/.test(event.inputType)) return;
      const text = (event.data ?? (event.dataTransfer ? event.dataTransfer.getData('text/plain') : '')).replace(/[\r\n]/g, ''), over = input.value.length - (input.selectionEnd - input.selectionStart) + text.length - most;
      if (over > 0) lost.textContent = `The text you put in was cut: ${over} ${over === 1 ? 'character' : 'characters'} did not fit.`;
    };
    const input = h('input', { class: 'input wide', type: 'text', 'aria-label': title, maxlength: most, placeholder: hint, value, onBeforeinput: before, onInput: () => { put(input.value); count(); changed(); } });
    count();
    return h('label', { class: 'labelled' }, h('span', { class: 'said' }, h('span', null, title), left), input, lost);
  };
  return h('section', { class: 'part', 'aria-label': 'Name and note' }, field('Name your base', MOST.name, app.name, 'My habitat', (text) => app.label(text, app.note)), field('Design note', MOST.note, app.note, 'One line about your idea', (text) => app.label(app.name, text)));
}

function outcome(app) {
  const { c } = app, result = app.result(), { fail } = result, off = eventsOff(c, result);
  if (!fail && !off) return null; // the list says it
  const text = (fail ? (fail.day ? `Crew lost on day ${fail.day}` : 'Cannot launch yet') : `Survived all ${c.days} days`) + (off ? `, ${withoutEvents(off)}` : '') + '.';
  return h('div', { class: 'part' }, notice(!fail, text), fail && h('div', null, button('See it in Simulate', () => app.go('simulate'))));
}

const reviewRows = (app) => review(app.c, app.result()).map((r) => { const limit = reviewLimit(r.name, app.c.days); return { ...r, tag: limit && sourceTag(...limit, `Limit for ${r.name}`) }; });

export function render(root, app) {
  const { mods } = model(app), base = baseView(app, mods, 'Drag to turn, scroll to zoom.'), rows = reviewRows(app), met = `${rows.filter((r) => r.ok).length} of ${rows.length} met`, state = app.result().fail ? met : `Crew survives, ${met}`;
  // What lies over the 3D view: the finished picture, the film, or the bat chart. Each item keeps its own.
  const over = {}, cover = h('div', { class: 'cover', hidden: true }), put = (item) => (element) => { over[item] = element; draw(); };
  const chart = app.c.flights.length > 0 && launchChart(app.c, null, () => app.go('launch'));
  if (chart) over.mission = h('div', { class: 'chartpane' }, chart.el);

  const picture = picturePanel(app, base.viewer, (x) => put('picture')(x)), report = reportPanel(app, base.viewer), film = filmPanel(app, (x) => put('film')(x)), mission = missionPanel(app), file = filePanel(app), code = codePanel(app);
  const panels = { picture: picture.el, report: report.el, film: film.el, mission: mission.el, file: file.el, code: code.el,
    review: h('div', { class: 'part' }, h('div', { class: 'said' }, h('strong', null, met), sourceTag('calculated', 'calc', 'Design review')), checkList(rows, 'review')), test: h('div', { class: 'part' }, failureTest(app)) };
  const all = GROUPS.flatMap(([, items]) => items), title = h('div'), leaves = {};

  // Another item changes only what is on show, so a film that is being saved goes on.
  function draw() {
    const [id, name] = all.find(([key]) => key === ui.item);
    title.replaceChildren(head(name));
    for (const [key] of all) {
      panels[key].hidden = key !== id;
      leaves[key].classList.toggle('on', key === id);
      leaves[key].setAttribute('aria-pressed', key === id);
    }
    const now = over[id];
    cover.hidden = !now;
    cover.replaceChildren(now || '');
    const rail = root.querySelector('.toolrail');
    if (rail) rail.inert = !!now; // its tools turn the 3D view, which is covered
  }
  const pick = (id) => { if (ui.item === 'film' && id !== 'film') film.pause(); ui.item = id; showInspector(); draw(); };
  const list = GROUPS.map(([name, items]) => h('section', { class: 'part leaves', 'aria-label': name }, h('h3', null, name), items.map(([id, words, more, sign]) => (leaves[id] = h('button', { type: 'button', class: 'leaf two', 'data-item': id, onClick: () => pick(id) }, icon(sign), h('span', { class: 'leafname' }, h('span', null, words), h('span', { class: 'muted' }, id === 'review' ? state : more)))))));

  const changed = () => [picture, report, mission, file, code, film].forEach((x) => x.old());
  const space = workspace(root, { tools: base.tools, left: { name: 'Share', body: [openedBox(app), names(app, changed), outcome(app), list], first: true }, right: { name: 'Inspector', body: [title, Object.values(panels)] },
    view: base.slot, over: [base.said, cover], refit: base.refit });
  draw();
  space.fit();
  base.start({ view: 'share', inset: space.inset });
  return () => { film.stop(); if (chart) chart.stop(); space.stop(); base.stop(); };
}
