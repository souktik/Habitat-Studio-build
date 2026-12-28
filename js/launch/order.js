// The order of the flights and which tankers belong to which lander. Pure: every function takes a list of flights and returns a new one.
import * as E from '../../core/engine.js';

export const tankerFor = (v) => Object.keys(E.FLEET).find((key) => E.FLEET[key].tank === v);

// Every lander takes its launches from the nearest tankers before it. Returns { taken: Map of lander id → Map of tanker id → launches, spare: { vehicle: launches that nobody needs }, short: launches that are missing in all }.
function shareOut(flights, site) {
  const taken = new Map(), waiting = {};
  let short = 0;
  flights.forEach((f) => {
    const { tank } = E.FLEET[f.v], mine = new Map();
    if (tank) { (waiting[tank] = waiting[tank] || []).push({ id: f.id, left: f.n }); return; }
    let need = E.tankersNeeded(f.v, site);
    if (!need) return;
    const queue = waiting[f.v] || [];
    while (need > 0 && queue.length) {
      const last = queue[queue.length - 1], n = Math.min(need, last.left);
      mine.set(last.id, n);
      need -= n;
      last.left -= n;
      if (!last.left) queue.pop();
    }
    short += need;
    taken.set(f.id, mine);
  });
  return { taken, short, spare: Object.fromEntries(Object.entries(waiting).map(([v, all]) => [v, all.reduce((sum, x) => sum + x.left, 0)])) };
}

// The tanker launches that a new lander at the end of the plan still needs.
export const missingFor = (flights, site, v) => Math.max(0, E.tankersNeeded(v, site) - (shareOut(flights, site).spare[v] || 0));

// The tanker flights that serve this lander and no other.
function ownTankers(flights, site, id) {
  const { taken } = shareOut(flights, site), mine = [...(taken.get(id) || new Map()).keys()];
  return new Set(mine.filter((t) => ![...taken].some(([other, from]) => other !== id && from.has(t))));
}

// A flight and what moves with it, the others, and the places among the others where it may go: never between a lander and its tankers. A tanker may go anywhere. at: its place now.
export function spots(flights, site, id) {
  const own = ownTankers(flights, site, id), rest = flights.filter((f) => f.id !== id && !own.has(f.id)), chosen = flights.find((f) => f.id === id);
  const inside = new Set(); // places in `rest` that would part a lander from the tankers right before it
  if (!E.FLEET[chosen.v].tank) rest.forEach((f, k) => { const tankers = ownTankers(flights, site, f.id); for (let i = k; i > 0 && tankers.has(rest[i - 1].id); i -= 1) inside.add(i); });
  const at = flights.slice(0, flights.indexOf(chosen)).filter((f) => rest.includes(f)).length;
  return { group: flights.filter((f) => own.has(f.id) || f.id === id), rest, at, free: Array.from({ length: rest.length + 1 }, (_, k) => k).filter((k) => !inside.has(k)) };
}

// Puts a flight, with its tankers right before it, at place `to` among the others.
export function put(flights, site, id, to) {
  const { group, rest } = spots(flights, site, id), served = shareOut(flights, site).taken.get(id) || new Map();
  // Tankers that also serve another lander stay where they are, unless this one would now fly before them.
  const early = rest.filter((f, k) => k >= to && served.has(f.id)), others = rest.filter((f) => !early.includes(f));
  return [...others.slice(0, to), ...early, ...group, ...others.slice(to)];
}

// The place one step earlier (-1) or later (1), or null at the end of the plan.
export function next(flights, site, id, by) {
  const { at, free } = spots(flights, site, id), there = free.filter((k) => (by < 0 ? k < at : k > at));
  return there.length ? there[by < 0 ? there.length - 1 : 0] : null;
}

// Removes a flight. With a lander go the tanker launches it had, as far as no other lander is waiting for them.
export function without(flights, site, id) {
  const { taken } = shareOut(flights, site);
  let left = flights.filter((f) => f.id !== id);
  const { short } = shareOut(left, site);
  (taken.get(id) || new Map()).forEach((n, tanker) => {
    for (let k = 0; k < n; k += 1) {
      const fewer = left.map((f) => (f.id === tanker ? { ...f, n: f.n - 1 } : f)).filter((f) => f.n > 0);
      if (shareOut(fewer, site).short > short) break;
      left = fewer;
    }
  });
  return left;
}
