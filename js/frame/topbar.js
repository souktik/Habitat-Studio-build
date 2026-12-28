// The top bar and the row of views under it.
import * as E from '../../core/engine.js';
import { BETA, NAME, NAME_LINES } from '../brand.js';
import { h, clear } from '../dom.js';
import { button, iconButton } from './controls.js';
import { keySheet } from './keys.js';
import { followLinks } from './follow.js';
import { popover } from './popover.js';
import { togglePanel } from './workspace.js';

const follow = (event) => popover(event.currentTarget, 'Follow LASAR LAB', h('div', { class: 'poplist' }, followLinks('popitem')));

export function topBar(header, app, steps, step) {
  const at = steps.indexOf(step), back = steps[at - 1], next = steps[at + 1], key = /Mac|iP/.test(navigator.platform) ? 'Cmd' : 'Ctrl';
  header.className = 'topbar';
  clear(header).append(
    h('button', { type: 'button', class: 'appname home', title: 'Go to the start page', 'aria-label': `${NAME}, ${BETA}: go to the start page`, onClick: () => app.go('start') }, h('span', { class: 'words' }, NAME_LINES.map((words) => h('span', null, words))), h('span', { class: 'beta' }, 'Beta')),
    h('nav', { class: 'steps', 'aria-label': 'Steps' }, steps.map((x) => h('button', { type: 'button', 'data-step': x.id, 'aria-current': x === step ? 'step' : null, onClick: () => app.go(x.id) }, x.name))),
    h('div', { class: 'acts' },
      iconButton('undo-2', 'Undo', () => app.undo(), { disabled: !app.canUndo, 'data-keys': `${key}+Z` }), iconButton('redo-2', 'Redo', () => app.redo(), { disabled: !app.canRedo, 'data-keys': `Shift+${key}+Z` }),
      iconButton('keyboard', 'Keyboard shortcuts', (event) => popover(event.currentTarget, 'Keyboard shortcuts', keySheet()), { 'data-keys': '?', 'data-help': '', 'aria-expanded': false }),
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
