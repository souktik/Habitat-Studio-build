// Part of smoke.mjs. The landing page: start, go on, open a file, the links, the invitation after a download, and the name of the app everywhere.
import { readFileSync, readdirSync } from 'node:fs';
import { MAKER, NAME, BETA, SAYS } from '../js/brand.js';

const home = new URL('../', import.meta.url), OLD = /habitat studio/i;

// Every file that a person can see, or that writes what they see.
function names(fail, html) {
  const files = ['index.html', 'README.md', ...['js', 'css'].flatMap((folder) => readdirSync(new URL(folder, home), { recursive: true }).filter((x) => /\.\w+$/.test(x)).map((x) => `${folder}/${x}`))];
  files.forEach((file) => { if (OLD.test(readFileSync(new URL(file, home), 'utf8'))) fail(`${file} still has the old name`); });
  if (!html.includes(`<title>${NAME}</title>`) || html.split(`content="${SAYS} ${BETA}, ${MAKER[0].toLowerCase()}${MAKER.slice(1)}."`).length !== 3) fail('the head of index.html does not say what js/brand.js says');
}

export async function landing({ page, press, app, E, fail, settle, window, html, sample, bases }) {
  names(fail, html);
  const { document } = window, box = () => document.querySelector('.popover'), find = (name) => [...page.querySelectorAll('main button')].findIndex((x) => x.textContent === name);
  const go = async (...to) => { app.go(...to); await settle(); }, base = () => JSON.stringify(app.save()), choose = async (text) => {
    const pick = page.querySelector('input[type=file]');
    Object.defineProperty(pick, 'files', { value: [{ name: 'a.json', size: text.length, text: async () => text }] });
    pick.dispatchEvent(new window.Event('change'));
    await settle();
  };
  if (app.screen !== 'start' || !page.querySelector('.titleblock')) return fail('the app does not open on the landing page');
  if (!page.querySelector('header').hidden || !page.querySelector('footer').hidden) fail('the landing page has the frame around it');
  const links = [...page.querySelectorAll('.follow a')];
  if (links.length !== 4 || links.some((x) => x.target !== '_blank' || !/noopener/.test(x.rel) || !x.href.startsWith('https://'))) fail('the four links are not there, or not in a new tab');

  app.label('Old one', 'a note');
  const old = base();
  await press('main button', find('Start designing'));
  if (!box() || app.screen !== 'start') fail('a saved design is replaced without asking');
  [...box().querySelectorAll('button')].find((x) => x.textContent === 'Start new design').click();
  await settle();
  if (app.screen !== 'site' || app.begun || app.name) fail('Start designing does not give an empty design');
  await go('start');
  if (find('Continue my design') >= 0) fail('there is something to go on with, although nothing is designed');
  const { app: again } = await import('../js/state.js?reloaded');
  if (again.begun) fail('after a reload, an empty design counts as something to go on with');
  app.undo();
  await settle();
  if (base() !== old) fail('Undo does not bring the old design and its name back');
  await go('build', 'systems');
  app.update((c) => { c.crew = 3; });
  await go('start');
  await press('main button', find('Continue my design'));
  if (app.screen !== 'build' || app.tab !== 'systems') fail('Continue does not go to the screen of the last change');

  const file = JSON.stringify(E.saveData(sample(...bases[2]), 'From a file', ''));
  await go('start');
  const before = base();
  await choose('{"v":2,"s":"venus"}');
  if (base() !== before || !page.querySelector('.startsaid.warn')) fail('a wrong file changes the design, or nothing is said');
  await go('site');
  await go('start');
  await choose(file);
  if (app.screen !== 'build' || app.tab !== 'studio-view' || app.name !== 'From a file') fail('a design file does not open from the landing page');

  // The invitation: once, only after a file was saved, and gone when it is closed.
  const { fileLink } = await import('../js/export/files.js'), shown = () => document.querySelector('.invite');
  const save = () => { const link = document.body.appendChild(fileLink({ name: 'x', url: '#' })); link.addEventListener('click', (event) => event.preventDefault()); link.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); link.remove(); };
  if (shown()) fail('the invitation is there before anything was saved');
  save();
  if (!shown() || shown().querySelectorAll('a').length !== 4) fail('no invitation after a file was saved');
  else shown().querySelector('button').click();
  save();
  if (shown()) fail('the invitation comes back in the same visit');

  app.label('', '');
  app.update((c) => Object.assign(c, sample(...bases[0])));
  await go('site');
}
