// Share: name the base, make a picture to post, a PDF report, the mission downloads and the build film, save and open designs, read the design review, and run the failure test.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { stageBox, stageFailed } from '../stage-box.js';
import { reviewLimit, sourceTag } from '../source.js';
import { download, fileLink, fileName, makeCode, makeFile, readCode, readDesign, saveDesign } from '../export/files.js';
import { filmPanel } from '../export/film-panel.js';
import { missionPanel } from '../export/mission-panel.js';
import { eventsOff, postPicture, withoutEvents } from '../export/post-picture.js';
import { coverPicture, reportPdf } from '../export/report.js';
import { review } from '../studio/sizes.js';

// Kept while the page is open. opened: the base that was opened last and the one it replaced.
const ui = { test: null, tested: '', opened: null };
const looks = (app) => JSON.stringify([app.c.site, app.c.crew, app.c.days, app.c.design]);
const button = (look, text, onClick, props) => h('button', { type: 'button', class: look, onClick, ...props }, text);
const says = () => h('div', { class: 'small stack', role: 'status' });
const NOT_OURS = 'Your base has not changed.';

function resultBox(app) {
  const { c } = app, result = app.result(), { fail } = result, off = eventsOff(c, result);
  return h('div', { class: fail ? 'why' : 'ok' },
    h('strong', { class: 'big' }, fail ? (fail.day ? `Crew lost on day ${fail.day}` : 'Cannot launch yet') : `Survived all ${c.days} days`),
    off > 0 && h('div', { class: 'small short' }, withoutEvents(off)),
    fail && h('p', { class: 'small' }, fail.why),
    h('div', { class: 'row small' }, h('span', { class: 'muted' }, `${E.SITES[c.site].name} · ${E.format.tonnes(E.mass(c).total)} to land · ${E.format.number(result.dose)} mSv`), sourceTag('calculated', 'calc', 'Mass and dose')),
    fail && button('cta', 'See it in Simulate', () => app.go('simulate')));
}

// Name and note. changed() runs after every letter.
function names(app, changed) {
  const field = (title, most, value, hint, put) => h('div', { class: 'panel' }, h('h2', null, title),
    h('input', { class: 'field', type: 'text', 'aria-label': title, maxlength: most, placeholder: hint, value, onInput: (event) => { put(event.target.value); changed(); } }));
  return [
    field('Name your base', 40, app.name, 'My habitat', (text) => app.label(text, app.note)),
    field('Design note', 140, app.note, 'One line about your idea', (text) => app.label(app.name, text))
  ];
}

// getViewer() gives the 3D viewer once this base is in it, or null if this browser has none.
function picturePanel(app, getViewer) {
  const out = says(), empty = !E.layout(app.c).mods.length;
  let version = 0;
  const make = button('cta', 'Make the picture', async () => {
    const mine = ++version;
    make.disabled = true;
    out.replaceChildren('Making the picture…');
    try {
      const viewer = await getViewer();
      const blob = viewer && await postPicture(app, viewer);
      if (mine !== version) return;
      if (!blob) out.replaceChildren('This browser cannot show 3D, so it cannot make the picture.');
      else {
        const file = makeFile(fileName(app, ' picture.png'), 'image/png', blob);
        out.replaceChildren(h('img', { class: 'post', src: file.url, alt: 'The picture to post: your base and its key numbers' }), fileLink(file));
      }
    } catch (error) {
      console.error(error);
      if (mine === version) out.replaceChildren('The picture could not be made. Try again.');
    } finally { make.disabled = false; }
  }, { disabled: empty });
  if (empty) out.append('Add a module first. Then you can make a picture.');
  return {
    el: h('div', { class: 'stack' }, make, out),
    // The name or note is part of the picture, so an older one is taken away.
    old() { version += 1; if (!empty) out.replaceChildren(); }
  };
}

