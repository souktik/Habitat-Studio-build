// What can be taken from the Share screen: the picture to post, the PDF report, the design file and the build code. Each makes a panel for the inspector and has old(), which takes a finished file away after the name or note has changed.
import * as E from '../../core/engine.js';
import { h } from '../dom.js';
import { icon } from '../icon.js';
import { button } from '../frame/controls.js';
import { howMany, showChanges } from '../frame/opened.js';
import { download, fileLink, fileName, makeCode, makeFile, readCode, readDesign, saveDesign } from '../export/files.js';
import { postPicture } from '../export/post-picture.js';
import { coverPicture, reportPdf } from '../export/report.js';

// Kept while the page is open. opened: the base that was opened last and the one it replaced.
const ui = { opened: null };
const looks = (app) => JSON.stringify([app.c.site, app.c.crew, app.c.days, app.c.design]);
const says = () => h('div', { class: 'stack', role: 'status' });
const NOT_OURS = 'Your base has not changed.';

// getViewer() gives the 3D viewer once this base is in it, or null if this browser has none.
// show(element) puts the finished picture in the view; show(null) takes it away.
export function picturePanel(app, getViewer, show) {
  const out = says(), empty = !E.layout(app.c).mods.length;
  let version = 0;
  const make = button('Make the picture', async () => {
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
        out.replaceChildren('The picture is ready.', fileLink(file), h('div', null, button('Back to the 3D view', () => { show(null); out.replaceChildren(fileLink(file)); }, { class: 'btn plain' })));
        show(h('img', { src: file.url, alt: 'The picture to post: your base and its key numbers' }));
      }
    } catch (error) {
      console.error(error);
      if (mine === version) out.replaceChildren('The picture could not be made. Try again.');
    } finally { make.disabled = false; }
  }, { main: true, disabled: empty });
  if (empty) out.append('Add a module first. Then you can make a picture.');
  return {
    el: h('div', { class: 'part' }, h('p', { class: 'muted' }, 'Your base with its name, note, key numbers and how the mission ends. Turn the 3D view first to choose the angle.'), h('div', null, make), out),
    // The name or note is part of the picture, so an older one is taken away.
    old() { version += 1; show(null); if (!empty) out.replaceChildren(); }
  };
}

export function reportPanel(app, getViewer) {
  const out = says();
  let version = 0;
  const make = button('Make the PDF report', async () => {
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
  }, { main: true });
  return {
    el: h('div', { class: 'part' }, h('p', { class: 'muted' }, 'Key numbers, design review, systems and mass, floor plans, graphs, failure test and sources. The cover shows the 3D view as you turned it.'), h('div', null, make), out),
    old() { version += 1; out.replaceChildren(); }
  };
}

// Opens a design and remembers the one it replaces. Returns false if it is not a design.
function open(app, design) {
  const before = { file: app.save(), off: app.c.off };
  if (!app.open(design)) return false;
  ui.opened = { before, looks: looks(app), changes: app.changes };
  return true;
}

export function openedBox(app) {
  if (!ui.opened || ui.opened.looks !== looks(app)) return null;
  const { before, changes } = ui.opened;
  return h('div', { class: 'part', role: 'status' }, h('strong', null, `Opened: ${app.name || 'My habitat'}`),
    changes.length > 0 && h('div', { class: 'stack' }, `${howMany(changes.length)}.`, button('See what was changed', () => showChanges(changes, app.c))),
    button('Bring back my last base', () => {
      ui.opened = null;
      app.open(before.file);
      app.update((c) => { c.off = before.off; });
    }));
}

export function filePanel(app) {
  const out = says();
  const pick = h('input', { type: 'file', accept: '.json,application/json', 'aria-label': 'Open file', onChange: async () => {
    const [file] = pick.files;
    if (!file) return;
    const design = await readDesign(file);
    pick.value = ''; // so the same file can be chosen again
    if (!open(app, design)) out.replaceChildren(h('span', { class: 'warn' }, `${file.name} is not a design file from this app. ${NOT_OURS}`));
  } });
  return {
    el: h('div', { class: 'part' }, h('p', { class: 'muted' }, 'A small file that holds the whole design. Keep it, or send it to someone who wants to open your base here.'),
      h('div', { class: 'btns' }, button('Save design file', () => {
        out.replaceChildren('Sent to your downloads. If nothing happened, press this link:', fileLink(saveDesign(app)));
      }, { main: true, sign: 'save' }), h('label', { class: 'btn filebtn' }, icon('folder-open'), 'Open file', pick)), h('p', { class: 'muted' }, 'Opening one replaces the base you have now. Undo brings it back.'), out),
    old() { out.replaceChildren(); }
  };
}

function openCode(app) {
  const out = says(), field = h('input', { class: 'input wide', type: 'text', 'aria-label': 'Paste a build code', placeholder: 'Paste it here', autocomplete: 'off' });
  const go = (event) => {
    event.preventDefault();
    if (!field.value.trim()) out.replaceChildren('Paste a code first.');
    else if (!open(app, readCode(field.value))) out.replaceChildren(h('span', { class: 'warn' }, `That is not a complete build code. ${NOT_OURS}`));
  };
  return h('form', { class: 'part', onSubmit: go }, h('h3', null, 'Open someone’s code'), h('div', { class: 'pair' }, field, h('button', { type: 'submit', class: 'btn', 'aria-label': 'Open the code' }, 'Open')), out);
}

export function codePanel(app) {
  const out = says(), code = h('input', { class: 'input wide', type: 'text', readonly: true, 'aria-label': 'Build code', value: makeCode(app), onFocus: () => code.select() });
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
    el: h('div', null, h('div', { class: 'part' }, h('p', { class: 'muted' }, 'The whole design as one line of text, for a message or a post.'), code, h('div', null, button('Copy code', copy, { main: true, sign: 'copy' })), out), openCode(app)),
    old() { code.value = makeCode(app); out.replaceChildren(); }
  };
}
