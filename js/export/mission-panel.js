// The panel with the two mission downloads: the bat chart as a picture and the mission plan as a PDF. On Launch and on Share.
import { h } from '../dom.js';
import { download, fileLink, fileName } from './files.js';
import { chartPng, missionPdf } from './mission-report.js';

// Returns { el, old }. old() takes away a finished file after the name or note has changed.
export function missionPanel(app) {
  const out = h('div', { class: 'small stack', role: 'status' }), empty = !app.c.flights.length;
  let version = 0;
  const button = (look, text, busy, failed, make) => h('button', { type: 'button', class: look, disabled: empty, onClick: async () => {
    const mine = ++version;
    buttons.forEach((x) => { x.disabled = true; });
    out.replaceChildren(busy);
    try {
      const [end, type, data] = await make();
      if (mine !== version) return;
      const file = download(fileName(app, end), type, data);
      out.replaceChildren('Sent to your downloads. If nothing happened, press this link:', fileLink(file));
    } catch (error) {
      console.error(error);
      if (mine === version) out.replaceChildren(failed);
    } finally { buttons.forEach((x) => { x.disabled = false; }); }
  } }, text);
  const buttons = [
    button('cta', 'Download mission PDF', 'Writing the mission PDF…', 'The mission PDF could not be made. Try again.', async () => [' mission plan.pdf', 'application/pdf', await missionPdf(app)]),
    button('ghost', 'Download chart picture', 'Making the picture…', 'The picture could not be made. Try again.', async () => [' bat chart.png', 'image/png', await chartPng(app)])
  ];
  if (empty) {
    out.append('Plan a flight first. Then you can download the mission.');
    if (app.screen !== 'launch') out.append(h('button', { type: 'button', class: 'link start', onClick: () => app.go('launch') }, 'Go to Launch'));
  }
  return {
    el: h('div', { class: 'panel stack downloads' }, h('h2', null, 'Mission downloads'), h('div', { class: 'small muted' }, 'PDF: bat chart, flight table, cargo per flight, checks and sources. Picture: the bat chart as a sharp PNG.'), h('div', { class: 'wrap' }, buttons), out),
    old() { if (empty) return; version += 1; out.replaceChildren(); }
  };
}
