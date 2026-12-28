// The top bar and the row of views under it.
import * as E from '../../core/engine.js';
import { h, clear } from '../dom.js';
import { button, iconButton } from './controls.js';
import { popover } from './popover.js';
import { togglePanel } from './workspace.js';

const FOLLOW = [['Instagram', 'https://www.instagram.com/lasar_lab'], ['LinkedIn', 'https://www.linkedin.com/company/lasarlab'], ['YouTube', 'https://www.youtube.com/@lasarlab'], ['WhatsApp', 'https://whatsapp.com/channel/0029VbCaD2N59PwOxehbVv3c']];

const follow = (event) => popover(event.currentTarget, 'Follow LASAR LAB', h('div', { class: 'poplist' }, FOLLOW.map(([name, url]) => h('a', { class: 'popitem', href: url, target: '_blank', rel: 'noopener noreferrer' }, name))));

export function topBar(header, app, steps, step) {
  const at = steps.indexOf(step), back = steps[at - 1], next = steps[at + 1], key = /Mac|iP/.test(navigator.platform) ? 'Cmd' : 'Ctrl';
  header.className = 'topbar';
  clear(header).append(
    h('div', { class: 'appname' }, h('span', { class: 'words' }, h('span', null, 'Space Mission and'), ' ', h('span', null, 'Architecture Simulation')), h('span', { class: 'beta' }, 'Beta')),
    h('nav', { class: 'steps', 'aria-label': 'Steps' }, steps.map((x) => h('button', { type: 'button', 'data-step': x.id, 'aria-current': x === step ? 'step' : null, onClick: () => app.go(x.id) }, x.name))),
    h('div', { class: 'acts' },
      iconButton('undo-2', 'Undo', () => app.undo(), { disabled: !app.canUndo, 'data-keys': `${key}+Z` }), iconButton('redo-2', 'Redo', () => app.redo(), { disabled: !app.canRedo, 'data-keys': `Shift+${key}+Z` }),
      button('Follow', follow, { class: 'btn plain', 'aria-expanded': false }),
      back ? button('Back', () => app.go(back.id), { title: 'Back to ' + back.name }) : '', next ? button('Next', () => app.go(next.id), { main: true, title: 'Next: ' + next.name }) : ''));
}

export function viewRow(row, app, step, tab) {
  const { site, crew, days } = app.c;
  row.className = 'views';
  row.hidden = false;
  clear(row).append(...[
    iconButton('panel-left', 'List', () => togglePanel('left'), { 'data-panel': 'left' }),
    step.tabs ? h('div', { class: 'viewtabs', role: 'group', 'aria-label': step.name + ' views' }, step.tabs.map((x) => h('button', { type: 'button', 'data-tab': x.id, 'aria-pressed': x === tab, onClick: () => app.go(step.id, x.id) }, x.name))) : h('p', { class: 'viewhint muted' }, step.hint),
    step.id !== 'site' && h('button', { type: 'button', class: 'mission', title: 'Change the site, crew or stay', onClick: () => app.go('site') }, `${E.SITES[site].name}, crew of ${crew}, ${days} days`),
    iconButton('panel-right', 'Inspector', () => togglePanel('right'), { 'data-panel': 'right' })].filter(Boolean));
}
