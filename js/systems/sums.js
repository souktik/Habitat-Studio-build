// Questions the Systems screen asks the engine. The engine does every sum; this file only tries designs on it.
import * as E from '../../core/engine.js';

const change = (c, patch) => ({ ...c, off: {}, flights: [], design: { ...c.design, ...patch } });

// Every event switched off, so only daily use and steady dose are left.
function quiet(c) {
  const off = Object.fromEntries(E.simulate(c).events.map((x) => [x.id, true]));
  return { ...c, off };
}

// Extra mass (t) in one function when the design changes from one patch to the other.
export function added(c, fn, from, to) {
  const weigh = (patch) => E.mass(change(c, patch)).by[fn] || 0;
  return weigh(to) - weigh(from);
}

// The smallest value of one setting that passes, or null if even the largest does not.
function smallest(step, max, passes) {
  let low = 0, high = Math.round(max / step);
  if (!passes(high * step)) return null;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (passes(middle * step)) high = middle; else low = middle + 1;
  }
  return low * step;
}

export const areaNeeded = (c) => smallest(10, 800, (area) => {
  const { Q, cap } = E.simulate(change(c, { area })).plan;
  return Q <= cap;
});

// Water and food are tried in a base where nothing else is short, so another failure cannot end the stay early.
function strong(c) {
  const { air, capture, reduce, rec, crop, o2isru, ice } = c.design;
  const good = E.presets(c.site, c.crew, c.days).good;
  return { ...c, design: { ...good, air: air === 'none' ? 'stored' : air, airDays: 540, waterT: 60, foodDays: 540, masts: 30, batt: 40, fission: 8, area: 800, cooling: 'pumped', capture, reduce, rec, crop, o2isru, ice } };
}

function supplyNeeded(c, fn, key, step, max) {
  const base = strong(c);
  return smallest(step, max, (value) => {
    const trial = change(base, { [key]: value });
    return E.status(fn, trial, E.simulate(trial)).k === 'ok';
  });
}

export const waterNeeded = (c) => supplyNeeded(c, 'water', 'waterT', 0.5, 60);
export const foodNeeded = (c) => supplyNeeded(c, 'food', 'foodDays', 30, 540);

// Water used up in a normal day (kg).
export function dailyWater(c) {
  const { water } = E.simulate(quiet(strong(c))).series;
  return Math.max(0, water[0] - water[1]);
}

// Water used up over the whole stay (kg), with no breakdowns.
export function stayWater(c) {
  const { water } = E.simulate(quiet(strong(c))).series;
  return Math.max(0, water[0] - water[c.days]);
}

// Steady dose in a normal day (mSv).
export const steadyDose = (c) => E.simulate(quiet(c)).dose / c.days;

export function racksText(c) {
  const { racks, P } = E.simulate(change(c, { air: 'regen' })).plan;
  return `${racks} ${racks === 1 ? 'rack' : 'racks'}, ${P.air.toFixed(1)} kW`;
}

export const oxygenPlantPower = (c) => E.simulate(change(c, { o2isru: true, ice: false })).plan.P.isru;