function reportPanel(app, getViewer) {
  const out = says();
  let version = 0;
  const make = button('ghost', 'Make the PDF report', async () => {
    const mine = ++version, { mods } = E.layout(app.c);
    make.disabled = true;
    out.replaceChildren('Writing the report…');
    try {
      let cover = null;
      try {
        const viewer = mods.length ? await getViewer() : null;
        cover = viewer && await coverPicture(viewer);
      } catch (error) { console.warn(error); } // the report is still useful without its 3D picture
      const pdf = await reportPdf(app, cover);
      if (mine !== version) return;
      const file = download(fileName(app, ' report.pdf'), 'application/pdf', pdf);
      out.replaceChildren(cover || !mods.length ? '' : 'This browser cannot show 3D, so the cover has no picture. ', 'Sent to your downloads. If nothing happened, press this link:', fileLink(file));
    } catch (error) {
      console.error(error);
      if (mine === version) out.replaceChildren('The report could not be made. Try again.');
    } finally { make.disabled = false; }
  });
  return {
    el: h('div', { class: 'panel stack' }, h('h2', null, 'PDF report'), h('div', { class: 'small muted' }, 'Key numbers, design review, systems and mass, floor plans, graphs, failure test and sources.'), make, out),
    old() { version += 1; out.replaceChildren(); }
  };
}

// Opens a design and remembers the one it replaces. Returns false if it is not a design.
function open(app, design) {
  const before = { file: app.save(), off: app.c.off };
  if (!app.open(design)) return false;
  ui.opened = { before, looks: looks(app) };
  return true;
}

function openedBox(app) {
  if (!ui.opened || ui.opened.looks !== looks(app)) return null;
  const { before } = ui.opened;
  return h('div', { class: 'ok', role: 'status' }, h('strong', { class: 'blk' }, `Opened: ${app.name}`),
    button('link start', 'Bring back my last base', () => {
      ui.opened = null;
      app.open(before.file);
      app.update((c) => { c.off = before.off; });
    }));
}

function filePanel(app) {
  const out = says();
  const pick = h('input', { type: 'file', accept: '.json,application/json', 'aria-label': 'Open file', onChange: async () => {
    const [file] = pick.files;
    if (!file) return;
    const design = await readDesign(file);
    pick.value = ''; // so the same file can be chosen again
    if (!open(app, design)) out.replaceChildren(h('span', { class: 'short' }, `${file.name} is not a design file from this app. ${NOT_OURS}`));
  } });
  return {
    el: h('div', { class: 'panel stack' }, h('h2', null, 'Design file'),
      h('div', { class: 'wrap' }, button('ghost', 'Save design file', () => {
        out.replaceChildren('Sent to your downloads. If nothing happened, press this link:', fileLink(saveDesign(app)));
      }), h('label', { class: 'ghost filebtn' }, 'Open file', pick)), out),
    old() { out.replaceChildren(); }
  };
}

function codePanel(app) {
  const out = says(), code = h('input', { class: 'field', type: 'text', readonly: true, 'aria-label': 'Build code', value: makeCode(app), onFocus: () => code.select() });
  const copy = async () => {
    let done = false;
    try { await navigator.clipboard.writeText(code.value); done = true; } catch {
      code.focus();
      code.select();
      try { done = document.execCommand('copy'); } catch { /* the person can still copy it by hand */ }
    }
    out.replaceChildren(done ? 'Code copied. Paste it in a message.' : 'The code is selected. Copy it by hand.');
  };
  return {
    el: h('div', { class: 'panel stack' }, h('h2', null, 'Build code'), code, button('ghost', 'Copy code', copy), out),
    old() { code.value = makeCode(app); out.replaceChildren(); }
  };
}

function openCodePanel(app) {
  const out = says(), field = h('input', { class: 'field', type: 'text', 'aria-label': 'Paste a build code', placeholder: 'Paste it here', autocomplete: 'off' });
  const go = (event) => {
    event.preventDefault();
    if (!field.value.trim()) out.replaceChildren('Paste a code first.');
    else if (!open(app, readCode(field.value))) out.replaceChildren(h('span', { class: 'short' }, `That is not a complete build code. ${NOT_OURS}`));
  };
  return h('form', { class: 'panel stack', onSubmit: go }, h('h2', null, 'Open someone’s code'), h('div', { class: 'row' }, field, h('button', { type: 'submit', class: 'ghost', 'aria-label': 'Open the code' }, 'Open')), out);
}

