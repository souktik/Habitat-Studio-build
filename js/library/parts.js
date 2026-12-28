// The parts of the component library: their sizes, what adding one does to the design, and where their figures come from. Rules from v2 (addPart).
import * as E from '../../core/engine.js';
import { MOST, addModule, edit, removeModule } from '../studio/edit.js';

const { tech, params, size } = E.LIBRARY;
const SHELLS = ['module', 'inflatable', 'origami', 'airlock']; // these become modules; everything else goes on the equipment list
const MOST_OF_ONE = 40; // of one kind of equipment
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

// Two tanks come in an oxygen and a nitrogen version with the same name.
export const nameOf = (part) => (tech.some((t) => t !== part && t.name === part.name) ? `${part.name}, ${part.cats[0] === 'n2' ? 'nitrogen' : 'oxygen'}` : part.name);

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
export const countIn = (list, part) => list.filter((x) => x.id === part.id).reduce((sum, x) => sum + x.n, 0);

// Why the part cannot be added now, or ''.
export function blocked(c, part) {
  const n = howMany(part), { mods } = E.layout(c), have = countIn(inBase(c), part);
  if (isShell(part)) return mods.length + n > MOST ? `A base holds ${MOST} modules at most. It has ${mods.length} now.` : '';
  if (!countKey(part)) return have ? 'It is in your base already. The base counts it once.' : '';
  return have + n > MOST_OF_ONE ? `A base holds ${MOST_OF_ONE} of one kind at most. It has ${have} now.` : '';
}

// Adds the part at the chosen sizes, and returns the sentence to show.
export function addPart(app, part) {
  const v = valuesOf(part), r = size(part, v), n = howMany(part), some = n > 1 ? `${n} × ${nameOf(part)}` : nameOf(part);
  if (isShell(part)) {
    const type = part.kind === 'airlock' ? 'airlock' : part.kind === 'module' ? 'rigid' : 'inflatable';
    const d = Math.max(1.5, Math.min(12, +(v.dia || part.b.D || 4))), len = Math.max(1.5, Math.min(18, +(v.len || part.b.L || 5)));
    const like = { type, o: 'lying', d, len, d0: d, len0: len, part: part.id, name: part.name };
    if (r.mass) like.mass0 = r.mass / n;
    if (r.vol) like.vol0 = r.vol / n;
    addModule(app, { type, like, joint: app.c.design.link === 'node' ? 'node' : 'tunnel', times: n });
    return `${some} added to your base as ${n > 1 ? 'modules' : 'a module'}.`;
  }
  edit(app, (layout) => {
    const same = layout.kit.find((k) => k.id === part.id);
    if (same) same.n = Math.min(MOST_OF_ONE, same.n + n); else layout.kit.push({ id: part.id, n });
  });
  return `${some} added to your base.`;
}

export function removePart(app, item) {
  if (item.module) return removeModule(app, item.key);
  // Outside equipment is placed under kit0, kit1, … in list order, so the ones after this move up by one.
  const { name } = tech.find((t) => t.id === item.id), spot = E.outsideItems(app.c).find((e) => /^kit\d+$/.test(e.key) && e.label === name);
  return edit(app, (layout) => {
    layout.kit = layout.kit.filter((k) => k.id !== item.id);
    if (!spot) return;
    const gone = +spot.key.slice(3), pos = {};
    Object.entries(layout.pos).forEach(([key, at]) => {
      const i = /^kit\d+$/.test(key) ? +key.slice(3) : -1;
      if (i !== gone) pos[i > gone ? 'kit' + (i - 1) : key] = at;
    });
    layout.pos = pos;
  });
}

// What adding it does, in plain words, and the function under Systems to look at: { lines, fn }.
export function effect(c, part) {
  if (isLander(part)) return { lines: ['Landers are not part of the base. You choose them in the Launch step.'] };
  if (part.kind === 'airlock') return c.design.exit === 'none' ? { lines: ['It is added as a module. The crew can go outside only when a way out is also chosen under Systems.'], fn: 'exit' } : { lines: ['It is added as a module.'] };
  if (isShell(part)) return { lines: ['It is added as a module, joined to the last one. Move it on the Site plan.'] };
  const real = massInBase(part, howMany(part)), here = size(part, valuesOf(part)).mass, fn = part.kind === 'shield' ? 'rad' : SAME_WORK[part.cats[0]];
  const lines = ['It adds only its mass to your base. The simulation does not use it' + (fn ? ', so choose what keeps the crew alive under Systems.' : '.')];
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
