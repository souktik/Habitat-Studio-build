// The one state object. Screens read app.c and change it only through app.update().
import * as E from '../core/engine.js';
import { settle } from './library/place.js';
import { changesIn } from './opened.js';
import { restoreSizes } from './studio/sizes.js';

const KEY = 'lasar-habitat-studio'; // the old name of the app, never shown: with another key, designs saved before the new name would be lost
const listeners = new Set();
let cached = null;
let past = [], future = []; // whole designs for Undo and Redo, kept while the page is open
const MOST = 60;

const start = () => ({ site: 'pole', crew: 4, days: E.SITES.pole.days, design: E.emptyDesign(), off: {}, flights: [] });

function keep() {
  if (app.screen !== 'start') app.last = [app.screen, app.tab];
  try { localStorage.setItem(KEY, JSON.stringify({ file: app.save(), off: app.c.off, at: app.last })); } catch { /* storage is full or blocked */ }
}

function tell() { [...listeners].forEach((fn) => fn(app)); }

// One entry of Undo. words: the name and note, only for a step that replaced the whole design; typing them is not a step.
const entry = (c, words) => ({ c, words });
const wordsNow = () => [app.name, app.note];

// Goes one step back or forward: takes the last design of one list and puts the present one on the other.
function step(from, to) {
  if (!from.length) return;
  const { c, words } = from.pop();
  to.push(entry(structuredClone(app.c), words && wordsNow()));
  app.c = c;
  if (words) [app.name, app.note] = words;
  cached = null;
  keep();
  tell();
}

function remember(before, words) {
  if (JSON.stringify(before) === JSON.stringify(app.c)) return;
  past = [...past.slice(1 - MOST), entry(before, words)];
  future = [];
}

// Put an opened design in place. Returns false if the engine rejects it.
function take(file, off) {
  let got = null;
  try { got = E.openData(file); } catch { /* not a design file */ }
  if (!got) return false;
  const { site, crew, days, design, name, note, flights } = got;
  restoreSizes(file, design);
  app.changes = changesIn(file, got);
  app.c = { site, crew, days, design, off: off && typeof off === 'object' ? { ...off } : {}, flights: flights || [] };
  settle(app.c);
  app.name = name || '';
  app.note = note || '';
  cached = null;
  return true;
}

export const app = {
  c: start(),
  name: '',
  note: '',
  screen: 'site',
  tab: '',
  changes: [], // what the last opened design said that the app cannot use: from js/opened.js
  last: null, // [screen, tab] of the last change, where "Continue my design" goes; null: not known

  // app.update((c, app) => { c.crew = 5; })  changes, saves in this browser, redraws
  update(mutator) {
    const before = structuredClone(app.c);
    mutator(app.c, app);
    remember(before);
    cached = null;
    keep();
    tell();
  },

  // Every change to the design made with update() or open() can be taken back.
  undo() { step(past, future); },
  redo() { step(future, past); },
  get canUndo() { return past.length > 0; },
  get canRedo() { return future.length > 0; },

  // Changes the name and the note and saves them, without drawing the screen again, so that typing is not interrupted.
  label(name, note) {
    app.name = name;
    app.note = note;
    keep();
  },

  go(screen, tab = '') {
    app.screen = screen;
    app.tab = tab;
    tell();
  },

  // True if there is a design to go on with: anything that differs from the empty one.
  get begun() {
    const read = (file) => JSON.stringify(E.openData(file)); // as it is after a reload: the engine tidies a design when it opens it
    return Object.values(app.c.off).some(Boolean) || read(app.save()) !== read(E.saveData(start(), '', ''));
  },

  // Starts again with the empty design. Undo brings the old one back.
  restart() {
    const before = structuredClone(app.c), words = wordsNow();
    app.c = start();
    app.name = app.note = '';
    app.last = null;
    remember(before, words);
    cached = null;
    keep();
    tell();
  },

  result() { return cached || (cached = E.simulate(app.c)); },

  // Returns a function that stops listening.
  on(listener) { listeners.add(listener); return () => listeners.delete(listener); },

  // The object that goes into a design file.
  save() { return E.saveData(app.c, app.name, app.note); },

  // Opens the object from a design file. Returns false, and changes nothing, if it is not valid.
  open(file) {
    const before = structuredClone(app.c), words = wordsNow();
    if (!take(file)) return false;
    app.last = null;
    remember(before, words);
    keep();
    tell();
    return true;
  }
};

try {
  const last = JSON.parse(localStorage.getItem(KEY));
  if (last && take(last.file, last.off) && Array.isArray(last.at)) app.last = last.at.map(String);
  app.changes = []; // the app's own copy: nobody opened anything
} catch { /* nothing saved, or it cannot be read */ }
