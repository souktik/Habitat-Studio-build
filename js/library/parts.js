// The parts of the component library: their sizes, what adding one does to the design, and where their figures come from. Rules from v2 (addPart).
import * as E from '../../core/engine.js';
import { MOST, addModule, removeModule } from '../studio/edit.js';
import { MODELS } from './model-table.js';
import { MOST as MOST_OF_ONE, addUnits, removeAll } from './place.js';
import { nameOf, unitsOf } from './units.js';

const { tech, params, size } = E.LIBRARY;
const DECK = ['air', 'o2', 'n2', 'water', 'wtank', 'food', 'suit']; // kinds that stand on a deck, as in the engine
const SHELLS = ['module', 'inflatable', 'origami', 'airlock']; // these become modules; everything else goes on the equipment list
export const shown = { part: tech[0].id }; // the part that the library shows, kept while the page is open
export const LOOK = { Flown: 'good', 'In development': 'link', Concept: 'warn', Paused: 'muted', Cancelled: 'missing', Game: 'muted' }; // class of the word
export const plain = (text) => text.replaceAll(' · ', ', ');
export const PERSON = 'M-1.06 -1.63a0.16 0.16 0 1 0 0.32 0a0.16 0.16 0 1 0 -0.32 0ZM-0.9 -1.47L-0.9 -0.75M-0.9 -0.75L-1.17 0M-0.9 -0.75L-0.63 0M-1.25 -0.95L-0.9 -1.32M-0.9 -1.32L-0.55 -0.95'; // a person 1.8 m tall, 0.9 m left of the drawing
// The function under Systems that does the same work in the simulation.
const SAME_WORK = { air: 'air', o2: 'air', water: 'water', wtank: 'water', food: 'food', solar: 'power', battery: 'power', fission: 'power', radiator: 'heat', suit: 'exit', isru: 'isru' };

let changed = {}; // part id → { length: 9, … }, kept while the page is open

export const usual = (part) => Object.fromEntries(params(part).map((p) => [p.key, p.def]));
export const valuesOf = (part) => ({ ...usual(part), ...changed[part.id] });
export const setValue = (part, key, value) => { changed = { ...changed, [part.id]: { ...changed[part.id], [key]: value } }; };
export const resetValues = (part) => { changed = { ...changed, [part.id]: {} }; };
export const isChanged = (part) => { const now = valuesOf(part); return params(part).some((p) => now[p.key] !== p.def); };

export const isShell = (part) => SHELLS.includes(part.kind);
export const isLander = (part) => part.kind === 'lander' || part.kind === 'crewlander';
const countKey = (part) => ['qty', 'count'].find((key) => params(part).some((p) => p.key === key));
const howMany = (part) => Math.max(1, Math.round(valuesOf(part)[countKey(part)] || 1));

export { nameOf };

// What n of a part weigh in the base. The engine keeps only how many there are, at their usual size.
function massInBase(part, n) {
  const key = countKey(part);
  return size(part, { ...usual(part), ...(key ? { [key]: n } : {}) }).mass;
}

export function inBase(c) {
  const { mods, kit } = E.layout(c), all = E.moduleSpec(c).all, find = (id) => tech.find((t) => t.id === id);
  return [
    ...mods.map((m, i) => ({ id: m.part, key: m.id, n: 1, name: `${m.id} ${m.name}`, mass: m.part && all[i].hull, module: true })).filter((x) => find(x.id)),
    ...kit.filter((k) => find(k.id)).map((k) => {
      const part = find(k.id), n = countKey(part) ? k.n : 1;
      return { id: k.id, key: k.id, n, name: nameOf(part) + (n > 1 ? ` × ${n}` : ''), mass: massInBase(part, n) };
    })
  ];
}

// The few figures on a tile: mass, volume and power, or what a lander carries. Only what is known; tags and sources are in the inspector.
export function tileFigures(part) {
  const { mass, vol, out } = size(part, usual(part)), of = (test) => (out.find(([name]) => test.test(name)) || [])[1], power = of(/^(Average power|Power, day)/), drawn = of(/^Power drawn/), carries = of(/^Per flight/), launch = of(/^Launch mass/);
  return [mass ? E.format.tonnes(mass) : launch && `${launch} at launch`, vol && `${E.format.number(Math.round(vol))} m³`, power && `makes ${power}`, drawn && `uses ${drawn}`, carries && `lands ${carries}`].filter(Boolean);
}
export const unitOf = (c, key) => unitsOf(c).find((u) => u.key === key);
export const countIn = (list, part) => list.filter((x) => x.id === part.id).reduce((sum, x) => sum + x.n, 0);

