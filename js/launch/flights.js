// Every change to the flight list, with Undo. The Launch screen only calls these; the sums are the engine's.
import * as E from '../../core/engine.js';

export const MOST = { flights: 80, stops: 12, tankers: 30 }; // a design file keeps no more than this
let past = [], mine = null; // mine: the list made here last. If the flights are another list, a file was opened and Undo no longer fits.

export const canUndo = (app) => past.length > 0 && app.c.flights === mine;

function put(app, flights, before) {
  past = before;
  app.update((c) => { c.flights = flights; mine = flights; });
}
export const setFlights = (app, flights) => put(app, flights, [...(app.c.flights === mine ? past : []), app.c.flights].slice(-40));
export const undo = (app) => { if (canUndo(app)) put(app, past[past.length - 1], past.slice(0, -1)); };

// change(app, id, (f) => { f.crew = 2; }) works on a copy of that flight.
export function change(app, id, fn) {
  setFlights(app, app.c.flights.map((f) => {
    if (f.id !== id) return f;
    const copy = { ...f, route: [...f.route], cargo: { ...f.cargo } };
    fn(copy);
    return copy;
  }));
}

// Moves a flight one place earlier (-1) or later (1).
export function move(app, id, by) {
  const flights = [...app.c.flights], at = flights.findIndex((f) => f.id === id), to = at + by;
  if (at < 0 || to < 0 || to >= flights.length) return;
  [flights[at], flights[to]] = [flights[to], flights[at]];
  setFlights(app, flights);
}

export const mostCrew = (c, v) => (c.site === 'mars' ? c.crew : Math.min(E.FLEET[v].crew || 0, c.crew));

// A lander that flew its usual route keeps to the usual route when crew get on or off.
export function setCrew(app, id, crew) {
  const { site } = app.c;
  change(app, id, (f) => {
    const usual = (n) => E.usualRoute(f.v, n > 0, site);
    if (f.route.join() === usual(f.crew).join()) f.route = usual(crew);
    f.crew = crew;
  });
}

// One unit more or less of one kind of cargo. `most` is the number of units the base has.
export function load(app, id, name, by, most) {
  change(app, id, (f) => {
    const n = Math.min(f.cargo[name] || 0, most) + by;
    if (n > 0) f.cargo[name] = n; else delete f.cargo[name];
  });
}

// The base may have changed since the cargo was loaded. Returns the flights without cargo that the base no longer has, or null if all is well.
export function withoutLeftovers(flights, cargo) {
  const room = Object.fromEntries(cargo.groups.map((q) => [q.name, q.units.length]));
  let changed = false;
  const next = flights.map((f) => {
    const kept = {};
    for (const [name, n] of Object.entries(f.cargo)) {
      const here = Math.min(n, room[name] || 0);
      if (here !== n) changed = true;
      if (here) { kept[name] = here; room[name] -= here; }
    }
    return { ...f, cargo: kept };
  });
  return changed ? next : null;
}
