// The one choice shared by the model tree, the site plan, the 3D view and the inspector, and what a press on something does.
import * as E from '../../core/engine.js';
import { showInspector } from '../frame/workspace.js';
import { removeUnit } from '../library/place.js';
import { signOf, unitName } from '../library/units.js';
import { cad, clearMarks, hide } from './cad.js';
import * as edit from './edit.js';

export const TYPES = [['rigid', 'Rigid', 'cylinder'], ['inflatable', 'Inflatable', 'egg'], ['telescopic', 'Telescoping', 'unfold-horizontal'], ['airlock', 'Airlock', 'door-open']];
const THINGS = { mast: ['Solar mast', 'sun', 'power'], fission: ['Fission reactor', 'atom', 'power'], battery: ['Batteries', 'battery', 'power'], rfc: ['Fuel cells', 'battery', 'power'], rtg: ['Radioisotope generators', 'radiation', 'power'], radiator: ['Radiators', 'heater', 'heat'],
  comms: ['Antenna', 'satellite-dish', 'comms'], crop: ['Greenhouse', 'sprout', 'food'], isru: ['Local resources plant', 'pickaxe', 'isru'], rover: ['Rover', 'car', 'exit'], lander: ['Cargo lander', 'rocket', null] };

// Kept while the page is open. key: a module id, the key of an outside item, or 'M1-M2' for a connector.
// deck: { m, dk, key } when Interior should open there, with that part chosen. tool: 'select', 'connect' or 'measure'. joint: kind of new connectors. focus: what gets the focus after the next drawing.
export const chosen = { key: null, tool: 'select', joint: 'tunnel', focus: null, deck: null };

export const redraw = (app) => app.go(app.screen, app.tab);
export const typeOf = (m) => TYPES.find(([t]) => t === m.type) || TYPES[0];
export const moduleName = (m) => m.name || typeOf(m)[1];
export const thingOf = (e) => { if (e.part) return { name: unitName({ ...e, id: e.part }), sign: signOf(e.part), fn: null }; const [name, sign, fn] = THINGS[e.kind]; return { name: e.kind === 'mast' ? `${name} ${+e.key.slice(4) + 1}` : e.label || name, sign, fn }; };
export const jointName = (t) => (E.CONNECTORS[t] || E.CONNECTORS.tunnel)[0];

// Everything in the base by its key: { layout, mods, links: [{ key, a, b, t }] (a, b: module ids), outside, units (library parts for a deck) }.
export function model(app) {
  const layout = E.layout(app.c), { mods } = layout;
  return { layout, mods, links: layout.links.map(([a, b, t]) => ({ key: `${mods[a].id}-${mods[b].id}`, a: mods[a].id, b: mods[b].id, t })), outside: E.outsideItems(app.c), units: E.libraryUnits(layout.kit).filter((u) => u.deck) };
}

// What is chosen: { mod } or { link } or { item } or { unit }, or {}. A choice that is no longer in the base is dropped.
export function current({ mods, links, outside, units }) {
  const has = (list, id) => list.find((x) => x[id] === chosen.key), mod = has(mods, 'id'), link = has(links, 'key'), item = has(outside, 'key'), unit = has(units, 'key');
  if (!mod && !link && !item && !unit) chosen.key = null;
  if (!mods.length) chosen.tool = 'select';
  // A part that is gone is no longer hidden: a new one may get its name.
  [...cad.hidden].filter((id) => ![...mods.map((m) => m.id), ...links.map((l) => l.key), ...outside.map((e) => e.key)].includes(id)).forEach((id) => cad.hidden.delete(id));
  return { mod, link, item, unit };
}

export const canRemove = ({ mod, link, item, unit }) => !!(mod || link || unit || (item && item.part));

export function choose(app, key) {
  const { mods } = model(app), isModule = mods.some((m) => m.id === key), from = mods.some((m) => m.id === chosen.key) ? chosen.key : null;
  if (chosen.tool === 'connect' && isModule && from && from !== key) {
    chosen.tool = 'select';
    chosen.key = key;
    edit.join(app, from, key, chosen.joint);
    return;
  }
  if (chosen.tool === 'connect' && !isModule) chosen.tool = 'select';
  chosen.key = key;
  if (key && chosen.tool === 'select') showInspector();
  redraw(app);
}

export const connectFrom = (app) => take(app, 'connect');

// Takes a tool in hand, or puts it down if it is the one already. A new measurement starts empty.
export function take(app, tool) {
  chosen.tool = chosen.tool === tool ? 'select' : tool;
  clearMarks();
  redraw(app);
}

// Escape: first the points of a measurement go, then the tool, then the choice.
export function letGo(app, marks) {
  if (chosen.tool === 'measure' && cad.marks[marks].length) { clearMarks(); redraw(app); } else if (chosen.tool !== 'select') take(app, chosen.tool); else if (chosen.key) choose(app, null);
}

export function flipHidden(app, key) { if (key) { hide(key, !cad.hidden.has(key)); redraw(app); } }
export function showAll(app) { if (cad.hidden.size) { cad.hidden.clear(); redraw(app); } }

const PART = ['type', 'o', 'd', 'len', 'mob', 'part', 'mass0', 'vol0', 'd0', 'len0', 'name'];
const isFull = (mods) => mods.length >= edit.MOST;

// Adds a module beside the chosen one, or a copy of the module `like`, and chooses it.
export function addModule(app, type, like) {
  const { mods } = model(app), beside = mods.some((m) => m.id === chosen.key) ? chosen.key : undefined;
  if (isFull(mods)) return;
  // The new id has to be known before the screen is drawn, so choose it as the edit does: one above the highest.
  chosen.key = 'M' + (1 + mods.reduce((top, m) => Math.max(top, +m.id.slice(1) || 0), 0));
  chosen.tool = 'select';
  edit.addModule(app, { type, beside, joint: chosen.joint, like: like && Object.fromEntries(PART.filter((k) => like[k] !== undefined).map((k) => [k, like[k]])) });
}

// Opens the floor plan where a library part stands.
export function showOnDeck(app, m, dk, key) { chosen.deck = { m, dk, key }; app.go('build', 'studio-interior'); }

// Removes the chosen module, connector or library part. Other equipment follows from the choices under Systems, so it cannot be removed here.
export function removeChosen(app) {
  const now = current(model(app)), { mod, link, item, unit } = now;
  if (!canRemove(now)) return;
  chosen.key = null;
  if (item || unit) removeUnit(app, (item || unit).key); else if (mod) edit.removeModule(app, mod.id); else if (link) edit.unjoin(app, link.a, link.b);
}