function reviewPanel(app) {
  const rows = review(app.c, app.result()), met = rows.filter((r) => r.ok).length;
  return h('div', { class: 'panel' }, h('div', { class: 'row evthead' }, h('h2', null, 'Design review'), sourceTag('calculated', 'calc', 'Design review')),
    h('strong', { class: 'blk' }, `${met} of ${rows.length} met`),
    rows.map((r) => {
      const limit = reviewLimit(r.name, app.c.days);
      return h('div', { class: 'review' }, h('div', { class: 'row' }, h('strong', null, r.name), h('strong', { class: r.ok ? 'good' : 'short' }, r.ok ? 'Met' : 'Missed')),
        h('div', { class: 'row' }, h('span', { class: 'small muted' }, r.detail), limit && sourceTag(...limit, `Limit for ${r.name}`)));
    }));
}

function testPanel(app) {
  const out = h('div', { role: 'status' }), key = looks(app) + JSON.stringify(app.c.off);
  const show = ({ rows, passed, base }) => out.replaceChildren(h('strong', { class: 'blk' }, `${passed} of ${rows.length} failures survived`),
    base.fail ? h('div', { class: 'small short' }, 'The base already loses the crew without any extra failure. Fix that first.') : '',
    ...rows.map((r) => h('div', { class: 'fig testrow' }, h('strong', { class: r.ok ? 'good' : 'short' }, r.ok ? '✓' : '✗'), h('span', null, h('strong', { class: 'blk' }, r.name), h('span', { class: 'small muted' }, r.result)))));
  if (ui.tested === key) show(ui.test);
  return h('div', { class: 'panel stack' }, h('div', { class: 'row evthead' }, h('h2', null, 'Failure test'), sourceTag('calculated', 'calc', 'Failure test')),
    h('div', { class: 'small muted' }, 'Takes one thing away at a time and flies the mission again.'),
    button('ghost', 'Start test', () => { Object.assign(ui, { test: E.failureTest(app.c), tested: key }); show(ui.test); }), out);
}

export function render(root, app) {
  const slot = stageBox('slot');
  let shown = null, over = false;
  // three.js is large, so the rest of the screen does not wait for it.
  const ready = import('../three/stage.js').then(({ stage }) => {
    if (!over) shown = stage(slot, app, { view: 'share', names: true, soil: true, label: '3D picture of your base' });
  }).catch((error) => stageFailed(slot, error));
  const getViewer = async () => {
    await ready;
    if (!shown || !shown.viewer) return null;
    if (!await shown.viewer.setBase(app.c, true)) throw new Error('The 3D picture is not ready');
    return shown.viewer;
  };

  const picture = picturePanel(app, getViewer), report = reportPanel(app, getViewer), file = filePanel(app), code = codePanel(app), mission = missionPanel(app), film = filmPanel(app);
  root.append(h('div', { class: 'grid' },
    h('section', { class: 'col side', 'aria-label': 'Your build' }, openedBox(app), resultBox(app), names(app, () => [picture, report, mission, file, code, film].forEach((x) => x.old())), picture.el, report.el, mission.el, file.el, code.el, openCodePanel(app)),
    h('section', { class: 'col', 'aria-label': 'Your base' }, h('div', { class: 'panel base3d' }, h('div', { class: 'row' }, h('h2', null, 'Your base'), h('span', { class: 'small muted' }, 'Drag to turn · scroll to zoom')), slot), film.el),
    h('aside', { class: 'col side', 'aria-label': 'Design review and failure test' }, reviewPanel(app), testPanel(app))));
  return () => { over = true; film.stop(); if (shown) shown.stop(); };
}
