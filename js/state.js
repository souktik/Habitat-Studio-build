// The one state object. Screens read app.c and change it only through app.update().
import * as E from '../core/engine.js';
import { restoreSizes } from './studio/sizes.js';

const KEY = 'lasar-habitat-studio';
const listeners = new Set();
let cached = null;
let past = [], future = []; // whole designs for Undo and Redo, kept while the page is open
const MOST = 60;

const start = () => ({ site: 'pole', crew: 4, days: E.SITES.pole.days, design: E.emptyDesign(), off: {}, flights: [] });

function keep() {
  try { localStorage.setItem(KEY, JSON.stringify({ file: app.save(), off: app.c.off })); } catch { /* storage is full or blocked */ }
}

function tell() { [...listeners].forEach((fn) => fn(app)); }

// Goes one step back or forward: takes the last design of one list and puts the present one on the other.
function step(from, to) {
  if (!from.length) return;
  to.push(structuredClone(app.c));
  app.c = from.pop();
  cached = null;
  keep();
  tell();
}

function remember(before) {
  if (JSON.stringify(before) === JSON.stringify(app.c)) return;
  past = [...past.slice(1 - MOST), before];
  future = [];
}

// Put an opened design in place. Returns false if the engine rejects it.
function take(file, off) {
  let got = null;
  try { got = E.openData(file); } catch { /* not a design file */ }
  if (!got) return false;
  const { site, crew, days, design, name, note, flights } = got;
  restoreSizes(file, design);
  app.c = { site, crew, days, design, off: off && typeof off === 'object' ? { ...off } : {}, flights: flights || [] };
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

  result() { return cached || (cached = E.simulate(app.c)); },

  // Returns a function that stops listening.
  on(listener) { listeners.add(listener); return () => listeners.delete(listener); },

  // The object that goes into a design file.
  save() { return E.saveData(app.c, app.name, app.note); },

  // Opens the object from a design file. Returns false, and changes nothing, if it is not valid.
  open(file) {
    const before = structuredClone(app.c);
    if (!take(file)) return false;
    remember(before);
    keep();
    tell();
    return true;
  }
};

try {
  const last = JSON.parse(localStorage.getItem(KEY));
  if (last) take(last.file, last.off);
} catch { /* nothing saved, or it cannot be read */ }
