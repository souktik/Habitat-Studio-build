// Every keyboard shortcut of the app: the list behind the "?" sheet, and the one place that listens for them.
import { h } from '../dom.js';

const CTRL = /Mac|iP/.test(navigator.platform) ? 'Cmd' : 'Ctrl';
// [name of the action, the keys as they are written, what it does, the key as the browser reports it]
const VIEWS = [['start', '0', 'First view', '0'], ['top', '1', 'From above', '1'], ['front', '2', 'From the front', '2'], ['side', '3', 'From the side', '3'], ['iso', '4', 'Isometric', '4']];
const GROUPS = [
  ['Everywhere', [[null, `${CTRL} Z`, 'Undo'], [null, `Shift ${CTRL} Z`, 'Redo'], [null, '?', 'This list'], [null, 'Esc', 'Close a box']]],
  ['Site plan and 3D view', [['remove', 'Delete', 'Delete the chosen part', 'delete'], ['hide', 'H', 'Hide or show the chosen part', 'h'], ['showAll', 'Shift H', 'Show all parts', 'H'], ['measure', 'M', 'Measure', 'm'], ['fit', 'F', 'Show the whole base', 'f'], ['zoomIn', '+', 'Zoom in', '+'], ['zoomOut', '-', 'Zoom out', '-'], ['escape', 'Esc', 'Put the tool down, then clear the choice', 'escape']]],
  ['Site plan', [['select', 'V', 'Select and move', 'v'], ['connect', 'C', 'Connect two modules', 'c'], ['copy', 'D', 'Duplicate the module', 'd'], ['turn', 'R', 'Turn the module by 15°', 'r'], ['snap', 'S', 'Snap on or off', 's'], [null, 'Arrows', 'Move the part that has the focus']]],
  ['3D pictures', [...VIEWS, ['project', 'P', 'Perspective or parallel', 'p'], ['section', 'X', 'Section cut', 'x'], ['names', 'N', 'Names on or off', 'n']]],
  ['Interior', [[null, 'Delete', 'Delete the chosen item'], [null, 'R', 'Turn the chosen item by 90°'], [null, 'M', 'Measure'], [null, 'Shift Arrows', 'Resize the item that has the focus'], ['ladder', 'L', 'Place a ladder', 'l'], ['stair', 'T', 'Place a stair', 't'], ['lift', 'E', 'Place an elevator', 'e'], ['wall', 'W', 'Draw a wall', 'w'], ['door', 'D', 'Set a door', 'd'], ['window', 'G', 'Place a window', 'g'], ['swing', 'O', 'Open or close the chosen door in 3D', 'o'], ['decks', 'A', 'This deck or all decks in 3D', 'a']]],
  ['Model tree', [[null, 'Up, Down', 'Go through the parts'], [null, 'Left, Right', 'Close or open a group']]]
];
const ALL = GROUPS.flatMap(([, list]) => list).filter(([id]) => id);
const SAME = { backspace: 'delete', '=': '+' };
export const keyOf = (id) => (ALL.find((x) => x[0] === id) || [])[1];

const typing = (el) => !!el.closest && !!el.closest('input:not([type=range]),textarea,select,[contenteditable]');

// does: { action: function }. A key without a function here does nothing. Returns a function that stops listening.
export function listen(does) {
  const press = (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || typing(event.target) || document.querySelector('.popover')) return;
    const low = event.key.toLowerCase(), key = event.key === 'H' && event.shiftKey ? 'H' : SAME[low] || low, hit = ALL.find((x) => x[3] === key && does[x[0]]);
    if (!hit) return;
    event.preventDefault();
    does[hit[0]]();
  };
  document.addEventListener('keydown', press);
  return () => document.removeEventListener('keydown', press);
}

const caps = (words) => words.split(' ').map((x) => (/,$/.test(x) ? [h('kbd', null, x.slice(0, -1)), ' '] : [h('kbd', null, x), ' ']));
export const keySheet = () => h('div', { class: 'keysheet' }, GROUPS.map(([name, list]) => h('section', { 'aria-label': name }, h('h3', null, name), h('dl', null, list.map(([, keys, words]) => h('div', null, h('dt', null, words), h('dd', null, caps(keys))))))));
