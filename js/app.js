// The app frame: top bar, row of views, routing, and the status bar.
import { app } from './state.js';
import { h, clear } from './dom.js';
import { closeSource } from './source.js';
import { button } from './frame/controls.js';
import { NAME } from './brand.js';
import { onSave } from './export/files.js';
import { closeInvite, invite } from './frame/follow.js';
import { keepFor, showChanges } from './frame/opened.js';
import { statusBar } from './frame/statusbar.js';
import { topBar, viewRow } from './frame/topbar.js';

// Every step, and the views of a step. Two views may share one screen, which then reads app.tab. hint: said in the row of views of a step that has none.
const STEPS = [
  { id: 'site', name: 'Site', load: () => import('./screens/site.js'), tabs: [{ id: 'orbit', name: 'From orbit' }, { id: 'ground', name: 'On the ground' }] },
  { id: 'build', name: 'Build', tabs: [
    { id: 'systems', name: 'Systems', load: () => import('./screens/systems.js') },
    { id: 'studio-plan', name: 'Site plan', load: () => import('./screens/studio-plan.js') },
    { id: 'studio-interior', name: 'Interior', load: () => import('./screens/studio-interior.js') },
    { id: 'studio-view', name: '3D view', load: () => import('./screens/studio-view.js') },
    { id: 'library', name: 'Component library', load: () => import('./screens/library.js') },
    { id: 'loop', name: 'Air and water loop', load: () => import('./screens/loop.js') }
  ] },
  { id: 'simulate', name: 'Simulate', load: () => import('./screens/simulate.js'), tabs: [{ id: 'base', name: 'Your base' }, { id: 'graphs', name: 'Graphs' }] },
  { id: 'share', name: 'Share', hint: 'Choose what to take away. Everything is made in this browser; nothing is uploaded.', load: () => import('./screens/share.js') },
  { id: 'launch', name: 'Launch', hint: 'Add flights, load them, and make every check green.', load: () => import('./screens/mission.js') }
];

// The landing page. It has no frame around it and is not a step.
const START = { id: 'start', load: () => import('./screens/start.js') };

const page = document.getElementById('app');
const header = h('header'), title = h('h1', { tabindex: '-1' }), tabs = h('div');
const main = h('main', { class: 'screen' }), footer = h('footer');
let cleanup = null, shown = '', turn = 0, typed = false; // typed: the address came from the browser, so tidy it, do not add to it

const stepNow = () => STEPS.find((x) => x.id === app.screen) || START;
const tabNow = (step) => step.tabs && (step.tabs.find((x) => x.id === app.tab) || step.tabs[0]);
const address = () => { const step = stepNow(), tab = tabNow(step); return step === START ? '' : '#' + step.id + (tab ? '/' + tab.id : ''); };

const message = (strong, text) => h('div', { class: 'glass empty', role: 'alert' }, h('h2', null, strong), h('p', { class: 'muted' }, text), h('div', { class: 'btns' }, button('Reload the page', () => location.reload(), { main: true })));

// A redraw replaces the buttons, so remember which one had the focus and how far each column was scrolled.
// data-keep: for a button whose words change when it is pressed.
const label = (el) => el.dataset.keep || el.getAttribute('aria-label') || el.textContent;
function remember() {
  const el = document.activeElement, inside = page.contains(el), held = inside && el.matches('button,a,input,select,textarea') ? { tag: el.tagName, label: label(el) } : null;
  const scrolls = [...main.querySelectorAll('.keepscroll')].map((x) => [x.scrollTop, x.dataset.of]), top = window.scrollY;
  return () => {
    [...main.querySelectorAll('.keepscroll')].forEach((x, i) => { const [far, of] = scrolls[i] || [0]; x.scrollTop = x.dataset.of === of ? far : 0; });
    if (window.scrollY !== top) window.scrollTo(0, top);
    if (!inside || document.activeElement !== document.body) return;
    const same = held && [...page.querySelectorAll(held.tag)].find((x) => label(x) === held.label), to = same && same.disabled ? same.parentNode.querySelector('button:enabled') : same; // at a limit: the other button of the pair
    if (to) to.focus({ preventScroll: true });
    // The button is gone or switched off. A screen may choose what comes next (Launch does, one frame later); if not, go to the title.
    if (document.activeElement === document.body) requestAnimationFrame(() => { if (document.activeElement === document.body) title.focus({ preventScroll: true }); });
  };
}

function endScreen() {
  const end = cleanup;
  cleanup = null;
  if (typeof end === 'function') end();
}

async function draw() {
  const step = stepNow(), tab = tabNow(step), place = address(), moved = place !== shown, mine = ++turn;
  const load = (tab && tab.load) || step.load;
  let screen = null, problem = null;
  try { screen = await load(); } catch (error) { problem = error; }
  if (mine !== turn) return; // something newer is being drawn
  const restore = remember();
  closeSource();
  shown = place;
  if (location.hash !== place) history[typed ? 'replaceState' : 'pushState'](null, '', place || location.pathname + location.search);
  typed = false;
  const landing = step === START;
  title.textContent = landing ? NAME : tab ? `${step.name}: ${tab.name}` : step.name;
  page.classList.toggle('starting', landing);
  if (moved) closeInvite();
  if (landing) [header, tabs, footer].forEach((x) => { x.hidden = true; });
  else {
    header.hidden = footer.hidden = false;
    topBar(header, app, STEPS, step);
    viewRow(tabs, app, step, tab);
    statusBar(footer, app);
  }
  try { endScreen(); } catch (error) { console.error(error); }
  clear(main);
  try {
    if (problem) throw problem;
    cleanup = screen.render(main, app);
  } catch (error) {
    console.error(error);
    clear(main).append(message('This screen could not be shown', 'Your design is safe. Reload the page to try again.'));
  }
  if (moved) { window.scrollTo(0, 0); title.focus({ preventScroll: true }); } else restore();
  keepFor(app.c);
  if (!landing && app.changes.length) { showChanges(app.changes, app.c); app.changes = []; }
}

function readAddress() {
  typed = true;
  const [screen, tab] = location.hash.slice(1).split('/');
  app.go(STEPS.some((x) => x.id === screen) ? screen : 'start', tab);
}

// Undo and redo from the keyboard, for every change to the design. A field that is being typed in keeps its own undo.
window.addEventListener('keydown', (event) => {
  if (event.key === '?' && app.screen !== 'start' && !event.target.matches('input,textarea,select')) { event.preventDefault(); header.querySelector('[data-help]').click(); return; }
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== 'z' || app.screen === 'start' || event.target.matches('input:not([type=range]),textarea')) return;
  event.preventDefault();
  if (event.shiftKey) app.redo(); else app.undo();
});

clear(page).append(header, title, tabs, main, footer);
app.on(draw);
onSave(() => { if (app.screen !== 'start') invite(); }); // the landing page has the links already
window.addEventListener('popstate', readAddress);
readAddress();
