// The app frame: top bar, tabs, routing, and the bar at the bottom.
import * as E from '../core/engine.js';
import { app } from './state.js';
import { h, clear } from './dom.js';
import { closeSource } from './source.js';
import { statusBar } from './frame/statusbar.js';
import { topBar, viewRow } from './frame/topbar.js';

function missingHint() {
  const missing = E.FUNCTIONS.filter((f) => E.status(f.id, app.c, app.result()).k === 'miss').map((f) => f.name.toLowerCase());
  return missing.length ? `Still missing: ${missing.join(', ')}.` : 'Every critical function is covered. Now test it.';
}

// frame: true for a screen that has the new frame (js/frame/). The others keep the first look until their stage in PLAN.md.
// When a screen is built, give it a line here: load: () => import('./screens/name.js')
const STEPS = [
  { id: 'site', name: 'Site', title: 'Where will your crew live?', hint: 'Pick a place, a crew and a stay.', load: () => import('./screens/site.js') },
  { id: 'build', name: 'Build', title: 'Build your base', hint: missingHint, tabs: [
    { id: 'systems', name: 'Systems', load: () => import('./screens/systems.js') },
    { id: 'studio-plan', name: 'Site plan', group: 'Design studio', frame: true, load: () => import('./screens/studio-plan.js') },
    { id: 'studio-interior', name: 'Interior', group: 'Design studio', load: () => import('./screens/studio-interior.js') },
    { id: 'studio-view', name: '3D view', group: 'Design studio', frame: true, load: () => import('./screens/studio-view.js') },
    { id: 'library', name: 'Component library', load: () => import('./screens/library.js') },
    { id: 'loop', name: 'Air and water loop', load: () => import('./screens/loop.js') }
  ] },
  { id: 'simulate', name: 'Simulate', title: 'Will your crew make it home?', hint: 'Press Run, or drag the day. Switch events off to test one thing at a time.', load: () => import('./screens/simulate.js') },
  { id: 'share', name: 'Share', title: 'Share your build', hint: 'A picture to post, a PDF report, a build film, and a file or code that rebuilds your base.', load: () => import('./screens/share.js') },
  { id: 'launch', name: 'Launch', title: 'Plan the mission', hint: 'Build your own chart: add flights, load them, and make every check green.', load: () => import('./screens/mission.js') }
];

const page = document.getElementById('app');
const header = h('header', { class: 'hdr' }), title = h('h1', { tabindex: '-1' }), tabs = h('div', { class: 'screen', style: 'flex:none;gap:6px' });
const main = h('main', { class: 'screen' }), footer = h('footer', { class: 'ftr' });
let cleanup = null, shown = '', turn = 0, typed = false; // typed: the address came from the browser, so tidy it, do not add to it

const stepNow = () => STEPS.find((x) => x.id === app.screen) || STEPS[0];
const tabNow = (step) => step.tabs && (step.tabs.find((x) => x.id === app.tab) || step.tabs[0]);
const address = () => { const step = stepNow(), tab = tabNow(step); return '#' + step.id + (tab ? '/' + tab.id : ''); };

function drawHeader(step) {
  const { site, crew, days } = app.c, at = STEPS.indexOf(step);
  const states = E.FUNCTIONS.map((f) => E.status(f.id, app.c, app.result()));
  const ok = states.filter((x) => x.k === 'ok').length, need = states.filter((x) => x.k !== 'opt').length;
  header.className = 'hdr';
  clear(header).append(
    h('div', { class: 'brand' }, 'LASAR LAB'),
    h('nav', { class: 'rail', 'aria-label': 'Steps' }, STEPS.map((x, i) => h('button', {
      type: 'button', 'data-step': x.id, class: 'step' + (i === at ? ' on' : i < at ? ' done' : ''), 'aria-current': i === at ? 'step' : null, onClick: () => app.go(x.id)
    }, `${i + 1} ${x.name}`, x.id === 'build' && ok > 0 && h('span', { class: 'count' }, ` · ${ok}/${need}`)))),
    h('div', { class: 'chip' }, `${E.SITES[site].name} · crew ${crew} · ${days} days`));
}

