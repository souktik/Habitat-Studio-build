// Every change to the flight list. Undo is app.undo(). The Launch screen only calls these; the sums are the engine's.
import * as E from '../../core/engine.js';
import * as order from './order.js';

export const MOST = { flights: 80, stops: 12, tankers: 30 }; // a design file keeps no more than this

export const setFlights = (app, flights) => app.update((c) => { c.flights = flights; });

// change(app, id, (f) => { f.crew = 2; }) works on a copy of that flight.
export function change(app, id, fn) {
  setFlights(app, app.c.flights.map((f) => {
    if (f.id !== id) return f;
    const copy = { ...f, route: [...f.route], cargo: { ...f.cargo } };
    fn(copy);
    return copy;
  }));
}

// The flights that come with a new vehicle: a lander brings the tankers it still needs.
const comesWith = (c, v) => { const n = order.missingFor(c.flights, c.site, v); return n > 0 ? { v: order.tankerFor(v), n } : null; };
export const hasRoom = (c, v) => c.flights.length + (comesWith(c, v) ? 2 : 1) <= MOST.flights;

// Adds a flight at the end, and right before it the tankers it needs beyond the spare ones. before(id) is told the new id before the screen is drawn again.
export function add(app, v, before) {
  const { c } = app, more = comesWith(c, v);
  let { flights } = c;
  if (!hasRoom(c, v)) return;
  if (more) flights = E.addFlight(c, flights, more.v).map((f, k, all) => (k === all.length - 1 ? { ...f, n: more.n } : f));
  flights = E.addFlight(c, flights, v);
  before(flights[flights.length - 1].id);
  setFlights(app, flights);
}

export const remove = (app, id) => setFlights(app, order.without(app.c.flights, app.c.site, id));

// Moves a flight and its tankers to a place among the other flights.
export const moveTo = (app, id, to) => setFlights(app, order.put(app.c.flights, app.c.site, id, to));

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