// Why the part cannot be added now, or ''.
export function blocked(c, part) {
  const n = howMany(part), { mods } = E.layout(c), have = countIn(inBase(c), part);
  if (isShell(part)) return mods.length + n > MOST ? `A base holds ${MOST} modules at most. It has ${mods.length} now.` : '';
  if (!countKey(part)) return have ? 'It is in your base already. The base counts it once.' : '';
  return have + n > MOST_OF_ONE ? `A base holds ${MOST_OF_ONE} of one kind at most. It has ${have} now.` : '';
}

// Length, diameter and position of a module. Two have no such sizes in the library, so those of their models count: LUNARK stands upright, the Starship airlocks are a pair.
function shapeOf(part, v) {
  const { size: [w, h, tall] } = MODELS[part.id], upright = part.kind === 'origami', pair = !!part.b.pair;
  return { o: upright ? 'standing' : 'lying', d: +(upright ? w : v.dia || part.b.D || h), len: +(upright ? tall : v.len || (!pair && part.b.L) || w) };
}

// Adds the part at the chosen sizes. Returns { text, key }: the sentence to show, and the new part, to show where it stands.
export function addPart(app, part) {
  const v = valuesOf(part), r = size(part, v), n = howMany(part), some = n > 1 ? `${n} × ${nameOf(part)}` : nameOf(part);
  if (isShell(part)) {
    const type = part.kind === 'airlock' ? 'airlock' : part.kind === 'module' ? 'rigid' : 'inflatable';
    const shape = shapeOf(part, v), d = Math.max(1.5, Math.min(12, shape.d)), len = Math.max(1.5, Math.min(18, shape.len));
    const like = { type, o: shape.o, d, len, d0: d, len0: len, part: part.id, name: part.name };
    if (r.mass) like.mass0 = r.mass / n;
    if (r.vol) like.vol0 = r.vol / n;
    const key = addModule(app, { type, like, joint: app.c.design.link === 'node' ? 'node' : 'tunnel', times: n });
    return { key, text: `${some} added to your base as ${n > 1 ? 'modules' : 'a module'}.` };
  }
  const fresh = addUnits(app, part.id, n), placed = fresh.filter((u) => u.at), decks = [...new Set(placed.map((u) => `${u.at.m}, deck ${u.at.dk + 1}`))], left = fresh.length - placed.length;
  if (!fresh[0].deck) return { key: fresh[0].key, text: isLander(part) ? `${some} parked on your site.` : `${some} added outside your base.` };
  const missing = E.layout(app.c).mods.length ? `No deck has free room for ${left === 1 ? 'it' : left}. Add a module, or place it by hand under Interior.` : 'There is no deck for it yet. Add a module, then place it under Interior.';
  return { key: (placed[0] || fresh[0]).key, warn: left > 0, text: [placed.length && `${some} added on ${decks.join(' and ')}.`, left && (placed.length ? '' : `${some} added to your base. `) + missing].filter(Boolean).join(' ') };
}

export const removePart = (app, item) => (item.module ? removeModule(app, item.key) : removeAll(app, item.id));

// What adding it does, in plain words, and the function under Systems to look at: { lines, fn }.
export function effect(c, part) {
  if (isLander(part)) return { lines: ['It is parked on the site, away from the modules. It adds no mass, and the simulation and the flights do not use it. You choose flights in the Launch step.'] };
  if (part.kind === 'airlock') return c.design.exit === 'none' ? { lines: ['It is added as a module. The crew can go outside only when a way out is also chosen under Systems.'], fn: 'exit' } : { lines: ['It is added as a module.'] };
  if (isShell(part)) return { lines: ['It is added as a module, joined to the last one. Move it on the Site plan.'] };
  const real = massInBase(part, howMany(part)), here = size(part, valuesOf(part)).mass, fn = part.kind === 'shield' ? 'rad' : SAME_WORK[part.cats[0]];
  const lines = [`It stands ${DECK.includes(part.cats[0]) ? 'on a deck, where there is free room' : 'outside, on free ground'}. You can move it.`, 'It adds only its mass to your base. The simulation does not use it' + (fn ? ', so choose what keeps the crew alive under Systems.' : '.')];
  if (Math.abs(real - here) > 0.001 * real) lines.push(`Your base counts it at its usual size, ${E.format.tonnes(real)}. The sizes above change only the figures here.`);
  return { lines, fn };
}

// What the source box says about one figure of this part.
export function sourceOf(part, kind) {
  const name = nameOf(part), more = part.src ? ' The source below describes the technology.' : '';
  const says = kind === 'calculated' ? `Worked out from the sizes chosen here and the figures for ${name}.${more}`
    : kind === 'estimate' ? `Not published, so this is an estimate for ${name}.${more}`
      : kind === 'game value' ? 'Made up for the training game. It is not a real product.' : `A figure for ${name}, from the source below.`;
  return { title: part.srcName || name, says, url: part.src };
}