function drawTabs(step, tab) {
  tabs.className = 'screen';
  clear(tabs);
  tabs.hidden = !tab;
  if (!tab) return;
  const button = (label, on, to) => h('button', { type: 'button', 'data-tab': to, class: 'seg' + (on ? ' on' : ''), 'aria-pressed': on, onClick: () => app.go(step.id, to) }, label);
  const tops = step.tabs.filter((x, i, all) => !x.group || all.findIndex((y) => y.group === x.group) === i);
  tabs.append(h('div', { class: 'tabs', role: 'group', 'aria-label': step.name }, tops.map((x) => button(x.group || x.name, x === tab || (!!x.group && x.group === tab.group), x.id))));
  if (tab.group) tabs.append(h('div', { class: 'tabs sub', role: 'group', 'aria-label': tab.group }, step.tabs.filter((x) => x.group === tab.group).map((x) => button(x.name, x === tab, x.id))));
}

function drawFooter(step) {
  const at = STEPS.indexOf(step), back = STEPS[at - 1], next = STEPS[at + 1];
  footer.className = 'ftr';
  clear(footer).append(
    back ? h('button', { type: 'button', class: 'ghost', onClick: () => app.go(back.id) }, 'Back') : '',
    h('span', { class: 'hint muted' }, (typeof step.hint === 'function' ? step.hint() : step.hint) || ''),
    next ? h('button', { type: 'button', class: 'cta', onClick: () => app.go(next.id) }, 'Next: ' + next.name.toLowerCase()) : '');
}

const message = (strong, text) => h('div', { class: 'panel soon' }, h('strong', null, strong), h('div', { class: 'muted' }, text));

// A redraw replaces the buttons, so remember which one had the focus and how far each column was scrolled.
// data-keep: for a button whose words change when it is pressed.
const label = (el) => el.dataset.keep || el.getAttribute('aria-label') || el.textContent;
function remember() {
  const el = document.activeElement, inside = page.contains(el), held = inside && el.matches('button,a,input,select,textarea') ? { tag: el.tagName, label: label(el) } : null;
  const scrolls = [...main.querySelectorAll('.side,.keepscroll')].map((x) => [x.scrollTop, x.dataset.of]), top = window.scrollY;
  return () => {
    [...main.querySelectorAll('.side,.keepscroll')].forEach((x, i) => { const [far, of] = scrolls[i] || [0]; x.scrollTop = x.dataset.of === of ? far : 0; });
    if (window.scrollY !== top) window.scrollTo(0, top);
    if (!inside || document.activeElement !== document.body) return;
    const same = held && [...page.querySelectorAll(held.tag)].find((x) => label(x) === held.label);
    if (same) same.focus({ preventScroll: true });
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
  const load = (tab || step).load;
  let screen = null, problem = null;
  if (load) {
    try { screen = await load(); } catch (error) { problem = error; }
    if (mine !== turn) return; // something newer is being drawn
  }
  const restore = remember();
  closeSource();
  shown = place;
  if (location.hash !== place) history[typed ? 'replaceState' : 'pushState'](null, '', place);
  typed = false;
  const { frame } = tab || step;
  document.documentElement.dataset.look = frame ? 'ice' : 'dark';
  title.textContent = frame ? (tab || step).name : step.title;
  if (frame) { topBar(header, app, STEPS, step); viewRow(tabs, app, step, tab); statusBar(footer, app); } else { drawHeader(step); drawTabs(step, tab); drawFooter(step); }
  try { endScreen(); } catch (error) { console.error(error); }
  clear(main);
  if (!load) main.append(message('Coming next', `${tab ? tab.group || tab.name : step.name} is not built yet.`));
  else {
    try {
      if (problem) throw problem;
      cleanup = screen.render(main, app);
    } catch (error) {
      console.error(error);
      clear(main).append(message('This screen could not be shown', 'Your design is safe. Reload the page to try again.'));
    }
  }
  if (moved) { window.scrollTo(0, 0); title.focus({ preventScroll: true }); } else restore();
}

function readAddress() {
  typed = true;
  const [screen, tab] = location.hash.slice(1).split('/');
  app.go(STEPS.some((x) => x.id === screen) ? screen : 'site', tab);
}

// Undo and redo from the keyboard, on the screens that show the two buttons. A field that is being typed in keeps its own undo.
window.addEventListener('keydown', (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== 'z' || document.documentElement.dataset.look !== 'ice' || event.target.matches('input,textarea')) return;
  event.preventDefault();
  if (event.shiftKey) app.redo(); else app.undo();
});

clear(page).append(header, title, tabs, main, footer);
app.on(draw);
window.addEventListener('popstate', readAddress);
readAddress();
