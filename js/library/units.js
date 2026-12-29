// Library parts that stand in the base, one by one: which there are, how large they are, and what they are called. Modules are not here: they are part of the site plan.
// Where each one stands is in design.design.kit (`at`, see ENGINE_API.md). place.js changes it.
import * as E from '../../core/engine.js';
import { rectOf } from '../studio/sizes.js';
import { inZone, zones } from '../studio/ways.js';
import { MODELS } from './model-table.js';

const { tech } = E.LIBRARY;
export const find = (id) => tech.find((t) => t.id === id);
// Two tanks come in an oxygen and a nitrogen version with the same name.
export const nameOf = (part) => (tech.some((t) => t !== part && t.name === part.name) ? `${part.name}, ${part.cats[0] === 'n2' ? 'nitrogen' : 'oxygen'}` : part.name);

// Colour on the plans and icon in the tree, by family of the model table.
const LOOKS = { 'Air and water racks': ['#9CC7E8', 'wind'], 'Gas and water tanks': ['#8FB0C9', 'container'], Food: ['#A8CF8E', 'sprout'], Spacesuits: ['#E3D3B0', 'shield'], 'Solar power': ['#7F9BDC', 'sun'], 'Batteries and fuel cells': ['#8795B5', 'battery'],
  Radiators: ['#F0F3F8', 'heater'], Reactors: ['#FFC45C', 'atom'], Rovers: ['#E8EBF0', 'car'], Landers: ['#C6A05C', 'rocket'], 'Printed shells': ['#B7ABA0', 'mountain'], 'Oxygen from soil': ['#C9A57A', 'pickaxe'] };
const look = (id) => LOOKS[(MODELS[id] || {}).family] || ['#8FA0C0', 'box'];
export const colourOf = (id) => look(id)[0];
export const signOf = (id) => look(id)[1];

// Many batteries stand together as one bank: [in a row, rows, step along, step across], in metres.
const GAP = 0.3;
export function bankOf(id, each) {
  const [w, h] = MODELS[id].size, wide = Math.min(each, 12);
  return [wide, Math.ceil(each / wide), w + GAP, h + GAP];
}
// Ground that one piece takes, before it is turned: along, across; and its height if the table has one.
export function footprint(id, each = 1) {
  const [w, h, top] = MODELS[id].size;
  if (each < 2) return { w, h, top };
  const [wide, rows, dx, dy] = bankOf(id, each);
  return { w: wide * dx - GAP, h: rows * dy - GAP, top };
}

export const isUnit = (key) => /^lib-.+-\d+$/.test(key || '');
// Name of one piece: { id, i, units, each }.
export const unitName = ({ id, i, units, each }) => nameOf(find(id)) + (each > 1 ? ` × ${each}` : units > 1 ? ` ${i + 1}` : '');

export const unitsOf = (c) => E.libraryUnits(E.layout(c).kit);

// The pieces on decks, in the shape of the items of a floor plan. `lost`: the ones whose deck is no longer there, or that never found one.
export function onDecks(layout) {
  const decks = new Map(layout.mods.map((m) => [m.id, E.floorOf(m).decks])), items = [], lost = [];
  E.libraryUnits(layout.kit).filter((u) => u.deck).forEach((u) => {
    if (u.at && u.at.dk < decks.get(u.at.m)) { const { w, h } = footprint(u.id); items.push({ ...u.at, id: u.key, t: 'library', part: u.id, w, h, unit: u }); } else lost.push(u);
  });
  return { items, lost };
}

// Everything on the decks: the items of the layout and the library parts.
export const standing = (layout) => (layout.kit.length ? [...layout.items, ...onDecks(layout).items] : layout.items);

// Do two things on the decks stand in each other? Others may stand in the shelter.
export function clash(a, b) {
  if (a.m !== b.m || a.dk !== b.dk || a.t === 'shelter' || b.t === 'shelter') return false;
  const p = rectOf(a), q = rectOf(b);
  return Math.abs(p.x - q.x) < (p.w + q.w) / 2 - 0.02 && Math.abs(p.y - q.y) < (p.h + q.h) / 2 - 0.02;
}
// The same for a picture of the inside. Without items of your own it is the engine's suggestion, less what would stand in a library part or in a way between decks.
export function fittings(c) {
  const layout = E.layout(c), own = layout.items.length > 0, parts = onDecks(layout).items, taken = zones(layout);
  if (own) return { own, items: [...layout.items, ...parts] };
  return { own, items: [...E.autoArrange(c).items.filter((i) => !parts.some((p) => clash(i, p)) && !inZone(taken, i, rectOf(i))), ...parts] };
}

// Words that fit on a floor plan, where a tank is half a metre wide.
const SHORT = { oga: 'OGA', wpa: 'Water racks', bpa: 'Brine', hpgt: 'O₂ tank', nors: 'O₂', gametank: 'Tank', hpgtn: 'N₂ tank', norsn: 'N₂', isswater: 'Water bags', rodnik: 'Rodnik', food: 'Food', plants: 'Plants' };

// Name, colour and usual size of anything on a floor plan, and its model file. short: what stands on the floor plan, if not the name.
export const kindOf = (item) => (item.part ? { id: item.part, name: nameOf(find(item.part)), short: SHORT[item.part], color: colourOf(item.part), w: item.w, h: item.h } : E.INTERIOR[item.t]);
export const modelOf = (item) => (item.part ? 'library/' + item.part : 'int_' + item.t);
